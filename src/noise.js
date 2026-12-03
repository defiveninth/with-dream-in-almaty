import * as THREE from "three";

export function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x, y, octaves = 5) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return v;
}

export function ridgedFbm(x, y, octaves = 5) {
  let v = 0;
  let amp = 0.55;
  let freq = 1;
  let weight = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise2(x * freq, y * freq) * 2 - 1);
    n = n * n * weight;
    weight = Math.min(1, Math.max(0.1, n * 1.6));
    v += n * amp;
    freq *= 2.1;
    amp *= 0.48;
  }
  return v;
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// Analytical Walkable World Height & Colliders
// ---------------------------------------------------------------------------
export const KOK_TOBE_CENTER = { x: 86, z: -78, summitR: 22, baseR: 60, height: 18.0 };

// Ramp path connecting city (x=48, z=-52) smoothly up to Kok-Tobe plateau (x=72, z=-68)
const RAMP_START = new THREE.Vector2(46, -52);
const RAMP_END = new THREE.Vector2(70, -68);
const RAMP_DIR = RAMP_END.clone().sub(RAMP_START);
const RAMP_LEN = RAMP_DIR.length();
const RAMP_UNIT = RAMP_DIR.clone().normalize();

export function getKokTobeHeight(x, z) {
  const dx = x - KOK_TOBE_CENTER.x;
  const dz = z - KOK_TOBE_CENTER.z;
  const dist = Math.hypot(dx, dz);

  let hillH = 0;
  if (dist <= KOK_TOBE_CENTER.summitR) {
    hillH = KOK_TOBE_CENTER.height;
  } else if (dist < KOK_TOBE_CENTER.baseR) {
    const t = smoothstep(KOK_TOBE_CENTER.baseR, KOK_TOBE_CENTER.summitR, dist);
    hillH = t * KOK_TOBE_CENTER.height;
  }

  // Smooth walkable scenic ramp cutting up the NW slope
  const relX = x - RAMP_START.x;
  const relZ = z - RAMP_START.z;
  const along = relX * RAMP_UNIT.x + relZ * RAMP_UNIT.y;
  const perp = Math.abs(-relX * RAMP_UNIT.y + relZ * RAMP_UNIT.x);
  if (along >= -2 && along <= RAMP_LEN + 4 && perp < 5.5) {
    const u = Math.min(1, Math.max(0, along / RAMP_LEN));
    const rampH = smoothstep(0, 1, u) * KOK_TOBE_CENTER.height;
    const blend = smoothstep(5.5, 2.8, perp);
    hillH = Math.max(hillH * (1 - blend) + rampH * blend, rampH * blend);
  }

  return hillH;
}

export function getGroundHeight(x, z) {
  let h = getKokTobeHeight(x, z);

  // Republic Square Independence Monument stepped granite podium at (-72, -48)
  const dxM = Math.abs(x + 72);
  const dzM = Math.abs(z + 48);
  if (dxM < 7.5 && dzM < 7.5) h = Math.max(h, 0.35);
  if (dxM < 5.5 && dzM < 5.5) h = Math.max(h, 0.70);
  if (dxM < 3.6 && dzM < 3.6) h = Math.max(h, 1.05);

  // Republic Square Fountain basin rim at (-88, -39)
  const dFount = Math.hypot(x + 88, z + 39);
  if (dFount < 5.2 && dFount > 3.6) {
    h = Math.max(h, 0.55);
  } else if (dFount <= 3.6) {
    h = Math.max(h, 0.18); // shallow wading pool
  }

  // Hotel Kazakhstan front stepped terrace at (32, -44)
  if (Math.abs(x - 32) < 12.5 && Math.abs(z + 44) < 12.5) {
    h = Math.max(h, 0.45);
  }

  // Modern Civic Pavilion terrace at (-34, 4)
  if (Math.abs(x + 34) < 11 && Math.abs(z - 4) < 8) {
    h = Math.max(h, 0.35);
  }

  // Zenkov Cathedral stepped porch at (48, 48)
  if (Math.abs(x - 48) < 10 && Math.abs(z - 48) < 13) {
    h = Math.max(h, 0.4);
  }

  // Arbat Café Deck at (-34, 36)
  if (Math.abs(x + 34) < 9 && Math.abs(z - 36) < 4.5) {
    h = Math.max(h, 0.28);
  }

  // Southern Mountain Boundary Rise (soft natural boundary slope past z = -125)
  if (z < -122) {
    const m = smoothstep(-122, -175, z) * (24 + ridgedFbm(x * 0.03, z * 0.03, 3) * 14);
    h = Math.max(h, m);
  }

  return h;
}

// Colliders: { type: 'box', x, z, hx, hz, maxY } or { type: 'cyl', x, z, r, maxY }
export const COLLIDERS = [];

export function addBoxCollider(x, z, hx, hz, maxY = 50) {
  COLLIDERS.push({ type: "box", x, z, hx, hz, maxY });
}

export function addCylCollider(x, z, r, maxY = 50) {
  COLLIDERS.push({ type: "cyl", x, z, r, maxY });
}

export function resolveCollisions(pos, radius = 0.45) {
  // Keep inside playable Almaty valley bounds
  pos.x = Math.min(122, Math.max(-122, pos.x));
  pos.z = Math.min(115, Math.max(-118, pos.z));

  for (let pass = 0; pass < 2; pass++) {
    for (const c of COLLIDERS) {
      if (pos.y > c.maxY - 0.3) continue;
      if (c.type === "cyl") {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const dist = Math.hypot(dx, dz);
        const minD = c.r + radius;
        if (dist < minD && dist > 1e-5) {
          const push = (minD - dist) / dist;
          pos.x += dx * push;
          pos.z += dz * push;
        }
      } else {
        const nearX = Math.max(c.x - c.hx, Math.min(pos.x, c.x + c.hx));
        const nearZ = Math.max(c.z - c.hz, Math.min(pos.z, c.z + c.hz));
        const dx = pos.x - nearX;
        const dz = pos.z - nearZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 1e-5) {
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Inside box: push out along nearest edge
            const ox = c.hx + radius - Math.abs(pos.x - c.x);
            const oz = c.hz + radius - Math.abs(pos.z - c.z);
            if (ox < oz) pos.x += pos.x >= c.x ? ox : -ox;
            else pos.z += pos.z >= c.z ? oz : -oz;
          }
        }
      }
    }
  }
}
