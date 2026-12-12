"use strict";
const $ = (id) => document.getElementById(id);
const symbols = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14M12 17h.01",
  bulb: "M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9z M10 21h4",
  paw: "M6 14q6-10 12 0c5 7-1 8-6 6-5 2-11 1-6-6 M5 8a1.7 2.2 0 1 0 .1 0 M10 4a1.7 2.2 0 1 0 .1 0 M16 4a1.7 2.2 0 1 0 .1 0 M21 8a1.7 2.2 0 1 0 .1 0",
  layers: "M2 7 12 2 22 7 12 12z M2 12l10 5 10-5M2 17l10 5 10-5",
  move: "M2 12h20M12 2v20M5 9l-3 3 3 3M9 5l3-3 3 3M19 9l3 3-3 3M9 19l3 3 3-3",
  drop: "M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13zM9 15q0 2 2 3",
  expand: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  play: "M6 3 21 12 6 21z",
  pause: "M6 4h3v16H6z M15 4h3v16h-3z",
  ruler: "M2 16 16 2l6 6L8 22z M6 12l3 3M9 9l2 2M12 6l3 3",
  download: "M12 3v12M7 10l5 5 5-5M4 15v5h16v-5",
  sliders:
    "M3 6h5m4 0h9M3 18h9m4 0h5M3 12h11m4 0h3M8 4h4v4H8z M14 10h4v4h-4z M12 16h4v4h-4z",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  target:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 12h.1",
  close: "M5 5l14 14M19 5 5 19",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  check: "M21 11v1a9 9 0 1 1-5-8M8 11l4 4 9-10",
  circle: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  star: "M12 2.6l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6l-5.9 3.2 1.2-6.6-4.8-4.6 6.6-.9z",
  file: "M6 2h8l5 5v15H6z M14 2v5h5M9 13h7M9 17h7",
  wand: "M4 20 15 9M14 4v3M12.5 5.5h3M19 9v4M17 11h4M7 3v2M6 4h2",
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' +
    symbols[name] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
const body = $("bodymap"),
  bc = body.getContext("2d"),
  scan = $("scan"),
  sc = scan.getContext("2d");
const photo = new Image();
const C = () => cases[idx],
  two = (i) => String(i).padStart(2, "0");
const s = {},
  p = { x: 175, y: 220 },
  modal = $("modal");
let idx = 0,
  gel = true,
  guide = false,
  frozen = false,
  color = false,
  thi = false,
  answered = false,
  measuring = false,
  points = [],
  playing = false,
  assist = false,
  aided = false,
  step = 0,
  marks = [],
  snap = "",
  measured = "",
  shotScore = 0;
let frames = [],
  g = null,
  dirty = true,
  score = 0,
  mark = null,
  drag = false,
  handle = -1;
