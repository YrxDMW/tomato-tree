(() => {
      'use strict';

      // =========================================================================
      // 1. Math & Wordless Ambient Pulse Feedback
      // =========================================================================
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const lerp = (a, b, t) => a + (b - a) * t;
      const smoothstep = (e0, e1, x) => {
        const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
        return t * t * (3 - 2 * t);
      };

      const auraEl = document.getElementById('spatialToast');
      let auraTimer = null;
      function pulseAura() {
        if (!auraEl) return;
        auraEl.classList.add('visible');
        if (auraTimer) clearTimeout(auraTimer);
        auraTimer = setTimeout(() => {
          auraEl.classList.remove('visible');
        }, 850);
      }

      // =========================================================================
      // 2. Synthesized Mochi Foley + Celesta Audio Engine
      // =========================================================================
      const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
      const CAROL_MELODY = [4, 4, 4, 4, 4, 4, 4, 6, 0, 2, 4, 5, 5, 5, 5, 4, 4, 4, 2, 2, 4, 2, 6];

      const SoundEngine = (() => {
        let ctx = null;
        let enabled = false;
        let carolCursor = 0;

        function ensureCtx() {
          if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) ctx = new AC();
          }
          if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          return ctx;
        }

        function syncIcon() {
          const btn = document.getElementById('soundToggle');
          if (btn) btn.classList.toggle('muted', !enabled);
        }

        function unlockAndEnable() {
          ensureCtx();
          if (!enabled) {
            enabled = true;
            syncIcon();
          }
        }

        function toggle() {
          ensureCtx();
          enabled = !enabled;
          syncIcon();
          if (enabled) playFoley('reveal');
          return enabled;
        }

        function playFoley(kind, pitchNorm = 0.5) {
          if (!enabled) return;
          const ac = ensureCtx();
          if (!ac) return;
          const now = ac.currentTime;

          try {
            if (kind === 'click') {
              const osc = ac.createOscillator();
              const gain = ac.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(240, now);
              osc.frequency.exponentialRampToValueAtTime(98, now + 0.05);
              gain.gain.setValueAtTime(0.08, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
              osc.connect(gain).connect(ac.destination);
              osc.start(now);
              osc.stop(now + 0.06);
            } else if (kind === 'extrude') {
              const osc = ac.createOscillator();
              const gain = ac.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(118, now);
              osc.frequency.linearRampToValueAtTime(158, now + 0.22);
              gain.gain.setValueAtTime(0.002, now);
              gain.gain.linearRampToValueAtTime(0.055, now + 0.06);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
              osc.connect(gain).connect(ac.destination);
              osc.start(now);
              osc.stop(now + 0.26);
            } else if (kind === 'pinch') {
              const osc = ac.createOscillator();
              const gain = ac.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(340, now);
              osc.frequency.exponentialRampToValueAtTime(690, now + 0.065);
              gain.gain.setValueAtTime(0.075, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
              osc.connect(gain).connect(ac.destination);
              osc.start(now);
              osc.stop(now + 0.08);
            } else if (kind === 'bounce' || kind === 'squeak') {
              const base = 142 + pitchNorm * 95;
              const osc = ac.createOscillator();
              const gain = ac.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(base, now);
              osc.frequency.exponentialRampToValueAtTime(base * 2.02, now + 0.10);
              osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.25);
              gain.gain.setValueAtTime(0.11, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
              osc.connect(gain).connect(ac.destination);
              osc.start(now);
              osc.stop(now + 0.28);
            } else if (kind === 'celesta') {
              const idx = clamp(Math.floor(pitchNorm * PENTATONIC_HZ.length), 0, PENTATONIC_HZ.length - 1);
              const freq = PENTATONIC_HZ[idx];
              const osc = ac.createOscillator();
              const overtone = ac.createOscillator();
              const gain = ac.createGain();
              osc.type = 'sine';
              overtone.type = 'triangle';
              osc.frequency.setValueAtTime(freq, now);
              overtone.frequency.setValueAtTime(freq * 2, now);
              gain.gain.setValueAtTime(0.052, now);
              gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.60);
              osc.connect(gain);
              overtone.connect(gain);
              gain.connect(ac.destination);
              osc.start(now);
              overtone.start(now);
              osc.stop(now + 0.62);
              overtone.stop(now + 0.62);
            } else if (kind === 'reveal') {
              [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
                const osc = ac.createOscillator();
                const gain = ac.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + i * 0.052);
                gain.gain.setValueAtTime(0.058, now + i * 0.052);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.052 + 0.38);
                osc.connect(gain).connect(ac.destination);
                osc.start(now + i * 0.052);
                osc.stop(now + i * 0.052 + 0.40);
              });
            }
          } catch (_) {}
        }

        function playCarolStep() {
          const noteIdx = CAROL_MELODY[carolCursor % CAROL_MELODY.length];
          carolCursor += 1;
          playFoley('celesta', noteIdx / PENTATONIC_HZ.length);
        }

        return { unlockAndEnable, toggle, playFoley, playCarolStep };
      })();

      // =========================================================================
      // 3. Native tomato turntable and projected animated facial features
      // =========================================================================
      const CELL_W = 450;
      const CELL_H = 460;
      const MAX_EYE_OFFSET = 3.7;
      const tomatoTurntable = createTomatoTurntable(CELL_W, CELL_H);
      const turnImgEls = tomatoTurntable.frames;
      const hoodImgEl = document.getElementById('sp-hood');
      const GLAZE_TINTS = {
        classic: null,
        matcha: { color: '#82bc45', alpha: 0.30 },
        cocoa: { color: '#ffb52e', alpha: 0.30 },
        berry: { color: '#ed78a0', alpha: 0.26 }
      };

      // Single 3x3 GPU Texture Atlas (1350 x 1380) shared across all 64–108 Tomato Characters!
      const atlasCanvas = document.createElement('canvas');
      atlasCanvas.width = CELL_W * 3;
      atlasCanvas.height = CELL_H * 3;
      const atlasCtx = atlasCanvas.getContext('2d');

      // Scratch cell canvas for clean `source-atop` glaze tinting without bleeding across neighbors
      const cellScratch = document.createElement('canvas');
      cellScratch.width = CELL_W;
      cellScratch.height = CELL_H;
      const cellCtx = cellScratch.getContext('2d');

      const mochiAtlasTex = new THREE.CanvasTexture(atlasCanvas);
      mochiAtlasTex.flipY = false;
      mochiAtlasTex.encoding = THREE.sRGBEncoding;
      mochiAtlasTex.minFilter = THREE.LinearFilter;
      mochiAtlasTex.magFilter = THREE.LinearFilter;

      const hoodTex = new THREE.Texture(hoodImgEl);
      hoodTex.encoding = THREE.sRGBEncoding;

      let lastAtlasSig = '';
      function updateMochiTurntableAtlas(lookDx, lookDy, blinkAmt, mood, glazeKey, force = false) {
        const allReady = turnImgEls.length === 9;
        if (!allReady) return;

        const sig = `${lookDx.toFixed(3)}|${lookDy.toFixed(3)}|${blinkAmt.toFixed(3)}|${mood}|${glazeKey}`;
        if (!force && sig === lastAtlasSig) return;
        lastAtlasSig = sig;

        atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);

        const tint = GLAZE_TINTS[glazeKey] || null;
        const zenClose = mood === 'zen' ? 0.56 : 0.0;
        const lidClose = clamp(Math.max(blinkAmt, zenClose), 0, 1);
        const oy = clamp(lookDy * MAX_EYE_OFFSET * 0.78, -MAX_EYE_OFFSET * 0.78, MAX_EYE_OFFSET * 0.78);

        for (let f = 0; f < 9; f++) {
          const baseImg = turnImgEls[f];
          cellCtx.clearRect(0, 0, CELL_W, CELL_H);
          cellCtx.drawImage(baseImg, 0, 0, CELL_W, CELL_H);

          if (tint) {
            cellCtx.save();
            cellCtx.globalCompositeOperation = 'source-atop';
            cellCtx.fillStyle = tint.color;
            cellCtx.globalAlpha = tint.alpha;
            cellCtx.fillRect(0, 0, CELL_W, CELL_H);
            cellCtx.restore();
          }

          // Facial anchors are projected from the tomato's actual 3D surface.
          const face = tomatoTurntable.faces[f];
          face.cheeks.forEach((cheek) => {
            if (!cheek.visible) return;
            cellCtx.save();
            cellCtx.globalAlpha = 0.48 * cheek.facing;
            cellCtx.fillStyle = '#ffaca0';
            cellCtx.beginPath();
            cellCtx.ellipse(cheek.x, cheek.y, 15 * cheek.facing, 7, 0, 0, Math.PI * 2);
            cellCtx.fill();
            cellCtx.restore();
          });
          face.eyes.forEach((eye) => {
            if (!eye.visible) return;
            const x = eye.x + lookDx * MAX_EYE_OFFSET * eye.facing;
            const y = eye.y + oy;
            const rx = Math.max(1, 9 * eye.facing);
            const openness = mood === 'zen' ? 0 : 1 - lidClose;
            cellCtx.save();
            cellCtx.globalAlpha = Math.min(1, eye.facing * 3);
            cellCtx.fillStyle = '#34201d';
            cellCtx.strokeStyle = '#34201d';
            if (openness < 0.15) {
              cellCtx.lineWidth = 3.5;
              cellCtx.lineCap = 'round';
              cellCtx.beginPath();
              cellCtx.moveTo(x - rx, y);
              cellCtx.quadraticCurveTo(x, y + 5, x + rx, y);
              cellCtx.stroke();
            } else {
              cellCtx.beginPath();
              cellCtx.ellipse(x, y, rx, 12 * openness, 0, 0, Math.PI * 2);
              cellCtx.fill();
              cellCtx.fillStyle = '#fff8e8';
              cellCtx.beginPath();
              cellCtx.ellipse(x - rx * 0.25, y - 4 * openness, rx * 0.28, 3 * openness, 0, 0, Math.PI * 2);
              cellCtx.fill();
            }
            cellCtx.restore();
          });
          const mouth = face.mouth;
          if (mouth.visible) {
            const half = (mood === 'happy' ? 16 : 12) * mouth.facing;
            cellCtx.save();
            cellCtx.globalAlpha = Math.min(1, mouth.facing * 3);
            cellCtx.strokeStyle = '#5c2520';
            cellCtx.fillStyle = '#5c2520';
            cellCtx.lineWidth = 3;
            cellCtx.lineCap = 'round';
            cellCtx.beginPath();
            cellCtx.moveTo(mouth.x - half, mouth.y);
            if (mood === 'happy') {
              cellCtx.quadraticCurveTo(mouth.x, mouth.y + 3, mouth.x + half, mouth.y);
              cellCtx.quadraticCurveTo(mouth.x, mouth.y + 27, mouth.x - half, mouth.y);
              cellCtx.fill();
              cellCtx.fillStyle = '#ff9d9a';
              cellCtx.beginPath();
              cellCtx.ellipse(mouth.x, mouth.y + 11, half * 0.45, 3, 0, 0, Math.PI * 2);
              cellCtx.fill();
            } else {
              cellCtx.quadraticCurveTo(mouth.x, mouth.y + 13, mouth.x + half, mouth.y);
              cellCtx.stroke();
            }
            cellCtx.restore();
          }

          const col = f % 3;
          const row = Math.floor(f / 3);
          atlasCtx.drawImage(cellScratch, col * CELL_W, row * CELL_H);
        }

        mochiAtlasTex.needsUpdate = true;
      }

      updateMochiTurntableAtlas(0, 0, 0, 'smirk', 'classic', true);
      if (hoodImgEl.complete) {
        hoodTex.needsUpdate = true;
      } else {
        hoodImgEl.addEventListener('load', () => { hoodTex.needsUpdate = true; });
      }

      // =========================================================================
      // 4. Central Spatial & Rheology State
      // =========================================================================
      const TREE_BASE_Y = 0.18;
      const TREE_HEIGHT = 7.15;
      const TREE_BASE_RADIUS = 3.28;
      const SPIRAL_TURNS = 6.5;
      const MAX_MOCHIS = 108;

      const CAMERA_LENSES = [
        { dist: 11.0, camY: 3.65, lookY: 3.65 },
        { dist: 8.6,  camY: 1.25, lookY: 4.55 },
        { dist: 5.9,  camY: 4.05, lookY: 3.95 }
      ];

      const HAUTE_PALETTES = [
        {
          name: 'Imperial Emerald & Champagne',
          skyTop: '#040712', skyMid: '#0a1824', auroraA: '#ffdf7d', auroraB: '#2ce09b', auroraC: '#f46d85',
          foliage: ['#074733', '#159e6c', '#72ebba', '#ffe082', '#f2647d', '#fff7eb'],
          ribbons: ['#ffe082', '#6ee7b7', '#f4937a'],
          jewels: ['#e63958', '#ffdf7d', '#18b87a', '#f59b82', '#5294ff', '#fff7eb'],
          lakeGlow: '#ffdf7d', lakeSecondary: '#2ce09b', starCore: '#fff6c4', starEmissive: '#ffcf54',
          uiAccent: '#ffdf7d', uiSecondary: '#6ee7b7', uiTertiary: '#f46d85',
          swatches: ['#0B5D42', '#18A873', '#FFDF7D', '#E63958', '#FFF6EA']
        },
        {
          name: 'VisionOS Prismatic Aurora',
          skyTop: '#05061a', skyMid: '#121538', auroraA: '#29f0d4', auroraB: '#a366ff', auroraC: '#ff63a5',
          foliage: ['#162c70', '#1cc9b8', '#6ee2ff', '#b37aff', '#ff6ea8', '#fff0b3'],
          ribbons: ['#6ee2ff', '#c084fc', '#ff7ab6'],
          jewels: ['#38bdf8', '#c084fc', '#ff6ea8', '#2dd4bf', '#fde047', '#f8fafc'],
          lakeGlow: '#5eead4', lakeSecondary: '#c084fc', starCore: '#f0f9ff', starEmissive: '#818cf8',
          uiAccent: '#6ee2ff', uiSecondary: '#c084fc', uiTertiary: '#ff6ea8',
          swatches: ['#162C70', '#29F0D4', '#A366FF', '#FF63A5', '#FFF0B3']
        },
        {
          name: 'Cartier Rouge & Antique Gold',
          skyTop: '#10050b', skyMid: '#230c18', auroraA: '#fbd271', auroraB: '#e63956', auroraC: '#f08c4b',
          foliage: ['#0f4733', '#8c1836', '#e63958', '#fbd271', '#f49368', '#fff3df'],
          ribbons: ['#fbd271', '#ff5c77', '#f4a261'],
          jewels: ['#d91e41', '#fbd271', '#f49368', '#9e1938', '#fff3df', '#19875c'],
          lakeGlow: '#fbd271', lakeSecondary: '#e63958', starCore: '#fff3cc', starEmissive: '#f5b841',
          uiAccent: '#fbd271', uiSecondary: '#ff6b85', uiTertiary: '#f49368',
          swatches: ['#611126', '#E63958', '#FBD271', '#F49368', '#0F4733']
        },
        {
          name: 'Sakura Rosé & Frosted Diamond',
          skyTop: '#0f091a', skyMid: '#211532', auroraA: '#ffa8cb', auroraB: '#b598ff', auroraC: '#ffe299',
          foliage: ['#3b2357', '#c7527e', '#ffa8cb', '#b598ff', '#ffe299', '#ffffff'],
          ribbons: ['#ffc2dc', '#c4b5fd', '#ffe8a3'],
          jewels: ['#f472b6', '#c084fc', '#fde68a', '#fda4af', '#ffffff', '#6ee7b7'],
          lakeGlow: '#ffa8cb', lakeSecondary: '#b598ff', starCore: '#fff5fa', starEmissive: '#f9a8d4',
          uiAccent: '#ffb3d1', uiSecondary: '#c4b5fd', uiTertiary: '#ffe299',
          swatches: ['#3B2357', '#C7527E', '#FFA8CB', '#B598FF', '#FFFFFF']
        },
        {
          name: 'Nordic Glacier & Celadon',
          skyTop: '#030c1a', skyMid: '#0b213b', auroraA: '#52e5c7', auroraB: '#5ec8ff', auroraC: '#ffe89e',
          foliage: ['#0c3b66', '#168aad', '#52e5c7', '#8ce0ff', '#ffe699', '#f2fbff'],
          ribbons: ['#7dd3fc', '#5eead4', '#fde68a'],
          jewels: ['#38bdf8', '#2dd4bf', '#e0f2fe', '#818cf8', '#fde68a', '#0284c7'],
          lakeGlow: '#52e5c7', lakeSecondary: '#5ec8ff', starCore: '#f0f9ff', starEmissive: '#5eead4',
          uiAccent: '#5eead4', uiSecondary: '#7dd3fc', uiTertiary: '#ffe699',
          swatches: ['#0C3B66', '#168AAD', '#52E5C7', '#8CE0FF', '#FFE699']
        },
        {
          name: 'Kyoto Sunset & Kinpaku',
          skyTop: '#100906', skyMid: '#24150e', auroraA: '#ffe57f', auroraB: '#e65c35', auroraC: '#56b86c',
          foliage: ['#1b4d30', '#56b86c', '#e65c35', '#f7a738', '#ffe57f', '#fff5e0'],
          ribbons: ['#ffe57f', '#fb923c', '#6ee7b7'],
          jewels: ['#ea580c', '#facc15', '#4ade80', '#f43f5e', '#fffbeb', '#c2410c'],
          lakeGlow: '#fbbf24', lakeSecondary: '#e65c35', starCore: '#fff7d6', starEmissive: '#f59e0b',
          uiAccent: '#ffe57f', uiSecondary: '#fb923c', uiTertiary: '#56b86c',
          swatches: ['#1B4D30', '#56B86C', '#E65C35', '#F7A738', '#FFE57F']
        }
      ];

      const AURORA_THEMES = HAUTE_PALETTES;

      const state = {
        spatialMode: 'tree',
        nailongPose: 'hang',
        mood: 'smirk',
        glazeEdition: 'classic',
        bounciness: 0.82,
        wiggleTempo: 0.72,

        heartBlend: 0,
        scatterBlend: 0,
        nebulaBlend: 0,
        vortexBlend: 0,

        gatherActive: false,
        gatherBlend: 0,
        sitPovActive: false,
        sitPovBlend: 0,
        sitLookYaw: 0,
        sitLookPitch: 0.14,

        lensIdx: 0,
        camDistCur: 11.0,
        camYCur: 3.65,
        lookYCur: 3.65,

        yaw: 0.0,
        yawVel: 0.0020,
        pitchOffset: 0.0,
        targetPitchOffset: 0.0,

        pointerNormX: 0,
        pointerNormY: 0,
        smoothLookX: 0,
        smoothLookY: 0,
        blinkAmount: 0,
        nextBlinkAt: 2.0,

        leverPull: 0,
        isDraggingLever: false,
        nozzleVis: 0,

        weatherMode: 0,
        snowGlobeEnabled: false,
        globeAlpha: 0,
        auroraIdx: 0,
        auroraBoost: 0,
        shimmerIntensity: 0.86,
        autoSymphony: false,
        symphonyClock: 0,

        autoConcert: false,
        concertTimer: null,
        breathEnabled: false,
        gestureEnabled: false,

        isDraggingScene: false,
        draggedMochi: null,
        lastDragX: 0,
        lastDragY: 0,
        movedDist: 0,

        activeReadingCardIdx: 0,
        focusedPhotoCard: null
      };

      // =========================================================================
      // 5. Three.js Stage: Aurora Dome, Obsidian Mirror Lake & Emerald Starlight Tree
      // =========================================================================
      const container = document.getElementById('canvasContainer');
      const overlayCanvas = document.getElementById('overlayFxCanvas');
      const overlayCtx = overlayCanvas.getContext('2d');

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 140);
      camera.position.set(0, 3.65, 11.0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.appendChild(renderer.domElement);

      const worldPivot = new THREE.Group();
      scene.add(worldPivot);

      const treeGroup = new THREE.Group();
      worldPivot.add(treeGroup);

      const mirrorGroup = new THREE.Group();
      mirrorGroup.scale.y = -1;
      mirrorGroup.position.y = 0.0;
      worldPivot.add(mirrorGroup);

      const hemiLight = new THREE.HemisphereLight(0xfff8ee, 0x181e38, 1.05);
      scene.add(hemiLight);
      const keyLight = new THREE.DirectionalLight(0xfff4de, 1.38);
      keyLight.position.set(5.8, 10.2, 7.8);
      scene.add(keyLight);

      // Studio Rim & Inner Tree Warmth Point Lights for Rich Jewel Speculars
      const rimLightLeft = new THREE.PointLight(0x6ee7b7, 1.15, 22);
      rimLightLeft.position.set(-6.5, 5.2, -4.5);
      scene.add(rimLightLeft);

      const rimLightRight = new THREE.PointLight(0xf46d85, 1.05, 22);
      rimLightRight.position.set(6.2, 4.4, -3.8);
      scene.add(rimLightRight);

      const coreTreeLight = new THREE.PointLight(0xffdf7d, 1.45, 11);
      coreTreeLight.position.set(0, 3.4, 0);
      treeGroup.add(coreTreeLight);

      function makeGlowTexture(innerRgba, midRgba) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
        grad.addColorStop(0, innerRgba);
        grad.addColorStop(0.36, midRgba);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
      }

      const warmGlowTex = makeGlowTexture('rgba(255,252,232,1)', 'rgba(255,223,125,0.46)');
      const jadeGlowTex = makeGlowTexture('rgba(235,255,245,1)', 'rgba(110,231,183,0.42)');
      const roseGlowTex = makeGlowTexture('rgba(255,240,246,1)', 'rgba(244,109,133,0.42)');

      const initPal = HAUTE_PALETTES[0];

      const skyUniforms = {
        uTime: { value: 0 },
        uTopColor: { value: new THREE.Color(initPal.skyTop) },
        uMidColor: { value: new THREE.Color(initPal.skyMid) },
        uAuroraA: { value: new THREE.Color(initPal.auroraA) },
        uAuroraB: { value: new THREE.Color(initPal.auroraB) },
        uAuroraC: { value: new THREE.Color(initPal.auroraC) },
        uBoost: { value: 0 }
      };

      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(62, 48, 32),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          uniforms: skyUniforms,
          vertexShader: `
            varying vec3 vWorldPos;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldPos = wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform vec3 uTopColor;
            uniform vec3 uMidColor;
            uniform vec3 uAuroraA;
            uniform vec3 uAuroraB;
            uniform vec3 uAuroraC;
            uniform float uBoost;
            varying vec3 vWorldPos;
            void main() {
              vec3 dir = normalize(vWorldPos);
              float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
              vec3 col = mix(uMidColor, uTopColor, smoothstep(0.42, 0.95, h));

              // Multi-curtain Silk Aurora Borealis
              float w1 = sin(dir.x * 3.8 + uTime * 0.28 + sin(dir.z * 2.9 + uTime * 0.14)) * 0.5 + 0.5;
              float w2 = sin(dir.x * 6.9 - uTime * 0.21 + dir.z * 3.7) * 0.5 + 0.5;
              float w3 = cos(dir.z * 5.2 + uTime * 0.19 - dir.x * 2.4) * 0.5 + 0.5;

              float band1 = smoothstep(0.03, 0.32, dir.y) * (1.0 - smoothstep(0.38, 0.80, dir.y));
              float band2 = smoothstep(0.14, 0.48, dir.y) * (1.0 - smoothstep(0.52, 0.90, dir.y));

              float curtain1 = pow(w1 * w2, 1.55) * band1 * (0.44 + uBoost * 0.58);
              float curtain2 = pow(w2 * w3, 1.85) * band2 * (0.30 + uBoost * 0.45);

              vec3 aurCol1 = mix(uAuroraA, uAuroraB, w2);
              vec3 aurCol2 = mix(uAuroraB, uAuroraC, w3);
              col += aurCol1 * curtain1 + aurCol2 * curtain2;

              // Subtle horizon atmospheric bloom
              float horizonGlow = exp(-pow(abs(dir.y - 0.04) * 6.5, 2.0)) * 0.14;
              col += mix(uAuroraA, uAuroraC, 0.5) * horizonGlow;

              gl_FragColor = vec4(col, 1.0);
            }
          `
        })
      );
      scene.add(skyDome);

      // Obsidian Frozen Mirror Lake with Dual-Chromatic Caustics & 5 Expanding Ripples
      const MAX_RIPPLES = 5;
      const rippleCenters = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector2(0, 0));
      const rippleTimes = new Float32Array([-99, -99, -99, -99, -99]);
      let rippleWriteIdx = 0;

      const iceUniforms = {
        uTime: { value: 0 },
        uRippleCenters: { value: rippleCenters },
        uRippleTimes: { value: rippleTimes },
        uLakeGlowA: { value: new THREE.Color(initPal.lakeGlow) },
        uLakeGlowB: { value: new THREE.Color(initPal.lakeSecondary) }
      };

      const iceMirror = new THREE.Mesh(
        new THREE.CircleGeometry(28, 84),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: iceUniforms,
          vertexShader: `
            varying vec2 vWorldXZ;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldXZ = wp.xz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform vec2 uRippleCenters[5];
            uniform float uRippleTimes[5];
            uniform vec3 uLakeGlowA;
            uniform vec3 uLakeGlowB;
            varying vec2 vWorldXZ;
            void main() {
              float r = length(vWorldXZ);
              float edgeFade = 1.0 - smoothstep(10.5, 26.5, r);
              vec3 baseCol = vec3(0.035, 0.048, 0.095);

              float angle = atan(vWorldXZ.y, vWorldXZ.x);
              float caustic = sin(angle * 8.0 + uTime * 0.45) * sin(r * 2.2 - uTime * 0.6) * 0.5 + 0.5;
              float centerPool = exp(-r * r * 0.065) * 0.28;
              float outerPool = exp(-r * r * 0.018) * 0.11 * caustic;

              vec3 ringSum = vec3(0.0);
              for (int i = 0; i < 5; i++) {
                float age = uTime - uRippleTimes[i];
                if (age > 0.0 && age < 4.6) {
                  float d = length(vWorldXZ - uRippleCenters[i]);
                  float radius = age * 2.55;
                  float band = exp(-pow((d - radius) * 3.5, 2.0)) * (1.0 - age / 4.6);
                  ringSum += mix(uLakeGlowA, uLakeGlowB, clamp(age * 0.3, 0.0, 1.0)) * band * 0.62;
                }
              }

              vec3 col = baseCol + uLakeGlowA * centerPool + uLakeGlowB * outerPool + ringSum;
              float alpha = (0.76 + length(ringSum) * 0.35) * edgeFade;
              gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.93));
            }
          `
        })
      );
      iceMirror.rotation.x = -Math.PI * 0.5;
      scene.add(iceMirror);

      function triggerIceRipple(x, z) {
        rippleCenters[rippleWriteIdx].set(x, z);
        rippleTimes[rippleWriteIdx] = iceUniforms.uTime.value;
        rippleWriteIdx = (rippleWriteIdx + 1) % MAX_RIPPLES;
      }

      function getSpiralPoint(hNorm, phaseOffset = 0) {
        const y = TREE_BASE_Y + hNorm * TREE_HEIGHT;
        const r = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88);
        const theta = hNorm * SPIRAL_TURNS * Math.PI * 2 + phaseOffset;
        return new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
      }

      // Sculpted Museum Pedestal & Subsurface Luminous Core Trunk
      const pedestalGroup = new THREE.Group();
      treeGroup.add(pedestalGroup);

      const plinthMat = new THREE.MeshStandardMaterial({
        color: 0x121521,
        metalness: 0.72,
        roughness: 0.24
      });
      const brassTrimMat = new THREE.MeshStandardMaterial({
        color: 0xffdf7d,
        emissive: 0xd99b26,
        emissiveIntensity: 0.28,
        metalness: 0.88,
        roughness: 0.18
      });

      const baseDiscOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.78, 0.08, 64), plinthMat);
      baseDiscOuter.position.y = 0.04;
      pedestalGroup.add(baseDiscOuter);

      const baseDiscInner = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.26, 0.11, 64), plinthMat);
      baseDiscInner.position.y = 0.11;
      pedestalGroup.add(baseDiscInner);

      const trimRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.016, 12, 72), brassTrimMat);
      trimRing1.rotation.x = Math.PI * 0.5;
      trimRing1.position.y = 0.082;
      pedestalGroup.add(trimRing1);

      const trimRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.018, 12, 64), brassTrimMat);
      trimRing2.rotation.x = Math.PI * 0.5;
      trimRing2.position.y = 0.168;
      pedestalGroup.add(trimRing2);

      const trunkMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.26, TREE_HEIGHT * 0.88, 16),
        new THREE.MeshStandardMaterial({
          color: 0x3b281c,
          emissive: 0x5c3818,
          emissiveIntensity: 0.25,
          roughness: 0.65,
          metalness: 0.25
        })
      );
      trunkMesh.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.44;
      pedestalGroup.add(trunkMesh);

      // Warm Subsurface Heart-Glow Sprites along the Spine of the Tree
      const coreGlowSprites = [];
      for (let k = 0; k < 7; k++) {
        const hk = 0.08 + (k / 6) * 0.78;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: k % 2 === 0 ? warmGlowTex : roseGlowTex,
          color: new THREE.Color(initPal.foliage[k % 2 === 0 ? 3 : 4]),
          transparent: true,
          opacity: 0.26 * (1.0 - hk * 0.42),
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        const radScale = lerp(3.4, 1.15, hk);
        sp.position.set(0, TREE_BASE_Y + hk * TREE_HEIGHT, 0);
        sp.scale.set(radScale, radScale * 0.85, 1);
        treeGroup.add(sp);
        coreGlowSprites.push(sp);
      }

      // 26,500 Volumetric Sculpted Pine Boughs & Prismatic Starburst Bokeh
      const FOLIAGE_COUNT = 26500;
      const foliageUniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uHeart: { value: 0 },
        uScatter: { value: 0 },
        uNebula: { value: 0 },
        uVortex: { value: 0 },
        uShimmer: { value: 0.86 },
        uPal0: { value: new THREE.Color(initPal.foliage[0]) },
        uPal1: { value: new THREE.Color(initPal.foliage[1]) },
        uPal2: { value: new THREE.Color(initPal.foliage[2]) },
        uPal3: { value: new THREE.Color(initPal.foliage[3]) },
        uPal4: { value: new THREE.Color(initPal.foliage[4]) },
        uPal5: { value: new THREE.Color(initPal.foliage[5]) }
      };

      function buildFoliageSystem(isReflection = false) {
        const geo = new THREE.BufferGeometry();
        const treePos = new Float32Array(FOLIAGE_COUNT * 3);
        const heartPos = new Float32Array(FOLIAGE_COUNT * 3);
        const scatterPos = new Float32Array(FOLIAGE_COUNT * 3);
        const nebulaPos = new Float32Array(FOLIAGE_COUNT * 3);
        const vortexPos = new Float32Array(FOLIAGE_COUNT * 3);
        const roles = new Float32Array(FOLIAGE_COUNT);
        const tints = new Float32Array(FOLIAGE_COUNT);
        const sizes = new Float32Array(FOLIAGE_COUNT);
        const seeds = new Float32Array(FOLIAGE_COUNT);

        const TIERS = 12;

        for (let i = 0; i < FOLIAGE_COUNT; i++) {
          const i3 = i * 3;
          // Stratified vertical distribution with sculpted conical pine whorls
          const rawH = Math.pow(Math.random(), 0.80);
          const tierFloat = rawH * TIERS;
          const tierIdx = Math.floor(tierFloat);
          const tierFrac = tierFloat - tierIdx;

          const h = clamp((tierIdx + Math.pow(tierFrac, 0.72)) / TIERS, 0.005, 0.995);
          const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - h, 0.86);

          // Azimuthal pine bough lobes (more boughs near bottom, fewer near crown)
          const numLobes = Math.max(5, Math.round(13 - h * 7));
          const ang = Math.random() * Math.PI * 2;
          const tierPhase = tierIdx * 1.15;
          const lobeWave = 0.80 + 0.24 * Math.cos(ang * numLobes + tierPhase);
          const tierSkirt = 1.08 - 0.30 * tierFrac;

          // Bias needles toward rich outer bough volume while keeping warm inner density
          const radialRatio = Math.pow(Math.random(), 0.44);
          const isAuraDust = i % 19 === 0;
          const rDist = coneR * lobeWave * tierSkirt * (isAuraDust ? (1.02 + Math.random() * 0.16) : radialRatio);

          // Natural gravity droop at bough tips + slight upward curl at very tip
          const droop = -Math.pow(radialRatio, 1.85) * 0.22 * (1.0 - h * 0.55) + Math.pow(radialRatio, 4.0) * 0.06;
          const yPos = Math.max(0.14, TREE_BASE_Y + h * TREE_HEIGHT + droop);

          treePos[i3]     = Math.cos(ang) * rDist;
          treePos[i3 + 1] = yPos;
          treePos[i3 + 2] = Math.sin(ang) * rDist;

          const ht = Math.random() * Math.PI * 2;
          const hr = 0.72 + Math.random() * 0.34;
          const hx = 16 * Math.pow(Math.sin(ht), 3) * 0.19 * hr;
          const hy = (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.19 * hr;
          heartPos[i3]     = hx;
          heartPos[i3 + 1] = 3.9 + hy;
          heartPos[i3 + 2] = (Math.random() - 0.5) * 1.35;

          const sa = Math.random() * Math.PI * 2;
          const sr = 0.8 + Math.sqrt(Math.random()) * 7.8;
          scatterPos[i3]     = Math.cos(sa) * sr;
          scatterPos[i3 + 1] = 0.06 + Math.random() * 0.22;
          scatterPos[i3 + 2] = Math.sin(sa) * sr;

          const na = i * 2.39996;
          const ny = 1 - 2 * ((i + 0.5) / FOLIAGE_COUNT);
          const nrh = Math.sqrt(Math.max(0.02, 1 - ny * ny));
          const nr = 3.2 + Math.random() * 5.2;
          nebulaPos[i3]     = Math.cos(na) * nrh * nr;
          nebulaPos[i3 + 1] = 3.8 + ny * nr * 0.65;
          nebulaPos[i3 + 2] = Math.sin(na) * nrh * nr;

          const va = Math.random() * Math.PI * 2;
          const vr = (i % 2 === 0 ? 3.4 : 5.1) + (Math.random() - 0.5) * 0.65;
          const vx = Math.cos(va) * vr;
          const vz = Math.sin(va) * vr;
          vortexPos[i3]     = vx;
          vortexPos[i3 + 1] = 3.75 + vz * 0.34 + (Math.random() - 0.5) * 0.22;
          vortexPos[i3 + 2] = vz * 0.94;

          // Assign rich multi-layered color role (0..5) based on radial depth & artistic distribution
          const roll = Math.random();
          let role = 1.0;
          if (isAuraDust) {
            role = roll < 0.45 ? 5.0 : (roll < 0.78 ? 3.0 : 4.0); // Starburst diamond glints!
          } else if (radialRatio < 0.44) {
            role = roll < 0.72 ? 0.0 : 3.0; // Deep inner bough shadow + warm core gold
          } else if (radialRatio < 0.82) {
            if (roll < 0.54) role = 1.0;      // Primary emerald/couture mid-tone
            else if (roll < 0.76) role = 0.0; // Rich foliage depth
            else if (roll < 0.90) role = 3.0; // Champagne fairy light
            else role = 4.0;                  // Haute jewel berry/rose/orchid accent
          } else {
            if (roll < 0.44) role = 2.0;      // Frosted celadon/glacier outer needle tip
            else if (roll < 0.68) role = 1.0;
            else if (roll < 0.84) role = 5.0; // Snow-kissed pearl rime tip
            else if (roll < 0.93) role = 3.0;
            else role = 4.0;
          }

          roles[i] = role;
          tints[i] = (Math.random() - 0.5) * 0.22;
          sizes[i] = isAuraDust
            ? (18 + Math.random() * 17)
            : (role >= 3.0 ? (11.5 + Math.random() * 12.5) : (7.0 + Math.random() * 6.8));
          seeds[i] = Math.random() * 100;
        }

        geo.setAttribute('position', new THREE.BufferAttribute(treePos, 3));
        geo.setAttribute('aHeart', new THREE.BufferAttribute(heartPos, 3));
        geo.setAttribute('aScatter', new THREE.BufferAttribute(scatterPos, 3));
        geo.setAttribute('aNebula', new THREE.BufferAttribute(nebulaPos, 3));
        geo.setAttribute('aVortex', new THREE.BufferAttribute(vortexPos, 3));
        geo.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));
        geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

        const mat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: foliageUniforms,
          vertexShader: `
            uniform float uTime;
            uniform float uPixelRatio;
            uniform float uHeart;
            uniform float uScatter;
            uniform float uNebula;
            uniform float uVortex;
            uniform float uShimmer;
            uniform vec3 uPal0;
            uniform vec3 uPal1;
            uniform vec3 uPal2;
            uniform vec3 uPal3;
            uniform vec3 uPal4;
            uniform vec3 uPal5;
            attribute vec3 aHeart;
            attribute vec3 aScatter;
            attribute vec3 aNebula;
            attribute vec3 aVortex;
            attribute float aRole;
            attribute float aTint;
            attribute float aSize;
            attribute float aSeed;
            varying vec3 vCol;
            varying float vTwinkle;
            varying float vStarMask;

            vec3 getPaletteColor(float r) {
              if (r < 0.5) return uPal0;
              if (r < 1.5) return uPal1;
              if (r < 2.5) return uPal2;
              if (r < 3.5) return uPal3;
              if (r < 4.5) return uPal4;
              return uPal5;
            }

            void main() {
              vec3 p = position;
              p = mix(p, aHeart, uHeart);
              p = mix(p, aScatter, uScatter);
              p = mix(p, aNebula, uNebula);
              p = mix(p, aVortex, uVortex);
              if (uHeart > 0.05) {
                float beat = 1.0 + sin(uTime * 7.1) * 0.045 * uHeart;
                p.xy = (p.xy - vec2(0.0, 3.9)) * beat + vec2(0.0, 3.9);
              }

              // Gentle organic pine-bough breathing + spiral shimmer wave
              float spiralWave = sin(p.y * 2.2 - uTime * 2.1 + atan(p.x, p.z) * 2.0) * 0.5 + 0.5;
              p.x += sin(uTime * 1.15 + aSeed) * 0.024;
              p.y += cos(uTime * 1.35 + aSeed * 1.3) * 0.020;
              p.z += cos(uTime * 1.05 + aSeed * 0.8) * 0.024;

              vec4 mv = modelViewMatrix * vec4(p, 1.0);
              gl_Position = projectionMatrix * mv;

              vec3 baseC = getPaletteColor(aRole);
              // Subtle micro-chromatic shift per needle for painterly richness
              baseC += vec3(aTint * 0.16, aTint * 0.10, -aTint * 0.12);
              baseC = mix(baseC, uPal5, spiralWave * 0.16 * uShimmer);

              float twSpeed = aRole > 2.5 ? 3.8 : 2.2;
              float tw = 0.58 + 0.42 * sin(uTime * twSpeed + aSeed * 3.7);
              vTwinkle = tw * ${isReflection ? '0.24' : '0.86'} * (0.78 + 0.34 * uShimmer);
              vCol = max(baseC, vec3(0.0));
              vStarMask = (aRole > 4.5 || (aRole > 2.5 && mod(aSeed, 4.0) < 1.0)) ? 1.0 : 0.0;

              float pulseSize = 0.82 + 0.32 * tw + spiralWave * 0.12 * uShimmer;
              gl_PointSize = aSize * uPixelRatio * (1.0 / max(1.2, -mv.z)) * pulseSize;
            }
          `,
          fragmentShader: `
            varying vec3 vCol;
            varying float vTwinkle;
            varying float vStarMask;
            void main() {
              vec2 uv = gl_PointCoord - 0.5;
              float d = length(uv) * 2.0;
              if (d > 1.0) discard;

              float core = exp(-d * d * 4.2);
              // Soft optical bokeh rim + 4-point diamond starlight cross for jewel/frost particles
              float bokehRim = smoothstep(0.55, 0.82, d) * (1.0 - smoothstep(0.82, 1.0, d)) * 0.22;
              float crossX = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 4.5);
              float crossY = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 4.5);
              float starShape = (crossX + crossY) * 0.68 * vStarMask;

              float intensity = core + bokehRim + starShape;
              vec3 finalCol = vCol * (1.05 + core * 0.45 + starShape * 0.55);
              gl_FragColor = vec4(finalCol, clamp(intensity * vTwinkle, 0.0, 1.0));
            }
          `
        });

        return new THREE.Points(geo, mat);
      }

      treeGroup.add(buildFoliageSystem(false));
      mirrorGroup.add(buildFoliageSystem(true));

      // 156 Sculpted 3D Haute-Couture Jewel, Murano Glass & Pearl Ornaments
      const JEWEL_COUNT = 156;
      const coutureJewels = [];
      const jewelSphereGeo = new THREE.SphereGeometry(0.088, 20, 20);
      const jewelDiamondGeo = new THREE.OctahedronGeometry(0.095, 0);
      jewelDiamondGeo.scale(0.82, 1.32, 0.82);
      const jewelCapGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.024, 10);

      const jewelMaterials = initPal.jewels.map((hex, idx) => new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(hex),
        emissiveIntensity: idx === 1 || idx === 5 ? 0.34 : 0.22,
        metalness: idx % 2 === 1 ? 0.72 : 0.18,
        roughness: idx % 2 === 1 ? 0.16 : 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06
      }));

      for (let i = 0; i < JEWEL_COUNT; i++) {
        const hNorm = clamp(0.05 + ((i * 0.6180339887) % 0.88), 0.05, 0.92);
        const theta = i * 2.3999632 + 0.62;
        const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.86);
        const r = coneR * (0.86 + (i % 3) * 0.06);
        const y = TREE_BASE_Y + hNorm * TREE_HEIGHT + 0.08;

        const treeSlot = new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);

        const ht = (i / JEWEL_COUNT) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(ht), 3) * 0.185;
        const hy = (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.185;
        const heartSlot = new THREE.Vector3(hx, 3.95 + hy, Math.cos(i * 1.7) * 0.45);

        const sa = i * 2.39996 + 1.1;
        const sr = 1.1 + ((i * 17) % 23) / 22 * 5.6;
        const scatterSlot = new THREE.Vector3(Math.cos(sa) * sr, 0.16, Math.sin(sa) * sr);

        const yn = 1 - 2 * ((i + 0.5) / JEWEL_COUNT);
        const rh = Math.sqrt(Math.max(0.04, 1 - yn * yn));
        const nr = 3.1 + (i % 4) * 0.65;
        const nebulaSlot = new THREE.Vector3(Math.cos(sa) * rh * nr, 3.85 + yn * nr * 0.6, Math.sin(sa) * rh * nr);

        const va = (i / JEWEL_COUNT) * Math.PI * 2;
        const vr = i % 2 === 0 ? 3.65 : 5.15;
        const vortexSlot = new THREE.Vector3(Math.cos(va) * vr, 3.85 + Math.sin(va) * vr * 0.34, Math.sin(va) * vr * 0.94);

        const holder = new THREE.Group();
        holder.position.copy(treeSlot);
        const isDiamond = i % 4 === 0;
        const matIdx = i % jewelMaterials.length;
        const bodyMesh = new THREE.Mesh(isDiamond ? jewelDiamondGeo : jewelSphereGeo, jewelMaterials[matIdx]);
        const scaleVal = lerp(1.22, 0.68, hNorm) * (0.88 + (i % 3) * 0.12);
        holder.scale.setScalar(scaleVal);
        holder.add(bodyMesh);

        const capMesh = new THREE.Mesh(jewelCapGeo, brassTrimMat);
        capMesh.position.y = isDiamond ? 0.115 : 0.088;
        holder.add(capMesh);

        treeGroup.add(holder);
        coutureJewels.push({
          holder,
          isDiamond,
          treeSlot,
          heartSlot,
          scatterSlot,
          nebulaSlot,
          vortexSlot,
          curPos: treeSlot.clone(),
          phase: Math.random() * Math.PI * 2
        });
      }

      // Triple Interwoven Flowing Light-Wave Silk Ribbons + 320 Helical Fairy Pearls
      const ribbonUniformsList = [];
      function createGarlandRibbon(phaseOffset, colorHex, radiusMul = 1.02, tubeRad = 0.022) {
        const pts = [];
        for (let i = 0; i <= 240; i++) {
          const h = (i / 240) * 0.95;
          const pt = getSpiralPoint(h, phaseOffset);
          pt.x *= radiusMul;
          pt.z *= radiusMul;
          pts.push(pt);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 240, tubeRad, 8, false);
        const uniforms = {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(colorHex) },
          uAccent: { value: new THREE.Color(0xffffff) },
          uOpacity: { value: 0.56 }
        };
        ribbonUniformsList.push(uniforms);
        const mat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms,
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform vec3 uColor;
            uniform vec3 uAccent;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              float flow1 = pow(sin(vUv.x * 22.0 - uTime * 3.4) * 0.5 + 0.5, 3.0);
              float flow2 = pow(sin(vUv.x * 9.0 + uTime * 1.8) * 0.5 + 0.5, 2.0);
              float coreProfile = sin(vUv.y * 3.14159265);
              vec3 col = mix(uColor, uAccent, flow1 * 0.65 + flow2 * 0.2);
              float alpha = uOpacity * (0.42 + flow1 * 0.58) * (0.55 + 0.45 * coreProfile);
              gl_FragColor = vec4(col * 1.18, alpha);
            }
          `
        });
        return new THREE.Mesh(geo, mat);
      }
      const ribbonA = createGarlandRibbon(0, initPal.ribbons[0], 1.025, 0.022);
      const ribbonB = createGarlandRibbon((Math.PI * 2) / 3, initPal.ribbons[1], 1.015, 0.018);
      const ribbonC = createGarlandRibbon((Math.PI * 4) / 3, initPal.ribbons[2], 1.005, 0.016);
      treeGroup.add(ribbonA, ribbonB, ribbonC);

      // 320 Helical Micro Fairy-Light Pearls along the Ribbons
      const FAIRY_PEARL_COUNT = 320;
      const fairyPearlGeo = new THREE.BufferGeometry();
      const fairyPearlPos = new Float32Array(FAIRY_PEARL_COUNT * 3);
      for (let i = 0; i < FAIRY_PEARL_COUNT; i++) {
        const strand = i % 3;
        const h = ((i / FAIRY_PEARL_COUNT) * 0.94);
        const pt = getSpiralPoint(h, (strand * Math.PI * 2) / 3);
        fairyPearlPos[i * 3]     = pt.x * 1.03;
        fairyPearlPos[i * 3 + 1] = pt.y;
        fairyPearlPos[i * 3 + 2] = pt.z * 1.03;
      }
      fairyPearlGeo.setAttribute('position', new THREE.BufferAttribute(fairyPearlPos, 3));
      const fairyPearlMat = new THREE.PointsMaterial({
        size: 0.20,
        map: warmGlowTex,
        color: new THREE.Color(initPal.ribbons[0]),
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const fairyPearlPoints = new THREE.Points(fairyPearlGeo, fairyPearlMat);
      treeGroup.add(fairyPearlPoints);

      // Kinetic Astrolabe Bethlehem Star Finial
      const starGroup = new THREE.Group();
      const STAR_HOME_Y = TREE_BASE_Y + TREE_HEIGHT + 0.38;
      starGroup.position.set(0, STAR_HOME_Y, 0);
      treeGroup.add(starGroup);

      const starCoreMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(initPal.starCore),
        emissive: new THREE.Color(initPal.starEmissive),
        emissiveIntensity: 0.95,
        roughness: 0.12,
        metalness: 0.58
      });

      const starOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starCoreMat);
      starOcta.scale.set(0.92, 1.42, 0.52);
      starGroup.add(starOcta);

      const starCrossH = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), starCoreMat);
      starCrossH.scale.set(1.38, 0.72, 0.46);
      starGroup.add(starCrossH);

      const starCrossDiag = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), starCoreMat);
      starCrossDiag.rotation.z = Math.PI * 0.25;
      starCrossDiag.scale.set(0.95, 0.95, 0.42);
      starGroup.add(starCrossDiag);

      // Dual Counter-Rotating Brushed Gold Astrolabe Halo Rings
      const starRingOuter = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.011, 12, 64),
        brassTrimMat
      );
      starGroup.add(starRingOuter);

      const starRingInner = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.009, 12, 56),
        brassTrimMat
      );
      starRingInner.rotation.x = Math.PI * 0.32;
      starGroup.add(starRingInner);

      const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: new THREE.Color(initPal.starEmissive),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      starHalo.scale.set(2.55, 2.55, 1);
      starGroup.add(starHalo);

      const starFlareStreak = new THREE.Sprite(new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      starFlareStreak.scale.set(3.8, 0.32, 1);
      starGroup.add(starFlareStreak);

      const starHitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      starGroup.add(starHitMesh);

      const snowGlobeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(5.45, 44, 32),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.06,
          metalness: 0.08,
          transparent: true,
          opacity: 0.0,
          depthWrite: false
        })
      );
      snowGlobeMesh.position.set(0, 3.85, 0);
      snowGlobeMesh.visible = false;
      worldPivot.add(snowGlobeMesh);

      // =========================================================================
      // 6. Custom 1:1 Photorealistic 360° Turntable + GPU Rheological Tomato Character Shader!
      //    - Uses the exact 9 turntable frames from Webpage 1 (0° Back -> 180° Front)
      //    - Dynamically selects & interpolates viewing angle per ornament around 360°
      //    - Applies Webpage 1's volume-preserving belly squish + pendular foot sway!
      // =========================================================================
      const mochiQuadGeo = new THREE.PlaneGeometry(0.76, 0.78, 10, 18);
      // Shift geometry so y=0 is near the top crown (crownV = 41/920) where the gold silk clasp hooks!
      mochiQuadGeo.translate(0, -0.36, 0);

      const goldThreadMat = new THREE.MeshStandardMaterial({ color: 0xf8ce46, metalness: 0.78, roughness: 0.22 });
      const claspRingGeo = new THREE.TorusGeometry(0.026, 0.006, 8, 14);
      const threadGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6);
      const hitSphereGeo = new THREE.SphereGeometry(0.36, 8, 8);
      const hitHiddenMat = new THREE.MeshBasicMaterial({ visible: false });

      function createMochiShaderMaterial() {
        return new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: true,
          alphaTest: 0.06,
          uniforms: {
            uAtlas: { value: mochiAtlasTex },
            uAngleIdx: { value: 8.0 }, // 0.0 (Back) .. 8.0 (Front)
            uFlipX: { value: 0.0 },
            uSquish: { value: 0.0 },
            uSwayPhase: { value: 0.0 },
            uWiggleAmp: { value: 0.02 },
            uCrownPinch: { value: 0.0 },
            uClipTopV: { value: 0.0 }
          },
          vertexShader: `
            uniform float uSquish;
            uniform float uSwayPhase;
            uniform float uWiggleAmp;
            uniform float uCrownPinch;
            varying vec2 vUv;
            void main() {
              vUv = uv;
              // v = 0 at crown top, v = 1 at feet bottom
              float v = 1.0 - uv.y;
              vec3 p = position;

              // Volume-preserving equatorial Mochi belly squish & stretch (Webpage 1 exact bell curve!)
              float bell = 0.45 + 0.75 * sin(v * 3.14159265);
              float stretchY = clamp(1.0 + uSquish * 0.34 * bell, 0.64, 1.42);
              float scaleX = 1.0 / sqrt(stretchY);

              // Extrusion crown pull & neck pinch when emerging from soft-serve nozzle
              if (uCrownPinch > 0.001 && v < 0.24) {
                float cf = pow(1.0 - v / 0.24, 1.6);
                stretchY += uCrownPinch * 0.38 * cf;
                scaleX *= (1.0 - uCrownPinch * 0.26 * cf);
              }

              p.y *= stretchY;
              p.x *= scaleX;

              // Pendular lower-body & foot flutter sway
              float pend = pow(clamp((v - 0.12) / 0.88, 0.0, 1.0), 1.45);
              p.x += sin(uSwayPhase - v * 2.2) * uWiggleAmp * pend;

              // Subtle convex 3D cushion relief along Z so shading/depth feels sculptural
              p.z += sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265) * 0.065;

              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `,
          fragmentShader: `
            uniform sampler2D uAtlas;
            uniform float uAngleIdx;
            uniform float uFlipX;
            uniform float uClipTopV;
            varying vec2 vUv;

            vec4 sampleCell(float idx, float flip) {
              float c = mod(idx, 3.0);
              float r = floor(idx / 3.0);
              vec2 local = vec2(vUv.x, 1.0 - vUv.y);
              // Keep frame 8 (180° Front) and frame 0 (0° Back) unflipped so crossed-arm overlap never jumps!
              if (flip > 0.5 && idx > 0.5 && idx < 7.5) {
                local.x = 1.0 - local.x;
              }
              local = clamp(local, vec2(0.004), vec2(0.996));
              return texture2D(uAtlas, (vec2(c, r) + local) / 3.0);
            }

            void main() {
              float v = 1.0 - vUv.y;
              if (v < uClipTopV) discard;

              float idx0 = clamp(floor(uAngleIdx), 0.0, 8.0);
              float idx1 = clamp(idx0 + 1.0, 0.0, 8.0);
              float frac = smoothstep(0.0, 1.0, uAngleIdx - idx0);

              vec4 colA = sampleCell(idx0, uFlipX);
              vec4 colB = sampleCell(idx1, uFlipX);
              vec4 texel = mix(colA, colB, frac);

              if (texel.a < 0.06) discard;
              gl_FragColor = texel;
            }
          `
        });
      }

      function createTomatoOrnamentRig() {
        const root = new THREE.Group();

        const clasp = new THREE.Mesh(claspRingGeo, goldThreadMat);
        clasp.position.y = 0.05;
        root.add(clasp);

        const thread = new THREE.Mesh(threadGeo, goldThreadMat);
        thread.position.y = -0.01;
        root.add(thread);

        const billboard = new THREE.Group();
        root.add(billboard);

        const shaderMat = createMochiShaderMaterial();
        const mesh = new THREE.Mesh(mochiQuadGeo, shaderMat);
        billboard.add(mesh);

        const aura = new THREE.Sprite(new THREE.SpriteMaterial({
          map: warmGlowTex,
          color: 0xf8ce46,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        aura.position.set(0, -0.38, -0.04);
        aura.scale.set(0.86, 0.86, 1);
        billboard.add(aura);

        const hitMesh = new THREE.Mesh(hitSphereGeo, hitHiddenMat);
        hitMesh.position.y = -0.36;
        billboard.add(hitMesh);

        return { root, billboard, mesh, shaderMat, clasp, thread, aura, hitMesh };
      }

      // =========================================================================
      // 7. Populate the Tree with 64 Starter 1:1 Tomato Characters + Overhead sp-hood Nozzle!
      // =========================================================================
      const mochiItems = [];
      const mochiHitMeshes = [];

      const MOCHI_TIERS = [
        { hNorm: 0.080, count: 15, scale: 1.24 },
        { hNorm: 0.205, count: 13, scale: 1.18 },
        { hNorm: 0.335, count: 11, scale: 1.12 },
        { hNorm: 0.465, count: 9,  scale: 1.06 },
        { hNorm: 0.595, count: 7,  scale: 1.00 },
        { hNorm: 0.720, count: 5,  scale: 0.94 },
        { hNorm: 0.835, count: 4,  scale: 0.88 }
      ];

      function computeModeSlots(idx, totalEst, hangSlot) {
        const t = ((idx % totalEst) / totalEst) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) * 0.195;
        const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.195;
        const heartSlot = new THREE.Vector3(hx, 4.15 + hy, Math.sin(idx * 1.9) * 0.55);

        const sa = idx * 2.39996 + 0.4;
        const sr = 1.45 + ((idx * 13) % 19) / 18 * 4.95;
        const scatterSlot = new THREE.Vector3(Math.cos(sa) * sr, 0.76, Math.sin(sa) * sr);

        const ga = idx * 2.39996;
        const yn = 1 - 2 * (((idx % totalEst) + 0.5) / totalEst);
        const rh = Math.sqrt(Math.max(0.06, 1 - yn * yn));
        const nr = 2.9 + (idx % 5) * 0.58;
        const nebulaSlot = new THREE.Vector3(Math.cos(ga) * rh * nr, 3.85 + yn * nr * 0.62, Math.sin(ga) * rh * nr);

        const va = ((idx % totalEst) / totalEst) * Math.PI * 2;
        const vr = idx % 2 === 0 ? 3.45 : 4.95;
        const vx = Math.cos(va) * vr;
        const vz = Math.sin(va) * vr;
        const vortexSlot = new THREE.Vector3(vx, 3.95 + vz * 0.34, vz * 0.94);

        const col = idx % 6;
        const row = Math.floor(idx / 6);
        const colAng = (col / 6) * Math.PI * 2 + 0.28;
        const stackSlot = new THREE.Vector3(Math.sin(colAng) * 3.15, 0.78 + row * 0.52, Math.cos(colAng) * 3.15);

        let gatherSlot = hangSlot.clone();
        if (idx < 12) {
          const pAng = (idx / 12) * Math.PI * 2;
          gatherSlot = new THREE.Vector3(Math.sin(pAng) * 4.35, 0.88, Math.cos(pAng) * 4.35);
        }

        return { heartSlot, scatterSlot, nebulaSlot, vortexSlot, stackSlot, gatherSlot };
      }

      function spawnMochiOrnament({ hNorm, theta, baseScale, fromNozzle = false }) {
        const idx = mochiItems.length;
        const yTree = TREE_BASE_Y + hNorm * TREE_HEIGHT + 0.32;
        const coneRadius = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88) * 0.98 + 0.16;
        const hangJitterY = Math.sin(idx * 2.41) * 0.045;

        const hangSlot = new THREE.Vector3(
          Math.sin(theta) * coneRadius,
          yTree + hangJitterY,
          Math.cos(theta) * coneRadius
        );
        const neatSlot = new THREE.Vector3(
          Math.sin(theta) * (coneRadius + 0.04),
          yTree,
          Math.cos(theta) * (coneRadius + 0.04)
        );

        const rig = createTomatoOrnamentRig();
        const anchor = new THREE.Group();
        const startPos = fromNozzle ? new THREE.Vector3(0, STAR_HOME_Y + 1.02, 0.25) : hangSlot.clone();
        anchor.position.copy(startPos);
        treeGroup.add(anchor);
        anchor.add(rig.root);

        let mirrorSprite = null;
        if (hNorm < 0.42) {
          mirrorSprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: warmGlowTex,
            color: 0xf8ce46,
            transparent: true,
            opacity: 0.24,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }));
          mirrorSprite.position.copy(hangSlot);
          mirrorSprite.scale.set(0.85, 0.85, 1);
          mirrorGroup.add(mirrorSprite);
        }

        const slots = computeModeSlots(idx, 76, hangSlot);

        const item = {
          index: idx,
          hNorm,
          theta,
          baseScale,
          anchor,
          rig,
          mirrorSprite,
          hangSlot,
          neatSlot,
          ...slots,
          curPos: startPos.clone(),
          curScale: fromNozzle ? 0.35 : baseScale,
          squish: fromNozzle ? 0.55 : (Math.random() - 0.5) * 0.06,
          squishVel: fromNozzle ? -4.2 : 0,
          angZ: 0,
          velZ: fromNozzle ? (Math.random() - 0.5) * 3.8 : 0,
          hopOffset: 0,
          hopVel: fromNozzle ? 2.4 : 0,
          spinAngle: fromNozzle ? Math.PI : 0, // Extrudes facing back (0°), spins 180° to front on landing!
          spinTarget: 0,
          wavePhase: Math.random() * Math.PI * 2,
          flightT: fromNozzle ? 0.0 : 1.0,
          flightFrom: startPos.clone(),
          isDragged: false,
          dragLocalTarget: new THREE.Vector3()
        };

        rig.hitMesh.userData.mochiItem = item;
        mochiHitMeshes.push(rig.hitMesh);
        mochiItems.push(item);

        updateCountBadge(fromNozzle);
        return item;
      }

      function updateCountBadge(animateBump = false) {
        const numEl = document.getElementById('nailongCountNum');
        const pillEl = document.getElementById('nailongCountBadge');
        if (numEl) numEl.textContent = String(mochiItems.length);
        if (animateBump && pillEl) {
          pillEl.classList.remove('bump');
          void pillEl.offsetWidth;
          pillEl.classList.add('bump');
          setTimeout(() => pillEl.classList.remove('bump'), 320);
        }
      }

      MOCHI_TIERS.forEach((tier, tierIdx) => {
        const phase = (tierIdx % 2) * (Math.PI / tier.count);
        for (let k = 0; k < tier.count; k++) {
          const theta = (k / tier.count) * Math.PI * 2 + phase;
          spawnMochiOrnament({
            hNorm: tier.hNorm,
            theta,
            baseScale: tier.scale,
            fromNozzle: false
          });
        }
      });

      // Photorealistic Overhead MochiServe Nozzle (`sp-hood` + Emerging Stretching Tomato Character!)
      const nozzleGroup = new THREE.Group();
      nozzleGroup.position.set(0, STAR_HOME_Y + 1.32, 0.25);
      nozzleGroup.visible = false;
      scene.add(nozzleGroup);

      const hoodSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: hoodTex,
        transparent: true,
        depthWrite: false
      }));
      hoodSprite.scale.set(1.65, 1.02, 1);
      hoodSprite.position.set(0, 0.44, 0.06);
      hoodSprite.renderOrder = 6;
      nozzleGroup.add(hoodSprite);

      const emergingRig = createTomatoOrnamentRig();
      emergingRig.clasp.visible = false;
      emergingRig.thread.visible = false;
      emergingRig.shaderMat.uniforms.uAngleIdx.value = 0.0; // Emerges from back like Webpage 1!
      emergingRig.root.scale.setScalar(0.001);
      nozzleGroup.add(emergingRig.root);

      const tetherGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const tetherLine = new THREE.Line(
        tetherGeo,
        new THREE.LineBasicMaterial({ color: 0xf8ce46, transparent: true, opacity: 0.85 })
      );
      tetherLine.visible = false;
      treeGroup.add(tetherLine);

      // =========================================================================
      // 8. 12-Seat Hearth Circle, Golden Artwork Frames & Wax-Sealed Notes
      // =========================================================================
      const partyTableGroup = new THREE.Group();
      partyTableGroup.visible = false;
      worldPivot.add(partyTableGroup);

      const tableRim = new THREE.Mesh(
        new THREE.TorusGeometry(3.48, 0.09, 12, 48),
        new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.38, metalness: 0.35 })
      );
      tableRim.rotation.x = Math.PI * 0.5;
      tableRim.position.y = 0.48;
      partyTableGroup.add(tableRim);

      const partySeats = [];
      const partyCupHits = [];
      const cupGeo = new THREE.CylinderGeometry(0.10, 0.08, 0.15, 14);
      const cocoaMat = new THREE.MeshBasicMaterial({ color: 0xf8ce46 });

      for (let s = 0; s < 12; s++) {
        const ang = (s / 12) * Math.PI * 2;
        const cupGroup = new THREE.Group();
        cupGroup.position.set(Math.sin(ang) * 3.48, 0.56, Math.cos(ang) * 3.48);
        partyTableGroup.add(cupGroup);

        cupGroup.add(new THREE.Mesh(cupGeo, new THREE.MeshStandardMaterial({ color: 0xfff7ea, roughness: 0.3 })));
        const topCocoa = new THREE.Mesh(new THREE.CircleGeometry(0.088, 12), cocoaMat);
        topCocoa.rotation.x = -Math.PI * 0.5;
        topCocoa.position.y = 0.078;
        cupGroup.add(topCocoa);

        const steam = new THREE.Sprite(new THREE.SpriteMaterial({
          map: warmGlowTex,
          color: 0xffe9b5,
          transparent: true,
          opacity: 0.50,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        steam.position.y = 0.22;
        steam.scale.set(0.34, 0.44, 1);
        cupGroup.add(steam);

        const hit = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), hitHiddenMat);
        hit.userData.partySeatIdx = s;
        cupGroup.add(hit);
        partyCupHits.push(hit);

        partySeats.push({ seatIdx: s, theta: ang, occupied: true, cupGroup, steam });
      }

      const photoCards = [];
      const photoHitMeshes = [];
      let nextUploadSlot = 0;

      // ===== 相框自定义照片：把图片 data URL / 链接填进这里即可整树换图 =====
      const FRAME_IMAGES = [];

      function applyFramePhoto(idx, mat) {
        if (!FRAME_IMAGES.length) return;
        const src = FRAME_IMAGES[idx % FRAME_IMAGES.length];
        if (!src) return;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const cvs = document.createElement('canvas');
          cvs.width = 512;
          cvs.height = 512;
          const c = cvs.getContext('2d');
          const s = Math.max(512 / img.width, 512 / img.height);
          const w = img.width * s;
          const h = img.height * s;
          c.drawImage(img, (512 - w) * 0.5, (512 - h) * 0.5, w, h);
          const tex = new THREE.CanvasTexture(cvs);
          tex.encoding = THREE.sRGBEncoding;
          if (mat.map) mat.map.dispose();
          mat.map = tex;
          mat.needsUpdate = true;
        };
        img.onerror = () => {};
        img.src = src;
      }

      function makeAbstractPaletteArt(idx) {
        const cvs = document.createElement('canvas');
        cvs.width = 256;
        cvs.height = 256;
        const c = cvs.getContext('2d');
        const pals = [
          ['#131626', '#242942', '#f8ce46', '#65c47b'],
          ['#0b2226', '#154448', '#65c47b', '#efe0c2'],
          ['#241624', '#46263c', '#f29cb0', '#f8ce46'],
          ['#1c160f', '#3d2c19', '#ec9e38', '#efe0c2']
        ];
        const pal = pals[idx % pals.length];
        const g = c.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, pal[0]);
        g.addColorStop(1, pal[1]);
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
        for (let k = 0; k < 22; k++) {
          c.fillStyle = k % 2 === 0 ? `${pal[2]}44` : `${pal[3]}33`;
          c.beginPath();
          c.arc((k * 59) % 256, (k * 43) % 256, 8 + (k % 7) * 5, 0, Math.PI * 2);
          c.fill();
        }
        const tex = new THREE.CanvasTexture(cvs);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
      }

      for (let i = 0; i < 8; i++) {
        const root = new THREE.Group();
        scene.add(root);

        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(0.90, 0.90, 0.032),
          new THREE.MeshStandardMaterial({ color: 0xf5cf76, metalness: 0.78, roughness: 0.24 })
        );
        root.add(frame);

        const photoMat = new THREE.MeshBasicMaterial({ map: makeAbstractPaletteArt(i) });
        applyFramePhoto(i, photoMat);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), photoMat);
        front.position.z = 0.019;
        const back = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), photoMat);
        back.rotation.y = Math.PI;
        back.position.z = -0.019;
        root.add(front, back);

        const hit = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 0.2), hitHiddenMat);
        root.add(hit);

        const hNorm = 0.16 + (i / 8) * 0.68;
        const treeSlot = getSpiralPoint(hNorm, i * 2.1 + 0.8).multiplyScalar(0.91);
        const galAng = (i / 8) * Math.PI * 2;
        const nebulaSlot = new THREE.Vector3(Math.cos(galAng) * 3.45, 2.8 + (i % 3) * 0.85, Math.sin(galAng) * 3.45);

        const cardObj = { index: i, root, photoMat, treeSlot, nebulaSlot, curScale: 0.20 };
        hit.userData.photoCard = cardObj;
        photoHitMeshes.push(hit);
        photoCards.push(cardObj);
      }

      // 3D Wax-Sealed Greeting Envelopes
      const greetingCards3D = [];
      const greetingCardHits = [];
      const CARD_TEMPLATES = [
        { to: 'To You', body: 'May your winter stay soft, bright, and unhurried.', from: '✦', paper: 'custard' },
        { to: '♡', body: 'Starlight on the boughs, warmth on the mirror lake.', from: 'Yours', paper: 'blush' },
        { to: 'Dear Friend', body: 'Wishing you gentle days and luminous nights ahead.', from: 'With Warmth', paper: 'mint' },
        { to: 'Winter Solstice', body: 'Every small light gathered in the dark shines for you.', from: '✦', paper: 'velvet' }
      ];

      function loadUserCards() {
        try {
          const raw = localStorage.getItem('mochi_tree_cards_v2');
          if (!raw) return [];
          const arr = JSON.parse(raw);
          return Array.isArray(arr) ? arr.slice(0, 10) : [];
        } catch (_) {
          return [];
        }
      }

      function saveUserCards() {
        try {
          const custom = greetingCards3D.map((g) => g.data).filter((d) => d.userCreated);
          localStorage.setItem('mochi_tree_cards_v2', JSON.stringify(custom));
        } catch (_) {}
      }

      function create3DHangingGreetingCard(data) {
        const idx = greetingCards3D.length;
        const hNorm = 0.18 + ((idx * 0.19) % 0.66);
        const slot = getSpiralPoint(hNorm, idx * 2.45 + 1.25).multiplyScalar(1.03);

        const anchor = new THREE.Group();
        anchor.position.copy(slot);
        treeGroup.add(anchor);

        const envColor = data.paper === 'blush' ? 0xffd6e4 : (data.paper === 'mint' ? 0xd2f5e0 : (data.paper === 'velvet' ? 0x352952 : 0xfff0b3));
        const envMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.22, 0.022),
          new THREE.MeshStandardMaterial({ color: envColor, roughness: 0.35, metalness: 0.12 })
        );
        envMesh.position.y = -0.14;
        anchor.add(envMesh);

        const waxDot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 0.028, 12),
          new THREE.MeshStandardMaterial({ color: 0xec9e38, roughness: 0.28 })
        );
        waxDot.rotation.x = Math.PI * 0.5;
        waxDot.position.set(0, -0.14, 0.013);
        anchor.add(waxDot);

        const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), hitHiddenMat);
        hit.position.y = -0.14;
        anchor.add(hit);

        const entry = { index: idx, data, anchor, treeSlot: slot };
        hit.userData.greetingCardIdx = idx;
        greetingCardHits.push(hit);
        greetingCards3D.push(entry);

        const badge = document.getElementById('cardCountBadge');
        if (badge) badge.textContent = String(greetingCards3D.length);
        return entry;
      }

      CARD_TEMPLATES.forEach((tpl) => create3DHangingGreetingCard({ ...tpl }));
      loadUserCards().forEach((sc) => create3DHangingGreetingCard({ ...sc, userCreated: true }));

      // Falling Snow & Stardust Burst Pool
      const SNOW_COUNT = 820;
      const snowGeo = new THREE.BufferGeometry();
      const snowPos = new Float32Array(SNOW_COUNT * 3);
      const snowVel = new Float32Array(SNOW_COUNT * 2);
      for (let i = 0; i < SNOW_COUNT; i++) {
        snowPos[i * 3]     = (Math.random() - 0.5) * 22;
        snowPos[i * 3 + 1] = Math.random() * 13;
        snowPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
        snowVel[i * 2]     = 0.45 + Math.random() * 0.75;
        snowVel[i * 2 + 1] = Math.random() * 10;
      }
      snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
      const snowMat = new THREE.PointsMaterial({
        size: 0.13,
        map: warmGlowTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      scene.add(new THREE.Points(snowGeo, snowMat));

      const emberBursts = [];
      function spawnStardustBurst(worldPos, count = 18, useJade = false) {
        for (let i = 0; i < count; i++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({
            map: useJade ? jadeGlowTex : warmGlowTex,
            color: useJade ? 0x65c47b : 0xf8ce46,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }));
          sp.position.copy(worldPos);
          const s = 0.16 + Math.random() * 0.20;
          sp.scale.set(s, s, 1);
          scene.add(sp);

          const a = Math.random() * Math.PI * 2;
          const spd = 0.8 + Math.random() * 2.1;
          emberBursts.push({
            sprite: sp,
            vx: Math.cos(a) * spd,
            vy: (Math.random() - 0.2) * 2.6 + 1.0,
            vz: Math.sin(a) * spd,
            age: 0,
            life: 0.62 + Math.random() * 0.42
          });
        }
      }

      // =========================================================================
      // 9. Gameplay Choreography: Nozzle Extrusion, Domino Wave & Party Modes
      // =========================================================================
      function findNextOpenTreeSlot() {
        const count = mochiItems.length;
        const hNorm = clamp(0.10 + ((count * 0.6180339) % 0.77), 0.08, 0.86);
        const theta = count * 2.3999632;
        const baseScale = lerp(1.22, 0.88, hNorm);
        return { hNorm, theta, baseScale };
      }

      function dispenseNewMochiOntoTree() {
        SoundEngine.unlockAndEnable();
        pulseAura();

        if (mochiItems.length >= MAX_MOCHIS) {
          triggerMochiDominoWave();
          return;
        }

        if (state.spatialMode !== 'tree') {
          setSpatialMode('tree', true);
        }

        state.nozzleVis = 1.0;
        const slotSpec = findNextOpenTreeSlot();
        const item = spawnMochiOrnament({ ...slotSpec, fromNozzle: true });

        const targetYaw = -Math.atan2(Math.sin(slotSpec.theta), Math.cos(slotSpec.theta)) * 0.28 + state.yaw * 0.72;
        state.yaw = targetYaw;

        SoundEngine.playFoley('pinch');
        setTimeout(() => {
          SoundEngine.playFoley('bounce', slotSpec.hNorm);
          SoundEngine.playFoley('celesta', slotSpec.hNorm);
          const wp = new THREE.Vector3();
          item.anchor.getWorldPosition(wp);
          spawnStardustBurst(wp, 16, false);
          triggerIceRipple(item.hangSlot.x * 0.4, item.hangSlot.z * 0.4);
        }, 360);
      }

      function triggerSuperMochiBurst() {
        SoundEngine.unlockAndEnable();
        pulseAura();
        const canAdd = Math.min(10, MAX_MOCHIS - mochiItems.length);
        if (canAdd <= 0) {
          triggerMochiDominoWave();
          if (typeof window.confetti === 'function') {
            window.confetti({ particleCount: 55, spread: 70, colors: ['#f8ce46', '#65c47b', '#efe0c2'], origin: { y: 0.6 } });
          }
          return;
        }
        for (let i = 0; i < canAdd; i++) {
          setTimeout(() => {
            dispenseNewMochiOntoTree();
          }, i * 130);
        }
        setTimeout(() => {
          if (typeof window.confetti === 'function') {
            window.confetti({
              particleCount: 48,
              spread: 66,
              colors: ['#f8ce46', '#65c47b', '#efe0c2', '#ec9e38'],
              origin: { y: 0.58 }
            });
          }
        }, canAdd * 130 + 200);
      }

      function triggerMochiDominoWave() {
        SoundEngine.unlockAndEnable();
        pulseAura();
        mochiItems.forEach((m, idx) => {
          setTimeout(() => {
            m.squishVel -= 4.4 * (0.55 + state.bounciness * 0.75);
            m.hopVel = 2.0;
            m.velZ += (idx % 2 === 0 ? 1 : -1) * 3.2;
            if (idx % 4 === 0) {
              SoundEngine.playFoley('celesta', m.hNorm);
            }
          }, idx * 18);
        });
        state.auroraBoost = 0.82;
        triggerIceRipple(0, 0);
      }

      function pokeMochi(item) {
        SoundEngine.unlockAndEnable();
        pulseAura();
        item.squishVel -= 5.6 * (0.6 + state.bounciness * 0.8);
        item.hopVel = 2.5;
        item.spinTarget += Math.PI * 2;
        item.velZ += 3.4;

        const wp = new THREE.Vector3();
        item.anchor.getWorldPosition(wp);
        wp.y -= 0.32;
        spawnStardustBurst(wp, 16, Math.random() > 0.5);
        SoundEngine.playFoley('bounce', item.hNorm);
        SoundEngine.playFoley('celesta', item.hNorm);
      }

      function syncNavigationUI() {
        document.querySelectorAll('.spatial-mode-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.mode === state.spatialMode);
        });
        document.querySelectorAll('.nailong-pose-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.pose === state.nailongPose);
        });

        document.body.classList.toggle('gather-active', state.spatialMode === 'tree' && state.gatherActive);
        document.getElementById('partyGatherBtn').classList.toggle('active', state.gatherActive);
        document.getElementById('sitPovBtn').classList.toggle('amber-active', state.sitPovActive);

        const occCount = partySeats.filter((s) => s.occupied).length;
        const seatTxt = document.getElementById('hearthSeatCountText');
        if (seatTxt) seatTxt.textContent = `${occCount}/12`;
      }

      function setSpatialMode(mode, silent = false) {
        state.spatialMode = mode;
        if (mode !== 'tree') {
          state.gatherActive = false;
          state.sitPovActive = false;
        }
        if (mode !== 'nebula') {
          state.focusedPhotoCard = null;
        }
        if (!silent) {
          SoundEngine.unlockAndEnable();
          SoundEngine.playFoley('reveal');
          triggerIceRipple(0, 0);
          pulseAura();
        }
        syncNavigationUI();
      }

      function setGatherParty(activeFlag) {
        SoundEngine.unlockAndEnable();
        pulseAura();
        if (activeFlag && state.spatialMode !== 'tree') {
          state.spatialMode = 'tree';
        }
        state.gatherActive = Boolean(activeFlag);
        if (!state.gatherActive) {
          state.sitPovActive = false;
        } else {
          state.nailongPose = 'hang';
          for (let i = 0; i < 12 && i < mochiItems.length; i++) {
            mochiItems[i].hopVel = 2.6;
            mochiItems[i].squishVel = -3.8;
          }
        }
        SoundEngine.playFoley('reveal');
        triggerIceRipple(0, 0);
        syncNavigationUI();
      }

      // =========================================================================
      // 10. Wire Every Pure-Icon UI Control
      // =========================================================================
      let zenTimer = null;
      function wakeUI() {
        document.body.classList.remove('zen-idle');
        if (zenTimer) clearTimeout(zenTimer);
        zenTimer = setTimeout(() => {
          if (!document.getElementById('atelierDrawer').classList.contains('open') &&
              !document.getElementById('cardStudioModal').classList.contains('open') &&
              !document.getElementById('cardViewerModal').classList.contains('open')) {
            document.body.classList.add('zen-idle');
          }
        }, 5000);
      }
      wakeUI();

      const islandEl = document.getElementById('installationIsland');
      document.getElementById('islandOrbBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        SoundEngine.playFoley('click');
        islandEl.classList.toggle('collapsed');
      });

      document.getElementById('islandFoldBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.playFoley('click');
        islandEl.classList.add('collapsed');
      });

      document.querySelectorAll('.nailong-pose-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          SoundEngine.unlockAndEnable();
          if (state.spatialMode !== 'tree') setSpatialMode('tree', true);
          state.nailongPose = btn.dataset.pose || 'hang';
          if (state.nailongPose === 'stack') state.gatherActive = false;
          triggerMochiDominoWave();
          syncNavigationUI();
        });
      });

      document.getElementById('nailongWaveBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        triggerMochiDominoWave();
      });

      document.getElementById('partyGatherBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        setGatherParty(!state.gatherActive);
      });

      document.querySelectorAll('.spatial-mode-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          setSpatialMode(btn.dataset.mode || 'tree');
        });
      });

      document.querySelectorAll('.mood-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          SoundEngine.unlockAndEnable();
          state.mood = btn.dataset.mood || 'smirk';
          document.querySelectorAll('.mood-btn').forEach((b) => b.classList.toggle('active', b === btn));
          updateMochiTurntableAtlas(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, true);
          mochiItems.forEach((m) => { m.squishVel -= 2.0; });
          SoundEngine.playFoley('bounce', 0.6);
          pulseAura();
        });
      });

      document.querySelectorAll('.glaze-pebble').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          SoundEngine.unlockAndEnable();
          state.glazeEdition = btn.dataset.glaze || 'classic';
          document.querySelectorAll('.glaze-pebble').forEach((b) => b.classList.toggle('selected', b === btn));
          updateMochiTurntableAtlas(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, true);
          mochiItems.forEach((m) => { m.squishVel -= 2.2; });
          SoundEngine.playFoley('reveal');
          pulseAura();
        });
      });

      document.querySelectorAll('.cam-lens-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          SoundEngine.unlockAndEnable();
          SoundEngine.playFoley('click');
          state.lensIdx = parseInt(btn.dataset.lens || '0', 10) || 0;
          state.sitPovActive = false;
          document.querySelectorAll('.cam-lens-btn').forEach((b) => b.classList.toggle('active', b === btn));
          syncNavigationUI();
        });
      });

      // Sculptural Pull-Lever Dispenser (Webpage 1 Tactile Detents + Extrusion Clip!)
      const leverTrack = document.getElementById('leverTrack');
      const leverKnob = document.getElementById('leverKnob');
      const leverFill = document.getElementById('leverFill');
      let leverFiredThisPull = false;
      let lastDetentBucket = 0;

      function updateLeverVisuals(pullNorm) {
        const p = clamp(pullNorm, 0, 1);
        state.leverPull = p;
        const maxTravel = 114;
        leverKnob.style.top = `${6 + p * maxTravel}px`;
        leverFill.style.height = `${12 + p * 88}%`;
        leverKnob.setAttribute('aria-valuenow', String(Math.round(p * 100)));

        if (p > 0.03) {
          state.nozzleVis = 1.0;
          const clipV = clamp(1.0 - p * 1.12, 0.0, 0.98);
          const sliceLocalY = 0.03 - clipV * 0.78;
          emergingRig.root.scale.setScalar(1.08);
          emergingRig.root.position.set(0, -0.05 - sliceLocalY * 1.08, 0);
          emergingRig.shaderMat.uniforms.uCrownPinch.value = Math.sin(p * Math.PI) * 0.85;
          emergingRig.shaderMat.uniforms.uClipTopV.value = clipV;
        } else {
          emergingRig.root.scale.setScalar(0.001);
        }
      }

      function onLeverPointerMove(clientY) {
        if (!state.isDraggingLever) return;
        const rect = leverTrack.getBoundingClientRect();
        const norm = clamp((clientY - rect.top - 22) / Math.max(40, rect.height - 44), 0, 1);
        const bucket = Math.floor(norm * 5);
        if (bucket !== lastDetentBucket) {
          lastDetentBucket = bucket;
          SoundEngine.playFoley('click');
        }
        if (norm > 0.16 && state.leverPull <= 0.16) {
          SoundEngine.playFoley('extrude');
        }
        updateLeverVisuals(norm);
        if (norm >= 0.88 && !leverFiredThisPull) {
          leverFiredThisPull = true;
          dispenseNewMochiOntoTree();
        }
      }

      leverKnob.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        state.isDraggingLever = true;
        leverFiredThisPull = false;
        lastDetentBucket = Math.floor(state.leverPull * 5);
        SoundEngine.playFoley('click');
        leverKnob.setPointerCapture(e.pointerId);
      });

      leverTrack.addEventListener('pointerdown', (e) => {
        if (e.target === leverKnob) return;
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        state.isDraggingLever = true;
        leverFiredThisPull = false;
        onLeverPointerMove(e.clientY);
      });

      window.addEventListener('pointermove', (e) => {
        if (state.isDraggingLever) onLeverPointerMove(e.clientY);
      });

      window.addEventListener('pointerup', () => {
        if (state.isDraggingLever) {
          if (!leverFiredThisPull && state.leverPull > 0.38) {
            dispenseNewMochiOntoTree();
          }
          state.isDraggingLever = false;
        }
      });

      function runAnimatedLeverDispense() {
        wakeUI();
        SoundEngine.unlockAndEnable();
        SoundEngine.playFoley('extrude');
        let t = 0;
        const anim = () => {
          t += 0.11;
          if (t <= 1.0) {
            updateLeverVisuals(t);
            requestAnimationFrame(anim);
          } else {
            dispenseNewMochiOntoTree();
            updateLeverVisuals(0);
          }
        };
        requestAnimationFrame(anim);
      }

      document.getElementById('btnInstantDispense').addEventListener('click', (e) => {
        e.stopPropagation();
        runAnimatedLeverDispense();
      });

      document.getElementById('superBurstBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        triggerSuperMochiBurst();
      });

      // Slide-to-Gather Track
      const slideTrack = document.getElementById('slideToGatherTrack');
      const slideThumb = document.getElementById('slideToGatherThumb');
      const slideFill = document.getElementById('slideToGatherFill');
      let slidingGather = false;

      slideThumb.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        slidingGather = true;
        slideThumb.setPointerCapture(e.pointerId);
      });

      window.addEventListener('pointermove', (e) => {
        if (!slidingGather) return;
        const rect = slideTrack.getBoundingClientRect();
        const maxX = Math.max(36, rect.width - 36);
        const dx = clamp(e.clientX - rect.left - 18, 0, maxX);
        const pct = dx / maxX;
        slideThumb.style.transform = `translateX(${dx}px)`;
        slideFill.style.width = `${pct * 100}%`;
        if (pct >= 0.86) {
          slidingGather = false;
          slideThumb.style.transform = 'translateX(0px)';
          slideFill.style.width = '0%';
          setGatherParty(true);
        }
      });

      window.addEventListener('pointerup', () => {
        if (slidingGather) {
          slidingGather = false;
          slideThumb.style.transform = 'translateX(0px)';
          slideFill.style.width = '0%';
        }
      });

      document.getElementById('cheersToastBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        pulseAura();
        partySeats.forEach((s, idx) => {
          s.occupied = true;
          setTimeout(() => {
            if (mochiItems[idx]) {
              mochiItems[idx].hopVel = 3.0;
              mochiItems[idx].squishVel = -4.6;
              mochiItems[idx].spinTarget += Math.PI * 2;
            }
            SoundEngine.playFoley('celesta', idx / 12);
          }, idx * 34);
        });
        syncNavigationUI();
      });

      document.getElementById('sitPovBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        pulseAura();
        state.sitPovActive = !state.sitPovActive;
        state.sitLookYaw = 0;
        state.sitLookPitch = 0.18;
        SoundEngine.playFoley('bounce', 0.5);
        syncNavigationUI();
      });

      document.getElementById('returnTreeBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        setGatherParty(false);
      });

      // Wordless Atelier Popover & Rheology Curve
      const atelierDrawer = document.getElementById('atelierDrawer');
      const atelierToggle = document.getElementById('atelierToggle');

      function updateRheologyWaveSVG() {
        const pathEl = document.getElementById('rheologyWavePath');
        const fillEl = document.getElementById('rheologyWaveFill');
        if (!pathEl) return;
        const amp = 4 + state.bounciness * 15;
        const cycles = 1.8 + state.wiggleTempo * 3.2;
        const pts = [];
        for (let x = 4; x <= 236; x += 4) {
          const u = (x - 4) / 232;
          const env = Math.exp(-u * (3.2 - state.bounciness * 2.0));
          const y = 22 - Math.cos(u * cycles * Math.PI * 2) * amp * env;
          pts.push(`${x},${y.toFixed(1)}`);
        }
        const dLine = 'M ' + pts.join(' L ');
        pathEl.setAttribute('d', dLine);
        if (fillEl) fillEl.setAttribute('d', `${dLine} L 236,22 L 4,22 Z`);
      }
      updateRheologyWaveSVG();

      atelierToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        SoundEngine.playFoley('click');
        const open = !atelierDrawer.classList.contains('open');
        atelierDrawer.classList.toggle('open', open);
        atelierToggle.classList.toggle('active', open);
      });

      document.getElementById('bouncinessSlider').addEventListener('input', (e) => {
        state.bounciness = clamp(parseInt(e.target.value, 10) / 100, 0.15, 1.0);
        updateRheologyWaveSVG();
        mochiItems.forEach((m, i) => {
          if (i % 3 === 0) m.squishVel -= 1.5 * state.bounciness;
        });
      });

      document.getElementById('wiggleSlider').addEventListener('input', (e) => {
        state.wiggleTempo = clamp(parseInt(e.target.value, 10) / 100, 0.10, 1.0);
        updateRheologyWaveSVG();
      });

      // Smooth Haute-Couture Palette Target Colors (Interpolated Silky-Smoothly in 60fps Loop)
      const paletteTargets = {
        skyTop: new THREE.Color(initPal.skyTop),
        skyMid: new THREE.Color(initPal.skyMid),
        auroraA: new THREE.Color(initPal.auroraA),
        auroraB: new THREE.Color(initPal.auroraB),
        auroraC: new THREE.Color(initPal.auroraC),
        foliage: initPal.foliage.map((c) => new THREE.Color(c)),
        ribbons: initPal.ribbons.map((c) => new THREE.Color(c)),
        jewels: initPal.jewels.map((c) => new THREE.Color(c)),
        lakeGlow: new THREE.Color(initPal.lakeGlow),
        lakeSecondary: new THREE.Color(initPal.lakeSecondary),
        starCore: new THREE.Color(initPal.starCore),
        starEmissive: new THREE.Color(initPal.starEmissive)
      };

      function applyHautePalette(idx, fromAuto = false) {
        const safeIdx = ((idx % HAUTE_PALETTES.length) + HAUTE_PALETTES.length) % HAUTE_PALETTES.length;
        state.auroraIdx = safeIdx;
        const pal = HAUTE_PALETTES[safeIdx];

        paletteTargets.skyTop.set(pal.skyTop);
        paletteTargets.skyMid.set(pal.skyMid);
        paletteTargets.auroraA.set(pal.auroraA);
        paletteTargets.auroraB.set(pal.auroraB);
        paletteTargets.auroraC.set(pal.auroraC);
        pal.foliage.forEach((hex, i) => paletteTargets.foliage[i].set(hex));
        pal.ribbons.forEach((hex, i) => paletteTargets.ribbons[i].set(hex));
        pal.jewels.forEach((hex, i) => paletteTargets.jewels[i].set(hex));
        paletteTargets.lakeGlow.set(pal.lakeGlow);
        paletteTargets.lakeSecondary.set(pal.lakeSecondary);
        paletteTargets.starCore.set(pal.starCore);
        paletteTargets.starEmissive.set(pal.starEmissive);

        state.auroraBoost = fromAuto ? 0.52 : 0.85;

        // Sync CSS Custom Properties for Apple Liquid Glass Accents & Toast Aura
        const rootStyle = document.documentElement.style;
        rootStyle.setProperty('--accent-primary', pal.uiAccent);
        rootStyle.setProperty('--accent-secondary', pal.uiSecondary);
        rootStyle.setProperty('--accent-tertiary', pal.uiTertiary);
        if (auraEl) {
          auraEl.style.background = `linear-gradient(90deg, ${pal.uiAccent} 0%, ${pal.uiSecondary} 52%, ${pal.uiTertiary} 100%)`;
          auraEl.style.boxShadow = `0 0 24px ${pal.uiAccent}99`;
        }
        const rheologyPath = document.getElementById('rheologyWavePath');
        if (rheologyPath) rheologyPath.setAttribute('stroke', pal.uiAccent);

        document.querySelectorAll('.aurora-swatch-btn').forEach((b) => {
          b.classList.toggle('active', parseInt(b.dataset.aurora || '0', 10) === safeIdx);
        });
        document.querySelectorAll('.couture-orb-btn').forEach((b) => {
          b.classList.toggle('active', parseInt(b.dataset.palette || '0', 10) === safeIdx);
        });
      }

      document.querySelectorAll('.aurora-swatch-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          SoundEngine.unlockAndEnable();
          SoundEngine.playFoley('celesta', 0.72);
          pulseAura();
          state.autoSymphony = false;
          document.getElementById('autoSymphonyBtn').classList.remove('active');
          const idx = clamp(parseInt(btn.dataset.aurora || '0', 10), 0, HAUTE_PALETTES.length - 1);
          applyHautePalette(idx, false);
          triggerIceRipple(0, 0);
        });
      });

      document.querySelectorAll('.couture-orb-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wakeUI();
          SoundEngine.unlockAndEnable();
          const idx = clamp(parseInt(btn.dataset.palette || '0', 10), 0, HAUTE_PALETTES.length - 1);
          SoundEngine.playFoley('celesta', 0.35 + idx * 0.1);
          pulseAura();
          state.autoSymphony = false;
          document.getElementById('autoSymphonyBtn').classList.remove('active');
          applyHautePalette(idx, false);
          triggerIceRipple(0, 0);
        });
      });

      const autoSymphonyBtn = document.getElementById('autoSymphonyBtn');
      autoSymphonyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        state.autoSymphony = !state.autoSymphony;
        autoSymphonyBtn.classList.toggle('active', state.autoSymphony);
        if (state.autoSymphony) {
          state.symphonyClock = 0;
          applyHautePalette((state.auroraIdx + 1) % HAUTE_PALETTES.length, true);
        }
        SoundEngine.playFoley('reveal');
        pulseAura();
      });

      const shimmerSlider = document.getElementById('shimmerSlider');
      if (shimmerSlider) {
        shimmerSlider.addEventListener('input', (e) => {
          state.shimmerIntensity = clamp(parseInt(e.target.value, 10) / 100, 0.2, 1.0);
          foliageUniforms.uShimmer.value = state.shimmerIntensity;
        });
      }

      // Apple visionOS Floating Micro-HUD Tooltip Wiring
      const hudTipEl = document.getElementById('appleHudTooltip');
      const TIP_DICTIONARY = {
        'Toggle Bar': '灵动控制岛 · Island',
        'Organic Hang': '自然垂坠 · Organic',
        'Symmetric Grid': '黄金阵列 · Symmetry',
        'Tower Stack': '叠叠高塔 · Tower',
        'Harmonic Wave': '多米诺音浪 · Wave',
        'Circle Gathering': '篝火茶会 · Gathering',
        'Compose Note': '书写火漆信 · Note',
        'Read Notes': '展读心愿笺 · Read',
        'Rheology & Atmosphere': '高级调色与流变学 · Atelier',
        'Breeze': '微风轻拂 · Breeze',
        'Hand Tracking': '空间手势识别 · Hand',
        'Upload Artwork': '挂载画作 · Gallery',
        'Capture Frame': '典藏艺术海报 · Poster',
        'Audio': '水晶八音盒音效 · Audio',
        'Dispense One': '挤出一只软萌挂件 · Dispense',
        'Dispense Cascade': '十连缤纷礼赞 · Cascade',
        'Tree': '高定松塔 · Couture Tree',
        'Heart': '璀璨心形 · Heart',
        'Mirror Lake': '黑曜镜湖 · Mirror Lake',
        'Constellation': '璀璨星云 · Nebula',
        'Orbit': '星环轨道 · Orbit',
        'Signature Gaze': '经典坏笑 · Signature',
        'Joyful Gaze': '治愈笑颜 · Joyful',
        'Serene Gaze': '静谧微醺 · Serene',
        'Original Mochi': '原味奶黄釉 · Custard',
        'Celadon Glaze': '青瓷抹茶釉 · Celadon',
        'Amber Glaze': '焦糖琥珀釉 · Amber',
        'Velvet Glaze': '丝绒莓果釉 · Velvet',
        'Standard': '全景标准镜 · 35mm',
        'Low Angle': '仰视剧场镜 · 24mm',
        'Macro': '微距特写镜 · 85mm',
        'Crystal Dome': '水晶雪球穹顶 · Dome',
        'Music Box': '自动八音盒演奏 · Carol'
      };

      function showHudTip(el) {
        if (!hudTipEl || !el) return;
        const text = el.getAttribute('data-tip') || TIP_DICTIONARY[el.getAttribute('aria-label') || ''];
        if (!text) return;
        hudTipEl.textContent = text;
        const r = el.getBoundingClientRect();
        const cx = clamp(r.left + r.width * 0.5, 76, window.innerWidth - 76);
        const placeBelow = r.top < 72;
        const cy = placeBelow ? (r.bottom + 10) : (r.top - 34);
        hudTipEl.style.left = `${cx}px`;
        hudTipEl.style.top = `${cy}px`;
        hudTipEl.classList.add('visible');
      }

      function hideHudTip() {
        if (hudTipEl) hudTipEl.classList.remove('visible');
      }

      document.querySelectorAll('button, [data-tip]').forEach((el) => {
        el.addEventListener('pointerenter', () => showHudTip(el));
        el.addEventListener('pointerleave', hideHudTip);
        el.addEventListener('pointerdown', hideHudTip);
      });

      document.querySelectorAll('.weather-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          SoundEngine.unlockAndEnable();
          SoundEngine.playFoley('click');
          state.weatherMode = parseInt(btn.dataset.weather || '0', 10) || 0;
          const cols = [0xffffff, 0xf8ce46, 0x65c47b, 0xd9eeff];
          snowMat.color.setHex(cols[state.weatherMode] || 0xffffff);
          snowMat.size = state.weatherMode === 3 ? 0.19 : 0.13;
          document.querySelectorAll('.weather-btn').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      const snowGlobeBtn = document.getElementById('snowGlobeBtn');
      snowGlobeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        SoundEngine.unlockAndEnable();
        state.snowGlobeEnabled = !state.snowGlobeEnabled;
        snowGlobeMesh.visible = true;
        snowGlobeBtn.classList.toggle('active', state.snowGlobeEnabled);
        SoundEngine.playFoley('reveal');
        pulseAura();
      });

      const autoConcertBtn = document.getElementById('autoConcertBtn');
      autoConcertBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        SoundEngine.unlockAndEnable();
        state.autoConcert = !state.autoConcert;
        autoConcertBtn.classList.toggle('active', state.autoConcert);
        if (state.concertTimer) {
          clearInterval(state.concertTimer);
          state.concertTimer = null;
        }
        if (state.autoConcert) {
          SoundEngine.playCarolStep();
          state.concertTimer = setInterval(() => {
            if (!state.autoConcert) return;
            SoundEngine.playCarolStep();
            const pick = mochiItems[Math.floor(Math.random() * mochiItems.length)];
            if (pick) {
              pick.squishVel -= 2.8;
              pick.velZ += 2.0;
            }
          }, 390);
        }
        pulseAura();
      });

      document.getElementById('soundToggle').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.toggle();
        pulseAura();
      });

      // Breath / Wind Gust Sensor
      let breathStream = null;
      let breathAnalyser = null;
      let breathRaf = 0;
      const breathBtn = document.getElementById('breathToggle');

      function triggerBreezeSway() {
        mochiItems.forEach((m) => {
          m.velZ += (Math.random() - 0.3) * 4.2;
          m.squishVel -= 2.2;
        });
        SoundEngine.playFoley('reveal');
        triggerIceRipple(0.5, -0.3);
        pulseAura();
      }

      breathBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();

        if (state.breathEnabled) {
          state.breathEnabled = false;
          breathBtn.classList.remove('active');
          if (breathRaf) cancelAnimationFrame(breathRaf);
          if (breathStream) {
            breathStream.getTracks().forEach((t) => t.stop());
            breathStream = null;
          }
          return;
        }

        triggerBreezeSway();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

        try {
          breathStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const AC = window.AudioContext || window.webkitAudioContext;
          const ac = new AC();
          const src = ac.createMediaStreamSource(breathStream);
          breathAnalyser = ac.createAnalyser();
          breathAnalyser.fftSize = 256;
          src.connect(breathAnalyser);
          const buf = new Uint8Array(breathAnalyser.frequencyBinCount);
          state.breathEnabled = true;
          breathBtn.classList.add('active');

          const pollBreath = () => {
            if (!state.breathEnabled) return;
            breathAnalyser.getByteFrequencyData(buf);
            let sum = 0;
            for (let i = 0; i < 32; i++) sum += buf[i];
            if (sum / 32 > 75) {
              mochiItems.forEach((m) => { m.velZ += 0.28; });
            }
            breathRaf = requestAnimationFrame(pollBreath);
          };
          breathRaf = requestAnimationFrame(pollBreath);
        } catch (_) {}
      });

      // Photo Upload
      const photoInput = document.getElementById('photoFileInput');
      document.getElementById('photoUploadBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        photoInput.click();
      });

      photoInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        files.forEach((file, idx) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
              const cvs = document.createElement('canvas');
              cvs.width = 512;
              cvs.height = 512;
              const c = cvs.getContext('2d');
              const side = Math.min(img.width, img.height);
              c.drawImage(img, (img.width - side) * 0.5, (img.height - side) * 0.5, side, side, 0, 0, 512, 512);
              const tex = new THREE.CanvasTexture(cvs);
              tex.encoding = THREE.sRGBEncoding;
              const card = photoCards[nextUploadSlot % photoCards.length];
              nextUploadSlot += 1;
              card.photoMat.map = tex;
              card.photoMat.needsUpdate = true;
              if (idx === 0) {
                setSpatialMode('nebula');
                state.focusedPhotoCard = card;
              }
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(file);
        });
        photoInput.value = '';
      });

      // Minimalist Note Modals
      const cardStudioModal = document.getElementById('cardStudioModal');
      const cardStudioForm = document.getElementById('cardStudioForm');
      const cardToInput = document.getElementById('cardToInput');
      const cardBodyInput = document.getElementById('cardBodyInput');
      const cardFromInput = document.getElementById('cardFromInput');
      const cardViewerModal = document.getElementById('cardViewerModal');
      const cardViewerSheet = document.getElementById('cardViewerSheet');
      let draftPaper = 'custard';
      let inspireIdx = 0;

      document.getElementById('topAddCardBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        cardViewerModal.classList.remove('open');
        cardStudioModal.classList.add('open');
        setTimeout(() => cardBodyInput.focus(), 70);
      });

      document.getElementById('cardStudioCloseBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        cardStudioModal.classList.remove('open');
      });

      cardStudioModal.addEventListener('click', (e) => {
        if (e.target === cardStudioModal) cardStudioModal.classList.remove('open');
      });

      document.querySelectorAll('.paper-dot').forEach((dot) => {
        dot.addEventListener('click', (e) => {
          e.stopPropagation();
          draftPaper = dot.dataset.paperPick || 'custard';
          cardStudioForm.setAttribute('data-paper', draftPaper);
          document.querySelectorAll('.paper-dot').forEach((d) => d.classList.toggle('active', d === dot));
        });
      });

      document.getElementById('cardInspireBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        const tpl = CARD_TEMPLATES[inspireIdx % CARD_TEMPLATES.length];
        inspireIdx += 1;
        cardToInput.value = tpl.to;
        cardBodyInput.value = tpl.body;
        cardFromInput.value = tpl.from;
        SoundEngine.playFoley('click');
      });

      cardStudioForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const entry = create3DHangingGreetingCard({
          to: cardToInput.value.trim() || '♡',
          body: cardBodyInput.value.trim() || '✦',
          from: cardFromInput.value.trim() || '—',
          paper: draftPaper,
          userCreated: true
        });
        saveUserCards();
        cardToInput.value = '';
        cardBodyInput.value = '';
        cardFromInput.value = '';
        cardStudioModal.classList.remove('open');

        const wp = new THREE.Vector3();
        entry.anchor.getWorldPosition(wp);
        spawnStardustBurst(wp, 22, true);
        SoundEngine.playFoley('reveal');
        pulseAura();
      });

      function openCardViewer(idx) {
        if (!greetingCards3D.length) return;
        const safe = ((idx % greetingCards3D.length) + greetingCards3D.length) % greetingCards3D.length;
        state.activeReadingCardIdx = safe;
        const d = greetingCards3D[safe].data;
        cardViewerSheet.setAttribute('data-paper', d.paper || 'custard');
        document.getElementById('viewerToText').textContent = d.to;
        document.getElementById('viewerBodyText').textContent = d.body;
        document.getElementById('viewerFromText').textContent = `— ${d.from}`;
        document.getElementById('viewerIndexText').textContent = `${safe + 1}/${greetingCards3D.length}`;
        cardStudioModal.classList.remove('open');
        cardViewerModal.classList.add('open');
        SoundEngine.playFoley('celesta', 0.65);
      }

      document.getElementById('topReadCardsBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        openCardViewer(greetingCards3D.length - 1);
      });

      document.getElementById('viewerPrevBtn').addEventListener('click', () => openCardViewer(state.activeReadingCardIdx - 1));
      document.getElementById('viewerNextBtn').addEventListener('click', () => openCardViewer(state.activeReadingCardIdx + 1));
      document.getElementById('viewerCloseBtn').addEventListener('click', () => cardViewerModal.classList.remove('open'));
      cardViewerModal.addEventListener('click', (e) => {
        if (e.target === cardViewerModal) cardViewerModal.classList.remove('open');
      });

      document.getElementById('viewerShareBtn').addEventListener('click', async () => {
        const entry = greetingCards3D[state.activeReadingCardIdx];
        if (!entry) return;
        const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(entry.data)))));
        const shareUrl = window.location.href.split('#')[0] + `#card=${encoded}`;
        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
            copied = true;
          }
        } catch (_) {}
        if (!copied) {
          const ta = document.createElement('textarea');
          ta.value = shareUrl;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          document.body.removeChild(ta);
        }
        pulseAura();
      });

      try {
        if (window.location.hash.startsWith('#card=')) {
          const parsed = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(window.location.hash.slice(6))))));
          if (parsed && parsed.body) {
            const added = create3DHangingGreetingCard(parsed);
            setTimeout(() => openCardViewer(added.index), 500);
          }
        }
      } catch (_) {}

      // Wordless Frameless Collector Artwork Poster (Exact Webpage 1 Gallery Aesthetic!)
      const postcardModal = document.getElementById('postcardModal');
      const postcardImg = document.getElementById('postcardPreviewImg');
      let latestPosterDataUrl = '';

      document.getElementById('postcardBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        SoundEngine.playFoley('reveal');
        pulseAura();

        renderer.render(scene, camera);
        const srcCanvas = renderer.domElement;
        const W = 900;
        const H = 1125;
        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const ctx = out.getContext('2d');

        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#fcfaf5');
        bg.addColorStop(1, '#ede4d2');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        const ix = 54, iy = 54, iw = W - 108, ih = H - 196, ir = 32;
        ctx.beginPath();
        ctx.moveTo(ix + ir, iy);
        ctx.arcTo(ix + iw, iy, ix + iw, iy + ih, ir);
        ctx.arcTo(ix + iw, iy + ih, ix, iy + ih, ir);
        ctx.arcTo(ix, iy + ih, ix, iy, ir);
        ctx.arcTo(ix, iy, ix + iw, iy, ir);
        ctx.closePath();
        ctx.clip();

        const scale = Math.max(iw / srcCanvas.width, ih / srcCanvas.height);
        const dw = srcCanvas.width * scale;
        const dh = srcCanvas.height * scale;
        ctx.drawImage(srcCanvas, ix + (iw - dw) * 0.5, iy + (ih - dh) * 0.5, dw, dh);
        ctx.restore();

        // 5 Signature Haute-Couture Palette Dots synced with active Color World
        const activePal = HAUTE_PALETTES[state.auroraIdx] || HAUTE_PALETTES[0];
        const swatches = activePal.swatches || ['#0B5D42', '#18A873', '#FFDF7D', '#E63958', '#FFF6EA'];
        const startX = W * 0.5 - ((swatches.length - 1) * 44) * 0.5;
        swatches.forEach((hex, idx) => {
          ctx.fillStyle = hex;
          ctx.beginPath();
          ctx.arc(startX + idx * 44, H - 76, 12, 0, Math.PI * 2);
          ctx.fill();
        });

        latestPosterDataUrl = out.toDataURL('image/png');
        postcardImg.src = latestPosterDataUrl;
        postcardModal.classList.add('open');
        if (typeof window.confetti === 'function') {
          window.confetti({ particleCount: 42, spread: 58, origin: { y: 0.65 } });
        }
      });

      document.getElementById('postcardDownloadBtn').addEventListener('click', () => {
        if (!latestPosterDataUrl) return;
        const a = document.createElement('a');
        a.href = latestPosterDataUrl;
        a.download = `mochitree-${state.glazeEdition}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        pulseAura();
      });

      document.getElementById('postcardCloseBtn').addEventListener('click', () => {
        postcardModal.classList.remove('open');
      });

      postcardModal.addEventListener('click', (e) => {
        if (e.target === postcardModal) postcardModal.classList.remove('open');
      });

      // Webcam Hand-Gesture Controller
      const gestureBtn = document.getElementById('gestureToggle');
      const webcamVideo = document.getElementById('webcamVideo');
      const handHud = document.getElementById('handHud');
      const handHudCanvas = document.getElementById('handHudCanvas');
      const hudCtx = handHudCanvas.getContext('2d');
      let mpHands = null;
      let camStream = null;
      let gestureRaf = 0;
      let busyFrame = false;

      gestureBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        wakeUI();
        SoundEngine.unlockAndEnable();
        pulseAura();

        if (state.gestureEnabled) {
          state.gestureEnabled = false;
          gestureBtn.classList.remove('active');
          handHud.classList.remove('visible');
          if (gestureRaf) cancelAnimationFrame(gestureRaf);
          if (camStream) {
            camStream.getTracks().forEach((t) => t.stop());
            camStream = null;
          }
          return;
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof window.Hands !== 'function') return;

        try {
          camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
          webcamVideo.srcObject = camStream;
          await webcamVideo.play();

          if (!mpHands) {
            mpHands = new window.Hands({
              locateFile: (file) => `vendor/hands/${file}`
            });
            mpHands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.55, minTrackingConfidence: 0.55 });
            mpHands.onResults((res) => {
              hudCtx.clearRect(0, 0, handHudCanvas.width, handHudCanvas.height);
              const lms = res && res.multiHandLandmarks;
              if (!lms || !lms.length) return;
              const lm = lms[0];
              hudCtx.fillStyle = '#f8ce46';
              lm.forEach((pt) => {
                hudCtx.beginPath();
                hudCtx.arc((1 - pt.x) * handHudCanvas.width, pt.y * handHudCanvas.height, 3, 0, Math.PI * 2);
                hudCtx.fill();
              });
              state.pointerNormX = ((1 - lm[8].x) - 0.5) * 2;
              state.pointerNormY = -(lm[8].y - 0.5) * 2;
              const openSpan = Math.hypot(lm[8].x - lm[0].x, lm[8].y - lm[0].y);
              if (openSpan > 0.36 && state.spatialMode === 'tree') setSpatialMode('nebula');
              else if (openSpan < 0.19 && state.spatialMode === 'nebula') setSpatialMode('tree');
            });
          }

          state.gestureEnabled = true;
          gestureBtn.classList.add('active');
          handHud.classList.add('visible');

          const loop = async () => {
            if (!state.gestureEnabled) return;
            if (webcamVideo.readyState >= 2 && !busyFrame) {
              busyFrame = true;
              try { await mpHands.send({ image: webcamVideo }); } catch (_) {}
              busyFrame = false;
            }
            gestureRaf = requestAnimationFrame(loop);
          };
          gestureRaf = requestAnimationFrame(loop);
        } catch (_) {}
      });

      // =========================================================================
      // 11. Direct 3D Raycasting: Brush Hover, Poke Belly, Pluck & Drag Tomato Characters
      // =========================================================================
      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      const dragPlane = new THREE.Plane();
      const dragHitWorld = new THREE.Vector3();
      const cursorTrail = [];
      let lastHoveredMochi = null;

      function updateNDC(clientX, clientY) {
        pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
        pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
        state.pointerNormX = pointerNDC.x;
        state.pointerNormY = pointerNDC.y;
      }

      container.addEventListener('pointerdown', (e) => {
        wakeUI();
        SoundEngine.unlockAndEnable();
        atelierDrawer.classList.remove('open');
        atelierToggle.classList.remove('active');

        updateNDC(e.clientX, e.clientY);
        state.lastDragX = e.clientX;
        state.lastDragY = e.clientY;
        state.movedDist = 0;

        raycaster.setFromCamera(pointerNDC, camera);

        const hits = raycaster.intersectObjects(mochiHitMeshes, false);
        if (hits.length > 0 && !state.sitPovActive) {
          const picked = hits[0].object.userData.mochiItem;
          if (picked) {
            state.draggedMochi = picked;
            picked.isDragged = true;
            const wp = new THREE.Vector3();
            picked.anchor.getWorldPosition(wp);
            const camDir = new THREE.Vector3();
            camera.getWorldDirection(camDir);
            dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), wp);
            picked.dragLocalTarget.copy(picked.curPos);
            picked.squishVel -= 3.2;
            SoundEngine.playFoley('extrude');
            container.classList.add('dragging');
            return;
          }
        }

        state.isDraggingScene = true;
        container.classList.add('dragging');
      });

      window.addEventListener('pointermove', (e) => {
        updateNDC(e.clientX, e.clientY);
        cursorTrail.push({ x: e.clientX, y: e.clientY, age: 0 });
        if (cursorTrail.length > 26) cursorTrail.shift();

        if (state.draggedMochi) {
          const dx = e.clientX - state.lastDragX;
          const dy = e.clientY - state.lastDragY;
          state.movedDist += Math.hypot(dx, dy);
          state.lastDragX = e.clientX;
          state.lastDragY = e.clientY;

          raycaster.setFromCamera(pointerNDC, camera);
          if (raycaster.ray.intersectPlane(dragPlane, dragHitWorld)) {
            const localPt = treeGroup.worldToLocal(dragHitWorld.clone());
            localPt.y = clamp(localPt.y, 0.55, 8.6);
            state.draggedMochi.dragLocalTarget.copy(localPt);
          }
          return;
        }

        if (state.isDraggingScene) {
          const dx = e.clientX - state.lastDragX;
          const dy = e.clientY - state.lastDragY;
          state.movedDist += Math.hypot(dx, dy);
          state.lastDragX = e.clientX;
          state.lastDragY = e.clientY;

          if (state.sitPovActive) {
            state.sitLookYaw = clamp(state.sitLookYaw - dx * 0.0045, -1.35, 1.35);
            state.sitLookPitch = clamp(state.sitLookPitch - dy * 0.0038, -0.15, 0.88);
          } else {
            state.yaw += dx * 0.0065;
            state.yawVel = dx * 0.0022;
            state.targetPitchOffset = clamp(state.targetPitchOffset + dy * 0.004, -0.45, 0.65);
          }
          return;
        }

        raycaster.setFromCamera(pointerNDC, camera);
        const hoverHits = raycaster.intersectObjects([starHitMesh, ...mochiHitMeshes, ...greetingCardHits, ...photoHitMeshes], false);
        container.classList.toggle('hovering-interactive', hoverHits.length > 0);

        if (hoverHits.length > 0 && hoverHits[0].object.userData.mochiItem) {
          const m = hoverHits[0].object.userData.mochiItem;
          if (m !== lastHoveredMochi) {
            lastHoveredMochi = m;
            m.squishVel -= 2.2 * (0.5 + state.bounciness * 0.6);
            m.velZ += (Math.random() - 0.5) * 2.6;
            SoundEngine.playFoley('celesta', m.hNorm);
          }
        } else {
          lastHoveredMochi = null;
        }
      });

      window.addEventListener('pointerup', (e) => {
        container.classList.remove('dragging');

        if (state.draggedMochi) {
          const m = state.draggedMochi;
          m.isDragged = false;
          state.draggedMochi = null;
          tetherLine.visible = false;

          if (state.movedDist < 7) {
            pokeMochi(m);
          } else {
            m.squishVel -= 4.8 * (0.6 + state.bounciness * 0.7);
            m.velZ += 3.2;
            SoundEngine.playFoley('bounce', m.hNorm);
          }
          return;
        }

        if (state.isDraggingScene) {
          state.isDraggingScene = false;
          if (state.movedDist < 6) {
            updateNDC(e.clientX, e.clientY);
            raycaster.setFromCamera(pointerNDC, camera);

            if (raycaster.intersectObject(starHitMesh, false).length > 0) {
              triggerMochiDominoWave();
              const wp = new THREE.Vector3();
              starGroup.getWorldPosition(wp);
              spawnStardustBurst(wp, 32, false);
              return;
            }

            const cardHits = raycaster.intersectObjects(greetingCardHits, false);
            if (cardHits.length > 0) {
              openCardViewer(cardHits[0].object.userData.greetingCardIdx);
              return;
            }

            if (state.gatherActive) {
              const cupHits = raycaster.intersectObjects(partyCupHits, false);
              if (cupHits.length > 0) {
                const sIdx = cupHits[0].object.userData.partySeatIdx;
                const seat = partySeats[sIdx];
                if (seat) {
                  seat.occupied = !seat.occupied;
                  if (mochiItems[sIdx]) {
                    mochiItems[sIdx].hopVel = 2.8;
                    mochiItems[sIdx].squishVel = -3.8;
                  }
                  SoundEngine.playFoley('celesta', sIdx / 12);
                  syncNavigationUI();
                }
                return;
              }
            }

            const pHits = raycaster.intersectObjects(photoHitMeshes, false);
            if (pHits.length > 0) {
              const pc = pHits[0].object.userData.photoCard;
              state.focusedPhotoCard = state.focusedPhotoCard === pc ? null : pc;
              SoundEngine.playFoley('celesta', 0.5);
              return;
            }
            if (state.focusedPhotoCard) {
              state.focusedPhotoCard = null;
              return;
            }

            const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
            const lakePt = new THREE.Vector3();
            if (raycaster.ray.intersectPlane(groundPlane, lakePt) && lakePt.length() < 16) {
              triggerIceRipple(lakePt.x, lakePt.z);
              SoundEngine.playFoley('celesta', 0.3);
            }
          }
        }
      });

      container.addEventListener('wheel', (e) => {
        e.preventDefault();
        wakeUI();
        CAMERA_LENSES[state.lensIdx].dist = clamp(CAMERA_LENSES[state.lensIdx].dist + e.deltaY * 0.005, 5.0, 16.5);
      }, { passive: false });

      window.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.code === 'Space') {
          e.preventDefault();
          runAnimatedLeverDispense();
        } else if (e.key === '1') setSpatialMode('tree');
        else if (e.key === '2') setSpatialMode('heart');
        else if (e.key === '3') setSpatialMode('scatter');
        else if (e.key === '4') setSpatialMode('nebula');
        else if (e.key === '5') setSpatialMode('vortex');
        else if (e.key.toLowerCase() === 'w') triggerMochiDominoWave();
      });

      // =========================================================================
      // 12. Responsive Resize & 60fps Master Render Loop
      // =========================================================================
      function handleResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        foliageUniforms.uPixelRatio.value = dpr;
        overlayCanvas.width = Math.round(w * dpr);
        overlayCanvas.height = Math.round(h * dpr);
      }
      handleResize();
      window.addEventListener('resize', handleResize);

      const clock = new THREE.Clock();
      const dummyObj = new THREE.Object3D();
      const tmpWorldPos = new THREE.Vector3();

      function animate() {
        requestAnimationFrame(animate);

        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        skyUniforms.uTime.value = elapsed;
        iceUniforms.uTime.value = elapsed;
        foliageUniforms.uTime.value = elapsed;
        for (let rIdx = 0; rIdx < ribbonUniformsList.length; rIdx++) {
          ribbonUniformsList[rIdx].uTime.value = elapsed;
        }

        // Auto-Chromatic Symphony Cycle
        if (state.autoSymphony) {
          state.symphonyClock += dt;
          if (state.symphonyClock >= 5.2) {
            state.symphonyClock = 0;
            applyHautePalette((state.auroraIdx + 1) % HAUTE_PALETTES.length, true);
          }
        }

        // Silky-Smooth Apple Color Interpolation Across Sky, Lake, Foliage, Ribbons, Lights & Jewels
        const cRate = Math.min(1, dt * 2.8);
        skyUniforms.uTopColor.value.lerp(paletteTargets.skyTop, cRate);
        skyUniforms.uMidColor.value.lerp(paletteTargets.skyMid, cRate);
        skyUniforms.uAuroraA.value.lerp(paletteTargets.auroraA, cRate);
        skyUniforms.uAuroraB.value.lerp(paletteTargets.auroraB, cRate);
        skyUniforms.uAuroraC.value.lerp(paletteTargets.auroraC, cRate);

        iceUniforms.uLakeGlowA.value.lerp(paletteTargets.lakeGlow, cRate);
        iceUniforms.uLakeGlowB.value.lerp(paletteTargets.lakeSecondary, cRate);

        foliageUniforms.uPal0.value.lerp(paletteTargets.foliage[0], cRate);
        foliageUniforms.uPal1.value.lerp(paletteTargets.foliage[1], cRate);
        foliageUniforms.uPal2.value.lerp(paletteTargets.foliage[2], cRate);
        foliageUniforms.uPal3.value.lerp(paletteTargets.foliage[3], cRate);
        foliageUniforms.uPal4.value.lerp(paletteTargets.foliage[4], cRate);
        foliageUniforms.uPal5.value.lerp(paletteTargets.foliage[5], cRate);

        ribbonUniformsList[0].uColor.value.lerp(paletteTargets.ribbons[0], cRate);
        ribbonUniformsList[1].uColor.value.lerp(paletteTargets.ribbons[1], cRate);
        ribbonUniformsList[2].uColor.value.lerp(paletteTargets.ribbons[2], cRate);
        fairyPearlMat.color.lerp(paletteTargets.ribbons[0], cRate);

        for (let jm = 0; jm < jewelMaterials.length; jm++) {
          jewelMaterials[jm].color.lerp(paletteTargets.jewels[jm], cRate);
          jewelMaterials[jm].emissive.lerp(paletteTargets.jewels[jm], cRate);
        }

        starCoreMat.color.lerp(paletteTargets.starCore, cRate);
        starCoreMat.emissive.lerp(paletteTargets.starEmissive, cRate);
        starHalo.material.color.lerp(paletteTargets.starEmissive, cRate);
        coreTreeLight.color.lerp(paletteTargets.foliage[3], cRate);
        rimLightLeft.color.lerp(paletteTargets.foliage[2], cRate);
        rimLightRight.color.lerp(paletteTargets.foliage[4], cRate);

        for (let cg = 0; cg < coreGlowSprites.length; cg++) {
          coreGlowSprites[cg].material.color.lerp(paletteTargets.foliage[cg % 2 === 0 ? 3 : 4], cRate);
        }

        state.auroraBoost = lerp(state.auroraBoost, 0, dt * 1.8);
        skyUniforms.uBoost.value = state.auroraBoost;

        if (!state.isDraggingLever && state.leverPull > 0.002) {
          updateLeverVisuals(lerp(state.leverPull, 0, Math.min(1, dt * 10)));
        }

        if (state.nozzleVis > 0.01) {
          nozzleGroup.visible = true;
          if (!state.isDraggingLever) {
            state.nozzleVis = Math.max(0, state.nozzleVis - dt * 0.72);
          }
          const nzScale = smoothstep(0, 0.25, state.nozzleVis);
          nozzleGroup.scale.setScalar(nzScale);
          nozzleGroup.position.set(0, STAR_HOME_Y + 0.95 + Math.sin(elapsed * 3.2) * 0.03, 0.25);
        } else {
          nozzleGroup.visible = false;
        }

        const mRate = Math.min(1, dt * 4.2);
        state.heartBlend   = lerp(state.heartBlend,   state.spatialMode === 'heart'   ? 1 : 0, mRate);
        state.scatterBlend = lerp(state.scatterBlend, state.spatialMode === 'scatter' ? 1 : 0, mRate);
        state.nebulaBlend  = lerp(state.nebulaBlend,  state.spatialMode === 'nebula'  ? 1 : 0, mRate);
        state.vortexBlend  = lerp(state.vortexBlend,  state.spatialMode === 'vortex'  ? 1 : 0, mRate);

        foliageUniforms.uHeart.value   = state.heartBlend;
        foliageUniforms.uScatter.value = state.scatterBlend;
        foliageUniforms.uNebula.value  = state.nebulaBlend;
        foliageUniforms.uVortex.value  = state.vortexBlend;

        const nonTree = clamp(state.heartBlend + state.scatterBlend + state.nebulaBlend + state.vortexBlend, 0, 1);
        ribbonUniformsList[0].uOpacity.value = 0.62 * (1 - nonTree);
        ribbonUniformsList[1].uOpacity.value = 0.50 * (1 - nonTree);
        ribbonUniformsList[2].uOpacity.value = 0.44 * (1 - nonTree);
        fairyPearlMat.opacity = (0.72 + 0.22 * Math.sin(elapsed * 3.2)) * (1 - nonTree);
        pedestalGroup.visible = nonTree < 0.65;
        for (let cg = 0; cg < coreGlowSprites.length; cg++) {
          coreGlowSprites[cg].visible = nonTree < 0.7;
        }

        // Morph & Shimmer the 156 Physical 3D Couture Jewel Ornaments
        for (let j = 0; j < coutureJewels.length; j++) {
          const jw = coutureJewels[j];
          const jTarget = jw.treeSlot.clone();
          if (state.heartBlend > 0.005) jTarget.lerp(jw.heartSlot, state.heartBlend);
          if (state.scatterBlend > 0.005) jTarget.lerp(jw.scatterSlot, state.scatterBlend);
          if (state.nebulaBlend > 0.005) jTarget.lerp(jw.nebulaSlot, state.nebulaBlend);
          if (state.vortexBlend > 0.005) jTarget.lerp(jw.vortexSlot, state.vortexBlend);
          jw.curPos.lerp(jTarget, Math.min(1, dt * 6.2));
          jw.holder.position.copy(jw.curPos);
          jw.holder.position.y += Math.sin(elapsed * 2.0 + jw.phase) * 0.018;
          if (jw.isDiamond) {
            jw.holder.rotation.y = elapsed * 0.9 + jw.phase;
          }
        }

        state.globeAlpha = lerp(state.globeAlpha, state.snowGlobeEnabled ? 0.22 : 0.0, dt * 4);
        snowGlobeMesh.material.opacity = state.globeAlpha;
        if (state.globeAlpha < 0.005 && !state.snowGlobeEnabled) snowGlobeMesh.visible = false;

        state.gatherBlend = lerp(state.gatherBlend, (state.spatialMode === 'tree' && state.gatherActive) ? 1 : 0, dt * 4.5);
        partyTableGroup.visible = state.gatherBlend > 0.02;
        partyTableGroup.scale.setScalar(Math.max(0.01, state.gatherBlend));

        // Update Live Gaze-Tracking Black Pupils & Eyelid Blinks on the Shared 3x3 Turntable Atlas!
        state.smoothLookX = lerp(state.smoothLookX, state.pointerNormX, Math.min(1, dt * 8.5));
        state.smoothLookY = lerp(state.smoothLookY, -state.pointerNormY, Math.min(1, dt * 8.5));

        if (elapsed >= state.nextBlinkAt) {
          const bPhase = (elapsed - state.nextBlinkAt) / 0.16;
          if (bPhase <= 1.0) {
            state.blinkAmount = Math.sin(bPhase * Math.PI);
          } else {
            state.blinkAmount = 0;
            state.nextBlinkAt = elapsed + 2.6 + Math.random() * 2.8;
          }
        }
        updateMochiTurntableAtlas(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, false);

        // Tree Orbit & Camera Framing
        if (!state.isDraggingScene && !state.draggedMochi && !state.sitPovActive) {
          state.yawVel = lerp(state.yawVel, 0.0018, dt * 2.2);
          state.yaw += state.yawVel;
        }
        state.pitchOffset = lerp(state.pitchOffset, state.targetPitchOffset, dt * 5);
        worldPivot.rotation.y = state.yaw;

        starGroup.rotation.y = elapsed * 0.78;
        starRingOuter.rotation.x = Math.sin(elapsed * 0.9) * 0.55;
        starRingOuter.rotation.y = elapsed * 1.35;
        starRingInner.rotation.z = -elapsed * 1.65;
        starHalo.scale.setScalar(2.50 + Math.sin(elapsed * 3.4) * 0.20);
        starFlareStreak.material.opacity = 0.42 + 0.18 * Math.sin(elapsed * 2.7);

        state.sitPovBlend = lerp(state.sitPovBlend, state.sitPovActive ? 1 : 0, dt * 4.5);
        const lens = CAMERA_LENSES[state.lensIdx] || CAMERA_LENSES[0];
        const portraitBoost = camera.aspect < 0.85 ? 2.4 : 0.0;
        state.camDistCur = lerp(state.camDistCur, lens.dist + portraitBoost, dt * 4.5);
        state.camYCur = lerp(state.camYCur, lens.camY + state.pitchOffset * 2.2, dt * 4.5);
        state.lookYCur = lerp(state.lookYCur, lens.lookY, dt * 4.5);

        const orbitPos = new THREE.Vector3(0, state.camYCur, state.camDistCur);
        const orbitLook = new THREE.Vector3(0, state.lookYCur, 0);

        if (state.sitPovBlend > 0.005) {
          const seatAng = state.yaw;
          const povPos = new THREE.Vector3(Math.sin(seatAng) * 4.35, 0.92, Math.cos(seatAng) * 4.35);
          const lookAng = seatAng + Math.PI + state.sitLookYaw;
          const povLook = new THREE.Vector3(
            povPos.x + Math.sin(lookAng) * 4.5,
            1.45 + state.sitLookPitch * 5.2,
            povPos.z + Math.cos(lookAng) * 4.5
          );
          camera.position.lerpVectors(orbitPos, povPos, state.sitPovBlend);
          camera.lookAt(orbitLook.clone().lerp(povLook, state.sitPovBlend));
        } else {
          camera.position.copy(orbitPos);
          camera.lookAt(orbitLook);
        }

        worldPivot.updateMatrixWorld();

        // Update All 64–108 1:1 Tomato Character Ornaments (360° Turntable Angle + Rheological Squish!)
        const stiffness = 135 + state.wiggleTempo * 195;
        const damping = 11.5 - state.bounciness * 7.6;
        const wiggleFreq = 2.4 + state.wiggleTempo * 3.8;

        for (let i = 0; i < mochiItems.length; i++) {
          const m = mochiItems[i];

          let baseSlot = m.hangSlot;
          if (state.nailongPose === 'neat') baseSlot = m.neatSlot;
          else if (state.nailongPose === 'stack') baseSlot = m.stackSlot;

          const inPartySeat = (m.index < 12 && state.gatherBlend > 0.01 && partySeats[m.index].occupied);
          if (inPartySeat) {
            baseSlot = baseSlot.clone().lerp(m.gatherSlot, state.gatherBlend);
          }

          const targetPos = baseSlot.clone();
          if (state.heartBlend > 0.005) targetPos.lerp(m.heartSlot, state.heartBlend);
          if (state.scatterBlend > 0.005) targetPos.lerp(m.scatterSlot, state.scatterBlend);
          if (state.nebulaBlend > 0.005) targetPos.lerp(m.nebulaSlot, state.nebulaBlend);
          if (state.vortexBlend > 0.005) targetPos.lerp(m.vortexSlot, state.vortexBlend);

          if (m.flightT < 1.0) {
            m.flightT = Math.min(1.0, m.flightT + dt * 2.4);
            const ft = smoothstep(0, 1, m.flightT);
            m.curPos.lerpVectors(m.flightFrom, targetPos, ft);
            m.curPos.y += Math.sin(ft * Math.PI) * 1.05;
          } else if (m.isDragged) {
            m.curPos.lerp(m.dragLocalTarget, Math.min(1, dt * 16));
            const posArr = tetherGeo.attributes.position.array;
            posArr[0] = targetPos.x; posArr[1] = targetPos.y; posArr[2] = targetPos.z;
            posArr[3] = m.curPos.x; posArr[4] = m.curPos.y; posArr[5] = m.curPos.z;
            tetherGeo.attributes.position.needsUpdate = true;
            tetherLine.visible = true;
          } else {
            m.curPos.lerp(targetPos, Math.min(1, dt * 6.8));
          }

          m.hopVel -= 14.5 * m.hopOffset * dt;
          m.hopVel *= Math.exp(-5.5 * dt);
          m.hopOffset += m.hopVel * dt;

          m.anchor.position.set(m.curPos.x, m.curPos.y + m.hopOffset, m.curPos.z);

          // Harmonic Squish & Pendulum Roll Physics
          const sqForce = -stiffness * m.squish - damping * m.squishVel;
          m.squishVel += sqForce * dt;
          m.squish = clamp(m.squish + m.squishVel * dt, -0.42, 0.48);

          m.velZ += (-26 * m.angZ - 3.6 * m.velZ) * dt;
          m.angZ = clamp(m.angZ + m.velZ * dt, -0.58, 0.58);
          m.spinAngle = lerp(m.spinAngle, m.spinTarget, Math.min(1, dt * 6.5));

          m.curScale = lerp(m.curScale, m.baseScale, Math.min(1, dt * 6));
          m.rig.root.scale.setScalar(m.curScale);

          // Hide hanging gold thread when seated on mirror lake, stacked, or at party circle
          const hideThread = state.scatterBlend > 0.4 || state.nailongPose === 'stack' || (inPartySeat && state.gatherBlend > 0.4);
          m.rig.clasp.visible = !hideThread;
          m.rig.thread.visible = !hideThread;

          // Billboard faces camera horizontally while preserving pendulum roll!
          tmpWorldPos.copy(m.anchor.position).applyMatrix4(treeGroup.matrixWorld);
          const toCamX = camera.position.x - tmpWorldPos.x;
          const toCamZ = camera.position.z - tmpWorldPos.z;
          const toCamLen = Math.max(0.001, Math.hypot(toCamX, toCamZ));
          const vx = toCamX / toCamLen;
          const vz = toCamZ / toCamLen;

          const worldBillboardYaw = Math.atan2(vx, vz);
          const idleRoll = Math.sin(elapsed * (1.3 + state.wiggleTempo) + m.wavePhase) * 0.045;
          const organicRoll = (state.nailongPose === 'hang' && nonTree < 0.3) ? Math.sin(i * 2.1) * 0.05 : 0;
          m.rig.billboard.rotation.set(0, worldBillboardYaw - state.yaw, m.angZ + idleRoll + organicRoll);

          // Compute Exact 360° Turntable Frame Index [0..8] + Horizontal Mirroring!
          const localOutYaw = Math.atan2(m.curPos.x, m.curPos.z) + (inPartySeat && state.gatherBlend > 0.5 ? Math.PI : 0);
          const tomatoWorldYaw = localOutYaw + state.yaw + m.spinAngle;
          const fx = Math.sin(tomatoWorldYaw);
          const fz = Math.cos(tomatoWorldYaw);

          // Dot with camera direction V = (vx, vz) and screen-right R = (vz, -vx)
          const dotFV = clamp(fx * vx + fz * vz, -1, 1);
          const dotFRight = fx * vz - fz * vx;
          const angleDeg = Math.acos(clamp(-dotFV, -1, 1)) * (180 / Math.PI); // 0° Back -> 90° Side -> 180° Front

          const u = m.rig.shaderMat.uniforms;
          u.uAngleIdx.value = clamp(angleDeg / 22.5, 0.0, 8.0);
          u.uFlipX.value = dotFRight < 0 ? 1.0 : 0.0;
          u.uSquish.value = m.squish + Math.sin(elapsed * 2.2 + m.wavePhase) * 0.035;
          u.uSwayPhase.value = elapsed * wiggleFreq + m.wavePhase;
          u.uWiggleAmp.value = 0.014 + state.wiggleTempo * 0.022 + Math.abs(m.velZ) * 0.008;

          if (m.mirrorSprite) {
            m.mirrorSprite.position.set(m.curPos.x, m.curPos.y * 0.72, m.curPos.z);
          }
        }

        if (partyTableGroup.visible) {
          partySeats.forEach((seat, sIdx) => {
            seat.steam.visible = seat.occupied;
            seat.steam.position.y = 0.20 + ((elapsed * 0.25 + sIdx * 0.13) % 0.22);
            seat.steam.material.opacity = seat.occupied ? 0.44 : 0;
          });
        }

        photoCards.forEach((pc) => {
          if (state.focusedPhotoCard === pc) {
            const frontDir = new THREE.Vector3(0, 0, -3.4).applyQuaternion(camera.quaternion).add(camera.position);
            pc.root.position.lerp(frontDir, Math.min(1, dt * 7));
            pc.root.quaternion.slerp(camera.quaternion, Math.min(1, dt * 7));
            pc.curScale = lerp(pc.curScale, 1.32, Math.min(1, dt * 7));
          } else {
            const localTarget = pc.treeSlot.clone().lerp(pc.nebulaSlot, state.nebulaBlend);
            const worldTarget = localTarget.applyMatrix4(worldPivot.matrixWorld);
            pc.root.position.lerp(worldTarget, Math.min(1, dt * 6));
            dummyObj.position.copy(pc.root.position);
            dummyObj.lookAt(camera.position);
            pc.root.quaternion.slerp(dummyObj.quaternion, Math.min(1, dt * 6));
            const targetSc = state.nebulaBlend > 0.3 ? 0.86 : 0.22;
            pc.curScale = lerp(pc.curScale, targetSc, Math.min(1, dt * 6));
          }
          pc.root.scale.setScalar(pc.curScale);
        });

        greetingCards3D.forEach((gc, idx) => {
          gc.anchor.visible = nonTree < 0.5;
          gc.anchor.rotation.z = Math.sin(elapsed * 1.8 + idx) * 0.08;
          gc.anchor.rotation.y = Math.atan2(gc.treeSlot.x, gc.treeSlot.z);
        });

        const posAttr = snowGeo.attributes.position;
        const pArr = posAttr.array;
        const speedMul = state.weatherMode === 3 ? 2.6 : (state.weatherMode === 2 ? -0.55 : 1.0);
        for (let i = 0; i < SNOW_COUNT; i++) {
          const i3 = i * 3;
          pArr[i3 + 1] -= snowVel[i * 2] * speedMul * dt;
          pArr[i3] += Math.sin(elapsed * 0.9 + snowVel[i * 2 + 1]) * 0.22 * dt;
          if (pArr[i3 + 1] < 0.05) pArr[i3 + 1] = 12.8;
          if (pArr[i3 + 1] > 13.0) pArr[i3 + 1] = 0.2;
        }
        posAttr.needsUpdate = true;

        for (let i = emberBursts.length - 1; i >= 0; i--) {
          const b = emberBursts[i];
          b.age += dt;
          if (b.age >= b.life) {
            scene.remove(b.sprite);
            b.sprite.material.dispose();
            emberBursts.splice(i, 1);
            continue;
          }
          b.vy -= 3.2 * dt;
          b.sprite.position.x += b.vx * dt;
          b.sprite.position.y += b.vy * dt;
          b.sprite.position.z += b.vz * dt;
          b.sprite.material.opacity = 1 - b.age / b.life;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
        for (let i = cursorTrail.length - 1; i >= 0; i--) {
          cursorTrail[i].age += dt;
          if (cursorTrail[i].age > 0.36) cursorTrail.splice(i, 1);
        }
        if (cursorTrail.length > 2) {
          for (let i = 1; i < cursorTrail.length; i++) {
            const p0 = cursorTrail[i - 1];
            const p1 = cursorTrail[i];
            const alpha = (1 - p1.age / 0.36) * 0.48;
            const trCol = foliageUniforms.uPal3.value;
            overlayCtx.strokeStyle = `rgba(${Math.round(trCol.r * 255)}, ${Math.round(trCol.g * 255)}, ${Math.round(trCol.b * 255)}, ${alpha.toFixed(3)})`;
            overlayCtx.lineWidth = (1 - p1.age / 0.36) * 3.5 * dpr;
            overlayCtx.lineCap = 'round';
            overlayCtx.beginPath();
            overlayCtx.moveTo(p0.x * dpr, p0.y * dpr);
            overlayCtx.lineTo(p1.x * dpr, p1.y * dpr);
            overlayCtx.stroke();
          }
        }

        renderer.render(scene, camera);
      }

      animate();
      setTimeout(pulseAura, 350);
    })();
