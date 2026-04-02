/* ============================================================
   Villa Aurelia — app.js
   All custom A-Frame components + HUD navigation logic
   ============================================================ */

'use strict';

/* ── 1. pool-water ────────────────────────────────────────────
   Animates a plane's vertices to simulate gentle water ripples.
   Props: amplitude (float), speed (float)
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('pool-water', {
  schema: {
    amplitude: { type: 'number', default: 0.06 },
    speed: { type: 'number', default: 0.0008 }
  },
  init() {
    this.t = 0;
    const geo = this.el.getObject3D('mesh');
    if (geo) this._storeBase(geo);
    this.el.addEventListener('object3dset', () => {
      const m = this.el.getObject3D('mesh');
      if (m) this._storeBase(m);
    });
  },
  _storeBase(mesh) {
    const geo = mesh.geometry || (mesh.children[0] && mesh.children[0].geometry);
    if (!geo) return;
    this._geo = geo;
    const pos = geo.attributes.position;
    this._base = new Float32Array(pos.array);
  },
  tick(_, delta) {
    if (!this._geo) return;
    this.t += delta * this.data.speed;
    const pos = this._geo.attributes.position;
    const base = this._base;
    const amp = this.data.amplitude;
    const t = this.t;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      pos.setZ(i, Math.sin(x * 1.1 + t) * amp + Math.cos(y * 0.9 + t * 1.3) * amp * 0.6);
    }
    pos.needsUpdate = true;
    this._geo.computeVertexNormals();
  }
});

/* ── 2. fan-spin ──────────────────────────────────────────────
   Continuously rotates an entity around the Y axis.
   Props: speed (degrees per second)
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('fan-spin', {
  schema: { speed: { type: 'number', default: 200 } },
  tick(_, delta) {
    const rot = this.el.getAttribute('rotation');
    this.el.setAttribute('rotation', {
      x: rot.x,
      y: rot.y + this.data.speed * (delta / 1000),
      z: rot.z
    });
  }
});

/* ── 3. glow-pulse ────────────────────────────────────────────
   Pulses an entity's scale between min and max with a sine wave.
   Props: min, max, speed, offset (phase offset in radians)
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('glow-pulse', {
  schema: {
    min: { type: 'number', default: 0.88 },
    max: { type: 'number', default: 1.12 },
    speed: { type: 'number', default: 0.0012 },
    offset: { type: 'number', default: 0 }
  },
  init() { this.t = this.data.offset; },
  tick(_, delta) {
    this.t += delta * this.data.speed;
    const d = this.data;
    const s = d.min + (Math.sin(this.t) * 0.5 + 0.5) * (d.max - d.min);
    this.el.setAttribute('scale', `${s} ${s} ${s}`);
  }
});

/* ── 4. soft-float ────────────────────────────────────────────
   Gently bobs an entity up and down.
   Props: distance, speed, offset
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('soft-float', {
  schema: {
    distance: { type: 'number', default: 0.08 },
    speed: { type: 'number', default: 0.0014 },
    offset: { type: 'number', default: 0 }
  },
  init() {
    this.t = this.data.offset;
    this.base = this.el.getAttribute('position').y;
  },
  tick(_, delta) {
    this.t += delta * this.data.speed;
    const pos = this.el.getAttribute('position');
    this.el.setAttribute('position', {
      x: pos.x,
      y: this.base + Math.sin(this.t) * this.data.distance,
      z: pos.z
    });
  }
});

/* ── 5. tail-wag ──────────────────────────────────────────────
   Wags an entity back and forth on the Z rotation axis.
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('tail-wag', {
  schema: {
    amplitude: { type: 'number', default: 28 },
    speed: { type: 'number', default: 0.004 }
  },
  init() { this.t = Math.random() * 10; },
  tick(_, delta) {
    this.t += delta * this.data.speed;
    const angle = Math.sin(this.t) * this.data.amplitude;
    const rot = this.el.getAttribute('rotation');
    this.el.setAttribute('rotation', { x: rot.x, y: rot.y, z: angle });
  }
});

/* ── 6. dog-walk ──────────────────────────────────────────────
   Makes the dog entity slowly patrol in a small circle.
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('dog-walk', {
  schema: {
    radius: { type: 'number', default: 3.2 },
    speed: { type: 'number', default: 0.00025 }
  },
  init() {
    this.t = 0;
    this.originX = this.el.getAttribute('position').x;
    this.originZ = this.el.getAttribute('position').z;
  },
  tick(_, delta) {
    this.t += delta * this.data.speed;
    const angle = this.t;
    const pos = this.el.getAttribute('position');
    this.el.setAttribute('position', {
      x: this.originX + Math.cos(angle) * this.data.radius,
      y: pos.y,
      z: this.originZ + Math.sin(angle) * this.data.radius
    });
    const heading = (Math.atan2(
      -Math.sin(angle),
      -Math.cos(angle)
    ) * 180 / Math.PI);
    this.el.setAttribute('rotation', { x: 0, y: heading, z: 0 });
  }
});

/* ── 7. firefly-drift ─────────────────────────────────────────
   Gives a firefly entity a gentle Lissajous drift path.
   ──────────────────────────────────────────────────────────── */