const stash = "vetscan-v5-plantao";
let results = {};
try {
  const saved = JSON.parse(localStorage.getItem(stash)) || {};
  for (const { id } of cases) {
    const xp = saved[id]?.xp;
    if (Number.isInteger(xp) && xp > 0 && xp <= 100)
      results[id] = { xp, stars: xp >= 85 ? 3 : xp >= 60 ? 2 : 1 };
  }
} catch {}
const ranks = [
  [0, "Estagiário"],
  [300, "Residente R1"],
  [800, "Residente R2"],
  [1300, "Ultrassonografista"],
  [1650, "Especialista"],
];
const done = () => cases.filter((c) => results[c.id]).length;
function save() {
  try {
    localStorage.setItem(stash, JSON.stringify(results));
  } catch {}
  const total = Object.values(results).reduce((a, b) => a + b.xp, 0);
  $("xp").textContent = total + " XP";
  $("rank").textContent = ranks
    .slice()
    .reverse()
    .find((r) => total >= r[0])[1];
  $("count").textContent = done() + "/" + cases.length;
}
const face = (c) => "background-image:url(patients/" + c.id + ".webp)";
function stars(n) {
  return (
    '<span class="stars" aria-label="' +
    n +
    ' de 3 estrelas">' +
    [1, 2, 3]
      .map(
        (i) =>
          '<i class="' + (i <= n ? "lit" : "") + '">' + icon("star") + "</i>",
      )
      .join("") +
    "</span>"
  );
}
let ratio = 1;
function mapXY(o) {
  const [xs, y0, ys] = C().fit;
  return {
    x: 175 + (o.x - 175) * xs * ratio,
    y: y0 + (o.y - 149) * ys,
  };
}
function rounded(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}
function labelXY(o) {
  const pos = mapXY(o);
  const [tx, ty] = {
    gall: [66, 140],
    right: [58, 195],
    liver: [195, 118],
    left: [286, 171],
    spleen: [293, 241],
    uterus: [58, 259],
    bladder: [180, 326],
    bowel: [180, 244],
  }[o.id];
  return { tx, ty: clamp(mapXY({ x: 175, y: ty }).y, 134, 448) };
}
function patient() {
  body.parentElement.classList.toggle("guided", guide);
  const c = bc;
  ratio = clamp((body.clientHeight * 2) / (3 * body.clientWidth), 1, 1.53);
  c.setTransform(2, 0, 0, 2, 0, 0);
  if (photo.complete && photo.naturalWidth) {
    c.drawImage(photo, 175 - 175 * ratio, 0, 350 * ratio, 525);
  } else {
    c.fillStyle = "#153347";
    c.fillRect(0, 0, 350, 525);
  }
  const a = mapXY(p);
  c.save();
  c.translate(a.x, a.y);
  const contactShade = c.createRadialGradient(1, 2, 4, 0, 1, 33);
  contactShade.addColorStop(
    0,
    "rgba(66,29,20," + (0.21 + s.pressure * 0.003) + ")",
  );
  contactShade.addColorStop(1, "#37180e00");
  c.fillStyle = contactShade;
  c.fillRect(-34, -34, 68, 68);
  if (gel) {
    const gelLight = c.createRadialGradient(0, 0, 4, 0, 0, 37);
    gelLight.addColorStop(0, "#92ecff37");
    gelLight.addColorStop(0.8, "#b8ffff14");
    gelLight.addColorStop(1, "#a5ebff00");
    c.fillStyle = gelLight;
    c.fillRect(-40, -40, 80, 80);
    c.strokeStyle = "#ffffff89";
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(-4, 3, 23, 15, -0.4, 1.7, 3);
    c.stroke();
  }
  c.rotate(-rad(s.angle));
  c.lineWidth = 3;
  c.strokeStyle = gel && s.pressure >= 12 ? "#75ffe4" : "#fac078";
  c.shadowBlur = 12;
  c.shadowColor = "#009e93";
  c.beginPath();
  c.moveTo(0, -24);
  c.lineTo(0, 24);
  c.stroke();
  c.restore();
  // Model the handpiece independently of the marker at the acoustic footprint.
  c.save();
  c.translate(a.x, a.y);
  const turn = 0.92 + rad(s.tilt) * 0.65 + rad(s.angle) * 0.28;
  c.rotate(turn);
  c.scale(1, 1 - 0.0012 * s.pressure);
  c.shadowColor = "#0a0d1aa0";
  c.shadowBlur = 16;
  c.shadowOffsetY = 9;
  const cable = new Path2D();
  cable.moveTo(0, -79);
  const dx = 427 - a.x,
    dy = (48 - a.y) / (1 - 0.0012 * s.pressure);
  const ex = dx * Math.cos(turn) + dy * Math.sin(turn),
    ey = -dx * Math.sin(turn) + dy * Math.cos(turn);
  cable.bezierCurveTo(-5, -162, ex - 93, ey + 75, ex, ey);

  for (const [width, ink] of [
    [10, "#515862"],
    [8, "#aeb3bc"],
    [4, "#d4d7dd"],
  ]) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke(cable);
    c.shadowColor = "#0000";
  }
  c.shadowColor = "#0007";
  rounded(c, -8, -90, 16, 32, 5, "#64717d");
  for (let y = -87; y < -68; y += 4) rounded(c, -9, y, 18, 2, 1, "#b3c0c9");
  const foot = c.createLinearGradient(-18, 0, 18, 0);
  ["#182536", "#445368", "#66788a", "#1c2637"].forEach((v, i) =>
    foot.addColorStop(i / 3, v),
  );
  rounded(c, -18, -15, 36, 18, 8, foot);
  const shell = c.createLinearGradient(-18, 0, 18, 0);
  ["#687689", "#c5ced6", "#fff", "#edf0f4", "#8694a8"].forEach((v, i) =>
    shell.addColorStop(i / 4, v),
  );
  c.beginPath();
  c.moveTo(-18, -9);
  c.bezierCurveTo(-19, -22, -9, -29, -13, -57);
  c.quadraticCurveTo(-13, -72, 0, -72);
  c.quadraticCurveTo(13, -72, 13, -57);
  c.bezierCurveTo(9, -29, 19, -22, 18, -9);
  c.closePath();
  c.fillStyle = shell;
  c.fill();
  c.shadowColor = "#0000";
  rounded(c, -18, -14, 36, 4, 1, "#677adc");
  rounded(c, -3, -26, 6, 6, 3, gel && s.pressure >= 12 ? "#22caae" : "#ffb250");
  c.font = "bold 6px monospace";
  c.fillStyle = "#49586c";
  c.textAlign = "center";
  c.fillText("MC", 0, -41);
  for (let i = 0; i < 4; i++)
    rounded(c, -8, -58 + i * 3, 16, 1, 1, "#37405b3d");
  c.restore();
  if (guide) {
    c.fillStyle = "#050e1e47";
    c.fillRect(0, 0, 350, 525);
    for (const o of organsFor(C())) {
      const pos = mapXY(o),
        { tx, ty } = labelXY(o);
      c.strokeStyle = o.id === C().target ? "#84ffdb" : "#ffffffa0";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(pos.x, pos.y);
      c.stroke();
    }
    for (const o of organsFor(C())) {
      const pos = mapXY(o),
        active = o.id === C().target;
      c.textAlign = "center";
      c.font = "bold 14px sans-serif";
      const { tx, ty } = labelXY(o);
      const width = c.measureText(o.name).width + 16;
      rounded(
        c,
        tx - width / 2,
        ty - 12,
        width,
        24,
        7,
        active ? "#85ffdf" : "#07101eed",
      );
      c.fillStyle = active ? "#0a2928" : "white";
      c.fillText(o.name, tx, ty + 4);
    }
    for (const o of organsFor(C())) {
      const pos = mapXY(o);
      c.fillStyle = "#07101e";
      c.beginPath();
      c.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = o.id === C().target ? "#85ffdf" : "white";
      c.beginPath();
      c.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
      c.fill();
    }
  }
}
photo.onload = patient;
new ResizeObserver(patient).observe(body);
function monitor() {
  const c = sc;
  c.drawImage(frameCanvas, 0, 0);
  c.font = "16px monospace";
  c.textAlign = "left";
  c.fillStyle = "#d2d8e4";
  c.fillText(
    C().name.toUpperCase() + " / " + (C().species === "Felino" ? "FEL" : "CAN"),
    20,
    31,
  );
  c.fillStyle = "#99a9be";
  c.fillText(s.linear ? "ABD  LIN" : "ABD  MC", 20, 55);
  c.fillText(
    (color ? "CF" : thi ? "THI" : "B") + "  " + s.freq + ".0 MHz",
    20,
    79,
  );
  c.fillText("GN " + s.gain, 20, 103);
  c.fillText("DR " + s.dr + " dB", 20, 127);
  c.fillStyle = "#c6d2e2";
  c.textAlign = "right";
  c.fillText(
    s.angle <= 20 ? "LONG" : s.angle >= 70 ? "TRANS" : "OBL",
    W - 22,
    31,
  );
  c.fillText(s.depth.toFixed(1).replace(".", ",") + " cm", W - 22, 55);
  c.fillStyle = "#a0afc2";
  c.font = "14px monospace";
  const ramp = c.createLinearGradient(0, 159, 0, 290);
  ramp.addColorStop(0, "white");
  ramp.addColorStop(1, "#0b0b0b");
  c.fillStyle = ramp;
  c.fillRect(21, 159, 9, 131);
  const scale = D / s.depth;
  for (let n = 0; n <= s.depth * 2; n++) {
    const y = Y + n * 0.5 * scale;
    c.fillStyle = "#a7b4c5";
    if (n === 0) continue;
    c.fillRect(W - 50, y, n % 2 ? 6 : 12, 1.4);
    if (n % 2 === 0) c.fillText(n / 2, W - 16, y + 5);
  }
  const fy = Y + s.focus * scale;
  if (fy <= Y + D) {
    c.fillStyle = "#a4b9ff";
    c.beginPath();
    c.moveTo(W - 64, fy);
    c.lineTo(W - 53, fy - 6);
    c.lineTo(W - 53, fy + 6);
    c.fill();
  }
  c.fillStyle = "#8df0d4";
  c.beginPath();
  if (s.linear) c.arc(X - linearHalf(s.depth) * scale - 8, Y - 8, 5, 0, 7);
  else c.arc(X - apex * scale * 0.69 - 9, Y - apex * scale * 0.26 - 7, 5, 0, 7);
  c.fill();
  if (color) {
    const cy = Y - apex * scale;
    const axis = Math.PI / 2 - s.box;
    c.strokeStyle = "#dee5ff94";
    c.lineWidth = 1.3;
    c.beginPath();
    if (s.linear) {
      const px = (linearHalf(s.depth) * scale) / beam;
      c.rect(
        X + (s.box - 0.46) * px,
        Y + 0.9 * scale,
        0.92 * px,
        (s.depth * 0.86 - 0.9) * scale,
      );
    } else {
      c.arc(X, cy, (apex + 0.9) * scale, axis - 0.46, axis + 0.46);
      c.arc(
        X,
        cy,
        (apex + s.depth * 0.86) * scale,
        axis + 0.46,
        axis - 0.46,
        true,
      );
    }
    c.closePath();
    c.stroke();
    const gradient = c.createLinearGradient(0, 310, 0, 413);
    ["#fff94b", "#e93818", "#230713", "#123cad", "#36e4ff"].forEach((v, i) =>
      gradient.addColorStop(i / 4, v),
    );
    c.fillStyle = gradient;
    c.fillRect(20, 310, 12, 103);
    c.textAlign = "left";
    c.fillStyle = "#efeee8";
    c.font = "14px monospace";
    c.fillText("+" + s.flowScale, 38, 321);
    c.fillText("−" + s.flowScale, 38, 413);
    c.fillText("cm/s", 19, 435);
  }
  c.fillStyle = "#99a9be";
  c.textAlign = "left";
  c.fillText(
    "SIM  /  " + (frozen ? "CINE " + (1 + Number($("cine").value)) : "VETSCAN"),
    20,
    H - 20,
  );
  c.textAlign = "right";
  c.fillText("F " + s.focus + " cm   " + s.angle + "°", W - 20, H - 20);
  // The same phase used to render the slice drives the respiration strip.
  c.save();
  c.translate(311, H - 25);
  c.textAlign = "left";
  c.fillStyle = "#849ca3";
  c.font = "13px monospace";
  c.fillText("RESP", 0, 4);
  c.strokeStyle = "#68d6b7";
  c.lineWidth = 1.7;
  c.beginPath();
  for (let i = 0; i <= 138; i++) {
    const y = -9 * respiratory(C(), g.t - (138 - i) / 24);
    if (i === 0) c.moveTo(44, y);
    else c.lineTo(44 + i, y);
  }
  c.stroke();
  c.fillStyle = "#7df4d4";
  c.beginPath();
  c.arc(182, -9 * g.breath, 3, 0, 7);
  c.fill();
  c.restore();
  if (frozen && frames.length) {
    const ago = Math.max(0, frames.at(-1).g.t - g.t);
    c.fillStyle = "#ffdb85";
    c.textAlign = "right";
    c.fillText(
      (ago > 0.004 ? "−" : "") + ago.toFixed(2).replace(".", ",") + " s",
      W - 78,
      84,
    );
  }
  if (assist && measuring && C().measure && eligible()) {
    for (const e of g.ends) {
      c.beginPath();
      c.arc(e.x, e.y, 15, 0, 7);
      c.strokeStyle = "#74ffe2";
      c.lineWidth = 2;
      c.setLineDash([4, 4]);
      c.stroke();
      c.setLineDash([]);
    }
  }
  if (measuring && handle >= 0 && points[handle]) {
    const q = points[handle],
      lx = q.x > X ? 135 : W - 135,
      ly = 132;
    c.save();
    c.beginPath();
    c.arc(lx, ly, 86, 0, Math.PI * 2);
    c.clip();
    c.drawImage(
      frameCanvas,
      q.x - 39,
      q.y - 39,
      78,
      78,
      lx - 86,
      ly - 86,
      172,
      172,
    );
    c.strokeStyle = "#ffe886";
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.moveTo(lx - 21, ly);
    c.lineTo(lx + 21, ly);
    c.moveTo(lx, ly - 21);
    c.lineTo(lx, ly + 21);
    c.stroke();
    c.restore();
  }
  c.textAlign = "left";
  c.fillStyle = c.strokeStyle = "#ffe886";
  c.lineWidth = 2;
  if (points.length === 2) {
    const [a, b] = points;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.setLineDash([5, 4]);
    c.stroke();
    c.setLineDash([]);
    c.fillText("D1  " + distance() + " cm", 20, H - 50);
  }
  points.forEach((q, i) => {
    c.beginPath();
    c.moveTo(q.x - 12, q.y);
    c.lineTo(q.x + 12, q.y);
    c.moveTo(q.x, q.y - 12);
    c.lineTo(q.x, q.y + 12);
    c.stroke();
    c.fillText(i + 1, q.x + 12, q.y - 8);
  });
}
const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const distance = () =>
  ((length(...points) * s.depth) / D).toFixed(2).replace(".", ",");
