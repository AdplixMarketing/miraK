/* Architectural 3D walk-through evening gallery for Mira K.
   Museum spotlight architecture with PBR materials, procedural linen/oak/gold surfaces,
   carved-wood silhouette cutouts, volumetric spot cones, and damped camera physics. */
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const SITE = window.SITE || {}, WORKS = window.WORKS || [];
const stage = document.querySelector('.gallery');
const canvas = document.getElementById('gallery-canvas');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ROOMS = (SITE.rooms || [])
  .map(name => ({ name, works: WORKS.filter(w => w.subject === name).slice(0, 10) }))
  .filter(r => r.works.length);

/* Architectural dimensions (meters). Paintings scale gently so brushwork reads clearly on screen. */
const W = 9.6, D = 7.4, H = 3.9, T = 0.44;
const DOOR_W = 2.15, DOOR_H = 2.95;
const EYE = 1.56, HANG = 1.62, INCH = 0.0254 * 2.45;
const TRACK = 1.45, TRACK_LONG = 1.25;
const cx = i => i * W;
const money = n => '$' + Number(n).toLocaleString('en-US');

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function deepestPigment(w) {
  const p = ((w && w.pigments) || []).slice().sort((a, b) => lum(a.hex) - lum(b.hex))[0];
  return p && 1.05 / (lum(p.hex) + 0.05) >= 4.5 ? p.hex : '#1C2421';
}

function fail(err) {
  if (err) console.error('[Mira K 3D Gallery]', err);
  stage.classList.add('is-flat');
  const flat = document.querySelector('.gallery-flat');
  if (flat && ROOMS.length) {
    const reason = err && err.message ? err.message : 'WebGL is disabled or unavailable in this browser.';
    flat.innerHTML = `
      <div class="gallery-flat-head">
        <div>
          <h2>The gallery</h2>
          <p class="muted">3D walk-through could not start in this browser (${reason}). You can still browse the rooms below or view every piece on one page.</p>
        </div>
        <a class="button" href="paintings.html">See all paintings</a>
      </div>
      <div class="gallery-flat-rooms">
        ${ROOMS.map(r => `
          <section class="gallery-flat-room">
            <h3>${r.name}</h3>
            <div class="gallery-flat-strip">
              ${r.works.map(w => `
                <a class="gallery-flat-card" href="work.html?id=${encodeURIComponent(w.id)}">
                  <img src="${w.image}" alt="${w.alt}" loading="lazy">
                  <span class="gallery-flat-title">${w.title}</span>
                  <span class="gallery-flat-meta">${w.medium}, ${w.size.w} × ${w.size.h} in</span>
                </a>
              `).join('')}
            </div>
          </section>
        `).join('')}
      </div>
    `;
  }
}