AFRAME.registerComponent('firefly-drift', {
  schema: {
    rx: { type: 'number', default: 1.4 },
    ry: { type: 'number', default: 0.6 },
    rz: { type: 'number', default: 1.1 },
    speed: { type: 'number', default: 0.0006 },
    offset: { type: 'number', default: 0 }
  },
  init() {
    this.t = this.data.offset;
    const p = this.el.getAttribute('position');
    this.bx = p.x; this.by = p.y; this.bz = p.z;
  },
  tick(_, delta) {
    this.t += delta * this.data.speed;
    const d = this.data;
    const t = this.t;
    this.el.setAttribute('position', {
      x: this.bx + Math.sin(t * 1.1) * d.rx,
      y: this.by + Math.sin(t * 0.7 + 1.0) * d.ry,
      z: this.bz + Math.cos(t * 0.9 + 0.5) * d.rz
    });
  }
});

/* ── Attach drift to each firefly after scene loads ─────────── */
document.addEventListener('DOMContentLoaded', () => {
  const scene = document.querySelector('a-scene');
  const bootstrapSceneUi = () => {
    if (bootstrapSceneUi.didRun) return;
    bootstrapSceneUi.didRun = true;

    /* Fireflies */
    document.querySelectorAll('#fireflies a-sphere').forEach((el, i) => {
      el.setAttribute('firefly-drift', `offset: ${i * 2.1}; rx: ${0.9 + i * 0.3}; rz: ${0.7 + i * 0.25}`);
    });

    /* Procedural garden */
    _buildGarden();

    /* Procedural path lights */
    _buildPathLights();
  };

  if (scene) {
    if (scene.hasLoaded) {
      bootstrapSceneUi();
    } else {
      scene.addEventListener('loaded', bootstrapSceneUi, { once: true });
    }
  }
});

/* ── Procedural garden ────────────────────────────────────────
   Scatters palm-style trees and low shrubs around the perimeter.
   ──────────────────────────────────────────────────────────── */
