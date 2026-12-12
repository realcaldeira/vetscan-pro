// Run with node --test tests/scan.test.cjs. Only the RGBA canvas sink is stubbed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const runtime = vm.createContext({
  document: {
    createElement: () => ({
      getContext: () => ({
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: () => {},
      }),
    }),
  },
});
for (const file of ["cases.js", "acoustic.js"]) {
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "..", file), "utf8"),
    runtime,
    { filename: file },
  );
}
const { cases, organsFor, preset, geometry, renderEcho, buffer, D } =
  vm.runInContext(
    "({cases,organsFor,preset,geometry,renderEcho,buffer,D})",
    runtime,
  );
function setup(c) {
  const p = organsFor(c).find((o) => o.id === c.target);
  const s = {
    ...preset(c),
    pressure: 25,
    tilt: 0,
    angle: c.trans ? 90 : 0,
    flowScale: 32,
    box: 0,
    dr: 60,
    gain: 52,
    near: 0,
    far: 0,
  };
  return { p, s };
}
test("All patient charts have a reachable target and valid quiz keys", () => {
  assert.equal(new Set(cases.map((c) => c.id)).size, 18);
  for (const c of cases) {
    const { p, s } = setup(c);
    assert.ok(p && c.opts[c.a] && c.opts2[c.a2], c.id);
    for (let t = 0; t <= 24; t += 0.05) {
      const g = geometry(p, s, c, t);
      assert.equal(g.target.section, 1, c.id);
      assert.ok(
        g.target.z + g.target.ry * (c.lesion === "pyo" ? 3.2 : 1) + 0.12 <
          s.depth,
        c.id,
      );
      if (c.measure) assert.ok(g.inView && g.size > 0, c.id);
    }
  }
});
test("Changing depth rescales the pixels, not the physical distance", () => {
  for (const c of cases.filter((c) => c.measure)) {
    const { p, s } = setup(c);
    const measured = (depth) => {
      const [a, b] = geometry(p, { ...s, depth }, c, 2).ends;
      return (Math.hypot(a.x - b.x, a.y - b.y) * depth) / D;
    };
    assert.ok(Math.abs(measured(s.depth) - measured(15)) < 1e-6, c.id);
  }
});
test("Changing angle produces different renal cuts; Doppler has both signs and responds to scale", () => {
  const c = cases.find((c) => c.doppler);
  const { p, s } = setup(c);
  assert.ok(
    geometry(p, s, c, 1).target.rx >
      geometry(p, { ...s, angle: 90 }, c, 1).target.rx,
  );
  function countRed(flowScale) {
    const g = geometry(p, s, c, 2.1);
    vm.runInContext("persistence=false", runtime);
    renderEcho(p, { ...s, flowScale }, c, true, true, false, g);
    assert.ok(g.bothFlows);
    return buffer.reduce(
      (n, v) => n + Number((v & 255) > ((v >>> 16) & 255) + 40),
      0,
    );
  }
  assert.notEqual(countRed(6), countRed(32));
});

test("Linear field crops laterally, preserves ruler scale and retains renal flow", () => {
  const c = cases.find((c) => c.doppler);
  const { p, s } = setup(c);
  const linear = { ...s, linear: true };
  const g = geometry(p, linear, c, 2.1);
  assert.equal(g.size, geometry(p, s, c, 2.1).size);
  renderEcho(p, linear, c, true, true, false, g);
  assert.ok(g.bothFlows);
  const { W, X, Y } = vm.runInContext("({W,X,Y})", runtime);
  const near = (Y + 12) * W + X + 100;
  assert.notEqual(buffer[near], 0xff060402);
  renderEcho(p, s, c, true, true, false, geometry(p, s, c, 2.1));
  assert.equal(buffer[near], 0xff060402);
});
test("Every atlas item links to a source, includes a WebP and defines a reachable region", () => {
  const code = fs.readFileSync(path.join(__dirname, "..", "atlas.js"), "utf8");
  const data = vm.runInNewContext(code + "\nreferences", {
    cases,
    $: () => ({}),
  });
  for (const { id } of cases) {
    const [animal, organ, task, regions, note, credit, figure, doi] = data[id];
    assert.ok(
      animal &&
        organ &&
        task &&
        note &&
        credit &&
        figure &&
        doi.startsWith("10."),
      id,
    );
    assert.ok(
      regions.length > 0 &&
        regions.every(
          ([x, y, w, h]) =>
            w > 0 && h > 0 && x >= w && y >= h && x + w <= 100 && y + h <= 100,
        ),
      id,
    );
    const buf = fs.readFileSync(
      path.join(__dirname, "..", "atlas", id + ".webp"),
    );
    assert.equal(buf.toString("ascii", 8, 12), "WEBP");
  }
});
