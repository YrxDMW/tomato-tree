/* A native Three.js tomato, rendered once into nine reusable turntable frames. */
window.createTomatoTurntable = function createTomatoTurntable(width, height) {
  'use strict';
  const T = THREE;
  const scene = new T.Scene();
  const character = new T.Group();
  scene.add(character);
  scene.add(new T.HemisphereLight(0xfff7e9, 0x663b34, 1.05));
  const key = new T.DirectionalLight(0xfff4df, 1.25);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const rim = new T.DirectionalLight(0xffffff, 0.65);
  rim.position.set(3, 2, -3);
  scene.add(rim);

  const red = new T.MeshStandardMaterial({ color: 0xee3e32, roughness: 0.32 });
  const limbRed = new T.MeshStandardMaterial({ color: 0xe8382c, roughness: 0.42 });
  const leafGreen = new T.MeshStandardMaterial({
    color: 0x439c38, roughness: 0.6, side: T.DoubleSide
  });
  const stemGreen = new T.MeshStandardMaterial({ color: 0x387d2d, roughness: 0.55 });
  const sphere = new T.SphereGeometry(1, 48, 32);
  const bodyGeometry = sphere.clone();
  const positions = bodyGeometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const azimuth = Math.atan2(z, x);
    const lobe = 1 + 0.028 * Math.cos(5 * azimuth) * (1 - y * y);
    positions.setXYZ(i, x * lobe * 0.95, y * 0.79, z * lobe * 0.81);
  }
  bodyGeometry.computeVertexNormals();
  character.add(new T.Mesh(bodyGeometry, red));

  function ellipsoid(material, x, y, z, sx, sy, sz, tilt = 0) {
    const mesh = new T.Mesh(sphere, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.z = tilt;
    character.add(mesh);
  }
  ellipsoid(limbRed, -0.95, -0.14, 0, 0.16, 0.29, 0.17, -0.35);
  ellipsoid(limbRed, 0.95, -0.14, 0, 0.16, 0.29, 0.17, 0.35);
  ellipsoid(limbRed, -0.35, -0.79, 0.14, 0.24, 0.16, 0.3);
  ellipsoid(limbRed, 0.35, -0.79, 0.14, 0.24, 0.16, 0.3);

  // Five curved, pointed leaves form the tomato's characteristic green crown.
  const leafShape = new T.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(-0.19, 0.20, -0.22, 0.42, 0, 0.69);
  leafShape.bezierCurveTo(0.22, 0.42, 0.19, 0.20, 0, 0);
  const leafGeometry = new T.ShapeGeometry(leafShape, 16);
  const leafPositions = leafGeometry.attributes.position;
  for (let i = 0; i < leafPositions.count; i++) {
    const x = leafPositions.getX(i);
    const outward = leafPositions.getY(i);
    leafPositions.setXYZ(i, x, 0.82 + 0.22 * Math.sin(outward * 4) - outward * 0.13, outward);
  }
  leafGeometry.computeVertexNormals();
  for (let i = 0; i < 5; i++) {
    const leaf = new T.Mesh(leafGeometry, leafGreen);
    leaf.rotation.y = i * Math.PI * 2 / 5 + 0.25;
    character.add(leaf);
  }
  const stemCurve = new T.QuadraticBezierCurve3(
    new T.Vector3(0, 0.80, 0),
    new T.Vector3(0.02, 1.17, 0),
    new T.Vector3(0.17, 1.18, 0.02)
  );
  character.add(new T.Mesh(new T.TubeGeometry(stemCurve, 16, 0.065, 8, false), stemGreen));

  const halfHeight = 1.36;
  const halfWidth = halfHeight * width / height;
  const camera = new T.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 0.1, 20);
  camera.position.set(0, 1.15, 6);
  camera.lookAt(0, 0.1, 0);
  camera.updateMatrixWorld();
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const frames = [];
  const faces = [];
  const viewDirection = camera.position.clone().sub(new T.Vector3(0, 0.1, 0)).normalize();

  function facePoint(x, y, z) {
    const local = new T.Vector3(x, y, z);
    const world = character.localToWorld(local.clone());
    const projected = world.clone().project(camera);
    const normal = new T.Vector3(x / (0.95 * 0.95), y / (0.79 * 0.79), z / (0.81 * 0.81));
    normal.normalize().applyQuaternion(character.quaternion);
    const facing = normal.dot(viewDirection);
    return {
      x: (projected.x + 1) * width / 2,
      y: (1 - projected.y) * height / 2,
      facing: Math.max(0, facing),
      visible: facing > 0.16
    };
  }
  try {
    for (let frame = 0; frame < 9; frame++) {
      // Match the scene shader's back → side → front ordering.
      character.rotation.y = Math.PI - frame * Math.PI / 8;
      character.updateMatrixWorld(true);
      renderer.render(scene, camera);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
      frames.push(canvas);
      faces.push({
        eyes: [facePoint(-0.29, 0.14, 0.76), facePoint(0.29, 0.14, 0.76)],
        cheeks: [facePoint(-0.45, -0.03, 0.71), facePoint(0.45, -0.03, 0.71)],
        mouth: facePoint(0, -0.12, 0.80)
      });
    }
  } finally {
    // Only the 2D frames survive; the main scene keeps its original single atlas.
    const geometries = new Set();
    const materials = new Set();
    character.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { frames, faces };
};