function _buildGarden() {
  const container = document.getElementById('generatedGarden');
  if (!container) return;

  const trees = [
    { x: -22, z: -6, trunkH: 4.2, crownR: 1.4, tilt: 6 },
    { x: -24, z: 3, trunkH: 3.8, crownR: 1.2, tilt: -4 },
    { x: 24, z: 8, trunkH: 5.0, crownR: 1.6, tilt: 5 },
    { x: 22, z: -12, trunkH: 4.5, crownR: 1.3, tilt: -7 },
    { x: -10, z: -18, trunkH: 3.6, crownR: 1.1, tilt: 3 },
    { x: 10, z: -18, trunkH: 4.0, crownR: 1.25, tilt: -3 },
    { x: 2, z: 26, trunkH: 3.4, crownR: 1.05, tilt: 5 },
    { x: -14, z: 24, trunkH: 3.9, crownR: 1.15, tilt: -6 },
    { x: 16, z: 24, trunkH: 4.2, crownR: 1.2, tilt: 4 }
  ];

  trees.forEach(({ x, z, trunkH, crownR, tilt }) => {
    const entity = document.createElement('a-entity');
    entity.setAttribute('position', `${x} 0 ${z}`);
    entity.setAttribute('rotation', `0 ${Math.random() * 360} ${tilt}`);

    /* Trunk */
    const trunk = document.createElement('a-cylinder');
    trunk.setAttribute('color', '#8b6f47');
    trunk.setAttribute('radius', '0.18');
    trunk.setAttribute('height', String(trunkH));
    trunk.setAttribute('position', `0 ${trunkH / 2} 0`);
    trunk.setAttribute('shadow', 'cast: true');

    /* Crown */
    const crown = document.createElement('a-sphere');
    crown.setAttribute('color', '#2d5c3e');
    crown.setAttribute('radius', String(crownR));
    crown.setAttribute('position', `0 ${trunkH + crownR * 0.6} 0`);
    crown.setAttribute('shadow', 'cast: true');
    crown.setAttribute('material', `color: #2d5c3e; roughness: 1`);

    /* Second foliage layer */
    const crown2 = document.createElement('a-sphere');
    crown2.setAttribute('color', '#3a7a52');
    crown2.setAttribute('radius', String(crownR * 0.65));
    crown2.setAttribute('position', `${crownR * 0.35} ${trunkH + crownR * 1.1} 0`);

    entity.appendChild(trunk);
    entity.appendChild(crown);
    entity.appendChild(crown2);
    container.appendChild(entity);
  });

  /* Low shrubs */
  const shrubs = [
    { x: -15, z: -10 }, { x: 15, z: -14 }, { x: -8, z: 22 },
    { x: 12, z: 20 }, { x: -22, z: 12 }, { x: 20, z: 5 }
  ];

  shrubs.forEach(({ x, z }) => {
    const entity = document.createElement('a-entity');
    entity.setAttribute('position', `${x} 0 ${z}`);

    const base = document.createElement('a-sphere');
    base.setAttribute('color', '#3c5e3a');
    base.setAttribute('radius', '0.55');
    base.setAttribute('position', '0 0.45 0');
    base.setAttribute('scale', '1.3 0.75 1.1');

    const top = document.createElement('a-sphere');
    top.setAttribute('color', '#4a7348');
    top.setAttribute('radius', '0.38');
    top.setAttribute('position', '0.12 0.82 0.05');

    entity.appendChild(base);
    entity.appendChild(top);
    container.appendChild(entity);
  });
}

/* ── Procedural path lights ───────────────────────────────────
   Places small bollard lights along the driveway edge.
   ──────────────────────────────────────────────────────────── */
function _buildPathLights() {
  const container = document.getElementById('generatedLights');
  if (!container) return;

  const positions = [
    [-11.6, -2], [-11.6, 4], [-11.6, 10],
    [-11.6, 16], [-11.6, 22],
  ];

  positions.forEach(([x, z]) => {
    const el = document.createElement('a-entity');
    el.setAttribute('position', `${x} 0 ${z}`);

    const pole = document.createElement('a-cylinder');
    pole.setAttribute('color', '#5a5248');
    pole.setAttribute('height', '0.9');
    pole.setAttribute('radius', '0.04');
    pole.setAttribute('position', '0 0.45 0');

    const head = document.createElement('a-sphere');
    head.setAttribute('color', '#ffeec8');
    head.setAttribute('radius', '0.11');
    head.setAttribute('position', '0 0.95 0');
    head.setAttribute('material', 'color: #ffeec8; emissive: #ffcc66; emissiveIntensity: 0.6');
    head.setAttribute('glow-pulse', 'min: 0.92; max: 1.08; speed: 0.0008');

    const light = document.createElement('a-entity');
    light.setAttribute('light', 'type: point; color: #ffcc66; intensity: 0.55; distance: 5');
    light.setAttribute('position', '0 0.95 0');

    el.appendChild(pole);
    el.appendChild(head);
    el.appendChild(light);
    container.appendChild(el);
  });
}

