import * as THREE from "three";
import {
  hash2,
  fbm,
  ridgedFbm,
  smoothstep,
  getKokTobeHeight,
  KOK_TOBE_CENTER,
  addBoxCollider,
  addCylCollider,
} from "./noise.js";
import { createSupercar, createCityCar } from "./supercar.js";

function makeGlassFacadeTexture({ baseHex = "#243b4d", glassHex = "#3c6882", litRatio = 0.28, seed = 1 }) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Metallic spandrel backdrop
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 24;
  const w = 256 / cols;
  const h = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Structural floor spandrel band
    ctx.fillStyle = "rgba(215, 224, 235, 0.22)";
    ctx.fillRect(0, r * h, 256, 3);

    for (let col = 0; col < cols; col++) {
      const rnd = hash2(col + seed * 13, r + seed * 17);
      const px = col * w + 2;
      const py = r * h + 3;
      const pw = w - 4;
      const ph = h - 5;

      if (rnd < litRatio) {
        const bright = 0.38 + 0.42 * hash2(col * 5 + seed, r * 3);
        const warm = hash2(col * 9, r * 11 + seed) > 0.35;
        ctx.fillStyle = warm
          ? `rgba(255, 218, 165, ${bright})`
          : `rgba(180, 225, 255, ${bright})`;
      } else {
        const tint = (hash2(col * 2 + seed, r * 7) - 0.5) * 18;
        ctx.fillStyle = glassHex;
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.max(0, tint) * 0.008})`;
      }
      ctx.fillRect(px, py, pw, ph);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeMidRiseFacadeTexture({ wallHex = "#ddd4c5", trimHex = "#b9ae9e", seed = 1 }) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 256);

  const cols = 6;
  const rows = 6;
  const w = 256 / cols;
  const h = 256 / rows;

  for (let r = 0; r < rows; r++) {
    // Stone belt course
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, r * h, 256, 4);

    for (let col = 0; col < cols; col++) {
      const px = col * w + 7;
      const py = r * h + 8;
      const pw = w - 14;
      const ph = h - 13;

      // Window recess frame
      ctx.fillStyle = "#48443e";
      ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);

      const lit = hash2(col + seed * 7, r * 5 + seed) < 0.38;
      ctx.fillStyle = lit ? "#f2cc92" : "#35495c";
      ctx.fillRect(px, py, pw, ph);

      // Subtle window mullion cross
      ctx.fillStyle = "#5c574f";
      ctx.fillRect(px + pw * 0.5 - 0.8, py, 1.6, ph);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeStorefrontTexture(seed = 1) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");

  // Dark bronze-charcoal steel shopfront frame
  ctx.fillStyle = "#22262e";
  ctx.fillRect(0, 0, 256, 128);

  const bays = 4;
  const bw = 256 / bays;
  for (let b = 0; b < bays; b++) {
    const bx = b * bw + 6;
    const pw = bw - 12;
    // Transom glass above + full-height showcase glass below
    const warm = hash2(b + seed * 5, seed * 3) > 0.25;
    const grad = ctx.createLinearGradient(0, 14, 0, 118);
    if (warm) {
      grad.addColorStop(0, "#4a6578");
      grad.addColorStop(0.35, "#d8a86a");
      grad.addColorStop(1, "#7c5c3e");
    } else {
      grad.addColorStop(0, "#2f4759");
      grad.addColorStop(1, "#1e2c3a");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(bx, 12, pw, 108);

    // Transom divider & door handle detail
    ctx.fillStyle = "#22262e";
    ctx.fillRect(bx, 34, pw, 4);
    if (b === 1) {
      ctx.fillStyle = "#c4cad4";
      ctx.fillRect(bx + pw * 0.45, 70, 3, 18);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeParkingSignTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#144ea8";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#f4f7fb";
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 148px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("P", 128, 106);

  ctx.fillStyle = "#cfe4ff";
  ctx.font = "bold 28px -apple-system, sans-serif";
  ctx.fillText("15 x 4 PARKING", 128, 206);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAlmatyWorld(scene) {
  const seats = [];
  const landmarks = [
    { id: "republic", name: "Republic Square", x: -72, z: -48, radius: 22, y: 0 },
    { id: "parking", name: "City 15x4 Parking", x: -10, z: -47, radius: 24, y: 0 },
    { id: "hotel_kz", name: "Hotel Kazakhstan", x: 32, z: -44, radius: 18, y: 0 },
    { id: "arbat", name: "Arbat Walk", x: -34, z: 36, radius: 20, y: 0 },
    { id: "zenkov", name: "Zenkov Cathedral", x: 48, z: 48, radius: 22, y: 0 },
    { id: "kok_tobe", name: "Kok-Tobe Summit", x: 86, z: -78, radius: 24, y: 18 },
  ];

  // -------------------------------------------------------------------------
  // Sky Dome & Lighting
  // -------------------------------------------------------------------------
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x162b4d) },
    uMidColor: { value: new THREE.Color(0x526b96) },
    uHorizonColor: { value: new THREE.Color(0xf49d5a) },
    uSunDir: { value: new THREE.Vector3(0.65, 0.22, -0.72).normalize() },
    uSunColor: { value: new THREE.Color(0xffd09a) },
    uSunStrength: { value: 1.15 },
    uStars: { value: 0.05 },
    uTime: { value: 0 },
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunStrength;
        uniform float uStars;
        uniform float uTime;
        varying vec3 vDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          float hor = pow(1.0 - clamp(abs(h), 0.0, 1.0), 3.4);
          float up = smoothstep(0.02, 0.65, max(h, 0.0));
          vec3 sky = mix(uMidColor, uTopColor, up);
          sky = mix(sky, uHorizonColor, hor);

          float sunCos = max(dot(d, normalize(uSunDir)), 0.0);
          sky += uSunColor * (pow(sunCos, 9.0) * 0.42 + pow(sunCos, 64.0) * 0.8 + smoothstep(0.9984, 0.9995, sunCos) * 2.0) * uSunStrength;

          if (uStars > 0.01 && h > 0.12) {
            vec3 sc = d * 190.0;
            float r = hash(floor(sc));
            if (r > 0.993) {
              float pt = smoothstep(0.24, 0.04, length(fract(sc) - 0.5));
              float tw = 0.65 + 0.35 * sin(uTime * 2.5 + r * 40.0);
              sky += vec3(0.9, 0.95, 1.0) * pt * tw * uStars * smoothstep(0.12, 0.45, h);
            }
          }
          gl_FragColor = vec4(sky, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  scene.add(skyDome);

  const hemi = new THREE.HemisphereLight(0x8db5ee, 0x2c2824, 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffbe76, 3.4);
  sun.position.set(110, 92, -65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -135;
  sun.shadow.camera.right = 135;
  sun.shadow.camera.top = 135;
  sun.shadow.camera.bottom = -135;
  sun.shadow.camera.far = 380;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fillLight = new THREE.DirectionalLight(0x6b94d8, 0.9);
  fillLight.position.set(-90, 60, 100);
  scene.add(fillLight);

  // -------------------------------------------------------------------------
  // Walkable Terrain Ground Mesh (Matches getKokTobeHeight(x, z))
  // -------------------------------------------------------------------------
  const terrainGeo = new THREE.PlaneGeometry(280, 280, 180, 180);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const tZone = new Float32Array(tPos.count); // 0=sidewalk, 1=asphalt, 2=granite plaza, 3=grass/hill, 4=stone trail

  const cAsphalt = new THREE.Color(0x1f242d);
  const cSidewalk = new THREE.Color(0x878279);
  const cPlaza = new THREE.Color(0x9b9183);
  const cGrass = new THREE.Color(0x315e35);
  const cHill = new THREE.Color(0x3a5834);
  const cTrail = new THREE.Color(0x887a68);
  const cTmp = new THREE.Color();

  const rampS = new THREE.Vector2(46, -52);
  const rampE = new THREE.Vector2(70, -68);
  const rampD = rampE.clone().sub(rampS);
  const rampL = rampD.length();
  const rampU = rampD.clone().normalize();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    let y = getKokTobeHeight(x, z);
    if (z < -122) {
      y = Math.max(y, smoothstep(-122, -175, z) * (24 + ridgedFbm(x * 0.03, z * 0.03, 3) * 14));
    }
    tPos.setY(i, y);

    let zone = 0;
    cTmp.copy(cSidewalk);

    // Panfilov Park grass & paths
    if (x > 14 && z > 12 && x < 92 && z < 88) {
      cTmp.copy(cGrass);
      zone = 3;
      if (Math.abs(x - 48) < 4 || Math.abs(z - 48) < 4) {
        cTmp.copy(cPlaza);
        zone = 2;
      }
    }

    // Kok-Tobe Hill
    if (y > 0.3) {
      cTmp.copy(cHill);
      zone = 3;
      const distSummit = Math.hypot(x - KOK_TOBE_CENTER.x, z - KOK_TOBE_CENTER.z);
      if (distSummit < KOK_TOBE_CENTER.summitR - 1.5) {
        cTmp.copy(cPlaza);
        zone = 2;
      }
    }

    // Kok-Tobe Ramp trail surface
    const rx = x - rampS.x;
    const rz = z - rampS.y;
    const along = rx * rampU.x + rz * rampU.y;
    const perp = Math.abs(-rx * rampU.y + rz * rampU.x);
    if (along >= -2 && along <= rampL + 3 && perp < 3.4) {
      cTmp.copy(cTrail);
      zone = 4;
    }

    // Republic Square Granite Plaza (West of 15x4 parking)
    if (x < -46 && x > -98 && z < -26 && z > -66 && y < 0.5) {
      cTmp.copy(cPlaza);
      zone = 2;
    }

    // Modern Civic Pavilion Plaza North-West
    if (x < -12 && x > -48 && z > -14 && z < 18 && y < 0.5) {
      cTmp.copy(cPlaza);
      zone = 2;
    }

    // Arbat Cobblestone Promenade
    if (x < -12 && x > -62 && Math.abs(z - 36) < 8) {
      cTmp.copy(cPlaza);
      zone = 2;
    }

    // 15x4 Grand Parking Complex Asphalt Zone (Left side of Hotel Kazakhstan)
    if (x >= -39.5 && x <= 19.0 && z <= -25.0 && z >= -68.5 && y < 0.3) {
      cTmp.copy(cAsphalt);
      zone = 1;
    }

    // Dostyk Ave (North of Abay Ave) & Abay Ave roads
    if (y < 0.2 && ((Math.abs(x) < 5.5 && z > -25) || Math.abs(z + 20) < 5.5)) {
      cTmp.copy(cAsphalt);
      zone = 1;
    }

    tColors[i * 3] = cTmp.r;
    tColors[i * 3 + 1] = cTmp.g;
    tColors[i * 3 + 2] = cTmp.b;
    tZone[i] = zone;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(tColors, 3));
  terrainGeo.setAttribute("aZone", new THREE.BufferAttribute(tZone, 1));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.04,
  });

  terrainMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute float aZone;
      varying vec3 vWorldPosG;
      varying float vZoneG;
      ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vWorldPosG = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vZoneG = aZone;
        `
      );

    shader.fragmentShader =
      `
      varying vec3 vWorldPosG;
      varying float vZoneG;

      float gHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float gNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(gHash(i), gHash(i + vec2(1.0, 0.0)), u.x),
          mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
          #include <color_fragment>
          vec2 wp = vWorldPosG.xz;
          float micro = gHash(floor(wp * 26.0)) * 0.12 - 0.06;
          float coarse = gNoise(wp * 3.8) * 0.1 - 0.05;
          float gBump = micro;

          if (vZoneG < 0.5) {
            vec2 slabUv = wp / 2.2;
            vec2 slabId = floor(slabUv);
            vec2 f = fract(slabUv);
            float seam = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
            float groove = 1.0 - smoothstep(0.012, 0.032, seam);
            float slabTint = (gHash(slabId) - 0.5) * 0.07;
            float grit = (gHash(floor(wp * 32.0)) - 0.5) * 0.1;
            diffuseColor.rgb *= (1.0 + slabTint + grit + coarse * 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55, groove);
            gBump = grit * 0.65 - groove * 0.4;
          } else if (vZoneG < 1.5) {
            float agg = (gHash(floor(wp * 38.0)) - 0.5) * 0.18;
            float pit = gNoise(wp * 9.0) * 0.08 - 0.04;
            diffuseColor.rgb *= (1.0 + agg + pit);
            gBump = agg * 0.75 + pit * 0.45;
          } else if (vZoneG < 2.5) {
            float row = floor(wp.y / 0.45);
            vec2 pUv = vec2((wp.x + mod(row, 2.0) * 0.45) / 0.9, wp.y / 0.45);
            vec2 tileId = floor(pUv);
            vec2 tf = fract(pUv);
            float borderX = min(tf.x, 1.0 - tf.x) * 0.9;
            float borderY = min(tf.y, 1.0 - tf.y) * 0.45;
            float mortar = 1.0 - smoothstep(0.018, 0.038, min(borderX, borderY));
            float stoneVar = (gHash(tileId) - 0.5) * 0.14;
            float speckle = (gHash(floor(wp * 42.0)) - 0.5) * 0.11;
            diffuseColor.rgb *= (1.0 + stoneVar + speckle);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.48, mortar);
            gBump = speckle * 0.6 - mortar * 0.5;
          } else if (vZoneG < 3.5) {
            float blades = (gHash(floor(wp * 20.0)) - 0.5) * 0.16;
            float patchN = gNoise(wp * 1.4) * 0.2 - 0.1;
            diffuseColor.rgb *= (1.0 + blades + patchN);
            gBump = blades * 0.45;
          } else {
            vec2 trUv = wp / 0.75;
            vec2 tf = fract(trUv);
            float seam = min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y));
            float gap = 1.0 - smoothstep(0.03, 0.06, seam);
            float stoneT = (gHash(floor(trUv)) - 0.5) * 0.18;
            diffuseColor.rgb *= (1.0 + stoneT + micro);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.52, gap);
            gBump = micro - gap * 0.45;
          }
          `
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
          #include <normal_fragment_maps>
          vec3 dPosX = dFdx(vWorldPosG);
          vec3 dPosY = dFdy(vWorldPosG);
          float dBx = dFdx(gBump);
          float dBy = dFdy(gBump);
          vec3 surfGrad = normalize(cross(normal, dPosY) * dBx + cross(dPosX, normal) * dBy + 1e-5);
          normal = normalize(normal - surfGrad * 0.2);
          `
        );
  };
  terrainMat.customProgramCacheKey = () => "almaty-neo-terrain-v2";

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // -------------------------------------------------------------------------
  // Raised Concrete Curbs, Crosswalks & Lane Markings
  // -------------------------------------------------------------------------
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9b968e, roughness: 0.82, metalness: 0.04 });
  for (const [cx, cz, cw, cd] of [
    // Dostyk Ave curbs (North of Abay)
    [-5.6, 42, 0.35, 114],
    [5.6, 42, 0.35, 114],
    // Abay Ave north curb
    [-60, -14.4, 108, 0.35],
    [60, -14.4, 108, 0.35],
    // Abay Ave south curb (with clean gaps at parking west entry [-39,-34] and east exit [+14,+19])
    [-78, -25.6, 76, 0.35],
    [-10, -25.6, 48, 0.35],
    [30, -25.6, 22, 0.35],
  ]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.14, cd), curbMat);
    curb.position.set(cx, 0.07, cz);
    curb.receiveShadow = true;
    curb.castShadow = true;
    scene.add(curb);
  }

  // Pedestrian Crosswalks at Dostyk / Abay intersection & Hotel/Pavilion crossings
  const cwMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd2, roughness: 0.85 });
  for (let i = -4; i <= 4; i++) {
    const barN = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6), cwMat);
    barN.rotation.x = -Math.PI / 2;
    barN.position.set(i * 1.1, 0.035, -13.2);
    scene.add(barN);
  }
  for (const cx of [-42.5, 21.5]) {
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.55), cwMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(cx, 0.035, -20 + i * 1.25);
      scene.add(bar);
    }
  }

  // Dashed lane lines on Dostyk Ave & Abay Ave
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xdcc088 });
  for (let z = -12; z <= 105; z += 7) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 3.2), stripeMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(0, 0.03, z);
    scene.add(s);
  }
  for (let x = -110; x <= 110; x += 7) {
    if (Math.abs(x) < 7) continue;
    if (x > 42 && x < 95) continue;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.22), stripeMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, 0.03, -20);
    scene.add(s);
  }

  // -------------------------------------------------------------------------
  // Zailiyskiy Alatau Mountain Wall (South Horizon, -Z)
  // -------------------------------------------------------------------------
  const mGeo = new THREE.PlaneGeometry(920, 320, 170, 80);
  mGeo.rotateX(-Math.PI / 2);
  const mPos = mGeo.attributes.position;
  const mCol = new Float32Array(mPos.count * 3);
  const rockLow = new THREE.Color(0x283440);
  const rockMid = new THREE.Color(0x525c6c);
  const mForest = new THREE.Color(0x223b2d);
  const snow = new THREE.Color(0xf6f8fc);

  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const z = mPos.getZ(i);
    const back = smoothstep(160, -130, z);
    let h = ridgedFbm((x + 30) * 0.0068, (z + 30) * 0.0072, 5) * 108 * (0.15 + 1.2 * back);
    h += fbm(x * 0.02, z * 0.02, 3) * 14 * back;
    mPos.setY(i, h);

    if (h < 20) cTmp.copy(mForest).lerp(rockLow, smoothstep(0, 20, h));
    else if (h < 42) cTmp.copy(rockLow).lerp(rockMid, smoothstep(20, 42, h));
    else cTmp.copy(rockMid).lerp(snow, smoothstep(38, 60, h));
    mCol[i * 3] = cTmp.r;
    mCol[i * 3 + 1] = cTmp.g;
    mCol[i * 3 + 2] = cTmp.b;
  }
  mGeo.setAttribute("color", new THREE.BufferAttribute(mCol, 3));
  mGeo.computeVertexNormals();
  const mountains = new THREE.Mesh(
    mGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
  );
  mountains.position.set(0, -2, -260);
  scene.add(mountains);

  // -------------------------------------------------------------------------
  // Shared Architectural Materials & Bench Helper
  // -------------------------------------------------------------------------
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.7 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.4, metalness: 0.7 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x867e73, roughness: 0.7 });
  const concreteLightMat = new THREE.MeshStandardMaterial({ color: 0xd4cec4, roughness: 0.65 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x242a33, roughness: 0.35, metalness: 0.75 });
  const silverFrameMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.25, metalness: 0.85 });
  const champagneMat = new THREE.MeshStandardMaterial({ color: 0xc5b293, roughness: 0.32, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c052,
    emissive: 0xb8761d,
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.85,
  });

  function addBench(x, y, z, yaw, label = "Bench") {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.rotation.y = yaw;

    const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.10, 0.56), woodMat);
    seatPlank.position.y = 0.46;
    seatPlank.castShadow = true;
    seatPlank.receiveShadow = true;
    const backPlank = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.48, 0.08), woodMat);
    backPlank.position.set(0, 0.76, -0.25);
    backPlank.rotation.x = -0.14;
    backPlank.castShadow = true;

    for (const lx of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.46, 0.52), ironMat);
      leg.position.set(lx, 0.23, 0);
      leg.castShadow = true;
      b.add(leg);
    }
    b.add(seatPlank, backPlank);
    scene.add(b);
    addBoxCollider(x, z, 1.0, 0.35, y + 1.1);

    const seatWorld = new THREE.Vector3(0, y + 0.05, 0.06).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    seats.push({
      pos: new THREE.Vector3(x + seatWorld.x, y, z + seatWorld.z),
      yaw,
      label,
    });
  }

  // -------------------------------------------------------------------------
  // 1. BIG 15 x 4 PARKING COMPLEX (Directly Left of Hotel Kazakhstan)
  //    X: -39.0 .. +19.0 (15 columns of 3.2m stalls + East/West entry lanes)
  //    Z: -68.0 .. -25.6 (4 rows + 2 wide driving aisles + center median)
  // -------------------------------------------------------------------------
  const parkingGroup = new THREE.Group();
  scene.add(parkingGroup);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xebe8df });
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xd9d5cc });
  const wheelStopMat = new THREE.MeshStandardMaterial({ color: 0xc7c2b8, roughness: 0.75 });
  const yellowStopMat = new THREE.MeshStandardMaterial({ color: 0xdca828, roughness: 0.65 });

  // Parking Stall Geometry: 15 cols (c=0..14) x 4 rows (r=0..3) = 60 bays
  const COLS = 15;
  const STALL_W = 3.2;
  const STALL_D = 5.4;
  const START_X = -34.0; // 15 * 3.2 = 48m -> -34.0 to +14.0
  const ROW_CENTERS_Z = [-30.8, -43.4, -50.8, -63.2];

  // Perimeter raised curbs (leaving west entry [-39..-34] & east exit [+14..+19] open to Abay Ave)
  const pCurbs = [
    [-10, -67.5, 58, 0.6], // South border
    [-39.0, -46.8, 0.5, 42.4], // West border
    [18.8, -46.8, 0.5, 42.4], // East border beside Hotel Kazakhstan
    [-10, -27.2, 48.4, 0.6], // North border behind Row 0
    [-10, -47.1, 48.0, 2.0], // Center landscaped median between Row 1 and Row 2
  ];
  for (const [cx, cz, cw, cd] of pCurbs) {
    const cMesh = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.16, cd), curbMat);
    cMesh.position.set(cx, 0.08, cz);
    cMesh.receiveShadow = true;
    cMesh.castShadow = true;
    parkingGroup.add(cMesh);
  }

  // Painted white stall divider lines + concrete wheel stops for every 15x4 bay
  const lineGeoV = new THREE.PlaneGeometry(0.11, STALL_D);
  const lineGeoH = new THREE.PlaneGeometry(COLS * STALL_W, 0.11);
  const stopGeo = new THREE.BoxGeometry(1.75, 0.12, 0.22);

  for (let r = 0; r < 4; r++) {
    const rz = ROW_CENTERS_Z[r];
    // Back baseline for row
    const backLine = new THREE.Mesh(lineGeoH, lineMat);
    backLine.rotation.x = -Math.PI / 2;
    const isFacingSouth = r === 0 || r === 2;
    backLine.position.set(START_X + (COLS * STALL_W) / 2, 0.025, isFacingSouth ? rz + STALL_D / 2 : rz - STALL_D / 2);
    parkingGroup.add(backLine);

    for (let c = 0; c <= COLS; c++) {
      const lx = START_X + c * STALL_W;
      const div = new THREE.Mesh(lineGeoV, lineMat);
      div.rotation.x = -Math.PI / 2;
      div.position.set(lx, 0.025, rz);
      parkingGroup.add(div);

      if (c < COLS) {
        const cx = lx + STALL_W * 0.5;
        const stopZ = isFacingSouth ? rz + STALL_D * 0.38 : rz - STALL_D * 0.38;
        const stop = new THREE.Mesh(stopGeo, (r === 0 && c < 3) ? yellowStopMat : wheelStopMat);
        stop.position.set(cx, 0.06, stopZ);
        stop.castShadow = true;
        stop.receiveShadow = true;
        parkingGroup.add(stop);
      }
    }
  }

  // Painted directional lane arrows along Aisle 1 (z = -37.1) & Aisle 2 (z = -57.0)
  for (const az of [-37.1, -57.0]) {
    for (let ax = -28; ax <= 10; ax += 12) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.26), arrowMat);
      shaft.rotation.x = -Math.PI / 2;
      shaft.position.set(ax, 0.026, az);
      const head = new THREE.Mesh(new THREE.CircleGeometry(0.45, 3), arrowMat);
      head.rotation.x = -Math.PI / 2;
      head.rotation.z = az > -45 ? 0 : Math.PI;
      head.position.set(ax + (az > -45 ? 1.15 : -1.15), 0.026, az);
      parkingGroup.add(shaft, head);
    }
  }

  // Parking LED floodlight poles along center median (z = -47.1)
  const poleBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xffd284,
    emissiveIntensity: 1.8,
  });
  for (const px of [-28, -16, -4, 8]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 8), darkSteelMat);
    pole.position.set(px, 3.1, -47.1);
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.2), darkSteelMat);
    arm.position.set(px, 6.15, -47.1);
    const headN = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.35), poleBulbMat);
    headN.position.set(px, 6.08, -46.0);
    const headS = headN.clone();
    headS.position.set(px, 6.08, -48.2);
    parkingGroup.add(pole, arm, headN, headS);
    addCylCollider(px, -47.1, 0.22, 6.5);
  }
  const parkLightA = new THREE.PointLight(0xffd28e, 34, 48, 1.3);
  parkLightA.position.set(-20, 6.5, -47);
  const parkLightB = new THREE.PointLight(0xffd28e, 34, 48, 1.3);
  parkLightB.position.set(2, 6.5, -47);
  parkingGroup.add(parkLightA, parkLightB);

  // Parking Entry & Exit Gate Barriers + Glass Attendant Kiosk + "P" Monument Sign
  const gateBarrierMat = new THREE.MeshStandardMaterial({ color: 0xd9362e, roughness: 0.35 });
  for (const gx of [-38.2, 14.3]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.42), yellowStopMat);
    box.position.set(gx, 0.52, -26.4);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.06), gateBarrierMat);
    arm.position.set(gx + 1.6, 0.96, -26.4);
    arm.rotation.z = 0.22; // tilted slightly open
    parkingGroup.add(box, arm);
  }

  // Modern glass attendant booth at West Entry (-40.2, -28.0)
  const boothBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 2.8), darkSteelMat);
  boothBase.position.set(-40.2, 0.1, -28.0);
  const boothGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.3, 2.5),
    new THREE.MeshPhysicalMaterial({ color: 0x7eb8dc, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.2 })
  );
  boothGlass.position.set(-40.2, 1.35, -28.0);
  const boothDesk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1.5), woodMat);
  boothDesk.position.set(-40.2, 0.62, -28.0);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 3.2), darkSteelMat);
  boothRoof.position.set(-40.2, 2.6, -28.0);
  parkingGroup.add(boothBase, boothDesk, boothGlass, boothRoof);
  for (const bx of [-41.15, -39.25]) {
    for (const bz of [-29.25, -26.75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), darkSteelMat);
      post.position.set(bx, 1.35, bz);
      parkingGroup.add(post);
    }
  }
  addBoxCollider(-40.2, -28.0, 1.3, 1.6, 3.0);

  // Illuminated "P" Parking Sign Totems at West Entry & East Exit (keeps center spawn view clean)
  const pSignTex = makeParkingSignTexture();
  const pSignFaceMat = new THREE.MeshStandardMaterial({
    map: pSignTex,
    emissive: 0x3a7be0,
    emissiveMap: pSignTex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  for (const px of [-34.2, 14.2]) {
    const pSignPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.5, 0.24), darkSteelMat);
    pSignPost.position.set(px, 1.75, -26.4);
    const pSignBoard = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 0.2), pSignFaceMat);
    pSignBoard.position.set(px, 3.65, -26.4);
    parkingGroup.add(pSignPost, pSignBoard);
    addBoxCollider(px, -26.4, 0.35, 0.35, 4.5);
  }

  // -------------------------------------------------------------------------
  // 2. REPUBLIC SQUARE (Moved cleanly to West of Parking at (-72, -48))
  // -------------------------------------------------------------------------
  // Stepped podium at (-72, -48)
  for (const [sz, py, ph] of [[15, 0.175, 0.35], [11, 0.525, 0.35], [7.2, 0.875, 0.35]]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(sz, ph, sz), graniteMat);
    step.position.set(-72, py, -48);
    step.receiveShadow = true;
    step.castShadow = true;
    scene.add(step);
  }
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, 18, 8), graniteMat);
  obelisk.position.set(-72, 10.0, -48);
  obelisk.castShadow = true;
  const goldenCrownTop = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 8), goldMat);
  goldenCrownTop.position.set(-72, 20.4, -48);
  const goldenOrb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 12), goldMat);
  goldenOrb.position.set(-72, 22.2, -48);
  scene.add(obelisk, goldenCrownTop, goldenOrb);
  addCylCollider(-72, -48, 1.4, 24);

  // Republic Square Fountain at (-88, -39)
  const fRim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.48, 10, 32), graniteMat);
  fRim.rotation.x = Math.PI / 2;
  fRim.position.set(-88, 0.35, -39);
  fRim.receiveShadow = true;
  const fWater = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 32),
    new THREE.MeshStandardMaterial({
      color: 0x3b8ec4,
      emissive: 0x123e5c,
      emissiveIntensity: 0.6,
      roughness: 0.1,
      metalness: 0.6,
    })
  );
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.set(-88, 0.22, -39);
  const fSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, 1.8, 12), graniteMat);
  fSpire.position.set(-88, 0.9, -39);
  scene.add(fRim, fWater, fSpire);
  addCylCollider(-88, -39, 0.9, 3.0);

  const plazaLamp = new THREE.PointLight(0xffcb88, 28, 50, 1.4);
  plazaLamp.position.set(-72, 8, -36);
  scene.add(plazaLamp);

  addBench(-78, 0, -34, Math.PI, "Plaza Bench");
  addBench(-66, 0, -34, Math.PI, "Plaza Bench");
  addBench(-82, 0, -46, Math.PI * 0.75, "Fountain Bench");
  addBench(-60, 0, -46, -Math.PI * 0.75, "Plaza Bench");

  // -------------------------------------------------------------------------
  // 3. HOTEL KAZAKHSTAN at (32, -44) (KEPT, connected seamlessly to 15x4 Parking!)
  // -------------------------------------------------------------------------
  const hotel = new THREE.Group();
  hotel.position.set(32, 0, -44);

  const hotelBase = new THREE.Mesh(new THREE.BoxGeometry(25, 0.45, 25), graniteMat);
  hotelBase.position.y = 0.225;
  hotelBase.receiveShadow = true;
  hotel.add(hotelBase);

  const hTex = makeGlassFacadeTexture({ baseHex: "#9e9487", glassHex: "#394d5c", litRatio: 0.45, seed: 7 });
  hTex.repeat.set(3, 2);
  const hotelCore = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 40, 20),
    new THREE.MeshStandardMaterial({
      color: 0xd8cfc2,
      map: hTex,
      emissive: 0xffb866,
      emissiveMap: hTex,
      emissiveIntensity: 0.48,
      roughness: 0.42,
      metalness: 0.25,
    })
  );
  hotelCore.position.y = 20.4;
  hotelCore.castShadow = true;
  hotel.add(hotelCore);

  const finMat = new THREE.MeshStandardMaterial({ color: 0xbcb3a5, roughness: 0.55 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 40.2, 1.15), finMat);
    fin.position.set(Math.cos(a) * 7.45, 20.4, Math.sin(a) * 7.45);
    fin.rotation.y = -a;
    hotel.add(fin);
  }

  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.3, 1.9, 20), goldMat);
  crownRing.position.y = 41.2;
  hotel.add(crownRing);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 4), goldMat);
    prong.position.set(Math.cos(a) * 7.3, 43.6, Math.sin(a) * 7.3);
    prong.rotation.y = -a;
    hotel.add(prong);
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 4.5), graniteMat);
  canopy.position.set(0, 3.6, 8.2);
  const lobbyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 3.2, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xffe4b5, emissive: 0xffa64a, emissiveIntensity: 0.45, roughness: 0.15 })
  );
  lobbyGlass.position.set(0, 1.9, 7.6);
  hotel.add(canopy, lobbyGlass);
  for (const mx of [-2.4, 0, 2.4]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.25, 0.36), ironMat);
    mullion.position.set(mx, 1.9, 7.62);
    hotel.add(mullion);
  }
  scene.add(hotel);
  addCylCollider(32, -44, 7.8, 46);

  addBench(25, 0.45, -33, 0, "Hotel Plaza Bench");
  addBench(39, 0.45, -33, 0, "Hotel Plaza Bench");

  // -------------------------------------------------------------------------
  // 4. PANFILOV PARK & ZENKOV CATHEDRAL at (48, 48)
  // -------------------------------------------------------------------------
  const zenkov = new THREE.Group();
  zenkov.position.set(48, 0, 48);

  const zPorch = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 26), graniteMat);
  zPorch.position.y = 0.2;
  zPorch.receiveShadow = true;
  zenkov.add(zPorch);

  const zWallMat = new THREE.MeshStandardMaterial({ color: 0xf0c96d, roughness: 0.62 });
  const zTrimMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e6, roughness: 0.55 });
  const zRoofMat = new THREE.MeshStandardMaterial({ color: 0x26756b, roughness: 0.45, metalness: 0.15 });

  const nave = new THREE.Mesh(new THREE.BoxGeometry(11, 10, 15), zWallMat);
  nave.position.y = 5.4;
  nave.castShadow = true;
  const bellTower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 17, 4.6), zWallMat);
  bellTower.position.set(0, 8.9, -7.2);
  bellTower.castShadow = true;
  const naveRoof = new THREE.Mesh(new THREE.ConeGeometry(8.5, 4.2, 4), zRoofMat);
  naveRoof.rotation.y = Math.PI / 4;
  naveRoof.position.y = 12.4;
  const bellSpire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 6.2, 4), zRoofMat);
  bellSpire.rotation.y = Math.PI / 4;
  bellSpire.position.set(0, 20.5, -7.2);

  const doorArch = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 4.2, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffaa44, emissiveIntensity: 1.2 })
  );
  doorArch.position.set(0, 2.5, -9.5);
  zenkov.add(nave, bellTower, naveRoof, bellSpire, doorArch);

  for (const [dx, dy, dz, r] of [
    [0, 15.8, 0, 1.5],
    [0, 24.4, -7.2, 1.1],
    [-4.2, 12.6, 4.5, 0.9],
    [4.2, 12.6, 4.5, 0.9],
    [0, 12.6, 6.0, 1.0],
  ]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 2.2, 12), zTrimMat);
    drum.position.set(dx, dy - 1.1, dz);
    const onion = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), goldMat);
    onion.scale.set(1, 1.28, 1);
    onion.position.set(dx, dy + 0.5, dz);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, 1.5, 8), goldMat);
    tip.position.set(dx, dy + r * 1.4, dz);
    zenkov.add(drum, onion, tip);
  }
  scene.add(zenkov);
  addBoxCollider(48, 48, 5.8, 8.2, 25);

  addBench(35, 0, 36, Math.PI * 0.25, "Panfilov Park Bench");
  addBench(61, 0, 36, -Math.PI * 0.25, "Panfilov Park Bench");
  addBench(35, 0, 58, Math.PI * 0.75, "Panfilov Park Bench");

  // -------------------------------------------------------------------------
  // 5. ARBAT PEDESTRIAN WALK & CAFÉ DECK at (-34, 36)
  // -------------------------------------------------------------------------
  const arbatDeck = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.28, 9),
    new THREE.MeshStandardMaterial({ color: 0x694c33, roughness: 0.72 })
  );
  arbatDeck.position.set(-34, 0.14, 36);
  arbatDeck.receiveShadow = true;
  scene.add(arbatDeck);

  // Café tables, umbrellas & interactive chairs
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0xc8553d, roughness: 0.65 });
  for (const tx of [-39, -34, -29]) {
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), woodMat);
    tableTop.position.set(tx, 0.98, 36);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.72, 10), ironMat);
    tableLeg.position.set(tx, 0.62, 36);
    const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), silverFrameMat);
    umbrellaPole.position.set(tx, 1.85, 36);
    const umbrellaCanopy = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 8), umbrellaMat);
    umbrellaCanopy.position.set(tx, 2.85, 36);
    umbrellaCanopy.castShadow = true;
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.3 })
    );
    cup.position.set(tx + 0.18, 1.09, 36.1);
    scene.add(tableTop, tableLeg, umbrellaPole, umbrellaCanopy, cup);
    addCylCollider(tx, 36, 0.6, 1.6);

    addBench(tx, 0.28, 34.4, 0, "Arbat Café Seat");
  }

  const bulbGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });
  for (let x = -54; x <= -16; x += 6) {
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 8), ironMat);
    postL.position.set(x, 2.6, 29);
    const postR = postL.clone();
    postR.position.set(x, 2.6, 43);
    scene.add(postL, postR);
    addCylCollider(x, 29, 0.2, 6);
    addCylCollider(x, 43, 0.2, 6);

    for (let k = 0; k <= 5; k++) {
      const f = k / 5;
      const bz = THREE.MathUtils.lerp(29, 43, f);
      const sag = Math.sin(f * Math.PI) * 0.9;
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x, 5.0 - sag, bz);
      scene.add(bulb);
    }
  }
  const arbatLight = new THREE.PointLight(0xffbe66, 26, 36, 1.6);
  arbatLight.position.set(-34, 4.8, 36);
  scene.add(arbatLight);

  // -------------------------------------------------------------------------
  // 6. KOK-TOBE SUMMIT (KEPT INTACT): Deck, Red Apple, TV Tower, Cableway
  // -------------------------------------------------------------------------
  const summitY = KOK_TOBE_CENTER.height;
  const kx = KOK_TOBE_CENTER.x;
  const kz = KOK_TOBE_CENTER.z;

  const trailLampMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffae4a,
    emissiveIntensity: 2.2,
  });
  for (let i = 0; i <= 7; i++) {
    const u = i / 7;
    const rx = THREE.MathUtils.lerp(46, 70, u);
    const rz = THREE.MathUtils.lerp(-52, -68, u);
    const ry = smoothstep(0, 1, u) * summitY;
    for (const side of [-3.2, 3.2]) {
      const bx = rx - rampU.y * side;
      const bz = rz + rampU.x * side;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.0, 8), ironMat);
      post.position.set(bx, ry + 0.5, bz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), trailLampMat);
      bulb.position.set(bx, ry + 1.02, bz);
      scene.add(post, bulb);
    }
  }

  for (let a = 0.6; a <= Math.PI * 1.15; a += 0.22) {
    const rx = kx + Math.cos(a) * 19.5;
    const rz = kz + Math.sin(a) * 19.5;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), graniteMat);
    post.position.set(rx, summitY + 0.52, rz);
    scene.add(post);
  }
  addBench(kx - 14.5, summitY, kz + 6, -Math.PI * 0.65, "Kok-Tobe Lookout Bench");
  addBench(kx - 11.5, summitY, kz + 12, -Math.PI * 0.78, "Kok-Tobe Lookout Bench");

  const appleGroup = new THREE.Group();
  appleGroup.position.set(kx - 5, summitY, kz - 2);
  const applePed = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 1.1, 16), graniteMat);
  applePed.position.y = 0.55;
  const appleMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6242c,
    roughness: 0.22,
    metalness: 0.1,
    clearcoat: 0.9,
  });
  const appleBody = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 18), appleMat);
  appleBody.scale.set(1.06, 0.95, 1.06);
  appleBody.position.y = 2.85;
  appleBody.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.0, 8), woodMat);
  stem.position.y = 4.9;
  stem.rotation.z = 0.2;
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.5 })
  );
  leaf.scale.set(1.4, 0.25, 0.7);
  leaf.position.set(0.55, 5.05, 0);
  leaf.rotation.z = 0.35;
  appleGroup.add(applePed, appleBody, stem, leaf);
  scene.add(appleGroup);
  addCylCollider(kx - 5, kz - 2, 2.6, summitY + 5);

  const summitLight = new THREE.PointLight(0xffcb80, 24, 34, 1.5);
  summitLight.position.set(kx - 6, summitY + 6, kz);
  scene.add(summitLight);

  const tvTower = new THREE.Group();
  tvTower.position.set(97, summitY, -89);
  const tvWhite = new THREE.MeshStandardMaterial({ color: 0xe2e6ee, roughness: 0.38, metalness: 0.3 });
  const tvRed = new THREE.MeshStandardMaterial({ color: 0xd93638, roughness: 0.42 });
  const tvGlow = new THREE.MeshStandardMaterial({ color: 0xffd28c, emissive: 0xffac48, emissiveIntensity: 2.2 });

  const tvBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 10, 10), tvWhite);
  tvBase.position.y = 5;
  const tvLower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 22, 12), tvWhite);
  tvLower.position.y = 21;
  const tvPod1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 3.4, 16), tvGlow);
  tvPod1.position.y = 32;
  const tvMid = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.1, 14, 12), tvRed);
  tvMid.position.y = 41;
  const tvPod2 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.7, 2.4, 16), tvGlow);
  tvPod2.position.y = 49;
  const tvSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.55, 22, 8), tvWhite);
  tvSpire.position.y = 61;
  const tvBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff2626 }));
  tvBeacon.position.y = 72.5;
  tvTower.add(tvBase, tvLower, tvPod1, tvMid, tvPod2, tvSpire, tvBeacon);
  scene.add(tvTower);
  addCylCollider(97, -89, 3.8, summitY + 40);

  const cableStart = new THREE.Vector3(32, 6.5, -56);
  const cableEnd = new THREE.Vector3(69, summitY + 2.8, -72);
  const cableDist = cableStart.distanceTo(cableEnd);
  const cableMid = cableStart.clone().add(cableEnd).multiplyScalar(0.5);

  const cableLine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, cableDist, 6), ironMat);
  cableLine.position.copy(cableMid);
  cableLine.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    cableEnd.clone().sub(cableStart).normalize()
  );
  scene.add(cableLine);

  for (const p of [cableStart, cableEnd]) {
    const gH = p.y - (p === cableEnd ? summitY : 0);
    const baseY = p.y - gH;
    for (const [ox, oz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, gH, 6), ironMat);
      leg.position.set(p.x + ox * 0.7, baseY + gH * 0.5, p.z + oz * 0.7);
      scene.add(leg);
    }
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 1.4), ironMat);
    cap.position.set(p.x, p.y, p.z);
    scene.add(cap);
  }

  function makeGondola(colorHex) {
    const g = new THREE.Group();
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), ironMat);
    hanger.position.y = -0.75;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.5, 1.5),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.4 })
    );
    cabin.position.y = -2.1;
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.75, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xffe4ad, emissive: 0xffb357, emissiveIntensity: 1.4 })
    );
    win.position.y = -2.0;
    g.add(hanger, cabin, win);
    scene.add(g);
    return g;
  }
  const gondolaA = makeGondola(0x2c6eb5);
  gondolaA.position.copy(cableStart);
  const gondolaB = makeGondola(0xc93b3b);
  gondolaB.position.copy(cableEnd);

  // -------------------------------------------------------------------------
  // 7. REDESIGNED MODERN CITY ARCHITECTURE (Glass Towers, Mid-Rises, Pavilion)
  // -------------------------------------------------------------------------
  const lobbyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdfad,
    emissive: 0xffad55,
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });

  function addGlassSkyscraper({ x, z, w, d, h, baseHex, glassHex, finMat, seed = 1, hasSpire = false }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const tex = makeGlassFacadeTexture({ baseHex, glassHex, litRatio: 0.25, seed });
    tex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(h / 24)));
    const glassWallMat = new THREE.MeshPhysicalMaterial({
      map: tex,
      emissive: 0xffcf88,
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.65,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });

    // Ground-floor double-height glass lobby atrium with dark mullions & perimeter columns
    const lobbyH = 4.2;
    const lobbyTex = makeStorefrontTexture(seed + 40);
    lobbyTex.repeat.set(Math.max(1, Math.round(w / 9)), 1);
    const lobbyMat = new THREE.MeshStandardMaterial({
      map: lobbyTex,
      emissive: 0xffba66,
      emissiveMap: lobbyTex,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.4,
    });
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, lobbyH, d - 0.8), lobbyMat);
    lobby.position.y = lobbyH * 0.5;
    g.add(lobby);

    for (const px of [-w * 0.46, 0, w * 0.46]) {
      for (const pz of [-d * 0.46, d * 0.46]) {
        if (px === 0 && pz === 0) continue;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, lobbyH, 0.48), finMat);
        col.position.set(px, lobbyH * 0.5, pz);
        g.add(col);
      }
    }

    // Podium canopy slab
    const canopySlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8), finMat);
    canopySlab.position.y = lobbyH + 0.25;
    canopySlab.castShadow = true;
    g.add(canopySlab);

    // Main lower tower shaft
    const lowerH = h * 0.68;
    const lowerTower = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), glassWallMat);
    lowerTower.position.y = lobbyH + 0.5 + lowerH * 0.5;
    lowerTower.castShadow = true;
    lowerTower.receiveShadow = true;
    g.add(lowerTower);

    // Setback upper glass crown
    const upperH = h * 0.32;
    const uw = w * 0.78;
    const ud = d * 0.78;
    const upperTower = new THREE.Mesh(new THREE.BoxGeometry(uw, upperH, ud), glassWallMat);
    upperTower.position.y = lobbyH + 0.5 + lowerH + upperH * 0.5;
    upperTower.castShadow = true;
    g.add(upperTower);

    // Vertical structural mullions/fins along front & back facades
    const finCount = Math.max(3, Math.floor(w / 3.2));
    for (let i = 0; i < finCount; i++) {
      const fx = -w * 0.48 + (i / Math.max(1, finCount - 1)) * w * 0.96;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.26, lowerH + 0.8, d + 0.34), finMat);
      fin.position.set(fx, lobbyH + 0.5 + lowerH * 0.5, 0);
      g.add(fin);
    }

    // Rooftop crown parapet & optional spire
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(uw + 0.4, 0.8, ud + 0.4), finMat);
    roofCap.position.y = lobbyH + 0.5 + h + 0.4;
    g.add(roofCap);

    if (hasSpire) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 8.0, 8), silverFrameMat);
      spire.position.y = lobbyH + 0.5 + h + 4.8;
      g.add(spire);
    }

    scene.add(g);
    addBoxCollider(x, z, w * 0.5 + 0.3, d * 0.5 + 0.3, h + 6);
  }

  function addModernMidRise({ x, z, w, d, h, wallHex, trimHex, awningHex, yaw = 0, seed = 1 }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;

    const tex = makeMidRiseFacadeTexture({ wallHex, trimHex, seed });
    tex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(h / 10)));
    const wallMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.05,
    });

    // Ground floor retail glass storefront with dark mullions & stone corner pilasters
    const retailH = 3.6;
    const sfTex = makeStorefrontTexture(seed);
    sfTex.repeat.set(Math.max(1, Math.round(w / 9)), 1);
    const sfMat = new THREE.MeshStandardMaterial({
      map: sfTex,
      emissive: 0xffba66,
      emissiveMap: sfTex,
      emissiveIntensity: 0.32,
      roughness: 0.22,
      metalness: 0.35,
    });
    const retailBody = new THREE.Mesh(new THREE.BoxGeometry(w - 0.35, retailH, d - 0.35), sfMat);
    retailBody.position.y = retailH * 0.5;
    g.add(retailBody);

    const pilasterMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.68 });
    for (const px of [-w * 0.48, 0, w * 0.48]) {
      for (const pz of [-d * 0.48, d * 0.48]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, retailH, 0.55), pilasterMat);
        pil.position.set(px, retailH * 0.5, pz);
        g.add(pil);
      }
    }

    // Street-facing café/boutique awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, 0.16, 1.5),
      new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.68 })
    );
    awning.position.set(0, retailH + 0.1, d * 0.5 + 0.65);
    awning.rotation.x = 0.18;
    awning.castShadow = true;
    g.add(awning);

    // Upper residential/office body
    const upperH = h - retailH;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), wallMat);
    body.position.y = retailH + upperH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Rooftop cornice band
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.6, 0.55, d + 0.6),
      new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.65 })
    );
    cornice.position.y = h + 0.25;
    cornice.castShadow = true;
    g.add(cornice);

    // Protruding glass-and-steel balconies on front (+Z)
    const floors = Math.floor(upperH / 3.3);
    const balcMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.6 });
    const railMat = new THREE.MeshPhysicalMaterial({ color: 0x6ea8cc, roughness: 0.15, transparent: true, opacity: 0.6 });
    for (let f = 0; f < floors; f++) {
      const by = retailH + 1.6 + f * 3.3;
      for (const bx of [-w * 0.28, w * 0.28]) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, 0.16, 1.15), balcMat);
        slab.position.set(bx, by, d * 0.5 + 0.52);
        slab.castShadow = true;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.25, 0.72, 0.08), railMat);
        rail.position.set(bx, by + 0.42, d * 0.5 + 1.05);
        g.add(slab, rail);
      }
    }

    scene.add(g);
    const rot90 = Math.abs(Math.sin(yaw)) > 0.7;
    addBoxCollider(x, z, (rot90 ? d : w) * 0.5 + 0.3, (rot90 ? w : d) * 0.5 + 0.3, h + 1);
  }

  // Modern Transparent Glass & Timber Coffee/Art Pavilion at (-34, 4)
  const pavilion = new THREE.Group();
  pavilion.position.set(-34, 0, 4);
  const pavBase = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 16), concreteLightMat);
  pavBase.position.y = 0.175;
  pavBase.receiveShadow = true;

  // Interior warm timber rear accent wall + glowing espresso bar & tables visible through glass
  const pavBackWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.6, 0.4), woodMat);
  pavBackWall.position.set(0, 2.65, 3.6);
  const pavCounter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 1.1), woodMat);
  pavCounter.position.set(0, 0.88, 1.8);
  const pavCounterTop = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.1, 1.25), concreteLightMat);
  pavCounterTop.position.set(0, 1.44, 1.8);
  pavilion.add(pavBase, pavBackWall, pavCounter, pavCounterTop);

  for (const tx of [-5.2, -2.0, 2.0, 5.2]) {
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 14), woodMat);
    tTop.position.set(tx, 1.1, -1.6);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 0.72, 10), darkSteelMat);
    tLeg.position.set(tx, 0.72, -1.6);
    const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), poleBulbMat);
    pendant.position.set(tx, 3.9, -1.6);
    pavilion.add(tTop, tLeg, pendant);
  }
  const pavInteriorLight = new THREE.PointLight(0xffcb82, 24, 20, 1.5);
  pavInteriorLight.position.set(0, 3.8, 0);
  pavilion.add(pavInteriorLight);

  // Real transparent curtain-wall glass enclosure + dark steel mullions
  const clearGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cc9e8,
    transparent: true,
    opacity: 0.32,
    roughness: 0.05,
    metalness: 0.15,
    depthWrite: false,
  });
  const pavGlassFront = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.6, 0.08), clearGlassMat);
  pavGlassFront.position.set(0, 2.65, -4.6);
  const pavGlassBack = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.6, 0.08), clearGlassMat);
  pavGlassBack.position.set(0, 2.65, 4.6);
  const pavGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.6, 9.2), clearGlassMat);
  pavGlassL.position.set(-7.8, 2.65, 0);
  const pavGlassR = pavGlassL.clone();
  pavGlassR.position.set(7.8, 2.65, 0);
  pavilion.add(pavGlassFront, pavGlassBack, pavGlassL, pavGlassR);

  for (let mx = -7.8; mx <= 7.8; mx += 2.6) {
    for (const mz of [-4.6, 4.6]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.7, 0.14), darkSteelMat);
      m.position.set(mx, 2.7, mz);
      pavilion.add(m);
    }
  }
  for (let mz = -4.6; mz <= 4.6; mz += 2.3) {
    for (const mx of [-7.8, 7.8]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.7, 0.12), darkSteelMat);
      m.position.set(mx, 2.7, mz);
      pavilion.add(m);
    }
  }

  // Timber ceiling soffit + dark steel cantilevered roof + perimeter columns
  const pavCeilingWood = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.14, 13.6), woodMat);
  pavCeilingWood.position.y = 5.05;
  const pavRoof = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.38, 14.6), darkSteelMat);
  pavRoof.position.y = 5.32;
  pavRoof.castShadow = true;
  pavilion.add(pavCeilingWood, pavRoof);
  for (const px of [-9.4, -3.2, 3.2, 9.4]) {
    for (const pz of [-6.4, 6.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.9, 10), darkSteelMat);
      col.position.set(px, 2.75, pz);
      pavilion.add(col);
    }
  }
  scene.add(pavilion);
  addBoxCollider(-34, 4, 8.2, 5.2, 6);
  addBench(-29, 0.35, -5.6, Math.PI, "Cafe Terrace Bench");
  addBench(-39, 0.35, -5.6, Math.PI, "Cafe Terrace Bench");

  // North-West Modern Glass Towers & Boutique Mid-Rises
  addGlassSkyscraper({ x: -84, z: 12, w: 18, d: 18, h: 38, baseHex: "#203647", glassHex: "#3e708e", finMat: silverFrameMat, seed: 11, hasSpire: true });
  addGlassSkyscraper({ x: -86, z: 48, w: 16, d: 16, h: 32, baseHex: "#263342", glassHex: "#497996", finMat: champagneMat, seed: 12 });
  addGlassSkyscraper({ x: -80, z: 84, w: 20, d: 18, h: 42, baseHex: "#1c2d3d", glassHex: "#396480", finMat: silverFrameMat, seed: 13, hasSpire: true });
  addGlassSkyscraper({ x: -46, z: 82, w: 18, d: 16, h: 34, baseHex: "#2a3b4c", glassHex: "#4b7b99", finMat: champagneMat, seed: 14 });
  addGlassSkyscraper({ x: -18, z: 84, w: 15, d: 15, h: 28, baseHex: "#233547", glassHex: "#3f6e8c", finMat: darkSteelMat, seed: 15 });
  addGlassSkyscraper({ x: -64, z: 12, w: 14, d: 14, h: 25, baseHex: "#283948", glassHex: "#4f81a1", finMat: champagneMat, seed: 16 });

  addModernMidRise({ x: -16, z: 10, w: 13, d: 14, h: 15, wallHex: "#dfd5c6", trimHex: "#b8ac99", awningHex: "#8d3826", yaw: -Math.PI / 2, seed: 21 });
  addModernMidRise({ x: -16, z: 58, w: 14, d: 13, h: 17, wallHex: "#d5cbb8", trimHex: "#a89d8b", awningHex: "#2f5f55", yaw: -Math.PI / 2, seed: 22 });
  addModernMidRise({ x: -48, z: 58, w: 16, d: 12, h: 14, wallHex: "#e3d6c4", trimHex: "#bfa88e", awningHex: "#355570", yaw: Math.PI, seed: 23 });
  addModernMidRise({ x: -66, z: 36, w: 12, d: 15, h: 13, wallHex: "#d8c4ae", trimHex: "#ac937a", awningHex: "#9b432b", yaw: Math.PI / 2, seed: 24 });

  // North-East Modern Avenue Perimeter (around lush Panfilov Park)
  addModernMidRise({ x: 18, z: 2, w: 13, d: 13, h: 15, wallHex: "#dfd5c6", trimHex: "#b8ac99", awningHex: "#2f5f55", yaw: Math.PI, seed: 25 });
  addGlassSkyscraper({ x: 18, z: 82, w: 15, d: 15, h: 30, baseHex: "#25394a", glassHex: "#4b7b99", finMat: silverFrameMat, seed: 26 });
  addModernMidRise({ x: 52, z: 96, w: 20, d: 13, h: 16, wallHex: "#e2d7c8", trimHex: "#b8aa98", awningHex: "#8d3826", yaw: Math.PI, seed: 27 });
  addGlassSkyscraper({ x: 92, z: 86, w: 16, d: 16, h: 34, baseHex: "#203344", glassHex: "#3f6e8c", finMat: champagneMat, seed: 28 });
  addModernMidRise({ x: 98, z: 48, w: 14, d: 18, h: 16, wallHex: "#d8cbb8", trimHex: "#a89c8a", awningHex: "#355570", yaw: -Math.PI / 2, seed: 29 });
  addModernMidRise({ x: 98, z: 12, w: 14, d: 15, h: 14, wallHex: "#e2d6c4", trimHex: "#b8a690", awningHex: "#2f5f55", yaw: -Math.PI / 2, seed: 30 });

  // South-West Skyline Backdrop (kept low behind parking so snow mountains stay dramatic)
  addGlassSkyscraper({ x: -102, z: -78, w: 16, d: 16, h: 28, baseHex: "#243747", glassHex: "#447491", finMat: silverFrameMat, seed: 31 });
  addModernMidRise({ x: -72, z: -84, w: 18, d: 12, h: 14, wallHex: "#dfd5c6", trimHex: "#b8ac99", awningHex: "#355570", yaw: 0, seed: 32 });
  addModernMidRise({ x: -34, z: -84, w: 18, d: 12, h: 13, wallHex: "#d7cab7", trimHex: "#a89d8b", awningHex: "#8d3826", yaw: 0, seed: 33 });
  addModernMidRise({ x: -8, z: -84, w: 18, d: 12, h: 14, wallHex: "#e1d6c5", trimHex: "#b5a692", awningHex: "#2f5f55", yaw: 0, seed: 34 });

  // -------------------------------------------------------------------------
  // 8. BOULEVARD STREETLAMPS & INTERSECTION TRAFFIC SIGNALS
  // -------------------------------------------------------------------------
  for (const lz of [-8, 12, 32, 52, 72]) {
    for (const side of [-1, 1]) {
      const lx = side * 6.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), darkSteelMat);
      pole.position.set(lx, 2.6, lz);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), darkSteelMat);
      arm.position.set(lx - side * 0.45, 5.15, lz);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.22), poleBulbMat);
      bulb.position.set(lx - side * 0.9, 5.08, lz);
      scene.add(pole, arm, bulb);
      addCylCollider(lx, lz, 0.16, 5.5);
    }
  }
  for (const lx of [-86, -62, -44, -22, 2, 24]) {
    for (const lz of [-13.4, -26.6]) {
      if (lx > -42 && lx < 20 && lz < -20) continue; // Keep parking entry edge clear
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), darkSteelMat);
      pole.position.set(lx, 2.6, lz);
      const signDir = lz > -20 ? -1 : 1;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), darkSteelMat);
      arm.position.set(lx, 5.15, lz + signDir * 0.45);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.45), poleBulbMat);
      bulb.position.set(lx, 5.08, lz + signDir * 0.9);
      scene.add(pole, arm, bulb);
      addCylCollider(lx, lz, 0.16, 5.5);
    }
  }

  // -------------------------------------------------------------------------
  // 9. TWO-SPECIES INSTANCED FOLIAGE (Alpine Spruce + Urban Broadleaf)
  // -------------------------------------------------------------------------
  const spruceCoords = [];
  const oakCoords = [];

  // Boulevard oaks along Dostyk Ave & Abay Ave
  for (let z = -6; z <= 95; z += 12) {
    if (z > 24 && z < 48) continue;
    oakCoords.push([-8.2, z], [8.2, z]);
  }
  for (let x = -102; x <= 44; x += 14) {
    if (Math.abs(x) < 12) continue;
    if (x > -42 && x < 22) continue; // Keep 15x4 parking + Hotel KZ clear on South
    oakCoords.push([x, -12.6]);
    if (x < -46 && Math.abs(x + 72) > 12) oakCoords.push([x, -27.4]);
  }
  // Parking center median ornamental pines
  for (const px of [-31, -22, -10, 2, 11]) {
    spruceCoords.push([px, -47.1]);
  }
  // Republic Square framing spruces
  for (const [sx, sz] of [[-96, -58], [-82, -62], [-62, -62], [-50, -58], [-50, -32], [-96, -32]]) {
    spruceCoords.push([sx, sz]);
  }
  // Panfilov Park mix
  for (let i = 0; i < 66; i++) {
    const tx = 20 + hash2(i, 31) * 66;
    const tz = 18 + hash2(i, 47) * 66;
    if (Math.hypot(tx - 48, tz - 48) < 16) continue;
    if (Math.abs(tx - 48) < 6.5 || Math.abs(tz - 48) < 6.5) continue; // keep paved paths clear
    if (hash2(i, 91) > 0.48) spruceCoords.push([tx, tz]);
    else oakCoords.push([tx, tz]);
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 });
  const oakLeafMat = new THREE.MeshStandardMaterial({ color: 0x2e6338, roughness: 0.82 });
  const spruceLeafMat = new THREE.MeshStandardMaterial({ color: 0x1e4732, roughness: 0.85 });
  const dummy = new THREE.Object3D();

  // Broadleaf Urban Trees
  const oakTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 2.3, 7), trunkMat, oakCoords.length);
  const oakCrownA = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.45, 1), oakLeafMat, oakCoords.length);
  const oakCrownB = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.05, 1), oakLeafMat, oakCoords.length);
  oakCoords.forEach(([tx, tz], i) => {
    const sc = 0.82 + hash2(i, 8) * 0.52;
    dummy.position.set(tx, 1.15 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.rotation.y = hash2(i, 3) * Math.PI;
    dummy.updateMatrix();
    oakTrunk.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.1 * sc, tz);
    dummy.scale.set(sc * 1.05, sc * 1.1, sc * 1.05);
    dummy.updateMatrix();
    oakCrownA.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + 0.45 * sc, 3.65 * sc, tz - 0.3 * sc);
    dummy.scale.setScalar(sc * 0.88);
    dummy.updateMatrix();
    oakCrownB.setMatrixAt(i, dummy.matrix);
    addCylCollider(tx, tz, 0.34 * sc, 5);
  });
  oakCrownA.castShadow = true;
  oakCrownB.castShadow = true;
  scene.add(oakTrunk, oakCrownA, oakCrownB);

  // Layered Alpine Spruce Trees
  const spTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 1.8, 7), trunkMat, spruceCoords.length);
  const spTier1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 2.4, 8), spruceLeafMat, spruceCoords.length);
  const spTier2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.05, 2.1, 8), spruceLeafMat, spruceCoords.length);
  const spTier3 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.7, 1.8, 8), spruceLeafMat, spruceCoords.length);
  spruceCoords.forEach(([tx, tz], i) => {
    const sc = 0.85 + hash2(i, 19) * 0.55;
    dummy.rotation.set(0, hash2(i, 5) * Math.PI, 0);

    dummy.position.set(tx, 0.9 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    spTrunk.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 2.2 * sc, tz);
    dummy.updateMatrix();
    spTier1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.45 * sc, tz);
    dummy.updateMatrix();
    spTier2.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.55 * sc, tz);
    dummy.updateMatrix();
    spTier3.setMatrixAt(i, dummy.matrix);
    addCylCollider(tx, tz, 0.36 * sc, 6);
  });
  spTier1.castShadow = true;
  spTier2.castShadow = true;
  spTier3.castShadow = true;
  scene.add(spTrunk, spTier1, spTier2, spTier3);

  // -------------------------------------------------------------------------
  // 10. PARKED CARS (15x4 Parking Lot Bays + Clean Roadside Bays — Zero Curb Clipping!)
  // -------------------------------------------------------------------------
  const cars = [];
  function placeVehicle(mesh, x, y, z, yaw) {
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    scene.add(mesh);

    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    addCylCollider(x + fwdX * 1.1, z + fwdZ * 1.1, 1.0, y + 1.5);
    addCylCollider(x - fwdX * 1.1, z - fwdZ * 1.1, 1.0, y + 1.5);
    cars.push({ mesh, x, y, z, yaw });
  }

  // Fill ~22 bays across the 15x4 (60-stall) Parking Lot cleanly inside stalls
  const parkingOccupants = [
    // Row 0 (z = -30.8, facing South -Z into Aisle 1, or backed in +Z)
    { r: 0, c: 1, type: "super", yaw: Math.PI, color: 0xc91b22, wing: true },
    { r: 0, c: 2, type: "sedan", yaw: 0, color: 0x263140 },
    { r: 0, c: 4, type: "suv", yaw: Math.PI, color: 0xe6e8ec },
    { r: 0, c: 6, type: "super", yaw: Math.PI, color: 0xf4b41a, wing: true },
    { r: 0, c: 8, type: "sedan", yaw: Math.PI, color: 0x161920 },
    { r: 0, c: 10, type: "suv", yaw: 0, color: 0x3b4d3f },
    { r: 0, c: 12, type: "super", yaw: Math.PI, color: 0xe9edf2, wing: true },
    { r: 0, c: 14, type: "sedan", yaw: Math.PI, color: 0x5c2620 },

    // Row 1 (z = -43.4, facing North +Z into Aisle 1)
    { r: 1, c: 0, type: "suv", yaw: 0, color: 0x1d232b },
    { r: 1, c: 3, type: "sedan", yaw: Math.PI, color: 0x8f9aa8 },
    { r: 1, c: 5, type: "super", yaw: 0, color: 0x1656b8, wing: false },
    { r: 1, c: 9, type: "suv", yaw: 0, color: 0x2e3b4c },
    { r: 1, c: 11, type: "super", yaw: 0, color: 0x13593a, wing: true },
    { r: 1, c: 13, type: "sedan", yaw: 0, color: 0xd8d3c8 },

    // Row 2 (z = -50.8, facing South -Z into Aisle 2)
    { r: 2, c: 1, type: "sedan", yaw: Math.PI, color: 0x222936 },
    { r: 2, c: 4, type: "super", yaw: Math.PI, color: 0xf05d23, wing: true },
    { r: 2, c: 7, type: "suv", yaw: Math.PI, color: 0x454a52 },
    { r: 2, c: 10, type: "sedan", yaw: 0, color: 0x172436 },
    { r: 2, c: 13, type: "super", yaw: Math.PI, color: 0x151820, wing: true },

    // Row 3 (z = -63.2, facing North +Z into Aisle 2)
    { r: 3, c: 2, type: "suv", yaw: 0, color: 0xd8dce2 },
    { r: 3, c: 6, type: "sedan", yaw: 0, color: 0x3b4859 },
    { r: 3, c: 8, type: "super", yaw: 0, color: 0xc91b22, wing: true },
    { r: 3, c: 12, type: "suv", yaw: 0, color: 0x1b2028 },
    { r: 3, c: 14, type: "sedan", yaw: 0, color: 0x6b5b4a },
  ];

  for (const po of parkingOccupants) {
    const cx = START_X + po.c * STALL_W + STALL_W * 0.5;
    const cz = ROW_CENTERS_Z[po.r];
    const mesh =
      po.type === "super"
        ? createSupercar({ color: po.color, hasWing: po.wing, rimColor: 0xd4dae4 })
        : createCityCar({ color: po.color, style: po.type });
    placeVehicle(mesh, cx, 0, cz, po.yaw);
  }

  // Hotel Kazakhstan Forecourt VIP Supercars (aligned strictly inside paved bay z = -28.6)
  placeVehicle(createSupercar({ color: 0xe9edf2, caliperColor: 0xe62020, rimColor: 0x222630, hasWing: true }), 25.5, 0, -28.6, Math.PI * 0.5);
  placeVehicle(createSupercar({ color: 0x151820, caliperColor: 0xffc815, rimColor: 0xcfd6e2, hasWing: true }), 38.5, 0, -28.6, -Math.PI * 0.5);

  // Dostyk Ave Curbside Parallel Bays (strictly inside asphalt |x| < 5.4)
  placeVehicle(createSupercar({ color: 0x8f9aa8, caliperColor: 0xe62020, rimColor: 0xcfd6e2, hasWing: false }), 3.85, 0, -2.0, 0);
  placeVehicle(createCityCar({ color: 0x222a38, style: "sedan" }), 3.85, 0, 16.0, 0);
  placeVehicle(createSupercar({ color: 0x2467c4, caliperColor: 0xffc815, rimColor: 0xcfd6e2, hasWing: false }), -3.85, 0, 22.0, Math.PI);
  placeVehicle(createCityCar({ color: 0xd9dde2, style: "suv" }), -3.85, 0, 48.0, Math.PI);

  // Kok-Tobe Summit scenic overlook parking
  placeVehicle(createSupercar({ color: 0xc91b22, caliperColor: 0xffc815, rimColor: 0xd8dee9, hasWing: true, steer: 0.15 }), kx - 14.5, summitY, kz - 6.0, -Math.PI * 0.35);
  placeVehicle(createSupercar({ color: 0x151820, caliperColor: 0xe62020, rimColor: 0xd8b45c, hasWing: true, steer: -0.12 }), kx - 10.5, summitY, kz - 11.0, -Math.PI * 0.42);

  // -------------------------------------------------------------------------
  // 11. COLLECTIBLE GOLDEN APPLES (6 Key Spots)
  // -------------------------------------------------------------------------
  const appleSpots = [
    { name: "Republic Square Apple", x: -72, y: 2.2, z: -48 },
    { name: "City 15x4 Parking Apple", x: -10, y: 1.6, z: -47 },
    { name: "Hotel Kazakhstan Apple", x: 32, y: 1.8, z: -34 },
    { name: "Arbat Café Apple", x: -34, y: 1.6, z: 36 },
    { name: "Zenkov Cathedral Apple", x: 48, y: 1.8, z: 34 },
    { name: "Kok-Tobe Summit Apple", x: kx - 5, y: summitY + 1.5, z: kz + 4 },
  ];
  const apples = appleSpots.map((spot) => {
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y, spot.z);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffc845,
        emissive: 0xffa61a,
        emissiveIntensity: 1.6,
        roughness: 0.2,
        metalness: 0.7,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe488, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    g.add(orb, ring);
    scene.add(g);
    return { ...spot, mesh: g, collected: false };
  });

  // -------------------------------------------------------------------------
  // Time of Day Switcher (0: Sunset, 1: Blue-Hour Neon, 2: Alpine Morning)
  // -------------------------------------------------------------------------
  function applyTimeOfDay(mode) {
    if (mode === 0) {
      scene.fog = new THREE.FogExp2(0x5b5870, 0.0022);
      skyUniforms.uTopColor.value.setHex(0x162b4d);
      skyUniforms.uMidColor.value.setHex(0x526b96);
      skyUniforms.uHorizonColor.value.setHex(0xf49d5a);
      skyUniforms.uSunDir.value.set(0.65, 0.20, -0.72).normalize();
      skyUniforms.uSunStrength.value = 1.15;
      skyUniforms.uStars.value = 0.04;
      sun.color.setHex(0xffbe76);
      sun.intensity = 3.4;
      sun.position.set(110, 92, -65);
      hemi.color.setHex(0x9ac2f5);
      hemi.groundColor.setHex(0x3a342e);
      hemi.intensity = 1.4;
    } else if (mode === 1) {
      scene.fog = new THREE.FogExp2(0x111a2e, 0.0032);
      skyUniforms.uTopColor.value.setHex(0x050b18);
      skyUniforms.uMidColor.value.setHex(0x13264a);
      skyUniforms.uHorizonColor.value.setHex(0x3a588a);
      skyUniforms.uSunDir.value.set(-0.5, 0.06, -0.85).normalize();
      skyUniforms.uSunStrength.value = 0.25;
      skyUniforms.uStars.value = 0.65;
      sun.color.setHex(0x6da2ff);
      sun.intensity = 1.4;
      sun.position.set(-90, 75, -80);
      hemi.color.setHex(0x4b74b8);
      hemi.groundColor.setHex(0x141720);
      hemi.intensity = 0.95;
    } else {
      scene.fog = new THREE.FogExp2(0xa5c3df, 0.0016);
      skyUniforms.uTopColor.value.setHex(0x1f62b5);
      skyUniforms.uMidColor.value.setHex(0x6da8e3);
      skyUniforms.uHorizonColor.value.setHex(0xddebf7);
      skyUniforms.uSunDir.value.set(0.45, 0.62, 0.55).normalize();
      skyUniforms.uSunStrength.value = 1.05;
      skyUniforms.uStars.value = 0.0;
      sun.color.setHex(0xfff3de);
      sun.intensity = 3.6;
      sun.position.set(80, 125, 95);
      hemi.color.setHex(0xbbe0ff);
      hemi.groundColor.setHex(0x3d483a);
      hemi.intensity = 1.35;
    }
  }

  applyTimeOfDay(0);

  function update(t) {
    skyUniforms.uTime.value = t;
  }

  return {
    seats,
    landmarks,
    apples,
    cars,
    applyTimeOfDay,
    update,
  };
}
