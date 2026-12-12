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
    assert.ok(p && c.opts[c.a] && c.opts2[c.a], c.id);
    for (const t of [0, 1.25, 2.5, 3.75]) {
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
