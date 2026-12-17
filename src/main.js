// PSVG Silhouettes: main script (runs in PhysCAD's plugin sandbox). tools/build.js puts Q and
// SILHOUETTES in front of this file: each silhouette's loops are flat integer lists [x0,y0,x1,y1,...]
// in 1/Q of its leading dimension (height for "tall", width/diameter for "across").

const find = (name) => {
  const s = SILHOUETTES.find((s) => s.name.toLowerCase() === String(name).toLowerCase());
  if (!s) throw new Error(`No silhouette called "${name}"`);
  return s;
};

/* The size it gets when nobody chooses one: its real size, unless that is too small to see or too big
   to work with (a 5 micrometre bacterium vanishes in the view). */
const defaultSize = (s) => (s.size >= 10 && s.size <= 2000 ? s.size : 100);

/* PSVG's rail (refscale.js railX): the smallest distance (mm) from the band's vanishing point along the ground line at
   which the silhouette's contour stays under a rail rising 2 for every 3. x from its left side, y up from its bottom. */
const RAIL_SLOPE = 2 / 3;
function railXmm(s) {
  const x0 = -s.w / 2, y0 = s.what === "tall" ? 0 : -s.h / 2;
  let m = -Infinity;
  for (const loop of s.loops)
    for (let i = 0; i < loop.length; i += 2) {
      const v = (loop[i + 1] / Q - y0) / RAIL_SLOPE - (loop[i] / Q - x0);
      if (v > m) m = v;
    }
  return m * s.size;
}

physcad.commands.register({
  id: "list",
  title: "List silhouettes",
  description: "The silhouettes this plugin has: name, real size (mm), what the size measures (tall: height, across: width/diameter), width and height in units of that size, and who drew it.",
  params: { type: "object", properties: {}, additionalProperties: false },
  run: () => SILHOUETTES.map((s) => ({ name: s.name, size: s.size, what: s.what, w: s.w, h: s.h, xmm: railXmm(s), defaultSize: defaultSize(s), credit: s.credit })),
});

physcad.commands.register({
  id: "insert",
  title: "Insert silhouette",
  description: "Make a new sketch with a silhouette's outline. size: its height (tall ones) or width/diameter (across ones) in mm; default its real size, or 100 mm when that is under 10 mm or over 2 m. plane: XY, XZ or YZ. Tall ones stand on the origin, across ones are centred on it.",
  params: {
    type: "object",
    properties: {
      name: { type: "string", description: "Silhouette name (see list)" },
      size: { type: "number", description: "Height or diameter (mm)" },
      plane: { type: "string", enum: ["XY", "XZ", "YZ"], description: "Origin plane (default XY)" },
    },
    required: ["name"],
    additionalProperties: false,
  },
  async run({ name, size, plane = "XY" }) {
    const s = find(name);
    if (size == null) size = defaultSize(s);
    if (!(size > 0)) throw new Error("The size must be more than 0");
    const k = size / Q;
    const sketch = (await physcad.commands.run("sketch.create", { plane })).id;
    const entities = [];
    for (const loop of s.loops) {
      const n = loop.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        entities.push({ kind: "line", a: [loop[2 * i] * k, loop[2 * i + 1] * k], b: [loop[2 * j] * k, loop[2 * j + 1] * k] });
      }
    }
    // One low-level operation for all the lines: one Polyline command per loop redoes the profiles every time.
    await physcad.commands.run("edit.applyOps", {
      ops: [
        { op: "addSketchEntities", sketch, entities, constraints: [] },
        { op: "updateFeature", id: sketch, patch: { name: s.name } },
      ],
    });
    // Frame the new sketch: a silhouette far from the current zoom is otherwise easy to miss.
    await physcad.commands.run("view.fitSelection", {}).catch(() => {});
    await physcad.commands.run("sketch.finish", {});
    await physcad.storage.set("last", { name: s.name, size, plane });
    await physcad.ui.toast(physcad.tx("{0}: {1} lines, {2} mm", s.name, entities.length, Math.round(size * 1000) / 1000), "success");
    return { sketch, name: s.name, size, lines: entities.length, loops: s.loops.length };
  },
});

physcad.commands.register({
  id: "shape",
  title: "Silhouette outline",
  description: "A silhouette's loops as flat integer lists [x0,y0,x1,y1,...] in 1/q of its leading dimension, y up.",
  params: { type: "object", properties: { name: { type: "string" } }, required: ["name"], additionalProperties: false },
  run: ({ name }) => { const s = find(name); return { name: s.name, q: Q, loops: s.loops }; },
});

// The scale band: a floating panel that shows the silhouette matching the view's zoom.
// The panel can also be closed with its X, so PhysCAD's own events keep bandOpen right.
let bandOpen = false;
physcad.events.on("panelOpened", ({ panel }) => { if (panel === "band") bandOpen = true; });
physcad.events.on("panelClosed", ({ panel }) => { if (panel === "band") bandOpen = false; });
physcad.commands.register({
  id: "band",
  title: "Scale silhouettes",
  description: "Show or hide the scale band: a silhouette at the view's own scale, so you can see how far you are zoomed in.",
  run: async () => {
    bandOpen = !bandOpen;
    await (bandOpen ? physcad.ui.openPanel("band") : physcad.ui.closePanel("band"));
    return { open: bandOpen };
  },
});
physcad.ui.addToolbarButton({ command: "band", tip: physcad.tx("Scale silhouettes") });
physcad.ui.openPanel("band").then(() => { bandOpen = true; });