let activeCanvas = canvas;
function createRenderer() {
  if (!ROOMS.length) throw new Error('No gallery rooms found in data/works.js');
  const attempts = [
    { antialias: true, powerPreference: 'high-performance' },
    { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
    { antialias: false, alpha: false, depth: true, stencil: false, failIfMajorPerformanceCaveat: false }
  ];
  let lastErr = null;
  for (let i = 0; i < attempts.length; i++) {
    try {
      if (i > 0) {
        const fresh = activeCanvas.cloneNode(false);
        activeCanvas.replaceWith(fresh);
        activeCanvas = fresh;
      }
      return new THREE.WebGLRenderer({ canvas: activeCanvas, ...attempts[i] });
    } catch (e) {
      lastErr = e;
    }
  }
  const fresh = activeCanvas.cloneNode(false);
  activeCanvas.replaceWith(fresh);
  activeCanvas = fresh;
  const ctx = activeCanvas.getContext('webgl2') || activeCanvas.getContext('webgl') || activeCanvas.getContext('experimental-webgl');
  if (ctx) return new THREE.WebGLRenderer({ canvas: activeCanvas, context: ctx });
  throw lastErr || new Error('WebGL context unavailable');
}

let renderer;
try {
  renderer = createRenderer();
} catch (e) { fail(e); }

if (renderer) start().catch(fail);

async function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.09;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#232321');

  const camera = new THREE.PerspectiveCamera(50, 1, 0.18, 65);
  camera.rotation.order = 'YXZ';

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();
  let dirty = true;

  const P = 156; /* pixels per meter in architectural wall bakes */
  const n = ROOMS.length;
  const x0 = -W / 2, x1 = cx(n - 1) + W / 2, mid = (x0 + x1) / 2, len = x1 - x0;
  const seg = (D - DOOR_W) / 2;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return c; };
  const asTex = (c, isColor = true) => {
    const t = new THREE.CanvasTexture(c);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };

  try {
    await document.fonts.load('600 64px "Bricolage Grotesque"');
    await document.fonts.load('400 40px "Bricolage Grotesque"');
  } catch (e) {}

  /* Procedural PMREM architectural gallery environment for realistic PBR sheen on frames, oak, varnish & gold leaf */
  function buildGalleryEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#2E2E2B');
    const panel = (w, h, color, x, y, z, rx, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); envScene.add(m);
    };
    panel(8, 5, '#FFF8EC', 0, 5, 0, Math.PI / 2, 0);
    panel(12, 5, '#8A8882', 0, 1.5, -6, 0, 0);
    panel(12, 5, '#767570', 0, 1.5, 6, 0, Math.PI);
    panel(10, 5, '#82807A', -6, 1.5, 0, 0, Math.PI / 2);
    panel(10, 5, '#82807A', 6, 1.5, 0, 0, -Math.PI / 2);
    panel(12, 12, '#343432', 0, -3, 0, -Math.PI / 2, 0);
    for (let k = -2; k <= 2; k++) {
      const sp = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: '#FFF0D2' }));
      sp.position.set(k * 2.1, 4.2, -3.5); sp.lookAt(k * 2.1, 1.5, -5.5); envScene.add(sp);
    }
    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }
  scene.environment = buildGalleryEnv();

  /* Procedural micro-textures: silky lime plaster grain, linen canvas normal, white oak wood grain */
  const plasterGrain = (() => {
    const c = mkCanvas(512, 512), g = c.getContext('2d'), d = g.createImageData(512, 512);
    for (let k = 0; k < d.data.length; k += 4) {
      const v = 135 + Math.random() * 96;
      d.data[k] = v; d.data[k + 1] = v; d.data[k + 2] = v - 2; d.data[k + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return c;
  })();

  function buildCanvasNormal() {
    const size = 256, c = mkCanvas(size, size), g = c.getContext('2d'), d = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const wx = Math.sin(x * Math.PI * 0.5) * 0.55;
        const wy = Math.sin(y * Math.PI * 0.5) * 0.55;
        const grain = (Math.sin(x * 0.23 + y * 0.09) + Math.cos(y * 0.31 - x * 0.07)) * 0.25;
        const nx = (wx + grain) * 0.22;
        const ny = (wy - grain * 0.6) * 0.22;
        const idx = (y * size + x) * 4;
        d.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        d.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        d.data[idx + 2] = 248;
        d.data[idx + 3] = 255;
      }
    }
    g.putImageData(d, 0, 0);
    const t = asTex(c, false);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    return t;
  }
  const canvasNormal = buildCanvasNormal();

  function buildOakTextures() {
    const w = 512, h = 256, c = mkCanvas(w, h), g = c.getContext('2d');
    g.fillStyle = '#B89B74';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const wave = Math.sin(y * 0.14) * 6 + Math.sin(y * 0.043) * 10;
      const shade = Math.sin((y + wave) * 0.28) * 14 + (Math.random() - 0.5) * 8;
      g.fillStyle = shade > 0 ? `rgba(235,212,174,${shade / 95})` : `rgba(88,62,36,${-shade / 85})`;
      g.fillRect(0, y, w, 1.5);
    }
    for (let k = 0; k < 220; k++) {
      g.fillStyle = `rgba(74,52,32,${0.05 + Math.random() * 0.11})`;
      g.fillRect(Math.random() * w, Math.random() * h, 18 + Math.random() * 75, 1);
    }
    const diff = asTex(c, true);
    diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
    return diff;
  }
  const oakTex = buildOakTextures();

  /* Curate painting placement per room */
  const hangs = [];
  const side = i => ({ lx: cx(i) - W / 2 + (i === 0 ? 0 : T / 2), rx: cx(i) + W / 2 - (i === n - 1 ? 0 : T / 2) });
  ROOMS.forEach((r, i) => {
    const c = cx(i), zs = DOOR_W / 2 + seg / 2, { lx, rx } = side(i);
    const add = (work, pos, normal, wall, u) => {
      /* a photo of a different shape than the real size is fitted inside it, never stretched */
      const { size, photo } = work, k = photo ? Math.min(size.w / photo.w, size.h / photo.h) : 1;
      const { w, h } = photo || size;
      hangs.push({ work, pos, normal, wall, u, room: i, w: w * k * INCH, h: h * k * INCH });
    };
    const back = r.works.slice(0, 3), rest = r.works.slice(3);
    const span = back.length === 2 ? 3.2 : Math.min(2.95, (W - 1.8) / back.length);
    back.forEach((w, k) => {
      const x = c + (k - (back.length - 1) / 2) * span;
      add(w, V(x, HANG, -D / 2), V(0, 0, 1), 'back', x - (c - W / 2));
    });
    const slots = [
      [V(lx, HANG, -zs), V(1, 0, 0), 'left', D / 2 + zs],
      [V(rx, HANG, -zs), V(-1, 0, 0), 'right', D / 2 - zs],
      [V(lx, HANG, zs), V(1, 0, 0), 'left', D / 2 - zs],
      [V(rx, HANG, zs), V(-1, 0, 0), 'right', D / 2 + zs],
      [V(c, HANG, D / 2), V(0, 0, -1), 'front', W / 2],
      [V(c - 2.9, HANG, D / 2), V(0, 0, -1), 'front', W / 2 + 2.9],
      [V(c + 2.9, HANG, D / 2), V(0, 0, -1), 'front', W / 2 - 2.9]
    ];
    rest.forEach((w, k) => { if (slots[k]) add(w, slots[k][0], slots[k][1], slots[k][2], slots[k][3]); });
  });

  /* Architectural wall baking: angled parabolic evening gallery spot washes, corner AO, frame shadows & fine plaster */
  function bakeWall(length, list) {
    const c = mkCanvas(length * P, H * P), g = c.getContext('2d'), w = c.width, h = c.height;
    g.fillStyle = '#4B4A46';
    g.fillRect(0, 0, w, h);

    const vg = g.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(32,31,29,0.52)');
    vg.addColorStop(0.22, 'rgba(72,70,65,0.12)');
    vg.addColorStop(0.6, 'rgba(84,81,74,0.08)');
    vg.addColorStop(1, 'rgba(22,22,20,0.42)');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);

    /* Realistic angled track-spot wall wash (parabolic beam cone, soft penumbra) */
    g.globalCompositeOperation = 'lighter';
    list.forEach(s => {
      const cxp = s.u * P;
      const topY = (H - HANG - s.h * 0.5 - 0.65) * P;
      const midY = (H - HANG + 0.08) * P;
      const botY = h;
      const spreadX = (s.w * 0.62 + 0.68) * P;
      const spreadY = (s.h * 0.72 + 0.85) * P;

      g.save();
      g.translate(cxp, midY);
      g.scale(1.0, 1.38);
      const wide = g.createRadialGradient(0, -0.18 * P, 0.05 * P, 0, 0.1 * P, Math.max(spreadX, spreadY) * 1.15);
      wide.addColorStop(0, 'rgba(210,192,162,0.56)');
      wide.addColorStop(0.32, 'rgba(182,166,140,0.34)');
      wide.addColorStop(0.65, 'rgba(128,118,100,0.12)');
      wide.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = wide;
      g.beginPath(); g.arc(0, 0, Math.max(spreadX, spreadY) * 1.25, 0, Math.PI * 2); g.fill();
      g.restore();

      g.save();
      g.beginPath();
      g.moveTo(cxp - s.w * 0.42 * P, topY);
      g.lineTo(cxp + s.w * 0.42 * P, topY);
      g.lineTo(cxp + (s.w * 0.72 + 0.42) * P, botY);
      g.lineTo(cxp - (s.w * 0.72 + 0.42) * P, botY);
      g.closePath();
      const beam = g.createLinearGradient(0, topY, 0, botY);
      beam.addColorStop(0, 'rgba(255,236,204,0)');
      beam.addColorStop(0.18, 'rgba(255,238,208,0.14)');
      beam.addColorStop(0.48, 'rgba(255,240,214,0.20)');
      beam.addColorStop(0.82, 'rgba(230,214,186,0.06)');
      beam.addColorStop(1, 'rgba(200,188,166,0)');
      g.filter = 'blur(22px)';
      g.fillStyle = beam;
      g.fill();
      g.filter = 'none';
      g.restore();
    });
    g.globalCompositeOperation = 'source-over';

    /* Architectural corner & ceiling/floor ambient occlusion */
    const shade = (ax, ay, bx, by, a) => {
      const q = g.createLinearGradient(ax, ay, bx, by);
      q.addColorStop(0, `rgba(18,18,16,${a})`);
      q.addColorStop(1, 'rgba(18,18,16,0)');
      g.fillStyle = q; g.fillRect(0, 0, w, h);
    };
    shade(0, 0, 0, 0.45 * P, 0.336);
    shade(0, h, 0, h - 0.34 * P, 0.312);
    shade(0, 0, 0.85 * P, 0, 0.288);
    shade(w, 0, w - 0.85 * P, 0, 0.288);

    /* Crisp multi-layered frame cast shadows (skip rectangular shadow for organic carved-wood cutout icons) */
    list.forEach(s => {
      if (s.work.frame === 'cutout') return;
      const pad = s.work.frame === 'self' ? 0.01 : 0.088;
      const fw = (s.w + pad) * P, fh = (s.h + pad) * P;
      const x = s.u * P - fw / 2, y = (H - HANG) * P - fh / 2, far = 9000;
      g.fillStyle = '#000';
      g.shadowColor = 'rgba(8,8,7,0.68)';
      g.shadowBlur = 0.22 * P;
      g.shadowOffsetY = far + 0.11 * P;
      g.fillRect(x, y - far, fw, fh);

      g.shadowColor = 'rgba(6,6,5,0.62)';
      g.shadowBlur = 0.032 * P;
      g.shadowOffsetY = far + 0.022 * P;
      g.fillRect(x, y - far, fw, fh);
      g.shadowColor = 'transparent';
    });

    /* Subtle hand-troweled lime plaster micro-variation */
    g.globalAlpha = 0.026;
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = g.createPattern(plasterGrain, 'repeat');
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 16; k++) {
      const px = Math.random() * w, py = Math.random() * h, pr = (0.6 + Math.random() * 1.4) * P;
      const rg = g.createRadialGradient(px, py, 0, px, py, pr);
      rg.addColorStop(0, 'rgba(255,250,240,0.022)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
    }

    const t = asTex(c, true);
    t.repeat.set(1 / length, 1 / H);
    return t;
  }

  function wallMat(tex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        tMap: { value: tex },
        uScale: { value: new THREE.Vector2(tex.repeat.x, tex.repeat.y) }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform sampler2D tMap; uniform vec2 uScale; varying vec2 vUv;
        void main() {
          gl_FragColor = vec4(texture2D(tMap, vUv * uScale).rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
  }

  function wall(length, door, pos, rotY, list) {
    const s = new THREE.Shape(), a = length / 2 - DOOR_W / 2, b = length / 2 + DOOR_W / 2;
    s.moveTo(0, 0);
    if (door) { s.lineTo(a, 0); s.lineTo(a, DOOR_H); s.lineTo(b, DOOR_H); s.lineTo(b, 0); }
    s.lineTo(length, 0); s.lineTo(length, H); s.lineTo(0, H); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), wallMat(bakeWall(length, list)));
    m.position.copy(pos); m.rotation.y = rotY;
    scene.add(m);
  }

  const lift = (m, k) => { m.polygonOffset = true; m.polygonOffsetFactor = -k; m.polygonOffsetUnits = -k * 4; return m; };
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); scene.add(m); return m; };

  /* Architectural evening gallery materials */
  const shadowGapMat = new THREE.MeshBasicMaterial({ color: '#141413' });
  const revealMat = new THREE.MeshStandardMaterial({ color: '#4E4D49', emissive: '#4E4D49', emissiveIntensity: 0.16, roughness: 0.92, metalness: 0.0 });
  const thresholdMat = new THREE.MeshStandardMaterial({ color: '#272624', roughness: 0.42, metalness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1C1C1B', roughness: 0.36, metalness: 0.72 });
  const oakMat = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.56, metalness: 0.02 });
  const louverMat = new THREE.MeshStandardMaterial({ color: '#3F3F3C', emissive: '#3F3F3C', emissiveIntensity: 0.2, roughness: 0.85, metalness: 0.0 });
  const skylightMat = new THREE.MeshBasicMaterial({ color: '#2B2D2F' });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: '#474642', emissive: '#474642', emissiveIntensity: 0.24, roughness: 0.94, metalness: 0.0 });
  const canMat = new THREE.MeshStandardMaterial({ color: '#161615', roughness: 0.34, metalness: 0.68 });
  const lensMat = new THREE.MeshBasicMaterial({ color: '#FFF1D0' });

  function shadowReveal(x, z, length, alongX) {
    box(alongX ? length : 0.012, 0.032, alongX ? 0.012 : length, shadowGapMat, x, 0.016, z);
    box(alongX ? length : 0.014, 0.036, alongX ? 0.014 : length, shadowGapMat, x, H - 0.018, z);
  }

  /* Architectural wall vinyl typography */
  function wallTypography(lines, opts) {
    const { widthM, align = 'left', maxHeightM = 1.0 } = opts;
    const scale = 220;
    const cw = Math.round(widthM * scale);
    const ch = Math.round(maxHeightM * scale);
    const c = mkCanvas(cw, ch), g = c.getContext('2d');
    g.fillStyle = '#EAE7DF';
    g.textBaseline = 'top';
    g.textAlign = align;
    const x = align === 'center' ? cw / 2 : 6;
    let y = 8;
    lines.forEach(item => {
      g.globalAlpha = item.alpha == null ? 1 : item.alpha;
      g.font = `${item.weight || 600} ${item.px}px "Bricolage Grotesque", sans-serif`;
      if (item.wrap) {
        const words = item.text.split(' ');
        let line = '';
        words.forEach(wd => {
          if (g.measureText(line + wd).width > cw - 16 && line) {
            g.fillText(line.trim(), x, y); y += item.lh || item.px * 1.45; line = '';
          }
          line += wd + ' ';
        });
        if (line.trim()) { g.fillText(line.trim(), x, y); y += item.lh || item.px * 1.45; }
      } else {
        g.fillText(item.text, x, y);
        y += item.lh || item.px * 1.25;
      }
      if (item.gap) y += item.gap;
    });
    g.globalAlpha = 1;
    const mat = lift(new THREE.MeshBasicMaterial({ map: asTex(c, true), transparent: true, depthWrite: false }), 3);
    return new THREE.Mesh(new THREE.PlaneGeometry(widthM, maxHeightM), mat);
  }

  /* Volumetric museum spotlight cone shader (soft Fresnel edge fade, subtle hover boost) */
  function addSpotlightBeam(from, target, radiusBottom) {
    const dist = from.distanceTo(target);
    const geo = new THREE.ConeGeometry(radiusBottom, dist, 28, 1, true);
    geo.translate(0, -dist / 2, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: { uColor: { value: new THREE.Color('#FFE8C4') }, uBoost: { value: 0.0 } },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying float vH;
        void main() {
          vH = uv.y;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uBoost;
        uniform vec3 uColor;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying float vH;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vPosW);
          float edge = pow(abs(dot(normalize(vNormalW), viewDir)), 2.3);
          float vFade = smoothstep(0.0, 0.35, vH) * smoothstep(1.0, 0.72, vH);
          float alpha = edge * vFade * (0.048 + uBoost * 0.032);
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    const dir = target.clone().sub(from).normalize();
    mesh.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
    mesh.renderOrder = 4;
    scene.add(mesh);
    return mat;
  }

  /* Build rooms: walls, shadow-gap reveals, chamfered doorways, coffered twilight skylights, sculptural oak benches */
  ROOMS.forEach((r, i) => {
    const c = cx(i), { lx, rx } = side(i);
    const on = name => hangs.filter(s => s.room === i && s.wall === name);

    wall(W, false, V(c - W / 2, 0, -D / 2), 0, on('back'));
    wall(W, false, V(c + W / 2, 0, D / 2), Math.PI, on('front'));
    wall(D, i > 0, V(lx, 0, D / 2), Math.PI / 2, on('left'));
    wall(D, i < n - 1, V(rx, 0, -D / 2), -Math.PI / 2, on('right'));

    shadowReveal(c, -D / 2 + 0.006, W, true);
    shadowReveal(c, D / 2 - 0.006, W, true);
    [[lx + 0.006, i > 0], [rx - 0.006, i < n - 1]].forEach(([x, door]) => {
      if (!door) return shadowReveal(x, 0, D, false);
      shadowReveal(x, -(DOOR_W / 2 + seg / 2), seg, false);
      shadowReveal(x, DOOR_W / 2 + seg / 2, seg, false);
    });

    /* Doorway masonry portal (inset by 2mm inside T for zero z-fighting) */
    if (i < n - 1) {
      const dx = c + W / 2;
      const thick = T - 0.004;
      box(thick, DOOR_H, 0.02, revealMat, dx, DOOR_H / 2, -DOOR_W / 2 - 0.01);
      box(thick, DOOR_H, 0.02, revealMat, dx, DOOR_H / 2, DOOR_W / 2 + 0.01);
      box(thick, 0.02, DOOR_W + 0.02, revealMat, dx, DOOR_H + 0.01, 0);
      box(T + 0.02, 0.005, DOOR_W, thresholdMat, dx, 0.0025, 0);
    }

    /* Architectural coffered skylight ceiling with louver blades */
    const skyW = 5.4, skyD = 3.0, cofferH = 0.28;
    const borderX = (W - skyW) / 2, borderZ = (D - skyD) / 2;
    box(W, 0.04, borderZ, ceilingMat, c, H + 0.02, -D / 2 + borderZ / 2);
    box(W, 0.04, borderZ, ceilingMat, c, H + 0.02, D / 2 - borderZ / 2);
    box(borderX, 0.04, skyD, ceilingMat, c - W / 2 + borderX / 2, H + 0.02, 0);
    box(borderX, 0.04, skyD, ceilingMat, c + W / 2 - borderX / 2, H + 0.02, 0);
    box(skyW, cofferH, 0.03, revealMat, c, H + cofferH / 2, -skyD / 2);
    box(skyW, cofferH, 0.03, revealMat, c, H + cofferH / 2, skyD / 2);
    box(0.03, cofferH, skyD, revealMat, c - skyW / 2, H + cofferH / 2, 0);
    box(0.03, cofferH, skyD, revealMat, c + skyW / 2, H + cofferH / 2, 0);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(skyW, skyD), skylightMat);
    glass.rotation.x = Math.PI / 2; glass.position.set(c, H + cofferH - 0.01, 0); scene.add(glass);
    const louverCount = 7;
    for (let k = 1; k <= louverCount; k++) {
      const lxPos = c - skyW / 2 + (skyW / (louverCount + 1)) * k;
      box(0.028, 0.14, skyD - 0.04, louverMat, lxPos, H + 0.12, 0);
    }

    /* Floor ambient occlusion + soft bench contact shadow + spotlight floor pools */
    const fc = mkCanvas(W * 84, D * 84), f = fc.getContext('2d');
    [[0, 0, 0, 74], [0, fc.height, 0, fc.height - 74], [0, 0, 74, 0], [fc.width, 0, fc.width - 74, 0]].forEach(([a, b, c2, d]) => {
      const q = f.createLinearGradient(a, b, c2, d);
      q.addColorStop(0, 'rgba(12,12,11,0.54)');
      q.addColorStop(1, 'rgba(12,12,11,0)');
      f.fillStyle = q; f.fillRect(0, 0, fc.width, fc.height);
    });
    hangs.filter(s => s.room === i).forEach(s => {
      const px = (s.pos.x + s.normal.x * 0.95 - (c - W / 2)) * 84;
      const pz = (s.pos.z + s.normal.z * 0.95 + D / 2) * 84;
      const rr = (s.w * 0.5 + 1.05) * 84;
      const q = f.createRadialGradient(px, pz, 0, px, pz, rr);
      q.addColorStop(0, 'rgba(255,238,208,0.16)');
      q.addColorStop(0.55, 'rgba(255,236,204,0.05)');
      q.addColorStop(1, 'rgba(255,236,204,0)');
      f.fillStyle = q; f.fillRect(0, 0, fc.width, fc.height);
    });
    f.fillStyle = '#000';
    f.shadowColor = 'rgba(6,6,5,0.72)';
    f.shadowBlur = 32; f.shadowOffsetY = 9000;
    f.fillRect((W / 2 - 0.96) * 84, (D / 2 - 0.27) * 84 - 9000, 1.92 * 84, 0.54 * 84);
    f.shadowBlur = 10;
    f.fillRect((W / 2 - 0.92) * 84, (D / 2 - 0.24) * 84 - 9000, 1.84 * 84, 0.48 * 84);
    const fo = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      lift(new THREE.MeshBasicMaterial({ map: asTex(fc, true), transparent: true, depthWrite: false }), 1)
    );
    fo.rotation.x = -Math.PI / 2; fo.position.set(c, 0.003, 0); fo.renderOrder = 1; scene.add(fo);

    /* Sculptural gallery bench: 5 quarter-sawn white oak slats + blackened steel architectural sled base */
    const bw = 1.92, bd = 0.52, bh = 0.44;
    const slats = 5, gap = 0.012, slatD = (bd - gap * (slats - 1)) / slats;
    for (let sIdx = 0; sIdx < slats; sIdx++) {
      const sz = -bd / 2 + slatD / 2 + sIdx * (slatD + gap);
      box(bw, 0.048, slatD, oakMat, c, bh - 0.024, sz);
    }
    [-0.68, 0.68].forEach(dx => {
      box(0.036, bh - 0.048, 0.036, steelMat, c + dx, (bh - 0.048) / 2, -bd / 2 + 0.06);
      box(0.036, bh - 0.048, 0.036, steelMat, c + dx, (bh - 0.048) / 2, bd / 2 - 0.06);
      box(0.036, 0.03, bd - 0.08, steelMat, c + dx, bh - 0.062, 0);
      box(0.036, 0.022, bd - 0.08, steelMat, c + dx, 0.011, 0);
    });
    box(1.36, 0.028, 0.032, steelMat, c, bh - 0.074, 0);

    /* Curatorial wall typography */
    const roomTitle = wallTypography([
      { text: r.name, px: 54, weight: 600, lh: 60 },
      { text: `${r.works.length} ${r.works.length === 1 ? 'work' : 'works'}`, px: 24, weight: 400, alpha: 0.62 }
    ], { widthM: 2.8, maxHeightM: 0.56 });
    roomTitle.position.set(c - W / 2 + 0.58 + 1.4, H - 0.62, -D / 2 + 0.008);
    scene.add(roomTitle);

    if (!on('front').length && SITE.roomNotes && SITE.roomNotes[r.name]) {
      const note = wallTypography([
        { text: r.name, px: 44, weight: 600, lh: 54, gap: 14 },
        { text: SITE.roomNotes[r.name], px: 26, weight: 400, lh: 40, alpha: 0.78, wrap: true, gap: 22 },
        { text: (SITE.artist || 'Mira K') + '  ·  Originals, prints & commissions', px: 20, weight: 500, alpha: 0.5 }
      ], { widthM: 4.1, maxHeightM: 1.55, align: 'center' });
      note.position.set(c, HANG + 0.06, D / 2 - 0.008);
      note.rotation.y = Math.PI;
      scene.add(note);
    }

    const pt = new THREE.PointLight('#FFF7EA', 2.4, 15, 1.8);
    pt.position.set(c, H - 0.55, 0);
    scene.add(pt);
  });

  scene.add(new THREE.HemisphereLight('#FFFDF8', '#52524E', 0.87));

  /* Honed dark concrete floor + smooth Fresnel blurred Reflector */
  const texLoad = name => {
    const t = loader.load('images/gallery/' + name, () => { dirty = true; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(len / 3.2, D / 3.2);
    t.anisotropy = maxAniso;
    return t;
  };
  const floorDiff = texLoad('concrete_diff.jpg'); floorDiff.colorSpace = THREE.SRGBColorSpace;
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(len, D),
    new THREE.MeshStandardMaterial({
      map: floorDiff,
      normalMap: texLoad('concrete_nor_gl.jpg'),
      roughnessMap: texLoad('concrete_rough.jpg'),
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: new THREE.Color('#666662'),
      roughness: 0.74,
      metalness: 0.06
    })
  );
  floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(mid, 0, 0);
  scene.add(floorMesh);

  const mirror = new Reflector(new THREE.PlaneGeometry(len, D), {
    textureWidth: 768, textureHeight: 768, clipBias: 0.003,
    shader: {
      name: 'HonedConcreteReflection',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld; void main(){ vUv = textureMatrix * vec4(position, 1.0); vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vWorld;
        void main() {
          vec2 uv = vUv.xy / vUv.w;
          vec3 c = vec3(0.0); float tw = 0.0;
          for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) {
            float w = 1.0 / (1.0 + float(i * i + j * j) * 0.8);
            c += texture2D(tDiffuse, uv + vec2(float(i), float(j)) * 0.0032).rgb * w;
            tw += w;
          }
          c /= tw;
          vec3 v = normalize(cameraPosition - vWorld);
          float f = pow(1.0 - max(v.y, 0.0), 2.8);
          gl_FragColor = vec4(c, mix(0.05, 0.52, f));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    }
  });
  mirror.material.transparent = true; mirror.material.depthWrite = false; mirror.renderOrder = 2; lift(mirror.material, 2);
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(mid, 0.005, 0);
  scene.add(mirror);

  /* Museum wall label (placard) carrying the painting's signature 5-pigment bar */
  function placard(work) {
    const c = mkCanvas(580, 360), g = c.getContext('2d');
    g.fillStyle = '#F3F2EC'; g.fillRect(0, 0, 580, 360);
    g.fillStyle = '#1B1E1C'; g.textBaseline = 'top'; g.font = '600 38px "Bricolage Grotesque", sans-serif';
    let y = 38; const words = work.title.split(' '); let line = '';
    words.forEach(wd => {
      if (g.measureText(line + wd).width > 500 && line) { g.fillText(line.trim(), 38, y); y += 46; line = ''; }
      line += wd + ' ';
    });
    g.fillText(line.trim(), 38, y); y += 56;
    g.fillStyle = '#535855'; g.font = '400 25px "Bricolage Grotesque", sans-serif';
    const statusLine = work.original
      ? (work.original.sold ? 'Original sold' : 'Original ' + money(work.original.price))
      : '';
    [
      work.medium,
      work.size.w + ' × ' + work.size.h + ' in, ' + work.year,
      statusLine
    ].forEach(t => { if (t) { g.fillText(t, 38, y); y += 36; } });

    const pigs = work.pigments || [];
    if (pigs.length) {
      const gapP = 5, sw = (504 - gapP * (pigs.length - 1)) / pigs.length;
      pigs.forEach((p, idx) => {
        g.fillStyle = p.hex;
        g.fillRect(38 + idx * (sw + gapP), 312, sw, 14);
      });
    }
    return new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.005), new THREE.MeshStandardMaterial({ map: asTex(c, true), roughness: 0.85, metalness: 0.0 }));
  }

  /* Paintings: architectural charcoal/walnut float frames, solid antique gilt reliefs ('self'),
     and organic carved-wood transparent PNG icons ('cutout') with real silhouette wall shadows. */
  const clickable = [];
  const artMeshes = [];
  const charcoalFrameMat = new THREE.MeshStandardMaterial({ color: '#1B1A19', roughness: 0.52, metalness: 0.08 });
  const walnutFrameMat = new THREE.MeshStandardMaterial({ color: '#38271D', roughness: 0.48, metalness: 0.06 });
  const giltSideMat = new THREE.MeshStandardMaterial({ color: '#6E5332', roughness: 0.42, metalness: 0.45 });
  const recessMat = new THREE.MeshStandardMaterial({ color: '#0E0E0D', roughness: 0.9 });
  const canvasEdgeMat = new THREE.MeshStandardMaterial({ color: '#D8D4CA', roughness: 0.88 });

  hangs.forEach(s => {
    const { w, h, work } = s;
    const fMode = work.frame || 'charcoal';
    const g = new THREE.Group();
    g.position.copy(s.pos);
    g.lookAt(s.pos.clone().add(s.normal));
    scene.add(g);

    const isIcon = /gold|tempera|icon/i.test(work.medium || '') || work.subject === 'Icons';
    const isPastel = /pastel/i.test(work.medium || '');
    let ow = w, oh = h, artZ = 0.055;

    if (fMode === 'cutout') {
      artZ = 0.042;
      ow = w; oh = h;
    } else if (fMode === 'self') {
      const sideBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.052), giltSideMat);
      sideBox.position.z = 0.026;
      g.add(sideBox);
      artZ = 0.053;
      ow = w; oh = h;
    } else {
      const fMat = fMode === 'walnut' ? walnutFrameMat : charcoalFrameMat;
      const bar = 0.02, gap = 0.014, deep = 0.068;
      ow = w + 2 * (gap + bar);
      oh = h + 2 * (gap + bar);
      const part = (bw, bh, x, y) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, deep), fMat);
        m.position.set(x, y, deep / 2); g.add(m);
      };
      part(ow, bar, 0, oh / 2 - bar / 2);
      part(ow, bar, 0, -oh / 2 + bar / 2);
      part(bar, oh, -ow / 2 + bar / 2, 0);
      part(bar, oh, ow / 2 - bar / 2, 0);

      const bk = new THREE.Mesh(new THREE.PlaneGeometry(ow - bar, oh - bar), recessMat);
      bk.position.z = 0.018; g.add(bk);

      const stretcher = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.036), canvasEdgeMat);
      stretcher.position.z = 0.036; g.add(stretcher);
    }

    const artMat = new THREE.MeshStandardMaterial({
      color: '#D5D3CD',
      normalMap: fMode === 'cutout' ? null : canvasNormal,
      normalScale: new THREE.Vector2(isPastel ? 0.08 : isIcon ? 0.14 : 0.26, isPastel ? 0.08 : isIcon ? 0.14 : 0.26),
      roughness: isPastel ? 0.88 : isIcon ? 0.38 : 0.62,
      metalness: isPastel ? 0.0 : isIcon ? 0.2 : 0.02,
      envMapIntensity: isPastel ? 0.35 : isIcon ? 1.2 : 0.72,
      emissive: new THREE.Color('#000000'),
      emissiveIntensity: 0.56,
      transparent: fMode === 'cutout',
      alphaTest: fMode === 'cutout' ? 0.12 : 0
    });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat);
    art.position.z = artZ;
    g.add(art);

    let shadowMat = null, woodDepthMat = null;
    if (fMode === 'cutout') {
      woodDepthMat = new THREE.MeshBasicMaterial({ color: '#1E140E', transparent: true, opacity: 0.92, alphaTest: 0.25 });
      const woodBack = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.006, h * 1.006), woodDepthMat);
      woodBack.position.set(0, -0.008, 0.026);
      g.add(woodBack);

      shadowMat = new THREE.MeshBasicMaterial({ color: '#090908', transparent: true, opacity: 0.34, depthWrite: false });
      const wallDrop = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.045, h * 1.045), shadowMat);
      wallDrop.position.set(0, -0.042, 0.006);
      g.add(wallDrop);
    }

    loader.load(work.image, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      artMat.map = t;
      artMat.emissiveMap = t;
      artMat.emissive.set('#FFFFFF');
      artMat.color.set('#FFFFFF');
      artMat.needsUpdate = true;
      if (woodDepthMat) { woodDepthMat.map = t; woodDepthMat.color.set('#140D09'); woodDepthMat.needsUpdate = true; }
      if (shadowMat) { shadowMat.map = t; shadowMat.color.set('#000000'); shadowMat.needsUpdate = true; }
      dirty = true;
    });

    const card = placard(work);
    card.position.set(ow / 2 + 0.23, -oh / 2 + 0.11, 0.003);
    g.add(card);

    /* Articulated overhead track spotlight aimed cleanly at the painting */
    const long = s.wall === 'back' || s.wall === 'front';
    const at = s.pos.clone().add(s.normal.clone().multiplyScalar(long ? TRACK_LONG : TRACK));
    at.y = H - 0.22;
    s.spot = at.clone();

    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.165, 24), canMat);
    can.position.copy(at);
    const dir = s.pos.clone().sub(at).normalize();
    can.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
    scene.add(can);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 24), lensMat);
    lens.position.copy(at.clone().add(dir.clone().multiplyScalar(0.084)));
    lens.lookAt(s.pos);
    scene.add(lens);
    box(0.014, 0.14, 0.014, canMat, at.x, H - 0.11, at.z);

    const beamMat = addSpotlightBeam(at.clone().add(dir.clone().multiplyScalar(0.08)), s.pos.clone().add(V(0, -0.1, 0)), Math.max(w, h) * 0.72 + 0.42);

    art.userData = { work, pos: s.pos.clone(), normal: s.normal.clone(), w, h, room: s.room, mat: artMat, beamMat };
    clickable.push(art);
    artMeshes.push(art);
  });

  /* Architectural ceiling track rails + doorway signage & clickable doorway portals */
  ROOMS.forEach((r, i) => {
    const { lx, rx } = side(i);
    const on = name => hangs.filter(s => s.room === i && s.wall === name);
    const zLong = D / 2 - TRACK_LONG;
    ['back', 'front'].forEach(name => {
      const list = on(name); if (!list.length) return;
      const xs = list.map(s => s.spot.x);
      const lo = on('left').length ? lx + TRACK : Math.min(...xs) - 0.42;
      const hi = on('right').length ? rx - TRACK : Math.max(...xs) + 0.42;
      box(hi - lo + 0.032, 0.026, 0.032, canMat, (lo + hi) / 2, H - 0.024, list[0].spot.z);
    });
    ['left', 'right'].forEach(name => {
      const list = on(name); if (!list.length) return;
      const zs = list.map(s => s.spot.z);
      const lo = on('back').length ? -zLong : Math.min(...zs) - 0.42;
      const hi = on('front').length ? zLong : Math.max(...zs) + 0.42;
      box(0.032, 0.026, hi - lo, canMat, list[0].spot.x, H - 0.024, (lo + hi) / 2);
    });

    [[i - 1, lx, 1], [i + 1, rx, -1]].forEach(([j, x, dir]) => {
      if (j < 0 || j >= n) return;
      const label = wallTypography([
        { text: ROOMS[j].name + '  →', px: 34, weight: 500, lh: 42 }
      ], { widthM: 1.9, maxHeightM: 0.28, align: 'center' });
      label.position.set(x + dir * 0.008, DOOR_H + 0.34, 0);
      label.rotation.y = dir * Math.PI / 2;
      scene.add(label);

      const hit = new THREE.Mesh(
        new THREE.PlaneGeometry(DOOR_W, DOOR_H),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.set(x + dir * 0.02, DOOR_H / 2, 0);
      hit.rotation.y = dir * Math.PI / 2;
      hit.userData = { door: j, room: i, label: ROOMS[j].name };
      scene.add(hit);
      clickable.push(hit);
    });
  });

  /* Camera & critically-damped pointer inertia */
  const cam = { pos: new THREE.Vector3(), yaw: 0, pitch: 0 };
  const target = { yaw: 0, pitch: 0 };
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const reach = () => camera.aspect < 0.8 ? 2.45 : 2.18;
  const stand = (i, yaw) => new THREE.Vector3(cx(i) + Math.sin(yaw) * reach(), EYE, Math.cos(yaw) * reach());
  const home = i => stand(i, 0);

  const rawHash = decodeURIComponent(location.hash.slice(1));
  const deepWorkId = rawHash.startsWith('work=') ? rawHash.slice(5) : null;
  const deepArt = deepWorkId ? artMeshes.find(a => a.userData.work.id === deepWorkId) : null;
  let room = deepArt
    ? deepArt.userData.room
    : Math.max(0, ROOMS.findIndex(r => r.name.toLowerCase() === rawHash.toLowerCase()));

  let busy = false, focused = null, hovered = null, tweenState = null;
  function tween(to, seconds) {
    if (reduceMotion) seconds = 0;
    return new Promise(done => {
      const from = { pos: cam.pos.clone(), yaw: cam.yaw, pitch: cam.pitch };
      const end = {
        pos: to.pos || from.pos,
        yaw: to.yaw == null ? from.yaw : to.yaw,
        pitch: to.pitch == null ? from.pitch : to.pitch
      };
      end.yaw = from.yaw + Math.atan2(Math.sin(end.yaw - from.yaw), Math.cos(end.yaw - from.yaw));
      if (!seconds) {
        cam.pos.copy(end.pos); cam.yaw = target.yaw = end.yaw; cam.pitch = target.pitch = end.pitch;
        dirty = true; return done();
      }
      tweenState = { from, end, t0: performance.now(), ms: seconds * 1000, done };
    });
  }
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const veil = document.querySelector('.gallery-veil');
  async function goRoom(j) {
    if (busy || j === room || j < 0 || j >= n) return;
    busy = true; closePanel();
    if (reduceMotion) {
      veil.classList.add('on'); await new Promise(r => setTimeout(r, 200));
      cam.pos.copy(home(j)); cam.yaw = target.yaw = 0; cam.pitch = target.pitch = 0;
      dirty = true; veil.classList.remove('on');
    } else {
      const dir = Math.sign(j - room), facing = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      await tween({ pos: new THREE.Vector3(cx(room) + dir * 1.85, EYE, 1.05), yaw: facing, pitch: 0 }, 0.85);
      for (let k = room; k !== j; k += dir) {
        await tween({ pos: new THREE.Vector3(cx(k) + dir * W / 2, EYE, 0) }, 0.78);
        if (k + dir !== j) await tween({ pos: new THREE.Vector3(cx(k + dir), EYE, 1.05) }, 1.1);
      }
      await tween({ pos: home(j), yaw: 0, pitch: 0 }, 1.05);
    }
    target.yaw = cam.yaw; target.pitch = cam.pitch;
    room = j; busy = false; setRoom();
  }

  async function focus(art) {
    if (busy) return;
    const u = art.userData;
    if (u.room !== room) return;
    busy = true;
    const vfov = camera.fov * Math.PI / 360;
    const narrow = camera.aspect < 0.85;
    let dist = Math.max(
      u.h / 2 / Math.tan(vfov) * (narrow ? 2.15 : 1.55),
      u.w / 2 / (Math.tan(vfov) * camera.aspect) * (narrow ? 1.38 : 1.65)
    ) + 0.18;
    dist = Math.min(Math.max(dist, 1.35), 4.3);

    const pos = u.pos.clone().add(u.normal.clone().multiplyScalar(dist));
    let pitch = 0;
    if (narrow) {
      pos.y = HANG - 0.14;
      pitch = -0.17;
    } else {
      const wallRight = new THREE.Vector3(0, 1, 0).cross(u.normal).normalize();
      pos.addScaledVector(wallRight, -Math.min(0.42, dist * 0.14));
      pos.y = EYE + 0.04;
      pitch = Math.atan2(HANG - pos.y, dist);
    }

    showPanel(art);
    const yaw = Math.atan2(u.normal.x, u.normal.z);
    await tween({ pos, yaw, pitch }, 0.95);
    target.yaw = cam.yaw; target.pitch = cam.pitch;
    focused = art; busy = false;
  }

  async function stepBack() {
    if (busy) return;
    closePanel(); busy = true;
    await tween({ pos: stand(room, cam.yaw), pitch: 0 }, 0.8);
    target.yaw = cam.yaw; target.pitch = 0;
    busy = false;
  }

  function stepPainting(delta) {
    if (busy || !focused) return;
    const inRoom = artMeshes.filter(a => a.userData.room === room);
    const idx = inRoom.indexOf(focused);
    if (idx === -1 || inRoom.length < 2) return;
    focus(inRoom[(idx + delta + inRoom.length) % inRoom.length]);
  }

  /* Gallery HUD wiring */
  const panel = document.querySelector('.gallery-panel');
  const roomNav = document.querySelector('.gallery-rooms');
  const list = document.querySelector('.gallery-list');
  const hint = document.querySelector('.gallery-hint');
  const hoverPill = document.querySelector('.gallery-hover');

  function priceLines(w) {
    const out = [], prints = (w.prints || []).map(p => p.price);
    if (w.original) out.push(w.original.sold ? 'Original sold' : 'Original ' + money(w.original.price));
    if (prints.length) out.push('Prints from ' + money(Math.min(...prints)));
    return out;
  }

  function showPanel(art) {
    const w = art.userData.work;
    const inRoom = artMeshes.filter(a => a.userData.room === room);
    const idx = inRoom.indexOf(art);
    panel.querySelector('.gallery-panel-count').textContent = `${ROOMS[room].name} · ${idx + 1} of ${inRoom.length}`;
    panel.querySelector('.gallery-prev').disabled = inRoom.length < 2;
    panel.querySelector('.gallery-next').disabled = inRoom.length < 2;
    panel.querySelector('h2').textContent = w.title;
    panel.querySelector('.gallery-panel-meta').textContent = `${w.medium}, ${w.size.w} × ${w.size.h} in, ${w.year}`;

    const pigWrap = panel.querySelector('.gallery-panel-pigments');
    pigWrap.innerHTML = '';
    (w.pigments || []).forEach(p => {
      const chip = document.createElement('span');
      chip.style.setProperty('--c', p.hex);
      chip.title = p.name;
      pigWrap.appendChild(chip);
    });

    const priceBox = panel.querySelector('.gallery-panel-price');
    priceBox.innerHTML = '';
    priceLines(w).forEach(t => {
      const d = document.createElement('div');
      d.textContent = t;
      if (/sold/i.test(t)) d.className = 'sold';
      priceBox.appendChild(d);
    });

    const cta = panel.querySelector('.gallery-panel-cta');
    cta.href = 'work.html?id=' + encodeURIComponent(w.id);
    panel.style.setProperty('--panel-deep', deepestPigment(w));

    panel.hidden = false;
    hint.hidden = true;
    hoverPill.hidden = true;
    stage.classList.add('is-focused');
  }

  function closePanel() {
    panel.hidden = true;
    focused = null;
    stage.classList.remove('is-focused');
  }

  panel.querySelector('.gallery-panel-close').addEventListener('click', stepBack);
  panel.querySelector('.gallery-prev').addEventListener('click', () => stepPainting(-1));
  panel.querySelector('.gallery-next').addEventListener('click', () => stepPainting(1));

  ROOMS.forEach((r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = r.name;
    b.addEventListener('click', () => goRoom(i));
    roomNav.appendChild(b);
  });

  function setRoom() {
    [...roomNav.children].forEach((b, i) => b.setAttribute('aria-current', i === room ? 'true' : 'false'));
    document.querySelector('.gallery-status').textContent = ROOMS[room].name + ' room';
    list.innerHTML = '';
    ROOMS[room].works.forEach(w => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = 'work.html?id=' + encodeURIComponent(w.id);
      a.textContent = w.title;
      li.appendChild(a); list.appendChild(li);
    });
    if (!deepWorkId) history.replaceState(null, '', '#' + ROOMS[room].name.toLowerCase());
  }
  setRoom();

  /* Pointer picking, smooth damped drag-look, hover spotlight emphasis & micro-tooltip */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    const r = activeCanvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(clickable, false)[0];
    return hit && hit.object;
  }

  function setHover(obj) {
    if (hovered === obj) return;
    if (hovered && hovered.userData.beamMat) hovered.userData.beamMat.uniforms.uBoost.value = 0;
    hovered = obj;
    if (hovered && hovered.userData.beamMat) hovered.userData.beamMat.uniforms.uBoost.value = 1;
    activeCanvas.classList.toggle('is-pointing', !!obj);
    if (obj && !focused) {
      if (obj.userData.work) {
        hoverPill.textContent = `${obj.userData.work.title} · Inspect`;
        hoverPill.hidden = false;
      } else if (obj.userData.door != null) {
        hoverPill.textContent = `Enter ${obj.userData.label} room`;
        hoverPill.hidden = false;
      }
    } else {
      hoverPill.hidden = true;
    }
    dirty = true;
  }

  let down = null;
  activeCanvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, moved: 0 };
    activeCanvas.setPointerCapture(e.pointerId);
  });
  activeCanvas.addEventListener('pointermove', e => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.moved += Math.abs(dx) + Math.abs(dy);
      down.x = e.clientX; down.y = e.clientY;
      if (!busy && down.moved > 6 && focused) stepBack();
      if (!busy && down.moved > 6) {
        target.yaw += dx * 0.0044;
        target.pitch = Math.max(-0.42, Math.min(0.42, target.pitch + dy * 0.0038));
        if (reduceMotion) { cam.yaw = target.yaw; cam.pitch = target.pitch; cam.pos.copy(stand(room, cam.yaw)); }
        dirty = true;
        activeCanvas.classList.add('is-dragging');
        hint.hidden = true;
        hoverPill.hidden = true;
      }
    } else if (e.pointerType === 'mouse') {
      const r = activeCanvas.getBoundingClientRect();
      if (!reduceMotion) {
        parallax.tx = ((e.clientX - r.left) / r.width - 0.5) * -0.022;
        parallax.ty = ((e.clientY - r.top) / r.height - 0.5) * -0.014;
        dirty = true;
      }
      setHover(pick(e));
    }
  });
  activeCanvas.addEventListener('pointerleave', () => {
    parallax.tx = 0; parallax.ty = 0;
    setHover(null);
  });
  activeCanvas.addEventListener('pointerup', e => {
    const wasClick = down && down.moved <= 6;
    down = null;
    activeCanvas.classList.remove('is-dragging');
    if (!wasClick) return;
    const o = pick(e);
    if (o && o.userData.work) { if (focused === o) return; focus(o); }
    else if (o && o.userData.door != null) goRoom(o.userData.door);
    else if (focused) stepBack();
  });
  activeCanvas.addEventListener('pointercancel', () => { down = null; activeCanvas.classList.remove('is-dragging'); });

  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (focused) {
      if (e.key === 'Escape') { stepBack(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { stepPainting(1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { stepPainting(-1); e.preventDefault(); }
      return;
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !busy) {
      target.yaw += e.key === 'ArrowLeft' ? 0.22 : -0.22;
      hint.hidden = true;
      dirty = true;
      e.preventDefault();
    }
  });

  function resize() {
    stage.style.height = Math.max(440, innerHeight - stage.offsetTop) + 'px';
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 74 : 50;
    camera.updateProjectionMatrix();
    dirty = true;
    if (!busy && !focused && !tweenState) cam.pos.copy(stand(room, cam.yaw));
  }
  addEventListener('resize', resize);
  resize();
  cam.pos.copy(home(room));

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (tweenState) {
      const s = tweenState, t = Math.min(1, (now - s.t0) / s.ms), k = ease(t);
      cam.pos.lerpVectors(s.from.pos, s.end.pos, k);
      cam.yaw = s.from.yaw + (s.end.yaw - s.from.yaw) * k;
      cam.pitch = s.from.pitch + (s.end.pitch - s.from.pitch) * k;
      dirty = true;
      if (t === 1) { tweenState = null; s.done(); }
    } else if (!focused && !busy) {
      const dyaw = target.yaw - cam.yaw;
      const dpitch = target.pitch - cam.pitch;
      if (Math.abs(dyaw) > 0.0002 || Math.abs(dpitch) > 0.0002) {
        const k = reduceMotion ? 1 : 1 - Math.exp(-10.5 * dt);
        cam.yaw += dyaw * k;
        cam.pitch += dpitch * k;
        cam.pos.copy(stand(room, cam.yaw));
        dirty = true;
      }
    }

    if (!reduceMotion && !tweenState) {
      const px = parallax.tx - parallax.x, py = parallax.ty - parallax.y;
      if (Math.abs(px) > 0.0001 || Math.abs(py) > 0.0001) {
        const kp = 1 - Math.exp(-6 * dt);
        parallax.x += px * kp; parallax.y += py * kp;
        dirty = true;
      }
    }

    if (dirty) {
      camera.position.copy(cam.pos);
      camera.rotation.set(cam.pitch + parallax.y, cam.yaw + parallax.x, 0);
      renderer.render(scene, camera);
      dirty = false;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  stage.classList.add('is-ready');

  if (deepArt) {
    setTimeout(() => focus(deepArt), 220);
  }

  window.__gallery = { goRoom, clickable, focus, stepBack, stepPainting, cam, get busy() { return busy; } };
}
