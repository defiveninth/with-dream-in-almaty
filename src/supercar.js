import * as THREE from "three";

/**
 * Builds a sleek, realistic mid-engine 3D supercar aligned along +Z (front = +Z, rear = -Z).
 */
export function createSupercar({
  color = 0xc91c22,
  caliperColor = 0xffc412,
  rimColor = 0xcfd6e2,
  hasWing = true,
  steer = 0,
} = {}) {
  const car = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.14,
    metalness: 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x15181f,
    roughness: 0.42,
    metalness: 0.35,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a111c,
    roughness: 0.05,
    metalness: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.85, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.2, metalness: 0.9 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x8e95a0, roughness: 0.35, metalness: 0.85 });
  const calMat = new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.3, metalness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdce2ec, roughness: 0.15, metalness: 0.95 });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xeaf6ff,
    emissive: 0xc2e4ff,
    emissiveIntensity: 1.6,
  });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xff2233,
    emissive: 0xff1122,
    emissiveIntensity: 1.9,
  });

  // 1. Sculpted Main Chassis Body (side profile extruded along X, centered)
  // Profile coordinates: x = Z forward (+2.25 front, -2.25 rear), y = height above ground
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(2.22, 0.22);
  bodyShape.lineTo(2.26, 0.38);
  bodyShape.quadraticCurveTo(2.05, 0.60, 1.28, 0.72); // sculpted low hood
  bodyShape.lineTo(0.42, 1.12);                       // raked windshield base->roof
  bodyShape.quadraticCurveTo(-0.15, 1.18, -0.82, 1.08); // sleek cabin roof
  bodyShape.lineTo(-1.85, 0.84);                      // rear fastback engine deck
  bodyShape.lineTo(-2.22, 0.76);                      // rear lip
  bodyShape.lineTo(-2.18, 0.28);                      // rear fascia
  bodyShape.lineTo(-1.82, 0.20);                      // rear diffuser kick
  bodyShape.lineTo(1.82, 0.19);                       // flat underbody
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  // Map extrude depth (Z) -> X centered, shape X -> +Z forward
  bodyGeo.translate(0, 0, -0.88);
  bodyGeo.rotateY(-Math.PI / 2);
  const mainBody = new THREE.Mesh(bodyGeo, paintMat);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  car.add(mainBody);

  // 2. Dark Inner Wheel-Well Housings (recessed behind tires for realistic stance)
  for (const wz of [1.38, -1.36]) {
    for (const side of [-1, 1]) {
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.28, 20),
        carbonMat
      );
      well.rotation.z = Math.PI / 2;
      well.position.set(side * 0.80, 0.36, wz);
      car.add(well);
    }
  }

  // Sculpted Hood Crease & Rear Haunch Shoulder Lines
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 1.35), paintMat);
    haunch.position.set(side * 0.84, 0.68, -1.25);
    haunch.rotation.x = 0.14;
    haunch.castShadow = true;
    car.add(haunch);
  }

  // 3. Tinted Glass Cabin Canopy & Windshield
  const glassShape = new THREE.Shape();
  glassShape.moveTo(1.18, 0.73);
  glassShape.lineTo(0.40, 1.13);
  glassShape.quadraticCurveTo(-0.15, 1.19, -0.78, 1.09);
  glassShape.lineTo(-1.32, 0.95);
  glassShape.lineTo(-0.80, 0.74);
  glassShape.closePath();

  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 1.46,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  glassGeo.translate(0, 0, -0.73);
  glassGeo.rotateY(-Math.PI / 2);
  const canopy = new THREE.Mesh(glassGeo, glassMat);
  car.add(canopy);

  // Rear mid-engine dark glass louver & metallic V10/V8 intake cover beneath
  const engineBay = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.9), chromeMat);
  engineBay.position.set(0, 0.89, -1.32);
  engineBay.rotation.x = 0.16;
  const louverGlass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 1.02), glassMat);
  louverGlass.position.set(0, 0.94, -1.34);
  louverGlass.rotation.x = 0.16;
  car.add(engineBay, louverGlass);

  // 4. Side Air-Intake Scoops & Carbon Aero Skirts
  for (const side of [-1, 1]) {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.30, 0.68), carbonMat);
    scoop.position.set(side * 0.94, 0.56, -0.68);
    car.add(scoop);

    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 2.35), carbonMat);
    skirt.position.set(side * 0.96, 0.17, 0.0);
    car.add(skirt);

    // Sleek wing mirrors on carbon stalks
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.13), paintMat);
    mirror.position.set(side * 0.98, 0.82, 0.58);
    mirror.rotation.y = side * -0.18;
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.06), carbonMat);
    stalk.position.set(side * 0.88, 0.78, 0.58);
    car.add(mirror, stalk);
  }

  // Front Carbon Splitter + Rear Diffuser + Quad Exhausts
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.05, 0.35), carbonMat);
  frontLip.position.set(0, 0.16, 2.18);
  const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.25), carbonMat);
  rearDiffuser.position.set(0, 0.22, -2.18);
  car.add(frontLip, rearDiffuser);

  for (const ex of [-0.52, -0.38, 0.38, 0.52]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.16, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.27, -2.26);
    car.add(pipe);
  }

  // Optional Swan-Neck Carbon GT Rear Spoiler Wing
  if (hasWing) {
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.045, 0.34), carbonMat);
    wingBlade.position.set(0, 1.07, -2.02);
    wingBlade.rotation.x = 0.12;
    wingBlade.castShadow = true;
    car.add(wingBlade);

    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.16), carbonMat);
      pylon.position.set(side * 0.56, 0.92, -1.96);
      pylon.rotation.x = -0.22;
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.42), carbonMat);
      endplate.position.set(side * 0.94, 1.06, -2.02);
      car.add(pylon, endplate);
    }
  }

  // 5. Angular LED Headlights & Tail Light Strip
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.22), drlMat);
    hl.position.set(side * 0.66, 0.52, 2.08);
    hl.rotation.y = side * -0.25;
    hl.rotation.x = 0.25;
    car.add(hl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.055, 0.06), tailLedMat);
  tailBar.position.set(0, 0.66, -2.24);
  car.add(tailBar);

  // 6. Detailed Wheels, Tires, Multi-Spoke Rims & Brake Calipers
  function makeWheel(isFront, side) {
    const wheelPivot = new THREE.Group();
    wheelPivot.position.set(side * 0.91, 0.35, isFront ? 1.38 : -1.36);
    if (isFront && steer !== 0) wheelPivot.rotation.y = steer;

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.29, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelPivot.add(tire);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.30, 20), carbonMat);
    barrel.rotation.z = Math.PI / 2;
    wheelPivot.add(barrel);

    // 5 Twin-Spoke Star Alloy Rim
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      for (const offset of [-0.07, 0.07]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.025), rimMat);
        spoke.position.x = side * 0.145;
        spoke.rotation.x = a + offset;
        wheelPivot.add(spoke);
      }
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.31, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    wheelPivot.add(hub);

    // Brake disc & vivid caliper visible behind spokes
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), discMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.x = side * 0.06;
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.09), calMat);
    caliper.position.set(side * 0.07, 0.06, isFront ? -0.11 : 0.11);
    wheelPivot.add(disc, caliper);

    car.add(wheelPivot);
  }

  makeWheel(true, -1);
  makeWheel(true, 1);
  makeWheel(false, -1);
  makeWheel(false, 1);

  return car;
}

