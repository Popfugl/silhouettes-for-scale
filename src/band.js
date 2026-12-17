// Scale band, laid out like Parametric SVG's silhouette band (js/refscale.js, #476): the silhouettes stand on a
// ground line to the right of a vanishing point V, each at the smallest distance where its contour touches a rail
// rising 2 for every 3. Everything is drawn at the view's own scale, so zooming scales the whole fan about V and
// the silhouettes slide along the rail: small ones fade in at V, big ones leave on the right. The legend names the
// one nearest 90 px. Nothing is a state: the same zoom always gives the same picture.
//
// PhysCAD gives plugins no zoom event and no viewport size, so this polls view.camera and works the scale out the
// way PhysCAD's own pixelSize() does: mm per pixel = 2 d tan(fov/2) / viewport height, d the camera's distance to
// its target, fov 35 degrees.
const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const TAN = Math.tan((35 * Math.PI) / 180 / 2);
const POLL_MS = 120;
const OPTS = { target: 90, margin: 16, minPx: 6, fadePx: 16, opacity: 0.9 };   // refscale.js DEFAULTS
let list = [], lastD = 0, lastW = 0;
const shapes = new Map(), els = new Map();

/* The 3D view's height in CSS pixels. The panel can't see it, so: the window's height when the frame may read it,
   else the screen's, less PhysCAD's toolbar, tabs and timeline. */
function viewportPx() {
  let h = 0;
  try { h = window.top.innerHeight; } catch { h = 0; }
  if (!h) h = window.screen.availHeight - 28;
  return Math.max(200, h - 130);
}

/* The frame takes PhysCAD's light or dark theme from the text colour it is given: a colour scheme that differs from
   the window's makes the browser paint the frame opaque (the black box in 0.2.0). */
function matchScheme() {
  const m = getComputedStyle(document.body).color.match(/\d+(\.\d+)?/g);
  if (!m) return;
  const lum = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
  const scheme = lum < 0.5 ? "light" : "dark";
  if (document.documentElement.style.colorScheme !== scheme) document.documentElement.style.colorScheme = scheme;
}

function fmt(mm) {
  const r = (v) => +v.toPrecision(3);
  if (mm < 1) return r(mm * 1000) + " µm";
  if (mm < 10) return r(mm) + " mm";
  if (mm < 1000) return r(mm / 10) + " cm";
  if (mm < 1e6) return r(mm / 1000) + " m";
  return Math.round(mm / 1e6).toLocaleString() + " km";
}

/* refscale.js strip(): which silhouettes, where (x = V to the near side, px) and how visible */
function strip(pxPerMm, span) {
  const items = [];
  let best = null;
  for (const s of list) {                                  // list is sorted by xmm (the rail's own order)
    const px = s.size * pxPerMm;
    if (!(px > OPTS.minPx)) continue;
    const off = s.xmm * pxPerMm;
    if (off > span) break;
    const opacity = Math.min(1, (px - OPTS.minPx) / (OPTS.fadePx - OPTS.minPx));
    const c = { s, px, x: off, opacity };
    items.push(c);
    if (!best || Math.abs(px - OPTS.target) < Math.abs(best.px - OPTS.target)) best = c;
  }
  return { items, best };
}

/* the outline in units of its leading dimension, y flipped for SVG; x from its left side, y up from its bottom */
async function pathOf(s) {
  if (!shapes.has(s.name)) shapes.set(s.name, physcad.commands.run("shape", { name: s.name }).then((sh) => {
    const x0 = -s.w / 2, y0 = s.what === "tall" ? 0 : -s.h / 2;
    let d = "";
    for (const loop of sh.loops) {
      for (let i = 0; i < loop.length; i += 2)
        d += (i ? "L" : "M") + +(loop[i] / sh.q - x0).toFixed(5) + " " + +(-(loop[i + 1] / sh.q - y0)).toFixed(5);
      d += "Z";
    }
    return d;
  }));
  return shapes.get(s.name);
}

async function draw(pxPerMm) {
  const box = $("stage").getBoundingClientRect();
  const Vx = OPTS.margin, ground = box.height - 2;
  const row = strip(pxPerMm, Math.max(60, box.width - Vx));
  const keep = new Set(row.items.map((c) => c.s.name));
  for (const [name, el] of els) if (!keep.has(name)) { el.remove(); els.delete(name); }
  for (const c of row.items) {
    let el = els.get(c.s.name);
    if (!el) {
      el = document.createElementNS(NS, "path");
      el.setAttribute("fill", "currentColor");
      el.setAttribute("fill-rule", "evenodd");
      el.setAttribute("d", await pathOf(c.s));
      $("stage").appendChild(el);
      els.set(c.s.name, el);
    }
    const k = c.px;                                        // px per unit of its leading dimension
    el.setAttribute("transform", `translate(${(Vx + c.x).toFixed(2)} ${ground}) scale(${k})`);
    el.setAttribute("opacity", (c.opacity * OPTS.opacity).toFixed(3));
  }
  const b = row.best;
  $("legend").textContent = b ? `${b.s.name} ${fmt(b.s.size)} ${b.s.what === "tall" ? "tall" : "across"}` : "";
}

async function tick() {
  try {
    matchScheme();
    const cam = await physcad.commands.run("view.camera", {});
    const [px, py, pz] = cam.position, [tx, ty, tz] = cam.target;
    const dist = Math.hypot(px - tx, py - ty, pz - tz);
    const w = $("stage").getBoundingClientRect().width;
    if (Math.abs(dist - lastD) > lastD * 0.002 || w !== lastW) {
      lastD = dist; lastW = w;
      await draw(viewportPx() / (2 * dist * TAN));
    }
  } catch (e) {
    $("legend").textContent = e.message;
  }
  setTimeout(tick, POLL_MS);
}

physcad.commands.run("list", {}).then((l) => {
  list = l.slice().sort((a, b) => a.xmm - b.xmm || a.size - b.size);
  tick();
}).catch((e) => { $("legend").textContent = e.message; });