const planeOK = () => (C().trans ? s.angle >= 70 : s.angle <= 20);
const flowOK = () => !C().doppler || (color && g.bothFlows);
const focal = { stone: 0.6, cyst: 0.84, bmass: 0.8, snod: 0.8 };
function quality() {
  const a = g.target;
  if (!gel || s.pressure < 12 || s.pressure > 65) return 0;
  const loss =
    a.range * 21 +
    Math.abs(s.gain - 52) * 0.72 +
    Math.abs(s.freq - a.f) * 1.8 +
    Math.abs(s.focus - a.z) * 4 +
    Math.abs(s.depth - a.d) * 2 +
    Math.abs(s.tilt) * 0.25 +
    Math.max(0, s.pressure - 48) * 1.3 +
    Math.max(0, 17 - s.pressure) * 2 +
    (Math.abs(s.near) + Math.abs(s.far)) * 0.36 +
    Math.abs(s.dr - 60) * 0.22;
  return Math.round(clamp(100 - loss, 0, 100));
}
function requiredDepth() {
  const o = g.target;
  return o.z + o.ry * (C().lesion === "pyo" ? 3.2 : 1) + 0.12;
}
function visible() {
  const o = g.target;
  return (
    o.section > 0.72 &&
    s.depth > requiredDepth() &&
    (!C().measure || g.inView) &&
    (!s.linear || Math.abs(o.x) < linearHalf(s.depth) * 0.8) &&
    g.lesion >= (focal[C().lesion] || 0)
  );
}
function eligible() {
  return score >= 70 && visible() && planeOK() && flowOK();
}
function valid() {
  if (points.length !== 2 || !eligible()) return false;
  const [a, b] = points,
    [l, r] = g.ends;
  const w = length(l, r),
    eps = clamp(0.13 * w, 13, 32);
  return (
    Math.abs(length(a, b) - w) < w * 0.23 &&
    Math.min(
      Math.max(length(a, l), length(b, r)),
      Math.max(length(b, l), length(a, r)),
    ) <= eps
  );
}
function setOn(id, on) {
  $(id).classList.toggle("on", on);
  $(id).setAttribute("aria-pressed", String(on));
}
function paintRange(el) {
  el.style.setProperty(
    "--val",
    (100 * (el.value - el.min)) / Math.max(1, el.max - el.min) + "%",
  );
}
function syncControls() {
  for (const [id, , , , , unit] of cfg) {
    const input = $("i" + id);
    if (!input) continue;
    input.disabled = frozen;
    input.value = s[id];
    paintRange(input);
    $("o" + id).textContent = s[id] + unit;
  }
  for (const [id, on] of Object.entries({
    gel,
    guide,
    measure: measuring,
    bmode: !color,
    doppler: color,
    harmonic: thi,
    long: s.angle <= 20,
    trans: s.angle >= 70,
  }))
    setOn(id, on);
  for (const id of [
    "gel",
    "reset",
    "long",
    "trans",
    "bmode",
    "doppler",
    "harmonic",
    "auto",
    "extra",
  ])
    $(id).disabled = frozen;
  $("gel").setAttribute("aria-label", gel ? "Retirar gel" : "Aplicar gel");
  $("gel").innerHTML = icon("drop") + (gel ? "Gel aplicado" : "Aplicar gel");
  $("freeze").innerHTML =
    icon(frozen ? "play" : "pause") + (frozen ? "Retomar" : "Congelar");
  $("freeze").disabled = answered || !gel;
  $("measure").disabled = !frozen || answered;
  $("live").classList.toggle("pause", frozen);
  $("live").textContent = frozen ? "Pausa" : "Ao vivo";
  $("position").textContent = frozen
    ? "Sonda fixa"
    : guide
      ? "Toque no alvo"
      : "Arraste a sonda";
  $("contact").textContent = !gel
    ? "Sem gel"
    : s.pressure > 65
      ? "Pressão alta"
      : s.pressure < 12
        ? "Pouco contato"
        : "Bom contato";
  scan.classList.toggle("aim", measuring);
  document.querySelector(".cine").hidden = !frozen;
  $("cine").disabled = frames.length < 2 || answered;
  $("play").disabled = $("cine").disabled;
  for (const id of ["forward", "back", "speed"])
    $(id).disabled = $("cine").disabled;
  $("flowtools").hidden = !color || frozen;
  $("scale").value = s.flowScale;
  paintRange($("scale"));
  $("scaleval").textContent = "±" + s.flowScale + " cm/s";
  $("ifocus").max = Math.min(s.depth, 10);
  paintRange($("ifocus"));
  scan.classList.toggle("positioning", color && !frozen);
  $("guide").disabled = answered;
  $("hintbtn").disabled = answered;
  $("live").textContent = !gel ? "Sem gel" : frozen ? "Pausa" : "Ao vivo";
  $("live").classList.toggle("pause", !gel || frozen);
  $("quality").classList.toggle("weak", score < 70);
}
function measureTask() {
  return (
    {
      cyst: "as bordas laterais do cisto",
      bmass: "as extremidades da base da massa",
      snod: "as bordas laterais da massa",
      preg: "as paredes internas da vesícula",
    }[C().lesion] || "as extremidades do maior eixo do órgão"
  );
}
function feedback() {
  score = quality();
  const c = C(),
    ok = eligible(),
    registered = frozen && ok,
    ready = registered && (!c.measure || valid()) && !playing;
  const tests = [
    [gel && s.pressure >= 12 && s.pressure <= 65, "Contato"],
    [score >= 70 && visible(), "Janela ≥ 70%"],
    [planeOK(), "Plano"],
    ...(c.doppler ? [[flowOK(), "Doppler"]] : []),
    [registered, "Registro"],
    ...(c.measure ? [[valid(), "Medida"]] : []),
  ];
  $("checks").innerHTML = tests
    .map(
      ([on, t]) =>
        '<span class="' +
        (on ? "done" : "") +
        '">' +
        icon(on ? "check" : "circle") +
        t +
        "</span>",
    )
    .join("");
  $("qualitybar").style.width = score + "%";
  $("qualitybar").style.background = score >= 70 ? "var(--green)" : "#edbe70";
  $("quality").classList.toggle("weak", score < 70);
  $("quality").textContent = score + "%";
  $("measurement").textContent =
    points.length === 2
      ? "D1 · " + distance() + " cm"
      : measuring
        ? points.length
          ? "Marque o 2º ponto"
          : "Marque o 1º ponto"
        : frozen
          ? "Cine · " + frames.length + " quadros"
          : "Foco · " + s.focus + " cm";
  $("quiz").hidden = !ready && !answered;
  $("jump").hidden = !ready || answered;
  let msg = "";
  if (answered)
    msg =
      step > 1
        ? "Exame concluído. Confira o laudo e a pontuação abaixo."
        : "Imagem registrada. Responda às perguntas abaixo.";
  else if (playing)
    msg = "Pause a sequência para medir ou interpretar a imagem.";
  else if (!gel)
    msg = "Aplique o gel no painel do paciente para recuperar o contato.";
  else if (!ok && frozen) msg = "Toque em Retomar para ajustar a imagem. ";
  if (!answered && !playing && gel) {
    if (s.pressure < 12 || s.pressure > 65)
      msg += "Ajuste a pressão para perto de 25%.";
    else if (!planeOK())
      msg +=
        "Selecione o plano " + (c.trans ? "transversal." : "longitudinal.");
    else if (g.target.range > 1.15 || g.target.section < 0.72)
      msg +=
        "Procure a região indicada em Anatomia e mova a sonda até o ponto verde.";
    else if (s.depth <= requiredDepth())
      msg += "Aumente a profundidade para enquadrar toda a estrutura.";
    else if (
      s.linear &&
      c.measure &&
      !g.inView &&
      g.size > 2 * linearHalf(s.depth) - 0.02
    )
      msg +=
        "O corte ultrapassa o campo linear. Selecione a sonda microconvexa em Ajustes avançados.";
    else if (!visible())
      msg +=
        "Centralize a estrutura no feixe. Use Anatomia para conferir a posição e reduza a inclinação.";
    else if (score < 70)
      msg +=
        "Refine a posição e os ajustes até chegar a 70%. Consulte a dica para ver os valores sugeridos.";
    else if (!flowOK())
      msg += color
        ? "Centralize a caixa Doppler no rim e ajuste a escala até ver as duas cores."
        : "Ative Doppler para visualizar o fluxo simulado.";
    else if (!frozen)
      msg +=
        "Boa janela. Congele a imagem para " +
        (c.measure ? "medir a estrutura." : "interpretar o achado.");
    else if (!c.measure) msg += "Registro aceito. Responda à pergunta abaixo.";
    else if (valid())
      msg +=
        "Medida aceita: " +
        distance() +
        " cm. " +
        c.measure +
        " Responda à pergunta abaixo.";
    else if (!measuring)
      msg += "Toque em Medir e marque " + measureTask() + ".";
    else if (!points.length)
      msg += "Marque " + measureTask() + ". A dica mostra onde medir.";
    else if (points.length === 1) msg += "Agora marque a borda oposta.";
    else
      msg +=
        "Confira os limites da estrutura. Arraste as cruzes ou toque em outro ponto para recomeçar.";
  }
  $("feedback").textContent = msg;
  $("prompt").hidden = !frozen || ready || answered;
  $("prompt").textContent = msg;
}
// Bounded rolling buffer. Each frame owns its pose, settings, mode and scale.
// Reuse memory on long exams. Retain up to 48 frames or 24 MiB per patient.
const maxBytes = 24 * 1024 * 1024;
let bytes = 0,
  rate = 1,
  liveView = null;
