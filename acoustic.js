// Synthetic B-mode engine. Coordinates are centimetres in the scan plane.
// One isotropic scale for the tissue field, sector, depth ticks and calipers.
const W = 812,
  H = 544,
  X = 406,
  Y = 52,
  D = 453,
  apex = 0.88,
  beam = 0.758;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sq = (x) => x * x,
  rad = (a) => (a * Math.PI) / 180;
const frameCanvas = document.createElement("canvas");
frameCanvas.width = W;
frameCanvas.height = H;
const ctx = frameCanvas.getContext("2d", { alpha: false }),
  pixels = ctx.createImageData(W, H);
const buffer = new Uint32Array(pixels.data.buffer);
const noise = new Float32Array(1024 * 1024);
let seed = 37931;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (let i = 0; i < noise.length; i++)
  noise[i] = (random() + random() + random() + random() - 2) * 1.73;
function field(x, z) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    a = x - ix,
    b = z - iz;
  const l = ix & 1023,
    r = (ix + 1) & 1023,
    j = (iz & 1023) << 10,
    k = ((iz + 1) & 1023) << 10;
  return (
    (noise[j + l] * (1 - a) + noise[j + r] * a) * (1 - b) +
    (noise[k + l] * (1 - a) + noise[k + r] * a) * b
  );
}
// Cache sector scan conversion while the imaging depth is unchanged.
let depthKey = 0;
const ids = [],
  dist = new Float32Array(W * H),
  direction = new Float32Array(W * H);