/* ── Navigation presets ───────────────────────────────────────
   Smooth camera jump to each area of the villa.
   ──────────────────────────────────────────────────────────── */
const NAV_PRESETS = {
  overview: { x: 0, y: 1.65, z: 28, ry: 0 },
  terrace: { x: 0, y: 1.65, z: 14, ry: 0 },
  living: { x: 5.5, y: 1.65, z: 5, ry: -30 },
  kitchen: { x: -6, y: 1.65, z: 4.5, ry: 90 },
  bedroom: { x: 6, y: 1.65, z: -5, ry: -15 },
  study: { x: -7.5, y: 1.65, z: -5, ry: 45 },
  pool: { x: 8, y: 2.2, z: 26, ry: 180 }
};

const LOCATION_LABELS = {
  overview: 'Villa Aurelia',
  terrace: 'The Terrace',
  living: 'Living Room',
  kitchen: 'Kitchen',
  bedroom: 'Bedroom Suite',
  study: 'Study',
  pool: 'Pool Deck'
};

let _toastTimer = null;

function _showToast(label) {
  let toast = document.getElementById('locationToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'locationToast';
    toast.className = 'location-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = label;
  clearTimeout(_toastTimer);
  toast.classList.remove('is-visible');
  // Force reflow
  void toast.offsetWidth;
  toast.classList.add('is-visible');
  _toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

function _navigateTo(key) {
  const preset = NAV_PRESETS[key];
  if (!preset) return;

  const rig = document.getElementById('rig');
  const camera = document.getElementById('camera');
  if (!rig) return;

  /* Teleport rig */
  rig.setAttribute('position', { x: preset.x, y: preset.y, z: preset.z });
  rig.setAttribute('rotation', { x: 0, y: 0, z: 0 });

  /* Clear any WASD offset accumulated on the camera at the Three.js level */
  if (camera && camera.object3D) {
    camera.object3D.position.set(0, 0, 0);
  }

  /* Reset mouse-look state before applying the target heading */
  if (camera && camera.components['look-controls']) {
    const lookControls = camera.components['look-controls'];
    const degToRad = THREE.MathUtils ? THREE.MathUtils.degToRad : THREE.Math.degToRad;
    if (lookControls.pitchObject) lookControls.pitchObject.rotation.x = 0;
    if (lookControls.yawObject) lookControls.yawObject.rotation.y = degToRad(preset.ry);
    camera.object3D.rotation.set(0, 0, 0);
  } else if (camera) {
    camera.setAttribute('rotation', { x: 0, y: preset.ry, z: 0 });
  }

  /* Update dock active state */
  document.querySelectorAll('.nav-button').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.target === key);
  });

  /* Show toast */
  _showToast(LOCATION_LABELS[key] || key);
}