/**
 * Builds a sleek, modern parked sedan or crossover SUV aligned along +Z (front = +Z).
 */
export function createCityCar({
  color = 0x2a3342,
  rimColor = 0xc9d0da,
  style = "sedan",
} = {}) {
  const car = new THREE.Group();
  const isSuv = style === "suv";

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.2,
    metalness: 0.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.55, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1422,
    roughness: 0.06,
    metalness: 0.85,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x121418, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.22, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xedf6ff, emissive: 0xc2e2ff, emissiveIntensity: 0.9 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xd91122, emissiveIntensity: 1.0 });

  const bodyShape = new THREE.Shape();
  if (isSuv) {
    bodyShape.moveTo(2.15, 0.28);
    bodyShape.lineTo(2.18, 0.58);
    bodyShape.quadraticCurveTo(2.05, 0.92, 1.15, 1.0);
    bodyShape.lineTo(0.45, 1.54);
    bodyShape.lineTo(-1.55, 1.54);
    bodyShape.lineTo(-2.1, 1.05);
    bodyShape.lineTo(-2.16, 0.42);
    bodyShape.lineTo(-1.85, 0.28);
    bodyShape.closePath();
  } else {
    bodyShape.moveTo(2.18, 0.22);
    bodyShape.lineTo(2.22, 0.46);
    bodyShape.quadraticCurveTo(2.02, 0.78, 1.15, 0.86);
    bodyShape.lineTo(0.42, 1.32);
    bodyShape.lineTo(-0.85, 1.32);
    bodyShape.lineTo(-1.72, 0.92);
    bodyShape.lineTo(-2.18, 0.82);
    bodyShape.lineTo(-2.15, 0.26);
    bodyShape.closePath();
  }

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.86);
  bodyGeo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Dark tinted greenhouse glass band
  const glassW = 1.54;
  const glassH = isSuv ? 0.42 : 0.36;
  const glassL = isSuv ? 2.15 : 1.78;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(glassW, glassH, glassL), glassMat);
  glass.position.set(0, isSuv ? 1.24 : 1.06, isSuv ? -0.45 : -0.25);
  car.add(glass);

  // Rocker trim & grille
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 4.35), trimMat);
  skirt.position.set(0, isSuv ? 0.26 : 0.22, 0);
  car.add(skirt);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.08), trimMat);
  grille.position.set(0, isSuv ? 0.62 : 0.5, 2.24);
  car.add(grille);

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.1), headMat);
    hl.position.set(side * 0.64, isSuv ? 0.72 : 0.6, 2.22);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.08), tailMat);
    tl.position.set(side * 0.62, isSuv ? 0.82 : 0.7, -2.21);
    car.add(hl, tl);
  }

  const wheelR = isSuv ? 0.39 : 0.34;
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.25, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.64, wheelR * 0.64, 0.265, 14);
  rimGeo.rotateZ(Math.PI / 2);

  for (const wz of [1.35, -1.35]) {
    for (const side of [-1, 1]) {
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.position.set(side * 0.87, wheelR, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(side * 0.875, wheelR, wz);
      car.add(tire, rim);
    }
  }

  return car;
}