function sector(depth) {
  if (depthKey === depth) return;
  depthKey = depth;
  ids.length = 0;
  const scale = D / depth;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = (i - X) / scale,
        z = (j - Y) / scale + apex,
        r = Math.hypot(x, z) - apex,
        t = Math.atan2(x, z);
      if (r < 0 || r > depth || Math.abs(t) > beam) continue;
      let k = j * W + i;
      ids.push(k);
      dist[k] = r;
      direction[k] = t;
    }
}
function geometry(p, s, c, t) {
  const a = rad(s.angle),
    sn = Math.sin(a),
    cs = Math.cos(a),
    tilt = Math.tan(rad(s.tilt));
  const breath = Math.sin(t * 1.53 - 0.48 * Math.cos(t * 1.53)),
    push = (s.pressure - 25) * 0.004;
  const slices = organs
    .map((o) => {
      let dx = (o.x - p.x) * 0.075,
        dy = (o.y - p.y) * 0.075;
      const z = o.z + breath * (o.id === "liver" ? 0.14 : 0.068) - push;
      const offset = dx * cs - dy * sn - z * tilt;
      const thickness =
        o.id === "liver" ? 2.85 : o.id === "spleen" ? 1.1 : 1.38;
      const section = Math.sqrt(Math.max(0, 1 - sq(offset / thickness)));
      const x = dx * sn + dy * cs,
        rx = (o.w * section) / Math.sqrt(1 + 1.35 * sn * sn),
        ry = o.h * section * (1 - 0.0017 * (s.pressure - 25));
      return {
        ...o,
        x,
        z,
        rx,
        ry,
        section,
        offset,
        range: Math.hypot(x, offset),
        path: o.id === c.target ? c.lesion : "none",
      };
    })
    .sort((a, b) => b.range - a.range);
  const target = slices.find((o) => o.id === c.target);
  const lesion = Math.sqrt(Math.max(0, 1 - sq(target.offset / 0.65)));
  const cyst = c.lesion === "cyst",
    cx = cyst ? target.x - 0.52 : target.x,
    cz = cyst ? target.z + 0.27 : target.z;
  const width = cyst ? 0.57 * lesion : target.rx,
    dy = cyst ? 0 : target.id === "bladder" ? 0.025 : 0.085;
  const ends = [-1, 1].map((d) => ({
    x: X + ((cx + width * d) * D) / s.depth,
    y: Y + ((cz + dy * d) * D) / s.depth,
  }));
  const inView = ends.every((e) => {
    let u = ((e.x - X) * s.depth) / D,
      v = ((e.y - Y) * s.depth) / D + apex;
    return (
      Math.abs(Math.atan2(u, v)) < beam - 0.01 &&
      Math.hypot(u, v) < s.depth + apex
    );
  });
  return {
    slices: slices.filter(
      (o) =>
        o.section > 0.12 && Math.abs(o.x) < o.rx + (o.z + o.ry + apex) * 0.98,
    ),
    target,
    ends,
    breath,
    inView,
    lesion,
    t,
  };
}
function renderEcho(p, s, c, gel, color, thi, g) {
  sector(s.depth);
  buffer.fill(0xff060402);
  const scale = D / s.depth,
    dr = 60 / s.dr,
    tx = 100 + p.y * 2.5 + p.x * 0.41,
    ty = p.x * 2.3 + s.angle * 0.28 + s.tilt * 0.6;
  const pulse = 0.71 + 0.29 * Math.sin(g.t * 8.4 + 0.3 * Math.sin(g.t * 8.4));
  const power = gel
    ? clamp(s.pressure / 15) * clamp(1 - Math.max(0, s.pressure - 50) * 0.009)
    : 0;
  const freq = s.freq,
    zoom = Math.sqrt(freq / 9),
    gain = (s.gain - 52) * 1.68;
  for (let n = 0; n < ids.length; n++) {
    const k = ids[n],
      i = k % W,
      j = (k / W) | 0;
    const x = (i - X) / scale,
      z = (j - Y) / scale,
      r = dist[k],
      theta = direction[k];
    // Multi-scale scatterers anchored to the tissue rather than the display.
    const shift = clamp(r * 0.63) * g.breath * 0.075;
    const u = x * zoom + tx * 0.037,
      v = (z - shift) * zoom + ty * 0.046;
    const rough = field(3.2 * u, 4.2 * v),
      mid = field(9 * u, 21 * v),
      micro = field(u * 21, v * 48);
    const sharp = 1 / (1 + 0.24 * Math.abs(r - s.focus));
    const grain =
      mid * (1.02 - sharp * 0.45) + micro * sharp * 0.85 + noise[k] * 0.16;
    const w = field(1.24 * u, 2.2 * v);
    const streak = field(u * 2.1, v * 12 + w * 0.45);
    let echo = 65 + 17 * w + 13 * rough + 18 * streak + 26 * grain;
    let reflect = 0,
      shadow = 1,
      boost = 0,
      flow = 0;
    // Oblique connective tissue bundles with stronger echoes near normal incidence.
    const fiber = Math.abs(
      Math.sin((v + 0.19 * w + 0.12 * streak + 0.32 * u) * 3.8),
    );
    echo += clamp(1 - fiber * 4) * clamp(rough + 0.38) * 67;
    const fascia = r + 0.036 * Math.sin(x * 4 + tx * 0.06) + 0.015 * rough;
    if (r < 1.05) {
      const line = Math.abs(fascia - 0.53);
      if (r < 0.085) echo = 185 + grain * 42 - 1100 * r;
      else if (fascia < 0.5)
        echo =
          74 + grain * 27 + 22 * Math.sin(fascia * 66 + rough) + 21 * streak;
      else echo = 49 + grain * 22 + streak * 17 + 13 * Math.sin(fascia * 42);
      reflect +=
        115 * clamp(1 - line * 23) +
        83 * clamp(1 - Math.abs(fascia - 0.85) * 30);
    }
    // Thin specular interfaces and divergent propagation behind fluid/mineral.
    for (let h = 0; h < g.slices.length; h++) {
      const o = g.slices[h],
        a = o.rx,
        b = o.ry,
        dx = x - o.x,
        dz = z - o.z;
      if (
        Math.abs(dx) > a * 1.32 + 0.16 &&
        o.id !== "bladder" &&
        o.id !== "liver"
      )
        continue;
      const q = dx / a,
        local = dz - 0.05 * q + 0.018 * rough;
      const e = q * q + sq(local / b),
        jag = 0.028 * w + 0.016 * rough;
      let sample = -1e4,
        flux = 0;
      if (o.id === "bladder") {
        const edge =
          sq(q) +
          sq((dz - 0.025 * q + 0.011 * rough + 0.026 * w) / b) /
            (1 + 0.21 * q) +
          jag * 0.44;
        const ray = ((x * (o.z + apex)) / (z + apex) - o.x) / a;
        if (edge < 1.12) {
          const wall = clamp(1 - Math.abs(edge - 1) * 9);
          sample =
            (edge < 1 ? 4 + Math.abs(grain) * 3 + clamp(0.45 - dz) * 6 : echo) +
            wall * (153 - 76 * Math.abs(q) + 30 * grain);
        }
        if (dz > 0 && edge > 1.01) {
          boost +=
            48 *
            clamp((0.87 - Math.abs(ray)) * 4) *
            clamp(1.26 - dz * 0.18) *
            o.section;
          shadow *= 1 - 0.56 * clamp(1 - Math.abs(Math.abs(ray) - 1) * 10);
        }
        if (o.path === "stone" && Math.abs(o.offset) < 0.57) {
          const sx = o.x + 0.19,
            sz = o.z + b * 0.76,
            ax = (x * (sz + apex)) / (z + apex) - sx;
          const stone = sq((x - sx) / 0.31) + sq((z - sz) / 0.16);
          if (stone < 1.1 && z < sz) sample = 260 + grain * 26;
          if (z > sz - 0.015)
            shadow *= 1 - 0.97 * clamp((0.32 - Math.abs(ax)) * 14);
        }
      } else if (o.id === "left" || o.id === "right") {
        const rim =
          e +
          jag +
          (0.19 * Math.sin(q * 4 + 0.3) * local) / b +
          0.46 * clamp(1 - sq(q * 2.7)) * clamp(local / b);
        if (rim < 1.08) {
          sample = 79 + 13 * rough + grain * 24 + streak * 5;
          sample +=
            clamp(1 - Math.abs(rim - 1) * 13) * (105 - 45 * Math.abs(q));
          const center = local / b - 0.09 * Math.cos(q * 4) + 0.035 * w;
          const med = sq(q / 0.8) + sq(center / 0.66) + 0.076 * rough;
          const crest = clamp((1 - med) * 5);
          sample +=
            (51 +
              grain * 19 +
              rough * 9 +
              17 * Math.cos(q * 18 + center * 3) -
              sample) *
            crest;
          const pole = Math.abs(
            center + 0.065 * Math.sin(q * 10) + rough * 0.087,
          );
          const sinus = clamp((0.31 - 0.59 * q * q - pole + 0.032 * mid) * 11);
          sample += (156 + grain * 43 + streak * 21 - sample) * sinus;
          // Tapering hilum and paired branches, in local renal coordinates.
          const m = center + 0.05 * rough + 0.019 * mid;
          const trunk = Math.abs(q + 0.09 - 0.24 * m + 0.084 * Math.sin(m * 7));
          const branch = Math.abs(
            m + 0.065 - 0.33 * q * q + 0.067 * Math.sin(q * 7),
          );
          const twig = Math.abs(m + 0.14 + 0.56 * (Math.abs(q) - 0.26));
          const f1 =
            clamp((0.11 - trunk) * 21) *
            clamp((m + 0.13) * 10) *
            clamp((0.75 - m) * 10);
          const f2 =
            clamp((0.099 - 0.062 * Math.abs(q) - branch) * 22) *
            clamp((0.65 - Math.abs(q)) * 12);
          const f3 =
            clamp((0.068 - twig) * 18) *
            clamp((Math.abs(q) - 0.19) * 17) *
            clamp((0.53 - Math.abs(q)) * 15);
          const vessel = Math.max(f1, f2, f3);
          sample += (25 + grain * 10 - sample) * vessel;
          if (vessel > 0.66 - 0.39 * pulse)
            flux =
              f1 > f2 ? (q + 0.04 - 0.15 * m > 0 ? 1 : -1) : q > -0.02 ? -1 : 1;
        }
      } else if (o.id === "liver") {
        if (e + jag + 0.11 * q * w + 0.06 * streak < 1.03) {
          sample = 76 + grain * 23 + rough * 8 + w * 8;
          const trunk = Math.abs(
            local + 0.44 + 0.19 * Math.sin(dx * 1.8) + 0.037 * w,
          );
          const branch =
            dx > 0.17
              ? Math.abs(local + 0.57 - (dx - 0.17) * 0.53 + 0.05 * w)
              : 5;
          const duct =
            dx < -0.7
              ? Math.abs(local + 0.21 - (dx + 0.7) * 0.41 + 0.06 * w)
              : 5;
          const side =
            dx > 0.85
              ? Math.abs(local + 0.68 + (dx - 0.85) * 0.4 + 0.07 * w)
              : 5;
          const v1 = Math.min(trunk, branch * 1.48, duct * 1.59, side * 2);
          const radius = 0.124 - 0.034 * Math.abs(dx) + 0.012 * rough;
          const boundary = clamp(1 - Math.abs(v1 - radius) * 27);
          const blood = clamp((radius - v1) * 29);
          sample +=
            (9 + 4 * grain - sample) * blood + boundary * (63 + grain * 23);
          if (blood > 0.32) flux = branch * 1.48 < trunk ? -1 : 1;
          if (e > 0.87 && dz > 0)
            sample += 82 * clamp(1 - Math.abs(e + 0.03 * w - 0.95) * 16);
          if (o.path === "cyst" && g.lesion > 0.05) {
            const ce =
              sq((dx + 0.52) / (0.57 * g.lesion)) +
              sq((dz - 0.27) / (0.46 * g.lesion)) +
              0.028 * rough;
            if (ce < 1.13) {
              sample = ce < 0.94 ? 4 + Math.abs(grain) * 2 : 132 + grain * 20;
              flux = 0;
            }
            if (dz > 0.72)
              boost +=
                44 *
                clamp(
                  (0.57 * g.lesion -
                    Math.abs(
                      (x * (o.z + 0.27 + apex)) / (z + apex) - o.x + 0.52,
                    )) *
                    7,
                );
          }
        }
      } else if (o.id === "spleen") {
        const lens =
          e +
          q * 0.29 +
          local * 0.42 +
          jag +
          (0.25 * Math.sin(q * 3.4) * local) / b +
          0.05 * w;
        if (lens < 1.08) {
          sample =
            103 +
            grain * 18 +
            micro * 8 +
            rough * 6 +
            clamp(1 - Math.abs(lens - 1) * 12) * 95;
          const vein = Math.abs(
            local - 0.15 - 0.18 * q + 0.043 * w + 0.068 * Math.sin(q * 5),
          );
          const blood = clamp((0.108 - 0.125 * Math.abs(q) - vein) * 23);
          sample += (16 + grain * 8 - sample) * blood;
          if (blood > 0.42) flux = -1;
        }
      } else {
        const ring = e + 0.09 * rough + 0.056 * Math.sin(12 * dx + g.t);
        if (ring < 1)
          sample =
            (ring > 0.86
              ? 151
              : ring > 0.62
                ? 51
                : ring > 0.48
                  ? 128
                  : ring > 0.25
                    ? 41
                    : 190) +
            grain * 24;
        if (dz > 0.02 && Math.abs(dx) < 0.55) {
          sample = echo + 42 * Math.sin(dz * 42 + 3 * rough);
          shadow *= 0.33;
        }
      }
      if (sample > -9000) {
        const blend = clamp(o.section * 2.5 - 0.34);
        echo += (sample - echo) * blend;
        flow = flux;
      }
    }
    const loss =
      (1 +
        0.043 * field(theta * 60, 3 + tx * 0.1) +
        0.025 * field(theta * 149, 3)) /
      (1 + r * (0.012 + 0.0044 * freq));
    const backscatter = echo + reflect + boost;
    let val = power * shadow * loss * backscatter;
    if (thi) val = (val - 13) * 1.21 + micro * 4;
    if (!power) {
      val =
        5 +
        noise[k] * 5 +
        clamp(1 - r * 2) * 75 * (0.6 + 0.4 * Math.cos(105 * r));
      flow = 0;
    }
    const tgc = s.near + ((s.far - s.near) * r) / s.depth;
    val =
      (100 + (val + gain + tgc * 1.46 - 100) * dr) *
      clamp((beam - Math.abs(theta)) * 80);
    const gray = clamp(val, 1, 255) | 0;
    let rgb = gray * 65793;
    if (
      color &&
      flow &&
      r > 0.9 &&
      r < s.depth * 0.86 &&
      Math.abs(theta) < 0.48 &&
      power > 0.5
    ) {
      const bright = clamp(pulse * 0.81 + 0.17 * grain + 0.15, 0, 1);
      rgb =
        flow > 0
          ? (164 + 90 * bright) | ((bright * 157) << 8) | (25 << 16)
          : 22 | ((69 + bright * 133) << 8) | ((193 + bright * 60) << 16);
    }
    buffer[k] = 0xff000000 | rgb;
  }
  ctx.putImageData(pixels, 0, 0);
}