/* ── HUD interaction setup ────────────────────────────────────
   Wires buttons after DOM ready.
   ──────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const introCard = document.getElementById('introCard');
  const hideIntroCard = () => {
    if (!introCard) return;
    introCard.classList.add('is-hidden');
    document.body.classList.add('intro-hidden');
  };
  const showIntroCard = () => {
    if (!introCard) return;
    introCard.classList.remove('is-hidden');
    document.body.classList.remove('intro-hidden');
  };

  /* Enter Experience button — pointer-lock and hide intro */
  const startBtn = document.getElementById('startButton');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      const scene = document.querySelector('a-scene');
      if (scene && scene.canvas && scene.canvas.requestPointerLock) {
        scene.canvas.requestPointerLock();
      }
      hideIntroCard();
    });
  }

  /* Toggle intro card */
  const toggleBrief = document.getElementById('toggleBrief');
  if (toggleBrief) {
    toggleBrief.addEventListener('click', () => {
      const hidden = introCard ? !introCard.classList.contains('is-hidden') : false;
      if (hidden) {
        hideIntroCard();
      } else {
        showIntroCard();
      }
      toggleBrief.textContent = hidden ? 'Show Intro' : 'Hide Intro';
    });
  }

  /* Nav dock buttons */
  document.querySelectorAll('.nav-button').forEach(btn => {
    btn.addEventListener('click', () => _navigateTo(btn.dataset.target));
  });

  /* HUD and Day/Night Key Inputs */
  document.addEventListener('keydown', e => {
    if (e.key === 'h' || e.key === 'H') {
      document.getElementById('hud').style.display =
        document.getElementById('hud').style.display === 'none' ? '' : 'none';
    }
    if (e.key === 't' || e.key === 'T') {
      toggleDayNight();
    }
  });

  /* Day/Night Toggle */
  let isDay = false;

  const toggleDayNight = () => {
    isDay = !isDay;
    const scene = document.querySelector('a-scene');
    const sky = document.querySelector('a-sky');
    const hemiLight = document.querySelector('[light*="type: hemisphere"]');
    const dirLight = document.querySelector('[light*="type: directional"]');
    const ambLight = document.querySelector('[light*="type: ambient"]');
    const pointLights = document.querySelectorAll('[light*="type: point"]');
    const fireflies = document.getElementById('fireflies');
    const allEls = document.querySelectorAll('[material]');
    const dnToggle = document.getElementById('dayNightToggle');

    if (isDay) {
      scene.setAttribute('background', 'color: #8ce1ff');
      scene.setAttribute('fog', 'type: exponential; color: #d1e5f0; density: 0.003');
      if (sky) {
        sky.removeAttribute('src');
        sky.setAttribute('color', '#8ce1ff');
      }

      if (hemiLight) hemiLight.setAttribute('light', 'type: hemisphere; color: #ffffff; groundColor: #445544; intensity: 0.9');
      if (dirLight) dirLight.setAttribute('light', 'type: directional; color: #fff4d6; intensity: 0.8; castShadow: true; shadowMapHeight: 1024; shadowMapWidth: 1024; shadowCameraTop: 40; shadowCameraBottom: -40; shadowCameraLeft: -40; shadowCameraRight: 40');
      if (ambLight) ambLight.setAttribute('light', 'type: ambient; color: #ffffff; intensity: 0.35');

      pointLights.forEach(l => l.setAttribute('visible', 'false'));
      if (fireflies) fireflies.setAttribute('visible', 'false');

      allEls.forEach(el => {
        const mat = el.getAttribute('material');
        if (mat && mat.emissiveIntensity > 0) {
          el.setAttribute('data-night-intensity', mat.emissiveIntensity);
          el.setAttribute('material', 'emissiveIntensity', 0);
        }
      });

      if (dnToggle) {
        dnToggle.textContent = '☾ Evening';
        dnToggle.style.color = '';
      }
    } else {
      scene.setAttribute('background', 'color: #071019');
      scene.setAttribute('fog', 'type: exponential; color: #08111b; density: 0.012');
      if (sky) {
        sky.setAttribute('src', '#skyTex');
        sky.removeAttribute('color');
      }

      if (hemiLight) hemiLight.setAttribute('light', 'type: hemisphere; color: #9dc9ff; groundColor: #1a2b26; intensity: 0.85');
      if (dirLight) dirLight.setAttribute('light', 'type: directional; color: #d9eaff; intensity: 0.55; castShadow: true; shadowMapHeight: 1024; shadowMapWidth: 1024; shadowCameraTop: 40; shadowCameraBottom: -40; shadowCameraLeft: -40; shadowCameraRight: 40');
      if (ambLight) ambLight.setAttribute('light', 'type: ambient; color: #183248; intensity: 0.28');

      pointLights.forEach(l => l.setAttribute('visible', 'true'));
      if (fireflies) fireflies.setAttribute('visible', 'true');

      allEls.forEach(el => {
        if (el.hasAttribute('data-night-intensity')) {
          el.setAttribute('material', 'emissiveIntensity', el.getAttribute('data-night-intensity'));
        }
      });

      if (dnToggle) {
        dnToggle.textContent = '☼ Morning';
        dnToggle.style.color = 'var(--gold)';
      }
    }
  };

  const dnToggle = document.getElementById('dayNightToggle');
  if (dnToggle) {
    dnToggle.addEventListener('click', toggleDayNight);
  }
});