function state() {
  return { p: { ...p }, s: { ...s }, color, thi };
}
function restore(view) {
  Object.assign(s, view.s);
  Object.assign(p, view.p);
  color = view.color;
  thi = view.thi;
}
function purge() {
  frames.length = 0;
  bytes = 0;
  liveView = null;
}
function capture() {
  const count = buffer.length * (color ? 4 : 1);
  let data;
  while (
    frames.length &&
    (frames.length >= 48 || bytes + count > maxBytes || g.t - frames[0].g.t > 5)
  ) {
    const old = frames.shift().data;
    bytes -= old.byteLength;
    if (old.byteLength === count) data = old;
  }
  if (color) {
    data ??= new Uint32Array(buffer.length);
    data.set(buffer);
  } else {
    data ??= new Uint8Array(buffer.length);
    for (let k = 0; k < buffer.length; k++) data[k] = buffer[k] & 255;
  }
  frames.push({ data, g, ...state() });
  bytes += count;
}
function acquire(time) {
  g = geometry(p, s, C(), time);
  if (dirty) persistence = false;
  renderEcho(p, s, C(), gel, color, thi, g);
  if (gel) capture();
  if (dirty) {
    patient();
    syncControls();
    feedback();
    dirty = false;
  } else if (score !== quality() || mark !== eligible()) feedback();
  mark = eligible();
  monitor();
}
function alter() {
  if (frozen) return;
  persistence = false;
  dirty = true;
  if (!gel) purge();
}
let last = -Infinity;
function loop(ms) {
  if (!document.hidden) {
    if (!frozen && (dirty || (!modal.open && gel && ms - last >= 64))) {
      last = ms;
      acquire(ms / 1000);
    } else if (playing && !modal.open) {
      const i = +$("cine").value,
        j = (i + 1) % frames.length;
      const dt =
        j === 0 ? 145 : clamp((frames[j].g.t - frames[i].g.t) * 1000, 32, 220);
      if (ms - last >= dt / rate) {
        last = ms;
        review(j);
      }
    }
  }
  requestAnimationFrame(loop);
}
function stop() {
  playing = false;
  $("play").innerHTML = icon("play");
}
function review(i) {
  const f = frames[i];
  if (!f) return;
  g = f.g;
  restore(f);
  if (color) buffer.set(f.data);
  else
    for (let k = 0; k < buffer.length; k++)
      buffer[k] = 0xff000000 | (f.data[k] * 65793);
  ctx.putImageData(pixels, 0, 0);
  $("cine").value = i;
  paintRange($("cine"));
  $("cineval").textContent = i + 1 + " / " + frames.length;
  points = [];
  handle = -1;
  syncControls();
  patient();
  feedback();
  monitor();
}
function freeze() {
  if (answered || !gel) return;
  if (dirty) acquire(performance.now() / 1000);
  stop();
  measuring = false;
  points = [];
  handle = -1;
  drag = false;
  frozen = !frozen;
  if (frozen) {
    liveView = state();
    $("cine").max = frames.length - 1;
    review(frames.length - 1);
  } else {
    restore(liveView);
    liveView = null;
    assist = guide;
    alter();
    acquire(performance.now() / 1000);
  }
}
function seek(delta) {
  if (!frozen || answered || !frames.length) return;
  stop();
  review(clamp(+$("cine").value + delta, 0, frames.length - 1));
}
$("back").onclick = () => seek(-1);
$("forward").onclick = () => seek(1);
$("speed").onclick = () => {
  rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
  $("speed").textContent = String(rate).replace(".", ",") + "×";
};
$("scale").oninput = (e) => {
  s.flowScale = +e.target.value;
  alter();
  syncControls();
};
$("boxreset").onclick = () => {
  s.box = 0;
  alter();
};
function makeRange(parent, config) {
  const [id, label, min, max, val, unit] = config;
  const row = document.createElement("div");
  row.className = "control";
  row.innerHTML =
    '<label for="i' +
    id +
    '">' +
    label +
    '<output id="o' +
    id +
    '"></output></label><input type="range" id="i' +
    id +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="1" value="' +
    val +
    '">';
  parent.append(row);
  $("i" + id).oninput = (e) => {
    if (frozen) return;
    s[id] = +e.target.value;
    if (id === "depth" || id === "focus") s.focus = Math.min(s.focus, s.depth);
    syncControls();
    alter();
  };
}
const additional = ["dr", "near", "far", "angle"];
cfg
  .filter((a) => !additional.includes(a[0]))
  .forEach((a) => makeRange($("controls"), a));
