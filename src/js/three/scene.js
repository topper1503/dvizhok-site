// 3D-сцена: вентилируемый тормозной диск с суппортом.
// Геометрия процедурная, текстуры рисуются на canvas — внешних ассетов нет.

import * as THREE from "../../../vendor/three.module.js";

const TAU = Math.PI * 2;

function makeEnvironment(renderer) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#2c3743");
  sky.addColorStop(0.42, "#182029");
  sky.addColorStop(0.56, "#0c0f13");
  sky.addColorStop(1, "#060708");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  // мягкий софтбокс слева сверху
  const box = ctx.createRadialGradient(150, 58, 4, 150, 58, 130);
  box.addColorStop(0, "rgba(255,244,226,1)");
  box.addColorStop(0.4, "rgba(255,236,208,0.42)");
  box.addColorStop(1, "rgba(255,236,208,0)");
  ctx.fillStyle = box;
  ctx.fillRect(0, 0, 340, 230);

  // холодный контровой справа
  const rim = ctx.createRadialGradient(408, 88, 2, 408, 88, 100);
  rim.addColorStop(0, "rgba(158,196,255,0.75)");
  rim.addColorStop(1, "rgba(158,196,255,0)");
  ctx.fillStyle = rim;
  ctx.fillRect(280, 0, 232, 210);

  // нижний отражённый свет
  const floor = ctx.createLinearGradient(0, 200, 0, 256);
  floor.addColorStop(0, "rgba(60,52,44,0)");
  floor.addColorStop(1, "rgba(60,52,44,0.35)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 190, 512, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

// Мягкая тень под суппортом — привязывает его к плоскости диска.
function makeContactShadowTexture() {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.04, s / 2, s / 2, s * 0.5);
  g.addColorStop(0, "rgba(0,0,0,0.62)");
  g.addColorStop(0.55, "rgba(0,0,0,0.32)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

// Торец диска: концентрические риски, отверстия, лёгкая выработка.
function makeRotorFaceTexture() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const R = size / 2;

  const grad = ctx.createRadialGradient(R * 0.82, R * 0.72, R * 0.1, R, R, R);
  grad.addColorStop(0, "#b0b8c0");
  grad.addColorStop(0.5, "#98a0a8");
  grad.addColorStop(1, "#7d858d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // радиальные канавки
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.38;
    const r1 = R * 0.44;
    const r2 = R * 0.8;
    ctx.beginPath();
    ctx.moveTo(R + Math.cos(a) * r1, R + Math.sin(a) * r1);
    ctx.lineTo(R + Math.cos(a + 0.05) * r2, R + Math.sin(a + 0.05) * r2);
    ctx.strokeStyle = "rgba(10,13,16,0.42)";
    ctx.lineWidth = R * 0.018;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(R + Math.cos(a) * r1, R + Math.sin(a) * r1);
    ctx.lineTo(R + Math.cos(a + 0.05) * r2, R + Math.sin(a + 0.05) * r2);
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // концентрические следы обработки
  for (let i = 0; i < 110; i++) {
    const rr = R * (0.2 + (i / 110) * 0.8);
    ctx.beginPath();
    ctx.arc(R, R, rr, 0, TAU);
    ctx.strokeStyle = i % 4 === 0 ? "rgba(255,255,255,0.10)" : "rgba(30,38,46,0.055)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // вентиляционные отверстия — два ряда в шахматном порядке
  const holes = 12;
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * TAU + 0.12;
    for (const [row, rr] of [[0, 0.61], [1, 0.73]]) {
      const aa = a + row * (Math.PI / holes);
      const x = R + Math.cos(aa) * R * rr;
      const y = R + Math.sin(aa) * R * rr;
      ctx.beginPath();
      ctx.arc(x, y, R * 0.03, 0, TAU);
      ctx.fillStyle = "rgba(8,10,12,0.82)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - 1.4, R * 0.033, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  // тёмный износ по кромке
  const wear = ctx.createRadialGradient(R, R, R * 0.84, R, R, R);
  wear.addColorStop(0, "rgba(20,24,28,0)");
  wear.addColorStop(1, "rgba(20,24,28,0.5)");
  ctx.fillStyle = wear;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function initHeroScene({ canvas, onFail }) {
  const fail = () => {
    try {
      onFail && onFail();
    } catch (_) {
      /* тихо */
    }
  };

  if (!canvas) {
    fail();
    return { start() {}, stop() {}, dispose() {} };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch (_) {
    fail();
    return { start() {}, stop() {}, dispose() {} };
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = window.matchMedia("(max-width: 720px)").matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.4 : 1.6));
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 20);
  camera.position.set(0.45, 1.3, 2.42);
  camera.lookAt(0, 0.02, 0);

  scene.environment = makeEnvironment(renderer);

  const key = new THREE.DirectionalLight(0xfff1e2, 2.3);
  key.position.set(2.2, 3.6, 2.4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.9);
  rim.position.set(-2.6, 1.4, -2.4);
  scene.add(rim);

  scene.add(new THREE.AmbientLight(0xffffff, 0.2));

  const assembly = new THREE.Group();
  assembly.rotation.x = 0.5;
  assembly.rotation.y = 0.32;
  scene.add(assembly);

  // диск крутится, суппорт стоит на месте
  const rotor = new THREE.Group();
  assembly.add(rotor);

  /* --- материалы --- */
  const steel = new THREE.MeshStandardMaterial({
    color: 0xb9c0c7,
    metalness: 0.82,
    roughness: 0.33,
    envMapIntensity: 1.15
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x3d444b,
    metalness: 0.8,
    roughness: 0.42
  });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2c2622, metalness: 0.25, roughness: 0.95 });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    metalness: 0.18,
    roughness: 0.48
  });
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xc7ced6, metalness: 0.95, roughness: 0.26 });

  const faceMat = new THREE.MeshStandardMaterial({
    map: makeRotorFaceTexture(),
    metalness: 0.7,
    roughness: 0.36,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide
  });

  /* --- ротор: два диска и тёмные перемычки-вентиляция --- */
  const DISC_Y = 0.038;
  const DISC_H = 0.024;
  const FACE_Y = DISC_Y + DISC_H / 2 + 0.0015;
  const discGeo = new THREE.CylinderGeometry(0.5, 0.5, DISC_H, 96, 1);

  for (const y of [DISC_Y, -DISC_Y]) {
    const disc = new THREE.Mesh(discGeo, steel);
    disc.position.y = y;
    rotor.add(disc);

    const face = new THREE.Mesh(new THREE.CircleGeometry(0.5, 96), faceMat);
    face.rotation.x = -Math.PI / 2;
    face.rotation.z = y > 0 ? 0 : Math.PI;
    face.position.y = y > 0 ? y + DISC_H / 2 + 0.0015 : y - DISC_H / 2 - 0.0015;
    rotor.add(face);
  }

  // перемычки утоплены внутрь, чтобы кромка не читалась как шестерёнка
  const vanes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.28, 0.052, 0.02),
    darkSteel,
    24
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    dummy.position.set(Math.cos(a) * 0.335, 0, Math.sin(a) * 0.335);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    vanes.setMatrixAt(i, dummy.matrix);
  }
  rotor.add(vanes);

  // глухая перегородка внутри, чтобы сквозь вентиляцию не было пустоты
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.05, 64, 1),
    new THREE.MeshStandardMaterial({ color: 0x2a3036, metalness: 0.6, roughness: 0.6 })
  );
  rotor.add(inner);

  // ступица
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.17, 48), darkSteel);
  hub.position.y = 0.055;
  rotor.add(hub);

  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.035, 32), steel);
  hubCap.position.y = 0.15;
  rotor.add(hubCap);

  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(Math.cos(a) * 0.118, 0.172, Math.sin(a) * 0.118);
    rotor.add(bolt);
  }

  /* --- суппорт: С-образная скоба, которая охватывает кромку диска --- */
  const CAL_R = 0.44;
  const CAL_W = 0.2; // радиальный размер
  const CAL_H = 0.16; // по оси диска
  const CAL_D = 0.22; // толщина по касательной
  const SLOT = 0.054; // половина просвета под диск
  const SLOT_END = 0.06; // докуда прорезь доходит от центра скобы

  const cShape = new THREE.Shape();
  const cx = -CAL_W / 2;
  const cy = -CAL_H / 2;
  cShape.moveTo(cx, cy);
  cShape.lineTo(cx + CAL_W, cy);
  cShape.lineTo(cx + CAL_W, cy + CAL_H);
  cShape.lineTo(cx, cy + CAL_H);
  cShape.lineTo(cx, SLOT);
  cShape.lineTo(SLOT_END, SLOT);
  cShape.lineTo(SLOT_END, -SLOT);
  cShape.lineTo(cx, -SLOT);
  cShape.closePath();

  const caliperGeo = new THREE.ExtrudeGeometry(cShape, {
    depth: CAL_D,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 4
  });
  caliperGeo.center();

  const caliper = new THREE.Group();
  const caliperBody = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.add(caliperBody);

  // округлённая накладка сверху — силуэт читается как суппорт, а не как коробка
  const coverShape = new THREE.Shape();
  const coverW = 0.2;
  const coverD = 0.24;
  const coverR = 0.04;
  coverShape.moveTo(-coverW / 2 + coverR, -coverD / 2);
  coverShape.lineTo(coverW / 2 - coverR, -coverD / 2);
  coverShape.quadraticCurveTo(coverW / 2, -coverD / 2, coverW / 2, -coverD / 2 + coverR);
  coverShape.lineTo(coverW / 2, coverD / 2 - coverR);
  coverShape.quadraticCurveTo(coverW / 2, coverD / 2, coverW / 2 - coverR, coverD / 2);
  coverShape.lineTo(-coverW / 2 + coverR, coverD / 2);
  coverShape.quadraticCurveTo(-coverW / 2, coverD / 2, -coverW / 2, coverD / 2 - coverR);
  coverShape.lineTo(-coverW / 2, -coverD / 2 + coverR);
  coverShape.quadraticCurveTo(-coverW / 2, -coverD / 2, -coverW / 2 + coverR, -coverD / 2);
  const coverGeo = new THREE.ExtrudeGeometry(coverShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8
  });
  coverGeo.rotateX(-Math.PI / 2);
  const cover = new THREE.Mesh(coverGeo, caliperMat);
  cover.position.y = 0.055;
  caliper.add(cover);

  // колодки в просвете
  for (const y of [0.049, -0.049]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.16), padMat);
    pad.position.set(-0.02, y, 0);
    caliper.add(pad);
  }

  // болт на внешней стороне скобы
  const caliperBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 6), boltMat);
  caliperBolt.rotation.x = Math.PI / 2;
  caliperBolt.position.set(0.082, 0.045, 0.115);
  caliper.add(caliperBolt);

  // тёмная накладка на верхней плоскости — даёт масштаб и деталь
  const caliperInset = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.13), darkSteel);
  caliperInset.position.set(-0.005, 0.109, 0);
  caliper.add(caliperInset);

  // колодка в окне суппорта
  const padWindow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.003, 0.098), boltMat);
  padWindow.position.set(-0.005, 0.1125, 0);
  caliper.add(padWindow);

  const caliperAngle = 0.5;
  caliper.position.set(
    Math.cos(caliperAngle) * CAL_R,
    0,
    Math.sin(caliperAngle) * CAL_R
  );
  caliper.rotation.y = -caliperAngle;
  assembly.add(caliper);

  // тень на диске под суппортом
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.36),
    new THREE.MeshBasicMaterial({
      map: makeContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.75
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(Math.cos(caliperAngle) * 0.42, 0.0532, Math.sin(caliperAngle) * 0.42);
  assembly.add(shadow);

  /* --- размеры и вьюпорт --- */
  const parent = canvas.parentElement || canvas;
  function resize() {
    const w = parent.clientWidth || 1;
    const h = parent.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }

  /* --- интерактив --- */
  let dirty = true;
  let running = false;
  let visible = false;
  let raf = 0;
  let last = 0;
  let spin = 0;
  let tilt = 0;
  let vel = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastMoveAt = 0;
  let autoResumeAt = 0;

  // на телефоне диск статичен до касания: экономит батарею и не мигает в дороге
  const autoSpeed = reduceMotion || isSmall ? 0 : 0.055;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;

    if (!visible || document.hidden) return;

    if (!reduceMotion && !dragging && now > autoResumeAt && autoSpeed) {
      spin += autoSpeed * dt;
      dirty = true;
    }

    if (!dragging && Math.abs(vel) > 0.0001) {
      spin += vel;
      vel *= 0.92;
      dirty = true;
    }

    const rx = 0.5 + tilt;
    if (Math.abs(rotor.rotation.y - spin) > 0.0004) {
      rotor.rotation.y = spin;
      dirty = true;
    }
    if (Math.abs(assembly.rotation.x - rx) > 0.0004) {
      assembly.rotation.x += (rx - assembly.rotation.x) * Math.min(1, dt * 12);
      dirty = true;
    }

    if (dirty) {
      renderer.render(scene, camera);
      canvas.classList.add("is-ready");
      dirty = false;
    }
  }

  function startLoop() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    dragging = true;
    vel = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    lastMoveAt = e.timeStamp;
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("is-grabbing");
    const hint = document.getElementById("stage-hint");
    if (hint) hint.classList.add("is-hidden");
  };

  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    lastMoveAt = e.timeStamp;
    spin += dx * 0.008;
    tilt = Math.max(-0.28, Math.min(0.28, tilt + dy * 0.0035));
    vel = dx * 0.0016;
    dirty = true;
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove("is-grabbing");
    if (performance.now() - lastMoveAt > 90) vel = 0;
    autoResumeAt = performance.now() + 1500;
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onUp);

  const onContextLost = (e) => {
    e.preventDefault();
    stopLoop();
    fail();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const ro = new ResizeObserver(resize);
  ro.observe(parent);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((en) => en.isIntersecting);
      if (visible) {
        dirty = true;
        startLoop();
      } else {
        stopLoop();
      }
    },
    { rootMargin: "120px" }
  );
  io.observe(parent);

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else if (visible) startLoop();
  };
  document.addEventListener("visibilitychange", onVisibility);

  resize();
  assembly.rotation.y = 0.32;
  assembly.rotation.x = 0.5;

  return {
    start() {
      if (visible) startLoop();
    },
    stop() {
      stopLoop();
    },
    dispose() {
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onUp);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene.traverse((obj) => {
        if (obj.isMesh || obj.isInstancedMesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            m.map?.dispose();
            m.dispose();
          });
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
    }
  };
}
