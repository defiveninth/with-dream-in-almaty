import * as THREE from "three";

function createRibbedFabricTextures({ base, dark, light, ribs = 48, width = 256, height = 256, speck = 8 }) {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bctx = bumpCanvas.getContext("2d");

  cctx.fillStyle = base;
  cctx.fillRect(0, 0, width, height);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, width, height);

  const ribW = width / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    const grad = cctx.createLinearGradient(x, 0, x + ribW, 0);
    grad.addColorStop(0, dark);
    grad.addColorStop(0.28, base);
    grad.addColorStop(0.55, light);
    grad.addColorStop(0.82, base);
    grad.addColorStop(1, dark);
    cctx.fillStyle = grad;
    cctx.fillRect(x, 0, ribW + 0.5, height);

    const bGrad = bctx.createLinearGradient(x, 0, x + ribW, 0);
    bGrad.addColorStop(0, "#383838");
    bGrad.addColorStop(0.3, "#b8b8b8");
    bGrad.addColorStop(0.55, "#f0f0f0");
    bGrad.addColorStop(0.82, "#b8b8b8");
    bGrad.addColorStop(1, "#383838");
    bctx.fillStyle = bGrad;
    bctx.fillRect(x, 0, ribW + 0.5, height);
  }

  const cData = cctx.getImageData(0, 0, width, height);
  const bData = bctx.getImageData(0, 0, width, height);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < height; y++) {
    const stitchRow = y % 4 === 0 ? -4 : y % 4 === 2 ? 3 : 0;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const n = (rand() - 0.5) * speck + stitchRow;
      cData.data[idx] = Math.max(0, Math.min(255, cData.data[idx] + n));
      cData.data[idx + 1] = Math.max(0, Math.min(255, cData.data[idx + 1] + n));
      cData.data[idx + 2] = Math.max(0, Math.min(255, cData.data[idx + 2] + n));

      const bn = (rand() - 0.5) * 20 + stitchRow * 2;
      const bv = Math.max(0, Math.min(255, bData.data[idx] + bn));
      bData.data[idx] = bv;
      bData.data[idx + 1] = bv;
      bData.data[idx + 2] = bv;
    }
  }
  cctx.putImageData(cData, 0, 0);
  bctx.putImageData(bData, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createSuedeTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#7d5f47";
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 22;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n * 0.85));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n * 0.7));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFaceTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Warm olive-tan skin matching reference photo
  ctx.fillStyle = "#cfa280";
  ctx.fillRect(0, 0, w, h);

  // Cheek warmth
  for (const cx of [w * 0.43, w * 0.57]) {
    const cheekGrad = ctx.createRadialGradient(cx, h * 0.59, 4, cx, h * 0.59, 40);
    cheekGrad.addColorStop(0, "rgba(182, 114, 90, 0.24)");
    cheekGrad.addColorStop(1, "rgba(182, 114, 90, 0)");
    ctx.fillStyle = cheekGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle jaw contour (very soft so chin doesn't look dark)
  const jawShade = ctx.createLinearGradient(0, h * 0.76, 0, h * 0.96);
  jawShade.addColorStop(0, "rgba(105, 68, 50, 0)");
  jawShade.addColorStop(1, "rgba(105, 68, 50, 0.1)");
  ctx.fillStyle = jawShade;
  ctx.fillRect(w * 0.34, h * 0.76, w * 0.32, h * 0.2);

  // Thick natural dark eyebrows (placed below cap strap with clear forehead space)
  ctx.fillStyle = "#181210";
  const drawBrow = (cx, dir) => {
    ctx.save();
    ctx.translate(cx, h * 0.455);
    ctx.rotate(dir * -0.05);
    ctx.beginPath();
    ctx.moveTo(-22 * dir, 3);
    ctx.quadraticCurveTo(-2 * dir, -6, 21 * dir, 2);
    ctx.quadraticCurveTo(0, 3, -21 * dir, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawBrow(w * 0.442, 1);
  drawBrow(w * 0.558, -1);

  // Almond dark-brown eyes with soft hooded upper lid crease
  const drawEye = (cx) => {
    const orb = ctx.createRadialGradient(cx, h * 0.512, 2, cx, h * 0.512, 21);
    orb.addColorStop(0, "rgba(115, 74, 58, 0.3)");
    orb.addColorStop(1, "rgba(115, 74, 58, 0)");
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(cx, h * 0.512, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#efe8e2";
    ctx.beginPath();
    ctx.moveTo(cx - 13.5, h * 0.511);
    ctx.quadraticCurveTo(cx, h * 0.489, cx + 13.5, h * 0.511);
    ctx.quadraticCurveTo(cx, h * 0.528, cx - 13.5, h * 0.511);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#201510";
    ctx.beginPath();
    ctx.arc(cx, h * 0.51, 6.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#080504";
    ctx.beginPath();
    ctx.arc(cx, h * 0.51, 3.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.arc(cx + 1.9, h * 0.506, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1a120e";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 14, h * 0.511);
    ctx.quadraticCurveTo(cx, h * 0.487, cx + 14, h * 0.511);
    ctx.stroke();

    ctx.strokeStyle = "rgba(96, 62, 46, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, h * 0.493);
    ctx.quadraticCurveTo(cx, h * 0.475, cx + 12, h * 0.493);
    ctx.stroke();
  };
  drawEye(w * 0.445);
  drawEye(w * 0.555);

  // Subtle nose bridge highlight + nostrils shadow
  ctx.fillStyle = "rgba(235, 198, 168, 0.35)";
  ctx.fillRect(w * 0.494, h * 0.506, w * 0.012, h * 0.105);
  ctx.fillStyle = "rgba(115, 72, 54, 0.42)";
  ctx.beginPath();
  ctx.ellipse(w * 0.486, h * 0.62, 4.2, 2.4, 0.2, 0, Math.PI * 2);
  ctx.ellipse(w * 0.514, h * 0.62, 4.2, 2.4, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Small cheek mole on wearer's left cheek (+X -> right side of texture)
  ctx.fillStyle = "#523526";
  ctx.beginPath();
  ctx.arc(w * 0.558, h * 0.584, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Faint upper-lip & chin wisps
  ctx.fillStyle = "rgba(38, 28, 22, 0.16)";
  for (let i = -14; i <= 14; i += 2.4) {
    if (Math.abs(i) < 2.2) continue;
    ctx.fillRect(w * 0.5 + i, h * 0.656 + Math.abs(i) * 0.12, 1.1, 2.0);
  }
  for (let i = -8; i <= 8; i += 2.4) {
    ctx.fillRect(w * 0.5 + i, h * 0.742 + Math.abs(i) * 0.12, 1.1, 2.0);
  }

  // Natural full lips
  ctx.fillStyle = "#9b5d57";
  ctx.beginPath();
  ctx.moveTo(w * 0.466, h * 0.684);
  ctx.quadraticCurveTo(w * 0.488, h * 0.668, w * 0.5, h * 0.674);
  ctx.quadraticCurveTo(w * 0.512, h * 0.668, w * 0.534, h * 0.684);
  ctx.quadraticCurveTo(w * 0.5, h * 0.689, w * 0.466, h * 0.684);
  ctx.fill();

  ctx.fillStyle = "#ad6a63";
  ctx.beginPath();
  ctx.moveTo(w * 0.469, h * 0.688);
  ctx.quadraticCurveTo(w * 0.5, h * 0.712, w * 0.531, h * 0.688);
  ctx.quadraticCurveTo(w * 0.5, h * 0.692, w * 0.469, h * 0.688);
  ctx.fill();

  ctx.strokeStyle = "#46221f";
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(w * 0.471, h * 0.686);
  ctx.quadraticCurveTo(w * 0.5, h * 0.691, w * 0.529, h * 0.686);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCharacter() {
  const root = new THREE.Group();

  const rustTex = createRibbedFabricTextures({
    base: "#822f1a",
    dark: "#5c1f10",
    light: "#9e3d24",
    ribs: 52,
    speck: 10,
  });
  rustTex.map.repeat.set(1.2, 1);
  rustTex.bumpMap.repeat.set(1.2, 1);

  const rustMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    bumpMap: rustTex.bumpMap,
    bumpScale: 0.011,
    roughness: 0.88,
    metalness: 0.02,
  });

  const rustSleeveTex = createRibbedFabricTextures({
    base: "#822f1a",
    dark: "#5c1f10",
    light: "#9e3d24",
    ribs: 26,
    speck: 10,
  });
  const rustSleeveMat = new THREE.MeshStandardMaterial({
    map: rustSleeveTex.map,
    bumpMap: rustSleeveTex.bumpMap,
    bumpScale: 0.009,
    roughness: 0.88,
    metalness: 0.02,
  });

  const pantsTex = createRibbedFabricTextures({
    base: "#262423",
    dark: "#1b1918",
    light: "#33302e",
    ribs: 64,
    speck: 7,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: pantsTex.map,
    bumpMap: pantsTex.bumpMap,
    bumpScale: 0.006,
    roughness: 0.86,
    metalness: 0.02,
  });

  const suedeTex = createSuedeTexture();
  const suedeMat = new THREE.MeshStandardMaterial({
    map: suedeTex,
    roughness: 0.92,
    metalness: 0.02,
  });
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x573f2e, roughness: 0.95 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x201813, roughness: 0.72 });
  const laceMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.82 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.9 });

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xcfa280, roughness: 0.62 });
  const faceMat = new THREE.MeshStandardMaterial({ map: createFaceTexture(), roughness: 0.58 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x171311, roughness: 0.82 });

  const capMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.9, metalness: 0.03 });
  const capUnderMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.92 });
  const orangeTagMat = new THREE.MeshStandardMaterial({ color: 0xdd5e16, roughness: 0.65 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.28, metalness: 0.85 });
  const zipMat = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.35, metalness: 0.72 });

  // Pelvis / Hips pivot
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.94;
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.125, 6, 14), pantsMat);
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(1.04, 0.94, 0.82);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Torso (Rust ribbed half-zip knit sweater)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  pelvis.add(torso);

  // Tapered knit torso (broader across shoulders/upper chest, relaxed straight waist)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.162, 0.41, 24), rustMat);
  chest.position.y = 0.265;
  chest.scale.set(1.06, 1.0, 0.74);
  chest.castShadow = true;
  torso.add(chest);

  // Smooth rounded trapezius/shoulder dome bridging torso cleanly into collar and arms
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.184, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), rustMat);
  shoulderCap.position.y = 0.46;
  shoulderCap.scale.set(1.07, 0.36, 0.74);
  shoulderCap.castShadow = true;
  torso.add(shoulderCap);

  // Ribbed sweater hem band around waist
  const sweaterHem = new THREE.Mesh(new THREE.CylinderGeometry(0.164, 0.16, 0.072, 24), rustMat);
  sweaterHem.position.y = 0.046;
  sweaterHem.scale.set(1.08, 1, 0.76);
  sweaterHem.castShadow = true;
  torso.add(sweaterHem);

  // Curved V-opening bare throat skin following the exact shoulderCap surface between collar lapels
  {
    const rows = 8;
    const verts = [];
    const idx = [];
    for (let r = 0; r <= rows; r++) {
      const t = r / rows;
      const a = t * Math.PI * 0.42;
      const y = r === 0 ? 0.435 : 0.46 + 0.069 * Math.sin(a);
      const z = r === 0 ? 0.135 : 0.139 * Math.cos(a) + 0.002;
      const halfW = 0.005 + 0.044 * t;
      verts.push(-halfW, y, z - 0.006, 0, y, z + 0.002, halfW, y, z - 0.006);
      if (r < rows) {
        const b = r * 3;
        idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
      }
    }
    const vGeo = new THREE.BufferGeometry();
    vGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    vGeo.setIndex(idx);
    vGeo.computeVertexNormals();
    torso.add(new THREE.Mesh(vGeo, skinMat));
  }

  // Smooth folded-down ribbed sweater collar wrapping back & sides (open V at front +Z)
  const collarFold = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.118, 0.068, 22, 1, false, Math.PI * 0.24, Math.PI * 1.52),
    rustMat
  );
  collarFold.position.set(0, 0.514, -0.004);
  collarFold.scale.set(1.06, 1.0, 0.98);
  collarFold.castShadow = true;
  torso.add(collarFold);

  const collarNeckBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.08, 0.06, 18, 1, false, Math.PI * 0.2, Math.PI * 1.6),
    rustMat
  );
  collarNeckBase.position.set(0, 0.526, -0.005);
  torso.add(collarNeckBase);

  // Left & right folded collar lapels framing the half-zip V
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.106, 0.022), rustMat);
    wing.position.set(side * 0.05, 0.488, 0.097);
    wing.rotation.set(-0.32, side * -0.36, side * -0.44);
    wing.castShadow = true;
    torso.add(wing);

    const collarZip = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.106, 0.008), zipMat);
    collarZip.position.set(side * 0.028, 0.483, 0.111);
    collarZip.rotation.set(-0.32, side * -0.18, side * -0.42);
    torso.add(collarZip);
  }

  // Vertical center half-zip placket & metallic pull tab
  const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.165, 0.012), zipMat);
  zipTrack.position.set(0, 0.355, 0.132);
  zipTrack.rotation.x = -0.05;
  torso.add(zipTrack);

  const zipSlider = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.016), silverMat);
  zipSlider.position.set(0, 0.375, 0.138);
  torso.add(zipSlider);

  const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.028, 0.005), silverMat);
  zipPull.position.set(0, 0.356, 0.143);
  zipPull.rotation.x = -0.12;
  torso.add(zipPull);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.54;
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.062, 0.155, 16), skinMat);
  neck.position.y = 0.032;
  headGroup.add(neck);

  // Head sphere rotated so u=0.5 faces +Z cleanly
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.114, 28, 22, -Math.PI / 2, Math.PI * 2),
    faceMat
  );
  head.position.y = 0.165;
  head.scale.set(0.89, 1.06, 0.95);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle 3D nose
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.04, 0.024), skinMat);
  noseBridge.position.set(0, 0.148, 0.109);
  noseBridge.rotation.x = -0.22;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), skinMat);
  noseTip.position.set(0, 0.129, 0.115);
  noseTip.scale.set(1.15, 0.85, 1.0);
  headGroup.add(noseTip);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), skinMat);
    ear.position.set(side * 0.099, 0.152, -0.006);
    ear.scale.set(0.35, 1.0, 0.68);
    headGroup.add(ear);
  }

  // Continuous dark wavy hair shell covering back of skull & nape underneath cap
  const hairBackShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.1165, 22, 16, Math.PI * 0.9, Math.PI * 1.2, Math.PI * 0.34, Math.PI * 0.4),
    hairMat
  );
  hairBackShell.position.set(0, 0.165, -0.003);
  hairBackShell.scale.set(0.92, 1.05, 0.98);
  headGroup.add(hairBackShell);

  const hairNape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.062, 0.062, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7),
    hairMat
  );
  hairNape.position.set(0, 0.092, -0.014);
  headGroup.add(hairNape);

  // Subtle wavy hair locks peeking below cap around temples & ears + inside front keyhole
  const hairLocks = [
    [-0.097, 0.178, 0.014, 0.012, 0.022, 0.02, 0.14, 0.1],
    [0.097, 0.178, 0.014, 0.012, 0.022, 0.02, -0.14, -0.1],
    [-0.1, 0.148, -0.015, 0.013, 0.024, 0.022, -0.18, 0.18],
    [0.1, 0.148, -0.015, 0.013, 0.024, 0.022, 0.18, -0.18],
    [-0.095, 0.125, -0.018, 0.012, 0.015, 0.016, -0.35, 0.25],
    [0.095, 0.125, -0.018, 0.012, 0.015, 0.016, 0.35, -0.25],
    // Hair peek inside front forehead keyhole above cap strap
    [0, 0.252, 0.074, 0.04, 0.013, 0.015, 0, 0],
    [-0.028, 0.246, 0.068, 0.022, 0.012, 0.015, 0.22, 0],
    [0.028, 0.246, 0.068, 0.022, 0.012, 0.015, -0.22, 0],
  ];
  for (const [lx, ly, lz, sx, sy, sz, rz, ry] of hairLocks) {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), hairMat);
    lock.position.set(lx, ly, lz);
    lock.scale.set(sx, sy, sz);
    lock.rotation.set(0, ry, rz);
    headGroup.add(lock);
  }

  // Snug Backwards Black Baseball Cap (sits cleanly above ears with open front keyhole arch)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.175, -0.002);
  capGroup.rotation.x = 0.03;
  headGroup.add(capGroup);

  // Upper cap dome stops above forehead keyhole so front arch stays genuinely open
  const capCrownTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.123, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.3),
    capMat
  );
  capCrownTop.scale.set(0.92, 1.07, 1.0);
  capCrownTop.castShadow = true;
  capGroup.add(capCrownTop);

  // Sides & back crown wrap ending cleanly above ears, open keyhole in front (+Z)
  const capCrownWrap = new THREE.Mesh(
    new THREE.SphereGeometry(0.1235, 26, 14, Math.PI * 0.65, Math.PI * 1.7, Math.PI * 0.28, Math.PI * 0.22),
    capMat
  );
  capCrownWrap.scale.set(0.92, 1.07, 1.0);
  capCrownWrap.castShadow = true;
  capGroup.add(capCrownWrap);

  // Top fabric button on crown
  const capButton = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 10), capMat);
  capButton.position.y = 0.132;
  capGroup.add(capButton);

  // Adjustable black strap across forehead (clear space above eyebrows, keyhole arch above strap)
  const capStrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.106, 0.111, 0.018, 18, 1, true, -Math.PI * 0.24, Math.PI * 0.48),
    capMat
  );
  capStrap.position.set(0, 0.047, 0.006);
  capStrap.scale.set(0.92, 1, 0.99);
  capGroup.add(capStrap);

  // Orange woven tag on wearer's right side of strap (-X)
  const orangeTab = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.019, 0.008), orangeTagMat);
  orangeTab.position.set(-0.06, 0.047, 0.088);
  orangeTab.rotation.y = -0.62;
  capGroup.add(orangeTab);

  // Silver metal buckle clasp on wearer's left side of strap (+X)
  const strapBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.02, 0.008), silverMat);
  strapBuckle.position.set(0.06, 0.047, 0.088);
  strapBuckle.rotation.y = 0.62;
  capGroup.add(strapBuckle);

  // Backwards curved cap visor / brim pointing toward -Z
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.086, 0);
  brimShape.quadraticCurveTo(-0.092, -0.092, -0.054, -0.145);
  brimShape.quadraticCurveTo(0, -0.172, 0.054, -0.145);
  brimShape.quadraticCurveTo(0.092, -0.092, 0.086, 0);
  brimShape.quadraticCurveTo(0, 0.02, -0.086, 0);

  const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 16,
  });
  const brimPos = brimGeo.attributes.position;
  for (let i = 0; i < brimPos.count; i++) {
    const bx = brimPos.getX(i);
    const by = brimPos.getY(i);
    const bz = brimPos.getZ(i);
    const distNorm = Math.min(1, Math.abs(by) / 0.16);
    const archDrop = -(bx * bx) * 1.65 * (0.35 + 0.65 * distNorm);
    brimPos.setZ(i, bz + archDrop);
  }
  brimGeo.computeVertexNormals();

  const brim = new THREE.Mesh(brimGeo, capMat);
  brim.rotation.x = Math.PI / 2 + 0.24;
  brim.position.set(0, -0.01, -0.085);
  brim.castShadow = true;
  capGroup.add(brim);

  const brimUnder = new THREE.Mesh(brimGeo, capUnderMat);
  brimUnder.rotation.x = Math.PI / 2 + 0.24;
  brimUnder.position.set(0, -0.014, -0.085);
  brimUnder.scale.set(0.97, 0.97, 0.6);
  capGroup.add(brimUnder);

  // Arms (Rust ribbed knit sweater sleeves + smooth joints + skin hands)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.184, 0.425, 0);

    // Smooth shoulder cap sitting naturally inside sweater yoke
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), rustSleeveMat);
    deltoid.scale.set(0.96, 1.0, 0.96);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.26, 14), rustSleeveMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), rustSleeveMat);
    elbow.add(elbowCap);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.22, 14), rustSleeveMat);
    fore.position.y = -0.11;
    fore.castShadow = true;
    elbow.add(fore);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.041, 0.04, 14), rustSleeveMat);
    cuff.position.y = -0.215;
    elbow.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), skinMat);
    hand.position.y = -0.258;
    hand.scale.set(0.84, 1.12, 0.72);
    elbow.add(hand);

    torso.add(shoulder);
    return { shoulder, elbow };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Legs (Relaxed dark charcoal ribbed pleated trousers + black socks + brown suede loafers)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, -0.02, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 16), pantsMat);
    thigh.position.y = -0.21;
    thigh.scale.set(1.0, 1.0, 1.04);
    thigh.castShadow = true;
    hip.add(thigh);

    const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.36, 0.018), pantsMat);
    pleat.position.set(0, -0.2, 0.074);
    hip.add(pleat);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    // Trouser cuff stops above ankle so black ribbed sock shows cleanly
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.065, 0.345, 16), pantsMat);
    shin.position.y = -0.172;
    shin.castShadow = true;
    knee.add(shin);

    // Black ribbed ankle sock
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.046, 0.12, 14), sockMat);
    sock.position.y = -0.385;
    knee.add(sock);

    // Brown suede moccasin / loafer
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.44, 0.048);
    knee.add(shoeGroup);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.018, 0.242), soleMat);
    sole.position.set(0, -0.038, 0);
    sole.castShadow = true;
    shoeGroup.add(sole);

    const heelBody = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.064, 0.135), suedeMat);
    heelBody.position.set(0, -0.004, -0.05);
    heelBody.castShadow = true;
    shoeGroup.add(heelBody);

    const toeBox = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.055, 6, 12), suedeMat);
    toeBox.rotation.x = Math.PI / 2;
    toeBox.scale.set(1.12, 1.0, 0.68);
    toeBox.position.set(0, -0.01, 0.048);
    toeBox.castShadow = true;
    shoeGroup.add(toeBox);

    const instep = new THREE.Mesh(new THREE.SphereGeometry(0.043, 12, 10), sockMat);
    instep.position.set(0, 0.02, -0.022);
    instep.scale.set(0.95, 0.65, 1.2);
    shoeGroup.add(instep);

    const apronSeam = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 16), seamMat);
    apronSeam.rotation.x = Math.PI / 2;
    apronSeam.scale.set(0.92, 1.38, 1);
    apronSeam.position.set(0, 0.021, 0.056);
    shoeGroup.add(apronSeam);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), laceMat);
    knot.position.set(0, 0.026, 0.026);
    shoeGroup.add(knot);

    for (const lSide of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0028, 6, 12), laceMat);
      loop.position.set(lSide * 0.014, 0.026, 0.029);
      loop.rotation.set(Math.PI / 2 - 0.15, lSide * 0.35, 0);
      shoeGroup.add(loop);

      const laceEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.022, 6), laceMat);
      laceEnd.position.set(lSide * 0.009, 0.024, 0.041);
      laceEnd.rotation.set(Math.PI / 2, 0, lSide * -0.45);
      shoeGroup.add(laceEnd);

      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.007, 6), silverMat);
      aglet.position.set(lSide * 0.014, 0.023, 0.051);
      aglet.rotation.set(Math.PI / 2, 0, lSide * -0.45);
      shoeGroup.add(aglet);
    }

    pelvis.add(hip);
    return { hip, knee };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Smooth procedural pose targets with exponential damping
  const cur = {
    pelvisY: 0.94,
    pelvisRx: 0,
    torsoRx: 0,
    torsoRy: 0,
    torsoRz: 0,
    hipLx: 0,
    hipRx: 0,
    hipLy: 0,
    hipRy: 0,
    hipLz: 0,
    hipRz: 0,
    kneeLx: 0,
    kneeRx: 0,
    shLx: 0,
    shRx: 0,
    shLy: 0,
    shRy: 0,
    shLz: -0.07,
    shRz: 0.07,
    elLx: -0.1,
    elRx: -0.1,
    headRx: 0,
    headRy: 0,
  };

  function lerpPose(target, dt) {
    const k = 1 - Math.exp(-14 * dt);
    for (const key of Object.keys(cur)) {
      cur[key] = THREE.MathUtils.lerp(cur[key], target[key], k);
    }

    pelvis.position.y = cur.pelvisY;
    pelvis.rotation.x = cur.pelvisRx;
    torso.rotation.set(cur.torsoRx, cur.torsoRy, cur.torsoRz);

    legL.hip.rotation.set(cur.hipLx, cur.hipLy, cur.hipLz);
    legR.hip.rotation.set(cur.hipRx, cur.hipRy, cur.hipRz);
    legL.knee.rotation.x = cur.kneeLx;
    legR.knee.rotation.x = cur.kneeRx;

    armL.shoulder.rotation.set(cur.shLx, cur.shLy, cur.shLz);
    armR.shoulder.rotation.set(cur.shRx, cur.shRy, cur.shRz);
    armL.elbow.rotation.x = cur.elLx;
    armR.elbow.rotation.x = cur.elRx;

    headGroup.rotation.set(cur.headRx, cur.headRy, 0);
  }

  function updateAnimation(state, t, dt, walkPhase, speedNorm, vy, waveTimer) {
    const target = {
      pelvisY: 0.94,
      pelvisRx: 0,
      torsoRx: 0,
      torsoRy: 0,
      torsoRz: 0,
      hipLx: 0,
      hipRx: 0,
      hipLy: 0,
      hipRy: 0,
      hipLz: 0,
      hipRz: 0,
      kneeLx: 0.05,
      kneeRx: 0.05,
      shLx: 0,
      shRx: 0,
      shLy: 0,
      shRy: 0,
      shLz: -0.07,
      shRz: 0.07,
      elLx: -0.12,
      elRx: -0.12,
      headRx: 0,
      headRy: 0,
    };

    if (state === "sit_bench") {
      target.pelvisY = 0.56;
      target.torsoRx = -0.08;
      target.hipLx = -1.48;
      target.hipRx = -1.48;
      target.hipLz = -0.06;
      target.hipRz = 0.06;
      target.kneeLx = 1.48;
      target.kneeRx = 1.48;
      target.shLx = -0.35;
      target.shRx = -0.35;
      target.elLx = -0.55;
      target.elRx = -0.55;
      target.headRy = Math.sin(t * 0.7) * 0.22;
      target.headRx = Math.sin(t * 0.45) * 0.05;
    } else if (state === "sit_ground") {
      const moveAmt = THREE.MathUtils.clamp(speedNorm, 0, 1);
      const s = Math.sin(walkPhase * 1.15);
      const c = Math.cos(walkPhase * 1.15);
      target.pelvisY = 0.24 + Math.abs(c) * 0.045 * moveAmt;
      target.torsoRx = 0.06 + 0.08 * moveAmt;
      target.torsoRy = s * 0.14 * moveAmt;
      target.hipLx = -1.42 + s * 0.22 * moveAmt;
      target.hipRx = -1.42 - s * 0.22 * moveAmt;
      target.hipLy = 0.42 - 0.18 * moveAmt;
      target.hipRy = -0.42 + 0.18 * moveAmt;
      target.hipLz = -0.45 + 0.22 * moveAmt;
      target.hipRz = 0.45 - 0.22 * moveAmt;
      target.kneeLx = 1.85 - Math.max(0, c) * 0.35 * moveAmt;
      target.kneeRx = 1.85 - Math.max(0, -c) * 0.35 * moveAmt;
      target.shLx = -0.45 - s * 0.42 * moveAmt;
      target.shRx = -0.45 + s * 0.42 * moveAmt;
      target.shLz = -0.16 - 0.12 * moveAmt;
      target.shRz = 0.16 + 0.12 * moveAmt;
      target.elLx = -0.65 + 0.2 * moveAmt;
      target.elRx = -0.65 + 0.2 * moveAmt;
      target.headRy = moveAmt > 0.05 ? 0 : Math.sin(t * 0.6) * 0.18;
    } else if (state === "lie") {
      const moveAmt = THREE.MathUtils.clamp(speedNorm, 0, 1);
      const crawl = Math.sin(walkPhase * 1.45);
      const pullL = Math.max(0, crawl) * moveAmt;
      const pullR = Math.max(0, -crawl) * moveAmt;

      target.pelvisY = 0.17 + Math.abs(crawl) * 0.025 * moveAmt;
      target.pelvisRx = Math.PI * 0.46;
      target.torsoRx = -0.14 + Math.sin(t * 1.8) * 0.015;
      target.torsoRy = crawl * 0.14 * moveAmt;
      target.torsoRz = crawl * 0.08 * moveAmt;

      target.hipLx = 0.06 + pullR * 0.14;
      target.hipRx = 0.06 + pullL * 0.14;
      target.hipLz = -0.07 - pullR * 0.62;
      target.hipRz = 0.07 + pullL * 0.62;
      target.kneeLx = 0.08 + pullR * 0.35;
      target.kneeRx = 0.08 + pullL * 0.35;

      target.shLx = -2.42 - pullL * 0.42;
      target.shRx = -2.42 - pullR * 0.42;
      target.shLz = -0.22 + pullL * 0.15;
      target.shRz = 0.22 - pullR * 0.15;
      target.shLy = 0.28;
      target.shRy = -0.28;
      target.elLx = -1.05 + pullL * 0.45;
      target.elRx = -1.05 + pullR * 0.45;

      target.headRx = -1.16;
      target.headRy = moveAmt > 0.05 ? crawl * 0.1 : Math.sin(t * 0.55) * 0.16;
    } else if (state === "jump") {
      const airLift = THREE.MathUtils.clamp(vy * 0.06, -0.35, 0.35);
      target.pelvisY = 0.98;
      target.torsoRx = 0.12 - airLift * 0.25;
      target.hipLx = -0.55 - airLift * 0.3;
      target.hipRx = 0.25;
      target.kneeLx = 0.85;
      target.kneeRx = 0.35;
      target.shLx = -0.45;
      target.shRx = 0.35;
      target.shLz = -0.28;
      target.shRz = 0.28;
      target.elLx = -0.7;
      target.elRx = -0.6;
    } else if (speedNorm > 0.04) {
      const s = Math.sin(walkPhase);
      const c = Math.cos(walkPhase);
      const strideAmp = THREE.MathUtils.lerp(0.45, 0.82, speedNorm);
      const armAmp = THREE.MathUtils.lerp(0.38, 0.78, speedNorm);

      target.pelvisY = 0.94 + Math.abs(c) * 0.048 * speedNorm;
      target.torsoRx = 0.06 + speedNorm * 0.1;
      target.torsoRy = s * 0.09 * speedNorm;

      target.hipLx = s * strideAmp;
      target.hipRx = -s * strideAmp;
      target.kneeLx = Math.max(0.05, -c * 0.65 * speedNorm + 0.14);
      target.kneeRx = Math.max(0.05, c * 0.65 * speedNorm + 0.14);

      target.shLx = -s * armAmp;
      target.shRx = s * armAmp;
      target.elLx = -0.28 - Math.max(0, s * 0.45) * speedNorm;
      target.elRx = -0.28 - Math.max(0, -s * 0.45) * speedNorm;
    } else {
      target.pelvisY = 0.94 + Math.sin(t * 2.0) * 0.008;
      target.shLz = -0.075 - Math.sin(t * 2.0) * 0.01;
      target.shRz = 0.075 + Math.sin(t * 2.0) * 0.01;
      target.headRy = Math.sin(t * 0.55) * 0.14;
    }

    if (waveTimer > 0 && state !== "jump") {
      target.shLz = -2.45 + Math.sin(t * 12) * 0.22;
      target.shLx = -0.3;
      target.elLx = -0.45 + Math.sin(t * 12) * 0.28;
      target.headRy = -0.15;
    }

    lerpPose(target, dt);
  }

  return { root, updateAnimation };
}