function reset() {
  for (const [id, , , , value] of cfg) s[id] = value;
  Object.assign(s, preset(C()), { box: 0, flowScale: 32, linear: false });
  color = thi = false;
  alter();
}
function show(title, html, wide) {
  modal.classList.remove("patient-chart", "atlas-dialog");
  $("title").textContent = title;
  $("content").innerHTML = html;
  modal.classList.toggle("wide", !!wide);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function chart(intro) {
  const c = C();
  const rows = [
    ["Queixa", c.complaint],
    ["Anamnese", c.history],
    ["Exame físico", c.exam],
    ["Exames", c.labs],
  ];
  show(
    "Ficha clínica",
    `<div class="chart-layout">
   <div class="chart-image" style="${face(c)}"></div>
   <div class="chart-copy"><strong>CASO ${two(idx + 1)} / ${cases.length} · ${levels[Math.floor(idx / 6)][0].toUpperCase()}</strong>
   <div class="inline"><h1>${c.name}</h1><small>${c.species}</small></div>
   <p>${c.info}</p><dl class="chart">${rows.map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>").join("")}</dl>
   <div class="request"><strong>EXAME SOLICITADO</strong>${c.goal}</div>
   </div></div>
   <div class="chart-buttons"><button id="instructions">${icon("help")}Como jogar</button>
   <button id="chartAtlas">${icon("layers")}Exames reais</button><button id="begin" class="primary">${intro ? "Iniciar exame" : "Voltar ao exame"} →</button></div>`,
    true,
  );
  modal.classList.add("patient-chart");
  $("chartAtlas").onclick = () => openAtlas("chart");
  $("begin").onclick = () => modal.close();
  $("instructions").onclick = () => {
    show(
      "Como jogar",
      guideText +
        '<button id="toChart" class="primary">Voltar à ficha</button>',
      true,
    );
    $("toChart").onclick = () => chart(intro);
  };
}
function ask() {
  const c = C(),
    second = step === 1;
  $("ask").hidden = false;
  $("report").hidden = true;
  $("report").replaceChildren();
  $("qstep").textContent = second
    ? "PERGUNTA 2 DE 2 · CONDUTA"
    : "PERGUNTA 1 DE 2 · ACHADO";
  $("question").textContent = second ? c.q2 : c.q;
  $("answers").replaceChildren();
  $("result").textContent = "";
  $("next").hidden = true;
  (second ? c.opts2 : c.opts).forEach((opt, i) => {
    const b = document.createElement("button");
    b.textContent = String.fromCharCode(65 + i) + ".  " + opt;
    b.onclick = () => answer(i);
    $("answers").append(b);
  });
}
function answer(i) {
  const c = C(),
    second = step === 1,
    key = second ? c.a2 : c.a;
  if (step > 1 || marks[step] !== undefined || !frozen || playing) return;
  if (!second) {
    if (!eligible() || (c.measure && !valid())) return;
    answered = true;
    measuring = assist = false;
    shotScore = score;
    measured = c.measure ? distance() : "";
    monitor();
    snap = scan.toDataURL("image/jpeg", 0.86);
  }
  marks[step] = i === key;
  Array.from($("answers").children).forEach((b, j) => {
    b.disabled = true;
    b.className = j === key ? "correct" : j === i ? "wrong" : "";
  });
  $("result").textContent =
    (marks[step] ? "Resposta correta. " : "Resposta incorreta. ") +
    (second ? c.why2 : c.why);
  $("next").hidden = false;
  $("next").textContent = second
    ? "Ver laudo e pontuação"
    : "Próxima pergunta →";
  feedback();
  syncControls();
  $("next").scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function finish() {
  const c = C();
  const parts = [
    ["Imagem", Math.round(10 + 20 * clamp((shotScore - 70) / 25)), 30],
    ["Achado", marks[0] ? 35 : 10, 35],
    ["Conduta", marks[1] ? 25 : 5, 25],
    ["Autonomia", aided ? 0 : 10, 10],
  ];
  const xp = parts.reduce((a, b) => a + b[1], 0),
    n = xp >= 85 ? 3 : xp >= 60 ? 2 : 1,
    old = results[c.id];
  if (!old || xp > old.xp) results[c.id] = { xp, stars: n };
  save();
  $("ask").hidden = true;
  $("report").hidden = false;
  $("report").innerHTML =
    '<img alt="Quadro registrado" src="' +
    snap +
    '"><div><strong>LAUDO SIMULADO · ' +
    g.target.name.toUpperCase() +
    "</strong><h3>" +
    c.name +
    " " +
    stars(n) +
    "<b>" +
    xp +
    " XP</b></h3><p><b>Achados.</b> " +
    c.report +
    "</p>" +
    (c.measure
      ? "<p><b>Medida.</b> D1 = " + measured + " cm. " + c.measure + "</p>"
      : "") +
    "<p><b>Impressão.</b> " +
    c.dx +
    '</p><div class="score">' +
    parts
      .map(
        ([k, v, max]) =>
          '<span class="' +
          (v === max ? "done" : "") +
          '">' +
          k +
          " <b>" +
          v +
          "</b>/" +
          max +
          "</span>",
      )
      .join("") +
    "</div>" +
    (old && old.xp >= xp
      ? "<p>Seu melhor resultado neste caso continua sendo " +
        old.xp +
        " XP.</p>"
      : "") +
    "</div>";
  $("report").lastElementChild.insertAdjacentHTML(
    "beforeend",
    '<button id="reportAtlas">Comparar com exame real</button>',
  );
  $("reportAtlas").onclick = () => openAtlas("report");
  $("next").textContent =
    done() === cases.length ? "Ver resumo do plantão" : "Próximo paciente →";
  feedback();
  $("report").scrollIntoView({ block: "start", behavior: "smooth" });
}
function openCase(n, quiet) {
  stop();
  idx = n;
  purge();
  rate = 1;
  $("speed").textContent = "1×";
  answered = guide = measuring = assist = frozen = drag = aided = false;
  points = [];
  marks = [];
  step = 0;
  gel = true;
  handle = -1;
  const c = C();
  const starts = {
    left: [203, 219],
    right: [145, 202],
    bladder: [173, 263],
    uterus: [165, 240],
    liver: [155, 170],
    gall: [164, 166],
    spleen: [209, 232],
  };
  [p.x, p.y] = c.start || starts[c.target] || [175, 220];
  photo.src = "patients/" + c.id + ".webp";
  $("portrait").style.cssText = face(c);
  $("name").textContent = c.name;
  $("species").textContent = c.species;
  $("info").textContent = c.info;
  $("caseid").textContent =
    "CASO " +
    two(idx + 1) +
    " / " +
    two(cases.length) +
    " · " +
    levels[Math.floor(idx / 6)][0].toUpperCase();
  $("goal").textContent = c.goal;
  ask();
  $("monitor").classList.remove("full");
  reset();
  acquire(performance.now() / 1000);
  save();
  window.scrollTo(0, 0);
  if (quiet) modal.close();
  else chart(true);
}
$("next").onclick = () => {
  if (step < 2 && marks[step] === undefined) return;
  if (step === 0) {
    step = 1;
    ask();
    $("ask").scrollIntoView({ block: "nearest", behavior: "smooth" });
  } else if (step === 1) {
    step = 2;
    finish();
  } else if (done() < cases.length) {
    let n = (idx + 1) % cases.length;
    while (results[cases[n].id]) n = (n + 1) % cases.length;
    openCase(n);
  } else {
    const all = Object.values(results);
    show(
      "Plantão concluído",
      "<h3>" +
        $("rank").textContent +
        " · " +
        $("xp").textContent +
        "</h3><p>" +
        all.filter((r) => r.stars === 3).length +
        " de " +
        cases.length +
        ' casos com três estrelas. O placar considera seu melhor resultado em cada caso.</p><button id="again" class="primary">Revisar casos</button><p>Um novo plantão zera o placar atual.</p><button id="restart">Zerar e iniciar novo plantão</button>',
    );
    $("again").onclick = caseList;
    $("restart").onclick = () => {
      results = {};
      openCase(0);
    };
  }
};
function caseList() {
  show(
    "Casos do plantão",
    "<p>Escolha um paciente para iniciar ou repetir o exame. As pontuações ficam salvas neste navegador.</p>",
    true,
  );
  levels.forEach(([title, about], n) => {
    const h = document.createElement("div");
    h.className = "level";
    h.innerHTML =
      "<strong>NÍVEL " +
      (n + 1) +
      " · " +
      title.toUpperCase() +
      "</strong>" +
      about;
    $("content").append(h);
    cases.slice(n * 6, n * 6 + 6).forEach((c, j) => {
      const i = n * 6 + j,
        r = results[c.id],
        b = document.createElement("button");
      b.className = "case";
      b.innerHTML =
        '<div class="avatar" style="' +
        face(c) +
        '"></div><div><b>' +
        two(i + 1) +
        " · " +
        c.name +
        "</b><em>" +
        c.complaint +
        "</em></div><span>" +
        (r
          ? stars(r.stars) + r.xp + " XP"
          : idx === i
            ? "Em exame"
            : "Iniciar") +
        "</span>";
      b.onclick = () => openCase(i);
      $("content").append(b);
    });
  });
}
$("cases").onclick = caseList;
const guideText =
  "<p>1. Leia a ficha clínica. O aparelho carrega um preset abdominal de acordo com o porte do paciente.</p><p>2. Arraste a sonda sobre o abdômen ou use as setas. Em Anatomia, o ponto verde indica o alvo.</p><p>3. Ajuste plano, profundidade, frequência e foco até atingir pelo menos 70% de janela acústica. O índice é uma regra do jogo.</p><p>4. Congele a imagem. Use Cine para rever sua varredura em até quatro vezes mais devagar e Medir para marcar as duas bordas da estrutura.</p><p>5. Responda às perguntas de achado e de conduta. O laudo mostra a pontuação: até 100 XP e três estrelas por caso. Examinar sem o guia de anatomia vale 10 XP.</p><p>6. Em Ajustes avançados, experimente as sondas linear e microconvexa. No Atlas, compare o seu quadro com uma imagem publicada de outro paciente. Marque a região pedida para treinar a identificação de estruturas.</p>";
$("jump").onclick = () => {
  $("monitor").classList.remove("full");
  $("quiz").scrollIntoView({ behavior: "smooth", block: "center" });
};
$("help").onclick = () =>
  show(
    "Como jogar",
    guideText +
      "<p>Espaço congela ou retoma. Esc fecha a tela ampliada. O botão de download salva o quadro atual em PNG.</p><p>No Doppler, toque na imagem ao vivo para deslocar a caixa e mude a escala para explorar a mudança de cores. No Cine, use as setas para rever a posição e a imagem de cada quadro.</p>",
  );
$("chartbtn").onclick = () => chart(false);
$("prevcase").onclick = () => openCase((idx + cases.length - 1) % cases.length);
$("nextcase").onclick = () => openCase((idx + 1) % cases.length);
$("auto").onclick = () => {
  if (frozen) return;
  s.gain = 52;
  s.near = s.far = 0;
  s.dr = 60;
  alter();
};
$("hintbtn").onclick = () => {
  const o = g.target;
  show(
    "Dica · " + o.name,
    "<p>" +
      C().goal +
      "</p><p>Use Anatomia e toque no ponto verde. Experimente " +
      o.d +
      " cm de profundidade, " +
      o.f +
      " MHz, foco em " +
      Math.round(o.z) +
      " cm, inclinação neutra e pressão em 25%.</p>" +
      (C().measure
        ? "<p>Meça de uma borda à outra " +
          ({
            cyst: "da pequena área escura no fígado.",
            bmass: "da base da massa, junto à parede da bexiga.",
            snod: "da massa esplênica, no maior eixo horizontal.",
            preg: "da vesícula, entre as paredes internas.",
          }[C().lesion] || "do órgão, ao longo do maior eixo.") +
          "</p>"
        : "") +
      '<p>O guia visual desconta os 10 XP de autonomia.</p><button class="primary" id="assist">Mostrar guia visual</button>',
  );
  $("assist").onclick = () => {
    guide = assist = aided = true;
    if (frozen && eligible() && C().measure && !answered) {
      stop();
      measuring = true;
    }
    modal.close();
    patient();
    monitor();
    syncControls();
    feedback();
  };
};
$("close").onclick = () => modal.close();
modal.addEventListener("close", () => {
  if (!modal.open) $("content").replaceChildren();
});
$("extra").onclick = () => {
  show(
    "Ajustes avançados",
    `<p>Transdutor</p><div class="switch"><button id="convexProbe">Microconvexo</button><button id="linearProbe">Linear</button></div><p>O linear usa feixes paralelos e um campo de até 6 cm de largura. O microconvexo abre o campo em profundidade.</p>`,
  );
  function setProbe(linear) {
    setOn("linearProbe", linear);
    setOn("convexProbe", !linear);
    if (s.linear === linear) return;
    s.linear = linear;
    s.box = 0;
    alter();
  }
  setProbe(s.linear);
  $("linearProbe").onclick = () => setProbe(true);
  $("convexProbe").onclick = () => setProbe(false);
  cfg
    .filter((a) => additional.includes(a[0]))
    .forEach((a) => makeRange($("content"), a));
  syncControls();
};
$("guide").onclick = () => {
  guide = !guide;
  assist = guide;
  aided ||= guide;
  patient();
  monitor();
  syncControls();
};
$("gel").onclick = () => {
  gel = !gel;
  alter();
};
$("reset").onclick = reset;
$("bmode").onclick = () => {
  color = false;
  alter();
};
$("doppler").onclick = () => {
  color = true;
  thi = false;
  alter();
};
$("harmonic").onclick = () => {
  thi = !thi;
  color = false;
  alter();
};
$("long").onclick = () => {
  s.angle = 0;
  alter();
};
$("trans").onclick = () => {
  s.angle = 90;
  alter();
};
$("freeze").onclick = freeze;
$("measure").onclick = () => {
  stop();
  measuring = !measuring;
  points = [];
  monitor();
  syncControls();
  feedback();
};
$("expand").onclick = () => $("monitor").classList.toggle("full");
$("saveframe").onclick = () => {
  if (dirty) acquire(performance.now() / 1000);
  if (playing) {
    stop();
    feedback();
  }
  const a = document.createElement("a");
  a.href = scan.toDataURL("image/png");
  a.download = "VetScan-" + C().name + "-SIMULADO.png";
  a.click();
};
$("play").onclick = () => {
  if (playing) stop();
  else {
    last = performance.now();
    playing = true;
    measuring = false;
    points = [];
    $("play").innerHTML = icon("pause");
    monitor();
  }
  syncControls();
  feedback();
};
$("cine").oninput = () => {
  stop();
  review(+$("cine").value);
};
function moveProbe(x, y) {
  if (frozen) return;
  if (p.x === x && p.y === y) return;
  p.x = clamp(x, 112, 238);
  p.y = clamp(y, 134, 308);
  alter();
  patient();
}
function pointer(e) {
  const r = body.getBoundingClientRect(),
    a = mapXY({ x: 175, y: 149 });
  let x =
    175 +
    (((e.clientX - r.left) * 350) / r.width - a.x) /
      (mapXY({ x: 176, y: 149 }).x - a.x);
  let y = 149 + (((e.clientY - r.top) * 525) / r.height - a.y) / C().fit[2];
  if (guide) {
    const pt = mapXY({ x, y });
    const o =
      organsFor(C()).find((o) => Math.hypot(o.x - x, o.y - y) < 13) ||
      organsFor(C()).find((o) => {
        const { tx, ty } = labelXY(o);
        return (
          Math.abs(pt.x - tx) < o.name.length * 3.8 + 11 &&
          Math.abs(pt.y - ty) < 15
        );
      });
    if (o) {
      x = o.x;
      y = o.y;
    }
  }
  moveProbe(x, y);
}
body.onpointerdown = (e) => {
  if (!frozen && e.isPrimary) {
    drag = true;
    body.setPointerCapture(e.pointerId);
    pointer(e);
  }
};
body.onpointermove = (e) => {
  if (drag && e.isPrimary) pointer(e);
};
body.onpointerup =
  body.onpointercancel =
  body.onlostpointercapture =
    (e) => {
      if (e.isPrimary) drag = false;
    };
body.onkeydown = (e) => {
  const step = e.shiftKey ? 1 : 3;
  const d = {
    ArrowDown: [0, step],
    ArrowUp: [0, -step],
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
  }[e.key];
  if (d) {
    e.preventDefault();
    moveProbe(p.x + d[0], p.y + d[1]);
  }
};
window.onkeydown = (e) => {
  if (modal.open) return;
  if (
    frozen &&
    !answered &&
    ["ArrowLeft", "ArrowRight"].includes(e.key) &&
    !e.target.closest("input,button")
  ) {
    e.preventDefault();
    seek(e.key === "ArrowRight" ? 1 : -1);
    return;
  }
  if (e.key === "Escape") $("monitor").classList.remove("full");
  if (e.code === "Space" && !e.repeat && !e.target.closest("input,button")) {
    e.preventDefault();
    freeze();
  }
};
function scanPosition(e) {
  const r = scan.getBoundingClientRect(),
    k = Math.min(r.width / W, r.height / H);
  const x = (e.clientX - r.left - r.width / 2) / k + W / 2,
    y = (e.clientY - r.top - r.height / 2) / k + H / 2;
  const dx = ((x - X) * s.depth) / D,
    z = ((y - Y) * s.depth) / D + apex;
  if (s.linear)
    return Math.abs(dx) <= linearHalf(s.depth) &&
      z >= apex &&
      z <= s.depth + apex
      ? { x, y }
      : null;
  if (
    Math.abs(Math.atan2(dx, z)) > beam ||
    Math.abs(Math.hypot(dx, z) - apex - s.depth / 2) > s.depth / 2
  )
    return null;
  return { x, y };
}
scan.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  if (color && !frozen) {
    const pt = scanPosition(e);
    if (!pt) return;
    s.box = clamp(
      s.linear
        ? ((pt.x - X) * s.depth * beam) / (D * linearHalf(s.depth))
        : Math.atan2(pt.x - X, pt.y - Y + (apex * D) / s.depth),
      -0.29,
      0.29,
    );
    alter();
    return;
  }
  if (!measuring || answered || !frozen) return;
  const pos = scanPosition(e);
  if (!pos) return;
  scan.setPointerCapture(e.pointerId);
  handle = -1;
  if (points.length === 2) {
    const nearest = length(points[0], pos) <= length(points[1], pos) ? 0 : 1;
    if (length(points[nearest], pos) < 29) handle = nearest;
  }
  if (handle < 0) {
    if (points.length === 2) points = [];
    handle = points.length;
  }
  points[handle] = pos;
  feedback();
  monitor();
};
scan.onpointermove = (e) => {
  if (!e.isPrimary || handle < 0 || !measuring) return;
  const pos = scanPosition(e);
  if (pos) {
    points[handle] = pos;
    feedback();
    monitor();
  }
};
scan.onpointerup =
  scan.onpointercancel =
  scan.onlostpointercapture =
    (e) => {
      if (!e.isPrimary) return;
      handle = -1;
      monitor();
    };
openCase(
  Math.max(
    0,
    cases.findIndex((c) => !results[c.id]),
  ),
  true,
);
chart(true);
requestAnimationFrame(loop);
