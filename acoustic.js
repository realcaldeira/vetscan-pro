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
// Linear transducer has a fixed 6 cm aperture, cropped at shallow depths.
const linearHalf = (depth) => Math.min(3, depth * 0.6);
function sector(depth, linear) {
  const key = linear ? -depth : depth;
  if (depthKey === key) return;
  depthKey = key;
  const aperture = linearHalf(depth);
  ids.length = 0;
  const scale = D / depth;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i += 2) {
      const x = (i - X) / scale,
        z = (j - Y) / scale + apex,
        r = linear ? z - apex : Math.hypot(x, z) - apex,
        t = linear ? (x * beam) / aperture : Math.atan2(x, z);
      if (r < 0 || r > depth || Math.abs(t) > beam) continue;
      let k = j * W + i;
      ids.push(k);
      dist[k] = r;
      direction[k] = t;
    }
}
// The same phase drives tissue excursion, the respiratory trace and Cine.
function respiratory(c, t) {
  const phase = t * (c.species === "Felino" ? 2.19 : 1.68) + c.size * 0.31;
  return Math.sin(
    phase - 0.39 * Math.cos(phase) + 0.065 * Math.sin(phase * 0.45),
  );
}
// Anchor both base calipers to the curved wall, not the lesion centre.
function bladderAxis(q, b) {
  return 0.17 * b * q - 0.057 * b * (1 - q * q) * Math.sin(3 * q + 0.5);
}
function bladderShape(q) {
  return Math.max(0.44, 1 + 0.38 * q + 0.078 * Math.sin(4.8 * q + 0.4));
}
function bladderFloor(q, b) {
  return (
    bladderAxis(q, b) +
    b * Math.sqrt(Math.max(0, (1 - q * q) * bladderShape(q)))
  );
}
function geometry(p, s, c, t) {
  const k = c.size,
    a = rad(s.angle),
    sn = Math.sin(a),
    cs = Math.cos(a),
    tilt = Math.tan(rad(s.tilt));
  const breath = respiratory(c, t),
    push = (s.pressure - 25) * 0.004;
  const slices = organsFor(c)
    .map((o) => {
      let dx = (o.x - p.x) * 0.075 * k,
        dy = (o.y - p.y) * 0.075 * k;
      const hepatic = o.id === "liver" || o.id === "gall";
      // Intersect the rotated scan plane with an ellipsoidal volume, including
      // the cross-term. The centre drifts when an oblique slice is off-axis.
      const z =
        (o.z * k +
          breath * (hepatic ? 0.18 : o.id === "bladder" ? 0.04 : 0.09) -
          push) /
        Math.cos(rad(s.tilt));
      const offset = dx * cs - dy * sn - z * tilt;
      const long = o.w * k,
        short = o.t * k;
      const cross = Math.sqrt(sq(short * cs) + sq(long * sn));
      const section = Math.sqrt(Math.max(0, 1 - sq(offset / cross)));
      const x =
        dx * sn +
        dy * cs +
        (offset * sn * cs * (long * long - short * short)) / (cross * cross);
      const rx = (long * short * section) / cross;
      const ry = o.h * k * section * (1 - 0.0023 * (s.pressure - 25));
      return {
        ...o,
        transverse: sn * sn,
        x,
        z,
        rx,
        ry,
        section,
        offset,
        d: Math.round(clamp(o.d * k, 3, 15)),
        f: Math.round(clamp(o.f / Math.pow(k, 0.8), 3, 15)),
        range: Math.hypot(x, offset) / k,
        path: o.id === c.target ? c.lesion : "none",
      };
    })
    .sort((a, b) => b.range - a.range)
    .sort((a, b) => (b.id === "liver") - (a.id === "liver"));
  const target = slices.find((o) => o.id === c.target);
  const lesionDepth = c.lesion === "stone" ? 0.56 : c.lt || 0.65;
  const lesion = Math.sqrt(Math.max(0, 1 - sq(target.offset / lesionDepth)));
  let cx = target.x,
    cz = target.z,
    width = target.rx,
    dy = target.id === "bladder" ? 0.17 * target.ry : 0.085;
  if (c.lesion === "cyst") {
    cx -= 0.52;
    cz += 0.27;
    width = 0.57 * lesion;
    dy = 0;
  } else if (c.lesion === "bmass") {
    cx += 0.35 * target.rx;
    width = 0.65 * lesion;
    dy = 0;
  } else if (c.lesion === "snod") {
    cx += 0.55;
    cz += 0.12;
    width = 1.3 * lesion;
    dy = 0;
  } else if (c.lesion === "preg") {
    width = 0.935 * target.rx;
    dy = 0.047;
  }
  const ends = [-1, 1].map((d) => {
    const ex = cx + width * d;
    const ez =
      c.lesion === "bmass" && target.rx > 0
        ? target.z + bladderFloor((ex - target.x) / target.rx, target.ry) - 0.04
        : cz + dy * d;
    return { x: X + (ex * D) / s.depth, y: Y + (ez * D) / s.depth };
  });
  const inView = ends.every((e) => {
    let u = ((e.x - X) * s.depth) / D,
      v = ((e.y - Y) * s.depth) / D + apex;
    if (s.linear)
      return (
        Math.abs(u) < linearHalf(s.depth) - 0.01 &&
        v >= apex &&
        v <= s.depth + apex
      );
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
    size:
      (Math.hypot(ends[1].x - ends[0].x, ends[1].y - ends[0].y) * s.depth) / D,
    t,
  };
}
const CYSTS = [
  [-0.6, -0.15, 0.42],
  [-0.2, 0.38, 0.34],
  [0.28, -0.32, 0.48],
  [0.62, 0.2, 0.36],
  [0.02, 0.02, 0.27],
  [-0.36, -0.5, 0.22],
  [0.45, 0.55, 0.2],
];
const tone = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  const t = i / 255;
  tone[i] = 255 * (0.8 * Math.pow(t, 0.97) + 0.2 * t * t * (3 - 2 * t));
}
const trail = new Uint8Array(W * H);
const flowMap = new Int8Array(W * H);
const rampColor = new Uint32Array(255);
for (let m = -127; m <= 127; m++) {
  const t = Math.abs(m) / 127;
  rampColor[m + 127] =
    m > 0
      ? (124 + 131 * t) | ((190 * t * t) << 8) | (15 << 16)
      : 16 | ((39 + t * 176) << 8) | ((131 + t * 124) << 16);
}
// Reconstruct the interleaved scan lines. Neighbouring beams and range gates
// broaden the point response away from the focus without blurring the HUD.
function reconstruct(s, color, g) {
  const limit = s.flowScale || 32;
  let positive = 0,
    negative = 0;
  for (let n = 0; n < ids.length; n++) {
    const k = ids[n],
      r = dist[k];
    const spread = clamp(
      0.08 + 0.041 * Math.abs(r - s.focus) + 0.012 * (10 - s.freq),
      0.04,
      0.27,
    );
    const centre = trail[k],
      l = trail[k - 2],
      h = trail[k + 2];
    const axial = (trail[k + W] + trail[k - W] - centre * 2) * 0.125;
    const v = clamp(centre + (l + h - 2 * centre) * spread + axial, 0, 255) | 0;
    const next = clamp((centre + h) * 0.5 + axial * 0.5, 0, 255) | 0;
    let left = v * 65793,
      right = next * 65793;
    if (
      color &&
      Math.abs(direction[k] - (s.box || 0)) < 0.46 &&
      r > 0.9 &&
      r < s.depth * 0.86
    ) {
      const vel = flowMap[k];
      if (vel) {
        // Fold signed model velocities at the selected Nyquist limit.
        let f = vel / limit;
        f -= 2 * Math.floor((f + 1) * 0.5);
        if (f > 0.03) positive++;
        else if (f < -0.03) negative++;
        const rgb = rampColor[127 + Math.round(127 * f)];
        left = rgb;
        right = flowMap[k + 2]
          ? rgb
          : ((rgb & 0xfefefe) >> 1) + ((right & 0xfefefe) >> 1);
      }
    }
    buffer[k] = 0xff000000 | left;
    buffer[k + 1] = 0xff000000 | right;
  }
  g.bothFlows = positive > 12 && negative > 12;
}
let persistence = false;
function renderEcho(p, s, c, gel, color, thi, g) {
  if (depthKey !== (s.linear ? -s.depth : s.depth)) persistence = false;
  sector(s.depth, s.linear);
  buffer.fill(0xff060402);
  const scale = D / s.depth,
    dr = 60 / s.dr,
    tx = 100 + p.y * 2.5 + p.x * 0.41 + c.name.charCodeAt(0) * 1.63,
    ty = p.x * 2.3 + s.angle * 0.28 + s.tilt * 0.6;
  const phase = (g.t * (c.species === "Felino" ? 2.16 : 1.54)) % 1;
  const pulse =
    0.36 +
    0.64 * Math.exp(-sq((phase - 0.17) / 0.114)) +
    0.15 * Math.exp(-sq((phase - 0.43) / 0.11));
  const cs = Math.cos(rad(s.angle)),
    sn = Math.sin(rad(s.angle));
  const scaleX = p.y * 0.075 * c.size,
    scaleY = p.x * 0.075 * c.size;
  const beat = 0.5 + 0.5 * Math.sin(g.t * 24),
    size = c.size,
    stamp = Math.imul((g.t * 997) | 0, 7919),
    keep = persistence && gel;
  if (!persistence) trail.fill(0);
  if (color) flowMap.fill(0);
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
    const shift =
      clamp(r * 0.7) * g.breath * (0.042 + clamp((245 - p.y) / 86) * 0.113);
    const tiltDepth = s.tilt * 0.01745 * z;
    const world =
      scaleX +
      x * cs -
      tiltDepth * sn +
      0.43 * (scaleY + x * sn + tiltDepth * cs);
    const u = (world + 0.57 * x * sn) * 0.93 + c.id.length * 9.81;
    const v = z - shift + 0.31 * (scaleY + x * sn + tiltDepth * cs) + 0.03 * x;
    const rough = field(3.2 * u, 4.2 * v),
      mid = field(9 * u, 21 * v),
      micro = field(u * 21, v * 48);
    const sharp = 1 / (1 + 0.24 * Math.abs(r - s.focus));
    const lat =
        (s.linear ? x * (9 + 12 * sharp) : theta * (72 + 55 * sharp)) * zoom +
        (scaleX * cs + scaleY * sn) * 12.8 +
        ty * 0.017,
      ax = (r - shift) * zoom * 31 + ty * 0.71;
    const amp = Math.sqrt(
      sq(field(lat, ax)) + sq(field(lat + 311.7, ax + 97.3)),
    );
    const grain =
      clamp((Math.log(amp + 0.14) + 0.1) * 1.55, -2.2, 2) * 0.86 +
      mid * 0.3 * (1 - sharp * 0.5);
    const w = field(1.24 * u, 2.2 * v);
    const streak = field(u * 2.1, v * 12 + w * 0.45);
    let echo = 65 + 17 * w + 13 * rough + 18 * streak + 27 * grain;
    let reflect = 0,
      shadow = 1,
      boost = 0,
      flow = 0;
    // Oblique connective tissue bundles with stronger echoes near normal incidence.
    const fiber = Math.abs(
      Math.sin((v + 0.19 * w + 0.12 * streak + 0.32 * u) * 3.8),
    );
    echo += clamp(1 - fiber * 4) * clamp(rough + 0.38) * 67;
    const fascia =
      ((r +
        0.045 * Math.sin(x * 3 + tx * 0.06) +
        0.02 * rough +
        0.044 * w +
        0.024 * streak) *
        (1 + 0.0028 * (s.pressure - 25))) /
      Math.sqrt(size);
    const near = clamp((1.15 - fascia) * 6);
    const layers = Math.abs(
      Math.sin((v + 0.08 * w + 0.2 * Math.sin(u * 1.9)) * 5.2),
    );
    echo += clamp(1 - layers * 6) * clamp(0.7 + streak) * 42;
    if (near > 0) {
      const line = Math.abs(fascia - 0.53);
      const deep = echo;
      if (r < 0.085) echo = 185 + grain * 42 - 1100 * r;
      else if (fascia < 0.5)
        echo =
          74 + grain * 27 + 22 * Math.sin(fascia * 66 + rough) + 21 * streak;
      else echo = 49 + grain * 22 + streak * 17 + 13 * Math.sin(fascia * 42);
      reflect +=
        115 * clamp(1 - line * 23) +
        83 * clamp(1 - Math.abs(fascia - 0.85) * 30);
      echo = deep + (echo - deep) * near;
    }
    const slope = s.linear ? 0 : x / (z + apex);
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
      if (o.id === "bladder" && Math.abs(dx) > a * 2.5 && dz < 0) continue;
      const q = dx / a,
        local = dz - 0.05 * q + 0.018 * rough;
      const e = q * q + sq(local / b),
        jag = 0.028 * w + 0.016 * rough;
      // Squared cosine of the angle between beam and approximate surface normal.
      const nx = (q * b) / a,
        nz = local / b;
      const incidence =
        sq(nz + nx * slope) / ((sq(nx) + sq(nz) + 0.0001) * (1 + sq(slope)));
      const specular = clamp(
        sq(incidence) * (0.96 + 0.28 * streak) + 0.05 * rough,
      );
      let sample = -1e4,
        flux = 0;
      if (o.id === "bladder") {
        const thick = o.path === "sediment";
        const edge =
          sq(q) +
          sq((dz - bladderAxis(q, b) + 0.011 * rough + 0.026 * w) / b) /
            (bladderShape(q) + 0.034 * w) +
          jag * 0.44 +
          (thick ? 0.07 * rough : 0);
        const ray = (dx - slope * dz) / a;
        if (edge < (thick ? 1.25 : 1.12)) {
          const wall = clamp(1 - Math.abs(edge - 1) * (thick ? 4.2 : 9));
          let lumen =
            9 +
            Math.abs(grain) * 3 +
            clamp(0.45 - dz) * 10 +
            4 * streak +
            16 * clamp(edge * 3.5 - 2.7) * Math.abs(grain);
          if (thick) {
            const level = dz - b * 0.36 - 0.05 * Math.sin(dx * 3 + 1);
            if (level > 0)
              lumen = 66 + 58 * clamp(level * 3) + grain * 30 + micro * 13;
            else if (micro > 0.95 && level > -0.75)
              lumen += 95 * clamp((micro - 0.95) * 1.6) * clamp(1 + level);
          }
          sample =
            (edge < 1 ? lumen : echo) +
            wall * (24 + 152 * specular + 20 * grain + 11 * streak) +
            (18 + 41 * specular) *
              clamp(1 - Math.abs(edge - 1.08 + 0.02 * streak) * 28);
          if (edge < 1) {
            const nearWall = clamp((edge - 0.32) * 1.5) * clamp(-dz * 2);
            sample +=
              nearWall *
                (thi ? 0.25 : 1) *
                (12 + 11 * grain + 9 * streak + 14 * Math.sin(55 * r + rough)) +
              (1 - o.section) * clamp((edge - 0.5) * 3) * echo;
          }
          if (o.path === "bmass" && g.lesion > 0.05 && edge < 1.04) {
            const mx = dx - 0.35 * a,
              mz = dz - bladderFloor(q, b);
            const me =
              sq(mx / (0.65 * g.lesion)) +
              sq(mz / (0.76 * g.lesion)) +
              0.2 * Math.sin(mx * 13 + 1) * Math.sin(mz * 10 + mx * 4) +
              0.13 * rough +
              0.1 * streak;
            if (me < 1) {
              sample =
                84 + grain * 27 + rough * 19 + mid * 9 + 24 * clamp(me * 3 - 2);
              flux =
                Math.abs(mx + 0.08 * Math.sin(mz * 7) + 0.03 * mid) < 0.065 &&
                me < 0.75
                  ? 1
                  : 0;
            }
          }
        }
        if (o.path === "fluid" && edge > 1.1) {
          const fx = -dx - a * 0.8,
            fz = dz - 0.25 * b + 0.3 * fx;
          if (
            (fx > -0.25 * a &&
              fx < 1.15 * a &&
              Math.abs(fz + 0.05 * w) <
                (1.15 * a - fx) * (0.4 + 0.05 * streak) + 0.03 * rough) ||
            (edge < 1.3 + 0.1 * w + 0.25 * clamp(-q) && dz > 0.3 * b && q < 0.3)
          )
            sample = 5 + Math.abs(grain) * 3;
        }
        if (dz > 0 && edge > 1.01) {
          boost +=
            (67 + 21 * streak + 19 * grain) *
            clamp((0.97 - Math.abs(ray)) * 3) *
            clamp(1.26 - dz * 0.18) *
            o.section;
          shadow *=
            1 -
            0.48 * clamp(1 - Math.abs(Math.abs(ray) - 1) * 10) * clamp(dz * 3);
        }
        if (o.path === "stone" && g.lesion > 0.08) {
          const sx = o.x + 0.19,
            sz = o.z + bladderFloor(0.19 / a, b) - 0.14,
            ax = x - sx - slope * (z - sz);
          const half = 0.31 * g.lesion;
          const cap =
            sz -
            0.185 * Math.sqrt(Math.max(0, 1 - sq(ax / half))) +
            0.033 * rough +
            0.016 * streak;
          const line = clamp((half - Math.abs(ax)) * 29);
          if (line && z > cap - 0.042) {
            const wall = clamp(1 - Math.abs(z - cap) * 13);
            sample =
              (echo * 0.15 + wall * (333 + 41 * grain)) * line +
              echo * (1 - line);
            shadow *=
              1 -
              clamp((z - cap - 0.015) * 13) *
                clamp((half + 0.045 - Math.abs(ax)) * 9) *
                (0.94 + 0.03 * w);
          }
        }
      } else if (o.id === "left" || o.id === "right") {
        const ck = o.path === "ckd";
        const rim =
          e +
          jag * (ck ? 2.6 : 1) +
          (ck ? 0.09 * Math.sin(q * 9 + 1) : 0) +
          (0.19 * Math.sin(q * 4 + 0.3) * local) / b +
          0.46 * clamp(1 - sq(q * 2.7)) * clamp(local / b);
        if (rim < 1.08) {
          sample = 79 + 13 * rough + grain * 24 + streak * 5 + (ck ? 37 : 0);
          sample +=
            clamp(1 - Math.abs(rim - 1) * 14) *
            (18 + 108 * specular + 16 * grain);
          const center = local / b - 0.09 * Math.cos(q * 4) + 0.035 * w;
          const arch = Math.atan2(center + 0.12 * w, q + 0.085 * rough);
          const column = Math.cos(
            arch * (8 - 3 * o.transverse) + 0.65 * rough + q * 1.1 + 0.9 * w,
          );
          const renalTexture =
            clamp((0.86 - Math.abs(q)) * 4) * clamp((1.04 - rim) * 6);
          const med =
            sq(q / 0.8) + sq(center / 0.66) + 0.105 * rough + 0.12 * w;
          const crest = clamp((1 - med) * 5) * (ck ? 0.38 : 1);
          sample +=
            (51 +
              grain * 19 +
              rough * 9 +
              17 * column * renalTexture -
              sample) *
            crest;
          const pole = Math.abs(
            center + 0.065 * Math.sin(q * 10) + rough * 0.087,
          );
          const sinus = clamp(
            (0.285 -
              0.62 * q * q -
              pole +
              0.09 * mid +
              0.09 * column +
              0.075 * w) *
              11,
          );
          sample += (139 + grain * 46 + streak * 30 - sample) * sinus;
          sample +=
            renalTexture *
            (1 - sinus) *
            (ck ? 0.21 : 1) *
            (23 * clamp((column - 0.55) * 3) - 17 * clamp(0.2 - column));
          const paired =
            clamp(1 - Math.abs(pole - 0.23 + 0.025 * streak) * 15) *
            clamp((0.59 - Math.abs(q + 0.07)) * 5);
          sample += paired * (ck ? 24 : 79) * (1 - o.transverse);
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
          if (ck && micro > 1.5 && med < 1.3) sample = 212;
          if (o.path === "hydro") {
            // Irregular communicating recesses of a distended pelvis.
            const uq = q + 0.04 + 0.037 * rough,
              uz = center + 0.048 * w;
            const pelvis = sq(uq / 0.49) + sq((uz - 0.06) / 0.47);
            const recess = Math.min(
              sq((uq + 0.37) / 0.27) + sq((uz + 0.17 + 0.17 * uq) / 0.22),
              sq((uq - 0.16) / 0.37) + sq((uz + 0.31 - 0.23 * uq) / 0.23),
              sq((uq - 0.39) / 0.19) + sq((uz - 0.14) / 0.2),
            );
            const rr = Math.min(pelvis, recess) + 0.044 * mid;
            const lim = 1;
            if (rr < lim || (uz > 0.24 && Math.abs(uq - 0.16 * uz) < 0.075)) {
              sample = 5 + Math.abs(grain) * 3;
              flux = 0;
            } else if (rr < lim + 0.13)
              sample +=
                (71 + 58 * specular + grain * 32 - sample) *
                clamp(1 - (rr - lim) * 8);
          } else if (o.path === "pkd") {
            for (let n = 0; n < CYSTS.length; n++) {
              const cy = CYSTS[n];
              const gap =
                Math.hypot(
                  (q - cy[0]) * a + 0.022 * w,
                  (local / b - cy[1]) * b * (1 + 0.16 * Math.sin(4 * n + 1)) +
                    0.018 * rough,
                ) -
                cy[2] *
                  Math.sqrt(
                    clamp(
                      1 -
                        sq(
                          (o.offset + 0.18 * Math.sin(n * 2.5)) /
                            (cy[2] + 0.24),
                        ),
                    ),
                  ) -
                0.026 * rough;
              if (local > cy[1] * b && Math.abs((q - cy[0]) * a) < cy[2])
                boost += 9 * clamp(gap * 5);
              if (gap < 0) {
                sample = 5 + Math.abs(grain) * 3;
                flux = 0;
                break;
              }
              if (gap < 0.07)
                sample +=
                  (95 + 52 * specular + grain * 34 - sample) *
                  clamp(1 - gap * 15);
            }
          }
        }
      } else if (o.id === "liver") {
        if (e + jag + 0.11 * q * w + 0.06 * streak < 1.03) {
          const fat = o.path === "fatty";
          sample = 77 + grain * 27 + rough * 10 + w * 9 + streak * 6;
          if (fat)
            sample +=
              (128 +
                grain * 16 +
                micro * 9 -
                64 * clamp((local + b) / (2 * b)) -
                sample) *
              clamp((1.03 - e - jag) * 7);
          const hx = dx / size,
            hz = local / size;
          const trunk = Math.abs(
            hz + 0.44 + 0.19 * Math.sin(hx * 1.8) + 0.037 * w,
          );
          const branch =
            hx > 0.17 ? Math.abs(hz + 0.57 - (hx - 0.17) * 0.53 + 0.05 * w) : 5;
          const duct =
            hx < -0.7 ? Math.abs(hz + 0.21 - (hx + 0.7) * 0.41 + 0.06 * w) : 5;
          const side =
            hx > 0.85 ? Math.abs(hz + 0.68 + (hx - 0.85) * 0.4 + 0.07 * w) : 5;
          const v1 = Math.min(trunk, branch * 1.48, duct * 1.59, side * 2);
          const radius =
            0.135 - 0.034 * Math.abs(hx) + 0.014 * rough - 0.057 * o.transverse;
          const portal =
            sq((hx - 1.32) / 0.22) + sq((hz - 0.38) / 0.15) + 0.12 * rough;
          const portal2 =
            sq((hx + 1.86) / 0.14) + sq((hz - 0.1) / 0.12) + 0.13 * rough;
          const node = Math.min(portal, portal2);
          if (node < 1.45) {
            sample = node < 0.9 ? 14 + grain * 6 : 125 + grain * 29;
            flux = node < 0.9 ? -1 : 0;
          }
          const boundary = clamp(1 - Math.abs(v1 - radius) * 27);
          const blood = clamp((radius - v1) * 29);
          sample +=
            (9 + 4 * grain - sample) * blood * (fat ? 0.75 : 1) +
            boundary * (63 + grain * 23) * (fat ? 0.2 : 1);
          if (blood > 0.32) flux = branch * 1.48 < trunk ? -1 : 1;
          if (e > 0.87 && dz > 0)
            sample +=
              (fat ? 24 : 82) * clamp(1 - Math.abs(e + 0.03 * w - 0.95) * 16);
          if (o.path === "cyst" && g.lesion > 0.05) {
            const ce =
              sq((dx + 0.52) / (0.57 * g.lesion)) +
              sq((dz - 0.27) / (0.46 * g.lesion)) +
              0.028 * rough;
            if (ce < 1.13) {
              sample = ce < 0.94 ? 4 + Math.abs(grain) * 2 : 132 + grain * 20;
              flux = 0;
            }
            if (dz > 0.27 + 0.43 * g.lesion)
              boost +=
                44 *
                clamp(
                  (0.58 * g.lesion -
                    Math.abs(dx + 0.52 - slope * (dz - 0.27))) *
                    5,
                );
          }
        }
      } else if (o.id === "spleen") {
        const lens =
          e +
          q * 0.29 +
          0.22 * Math.sin(q * 3.41 + 0.2) * q +
          local * 0.42 +
          jag +
          (0.25 * Math.sin(q * 3.4) * local) / b +
          0.05 * w;
        const ne =
          o.path === "snod" && g.lesion > 0.05
            ? sq((dx - 0.55) / (1.3 * g.lesion)) +
              sq((dz - 0.12) / (1.15 * g.lesion)) +
              0.16 * rough +
              0.1 * w
            : 9;
        if (ne < 1) {
          const cavity = field(u * 2.6 + 7, v * 3.4 + 3);
          sample =
            cavity < -0.5
              ? 13 + Math.abs(grain) * 6
              : 56 + grain * 22 + rough * 17 + 12 * cavity;
          sample += 46 * clamp(1 - Math.abs(ne - 0.95) * 11);
          flux = mid > 1.1 && cavity > 0 ? 1 : 0;
        } else if (lens < 1.08) {
          sample =
            103 +
            grain * 18 +
            micro * 8 +
            rough * 6 +
            clamp(1 - Math.abs(lens - 1) * 13) *
              (17 + 85 * specular + 12 * grain);
          const vein = Math.abs(
            local - 0.15 - 0.18 * q + 0.043 * w + 0.068 * Math.sin(q * 5),
          );
          const blood = clamp((0.108 - 0.125 * Math.abs(q) - vein) * 23);
          sample += (16 + grain * 8 - sample) * blood;
          if (blood > 0.42) flux = -1;
        }
      } else if (o.id === "gall") {
        const muc = o.path === "mucocele";
        const ge = sq(q) + sq(local / (b * (1 + 0.26 * q))) + jag * 0.5;
        if (ge < (muc ? 1.26 : 1.14)) {
          const wall = clamp(1 - Math.abs(ge - 1) * (muc ? 4.6 : 10));
          let lumen = 5 + Math.abs(grain) * 3;
          if (muc) {
            const rr = Math.sqrt(Math.max(0, ge)),
              ang = Math.atan2(local / b, q);
            const phase =
              ang * 5 +
              1.1 * Math.sin(ang * 3 + 0.4) +
              1.15 * w +
              0.65 * rough +
              0.9 * rr;
            const folds = clamp(
              (Math.cos(phase * 2) + 0.46 * mid - 0.35) * 1.55,
            );
            const core = clamp(
              (0.43 + 0.12 * w + 0.08 * rough + 0.09 * Math.sin(3 * ang) - rr) *
                7,
            );
            const material = clamp(
              core + folds * clamp((1 - rr) * 3) + 0.29 * rough,
            );
            lumen =
              23 +
              10 * grain +
              material * (83 + 31 * grain + 19 * streak) +
              clamp((rr - 0.72) * 4) * (30 + 14 * mid);
          }
          sample =
            (ge < 1 ? lumen : echo) + wall * (35 + 108 * specular + 25 * grain);
        }
        if (!muc && ge > 1.05 && dz > 0)
          boost +=
            34 *
            clamp((0.8 - Math.abs((dx - slope * dz) / a)) * 4) *
            clamp(1.3 - dz * 0.35) *
            o.section;
      } else if (o.id === "uterus") {
        if (o.path === "preg") {
          const ge = e + 0.035 * rough + 0.058 * w + 0.08 * q * nz;
          if (ge < 1.3) {
            let lumen = 5 + Math.abs(grain) * 3;
            const nx = q + 0.06,
              ny = local / b;
            const arc = 0.54 - 1.2 * sq(nx) - 0.08 * nx + 0.022 * rough;
            const head = sq((nx + 0.31) / 0.2) + sq((ny - 0.36) / 0.22);
            const torso =
              sq(nx / 0.51) + sq((ny - arc) / (0.17 - 0.09 * clamp(nx * 2)));
            const edge =
              Math.min(head, torso) + 0.15 * rough + 0.13 * w + 0.12 * streak;
            if (edge < 1) {
              lumen =
                88 +
                grain * 22 +
                rough * 13 +
                streak * 8 +
                (18 + 21 * specular) * clamp((edge - 0.6) * 3);
              if (head < 0.44) lumen *= 0.58;
              lumen += 55 * clamp(1 - Math.abs(ny - arc - 0.092) * 32);
            }
            const beatEdge =
              sq((nx + 0.055) / (0.071 + 0.025 * beat)) +
              sq((ny - 0.491) / (0.048 + 0.029 * beat));
            if (beatEdge < 1.5) {
              lumen = beatEdge < 0.88 ? 22 + 112 * beat : 161 + 40 * beat;
              flux = beat > 0.5 ? 1 : -1;
            }
            const membrane = Math.abs(
              ge - 0.49 - 0.1 * Math.sin(q * 5) - 0.012 * rough,
            );
            if (membrane < 0.03 && ny < 0.32 && edge > 1)
              lumen +=
                clamp(1 - membrane * 34) * (13 + 76 * specular + grain * 19);
            sample =
              (ge < 0.88 ? lumen : 78 + grain * 25 + rough * 16 + 9 * streak) +
              clamp(1 - Math.abs(ge - 0.93) * 12) * (12 + specular * 66) +
              clamp(1 - Math.abs(ge - 1.27) * 14) * (12 + specular * 37);
          }
          if (ge > 1.3 && dz > 0)
            boost +=
              38 *
              clamp((0.85 - Math.abs((dx - slope * dz) / a)) * 4) *
              clamp(1.3 - dz * 0.22) *
              o.section;
        } else {
          const horn =
            sq(q) +
            sq(local / (b * (1 + 0.24 * Math.sin(q * 7.5 + 0.6)))) +
            jag;
          const other =
            sq((dx + 0.3 * a) / (0.95 * b)) +
            sq((dz - 2.15 * b) / (0.9 * b)) +
            jag;
          const pe = Math.min(horn, other);
          if (pe < 1.16) {
            const swirl = field(u * 2.4 + g.t * 0.5, v * 3.1);
            sample =
              (pe < 1
                ? 25 + Math.abs(grain) * 10 + 15 * swirl + micro * 5
                : echo) +
              clamp(1 - Math.abs(pe - 1) * 8) *
                (41 + 92 * specular + 22 * grain);
          }
          if (pe > 1.16 && dz > 3.1 * b)
            boost +=
              24 *
              clamp((0.8 - Math.abs((dx - slope * dz) / a)) * 4) *
              clamp(1.2 - (dz - 3.1 * b) * 0.3) *
              o.section;
        }
      } else {
        const intus = o.path === "intus";
        const ring =
          e +
          (intus ? 0.03 : 0.09) * rough +
          (intus ? 0.012 : 0.056) * Math.sin(12 * dx + g.t);
        if (ring < 1) {
          if (intus) {
            const fatty = sq((q + 0.16) / 0.3) + sq(local / b / 0.34 - 0.2);
            const turn = Math.atan2(local / b, q);
            const layer = Math.sin(
              (Math.sqrt(Math.max(0, ring)) +
                0.035 * Math.sin(turn * 3 + 1) +
                0.03 * w) *
                18.2,
            );
            sample =
              (fatty < 1 + 0.25 * rough
                ? 158 + 14 * streak
                : 91 + 56 * clamp(layer * 1.56 - 0.2 + streak * 0.17, -1, 1)) +
              grain * 26 +
              rough * 9;
          } else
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
        }
        if (!intus && dz > 0.02) {
          const cast = clamp((0.55 - Math.abs(dx - slope * dz)) * 7);
          if (cast > 0) {
            if (ring >= 0.48)
              sample = echo + 42 * cast * Math.sin(dz * 42 + 3 * rough);
            shadow *= 1 - 0.67 * cast;
          }
        }
      }
      if (sample > -9000) {
        const blend = clamp(o.section * 2.3 - 0.34);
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
    // Depth-dependent penetration, stronger echoes near interfaces and a
    // small elevational contribution from adjacent scan planes.
    const depthLoss = clamp(1 - 0.0014 * r * freq, 0.65, 1);
    const ambient = clamp(r * 0.24) * Math.max(0, grain + 0.35) * 3;
    const hiss =
      Math.abs(noise[(k + stamp) & 1048575]) * (2 + (7 * r) / s.depth);
    let val =
      power * (shadow * loss * depthLoss * backscatter + hiss + ambient);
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
    let gray = tone[clamp(val, 1, 255) | 0];
    if (keep) gray = (gray * 0.6 + trail[k] * 0.4) | 0;
    trail[k] = gray;
    if (color && flow && power > 0.5) {
      const speed = flow > 0 ? 7 + 18 * pulse : 9 + 6 * pulse;
      flowMap[k] = Math.round(
        flow * speed * clamp(0.86 + 0.105 * rough + 0.07 * grain, 0.4, 1.18),
      );
    }
  }
  reconstruct(s, color, g);
  persistence = true;
  ctx.putImageData(pixels, 0, 0);
}
