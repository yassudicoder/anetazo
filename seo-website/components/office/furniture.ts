import * as THREE from "three";
import { shade } from "../landing/ap/agent-looks";
import type { Batch, Prim, V3 } from "./batch";
import { DEPARTMENTS, DESK_GAP, DESKS, LOUNGE, OFFICE_KEYS, WEAR, type Prop } from "./office-data";

/*
 * Static furniture and the per-desk screens. Desk-local frame: the person sits on
 * the -z side facing +z; the monitor stands at the +z edge; the person's right
 * hand (mouse) is at -x.
 */

type Part = [Prim, string, V3, V3 | number, V3?];

const INK = "#1f2430";
const TOP = "#efe7d8";
const LEG = "#d6cfbf";
const METAL = "#5b606c";

const PROPS: Record<Prop, Part[]> = {
  chart: [
    ["box", "#e5e7eb", [0, 0.01, 0], [0.3, 0.02, 0.16]],
    ["box", "#c4b5fd", [-0.09, 0.06, 0], [0.06, 0.08, 0.06]],
    ["box", "#8b5cf6", [0, 0.09, 0], [0.06, 0.14, 0.06]],
    ["box", "#6d28d9", [0.09, 0.13, 0], [0.06, 0.22, 0.06]],
  ],
  magnifier: [
    ["torus", "#334155", [0, 0.025, 0], [0.22, 0.22, 0.3], [Math.PI / 2, 0, 0]],
    ["cyl", "#d6ecf7", [0, 0.022, 0], [0.19, 0.008, 0.19]],
    ["cyl", "#6b4423", [0.15, 0.025, -0.08], [0.035, 0.16, 0.035], [0, 0.5, Math.PI / 2]],
  ],
  map: [
    ["box", "#fef3c7", [0, 0.006, 0], [0.4, 0.01, 0.3]],
    ["box", "#fde68a", [-0.05, 0.008, 0], [0.1, 0.01, 0.3]],
    ["cone", "#e11d48", [0.07, 0.07, 0.03], [0.05, 0.1, 0.05], [Math.PI, 0, 0]],
    ["sphere", "#e11d48", [0.07, 0.13, 0.03], 0.065],
  ],
  tags: [
    ["box", "#fde68a", [-0.05, 0.006, 0.02], [0.15, 0.01, 0.09], [0, 0.3, 0]],
    ["box", "#bfdbfe", [0.02, 0.016, -0.02], [0.15, 0.01, 0.09], [0, -0.15, 0]],
    ["box", "#fbcfe8", [0.05, 0.026, 0.04], [0.15, 0.01, 0.09], [0, 0.6, 0]],
  ],
  lamp: [
    ["cyl", "#334155", [0, 0.015, 0], [0.18, 0.03, 0.18]],
    ["cyl", "#334155", [0, 0.2, -0.03], [0.03, 0.38, 0.03], [-0.25, 0, 0]],
    ["cone", "#334155", [0, 0.38, 0.06], [0.2, 0.14, 0.2], [Math.PI * 0.82, 0, 0]],
    ["glowSphere", "#fde68a", [0, 0.33, 0.09], 0.08],
  ],
  notebook: [
    ["box", "#fbfbf9", [0, 0.012, 0], [0.28, 0.02, 0.36]],
    ["box", "#7c3aed", [-0.13, 0.014, 0], [0.025, 0.024, 0.36]],
    ["cyl", INK, [0.05, 0.032, 0], [0.02, 0.22, 0.02], [0, 0.4, Math.PI / 2]],
  ],
  camera: [
    ["box", INK, [0, 0.07, 0], [0.22, 0.13, 0.1]],
    ["cyl", "#374151", [0, 0.07, -0.07], [0.09, 0.06, 0.09], [Math.PI / 2, 0, 0]],
    ["box", "#e5e7eb", [0.07, 0.145, 0], [0.05, 0.02, 0.04]],
  ],
  toolbox: [
    ["box", "#dc2626", [0, 0.07, 0], [0.34, 0.14, 0.16]],
    ["box", "#991b1b", [0, 0.145, 0], [0.34, 0.012, 0.16]],
    ["box", INK, [0, 0.18, 0], [0.16, 0.02, 0.025]],
  ],
  blocks: [
    ["box", "#8b5cf6", [-0.06, 0.05, 0], 0.1],
    ["box", "#22c55e", [0.06, 0.05, 0], 0.1],
    ["box", "#f59e0b", [0, 0.15, 0], 0.1, [0, 0.3, 0]],
  ],
  chain: [
    ["torus", "#94a3b8", [-0.055, 0.03, 0], [0.15, 0.15, 0.25], [Math.PI / 2, 0, 0]],
    ["torus", "#64748b", [0.05, 0.075, 0], [0.15, 0.15, 0.25]],
  ],
  plane: [
    ["cone", "#ffffff", [0, 0.04, 0], [0.16, 0.34, 0.03], [Math.PI / 2, 0, 0]],
    ["box", "#e2e8f0", [0, 0.03, 0.04], [0.24, 0.006, 0.16]],
  ],
  plant: [
    ["cyl", "#c8754f", [0, 0.07, 0], [0.14, 0.14, 0.14]],
    ["sphere", "#4c9a5f", [0, 0.2, 0], 0.2],
    ["sphere", "#5fb070", [0.04, 0.3, 0], 0.1],
  ],
  binoculars: [
    ["cyl", INK, [-0.05, 0.045, 0], [0.08, 0.16, 0.08], [Math.PI / 2, 0, 0]],
    ["cyl", INK, [0.05, 0.045, 0], [0.08, 0.16, 0.08], [Math.PI / 2, 0, 0]],
    ["box", "#374151", [0, 0.05, 0], [0.06, 0.03, 0.05]],
  ],
  radar: [
    ["cyl", "#9ca3af", [0, 0.08, 0], [0.03, 0.16, 0.03]],
    ["dome", "#e5e7eb", [0, 0.2, 0], [0.28, 0.12, 0.28], [-1.0, 0, 0]],
    ["glowSphere", "#86efac", [0, 0.24, -0.06], 0.045],
  ],
  clapper: [
    ["box", INK, [0, 0.1, 0], [0.26, 0.18, 0.02], [-0.15, 0, 0]],
    ["box", "#f4f4f1", [0, 0.2, -0.015], [0.26, 0.03, 0.025], [-0.15, 0, 0]],
    ["box", INK, [0.04, 0.2, -0.03], [0.04, 0.031, 0.026], [-0.15, 0, 0]],
  ],
  pickaxe: [
    ["cyl", "#8a5a2b", [0, 0.025, 0], [0.035, 0.4, 0.035], [0, 0.3, Math.PI / 2]],
    ["box", "#9ca3af", [0.18, 0.03, -0.06], [0.05, 0.04, 0.3], [0, 0.3, 0]],
  ],
  globe: [
    ["cyl", "#8a5a2b", [0, 0.02, 0], [0.12, 0.04, 0.12]],
    ["cyl", "#8a5a2b", [0, 0.07, 0], [0.02, 0.09, 0.02]],
    ["sphere", "#60a5fa", [0, 0.2, 0], 0.22],
    ["sphere", "#4ade80", [0.04, 0.23, -0.05], [0.12, 0.09, 0.1]],
    ["torus", "#8a5a2b", [0, 0.2, 0], [0.26, 0.26, 0.2], [0, 0, 0.4]],
  ],
  papers: [
    ["box", "#ffffff", [0, 0.01, 0], [0.24, 0.012, 0.32]],
    ["box", "#f8fafc", [0.02, 0.022, 0.01], [0.24, 0.012, 0.32], [0, 0.12, 0]],
    ["box", "#eef2ff", [-0.01, 0.034, -0.01], [0.24, 0.012, 0.32], [0, -0.1, 0]],
  ],
  clock: [
    ["cyl", "#dc2626", [0, 0.11, 0], [0.18, 0.06, 0.18], [Math.PI / 2, 0, 0]],
    ["cyl", "#ffffff", [0, 0.11, -0.032], [0.14, 0.01, 0.14], [Math.PI / 2, 0, 0]],
    ["sphere", "#dc2626", [0.065, 0.2, 0], 0.07],
    ["sphere", "#dc2626", [-0.065, 0.2, 0], 0.07],
  ],
  crate: [
    ["box", "#b7864e", [0, 0.08, 0], [0.3, 0.16, 0.22]],
    ["box", "#bfdbfe", [-0.04, 0.18, 0], [0.13, 0.09, 0.01], [0, 0, 0.2]],
    ["box", "#fbcfe8", [0.05, 0.18, 0.04], [0.13, 0.09, 0.01], [0, 0.3, -0.15]],
  ],
  frame: [
    ["box", INK, [0, 0.12, 0], [0.28, 0.22, 0.025], [-0.12, 0, 0]],
    ["box", "#93c5fd", [0, 0.12, -0.014], [0.23, 0.17, 0.01], [-0.12, 0, 0]],
    ["sphere", "#fde047", [0.06, 0.16, -0.02], 0.04],
  ],
  gavel: [
    ["cyl", "#8a5a2b", [0, 0.02, 0], [0.18, 0.04, 0.18]],
    ["cyl", "#a0632f", [0.08, 0.06, 0.04], [0.025, 0.26, 0.025], [0, 0.5, Math.PI / 2]],
    ["cyl", "#6b3e1b", [-0.04, 0.065, -0.02], [0.08, 0.15, 0.08], [Math.PI / 2, 0.5, 0]],
  ],
  mug: [
    ["cyl", "#f4f4f1", [0, 0.06, 0], [0.1, 0.12, 0.1]],
    ["torus", "#f4f4f1", [0.06, 0.06, 0], [0.07, 0.07, 0.12]],
    ["cyl", "#6b4423", [0, 0.117, 0], [0.085, 0.01, 0.085]],
  ],
  clipboard: [
    ["box", "#a16207", [0, 0.01, 0], [0.24, 0.015, 0.32]],
    ["box", "#ffffff", [0, 0.02, 0.01], [0.2, 0.008, 0.26]],
    ["box", "#9ca3af", [0, 0.026, 0.15], [0.08, 0.02, 0.03]],
    ["box", "#16a34a", [-0.05, 0.026, 0.03], [0.05, 0.006, 0.015]],
    ["box", "#16a34a", [-0.05, 0.026, -0.04], [0.05, 0.006, 0.015]],
  ],
  laptop: [
    ["box", "#cbd5e1", [0, 0.012, 0], [0.34, 0.02, 0.24]],
    ["box", "#cbd5e1", [0, 0.13, 0.12], [0.34, 0.22, 0.012], [-0.25, 0, 0]],
    ["glowBox", "#1e293b", [0, 0.13, 0.112], [0.3, 0.18, 0.004], [-0.25, 0, 0]],
  ],
};

function parts(b: Batch, parent: THREE.Object3D, list: Part[], fine = false) {
  for (const [prim, color, pos, scale, rot] of list) b.add(parent, prim, color, pos, scale, rot, fine);
}

export function deskGroup(key: string) {
  const d = DESKS[key];
  const g = new THREE.Object3D();
  g.position.set(d.deskX, 0, d.deskZ);
  g.rotation.y = d.face;
  return g;
}

/** Everything that never moves. Returns the root to update once. */
export function buildStatic(b: Batch) {
  const root = new THREE.Object3D();

  for (const key of OFFICE_KEYS) {
    const d = DESKS[key];
    const g = deskGroup(key);
    root.add(g);
    const chair = shade(d.dept.color, -0.42);
    parts(b, g, [
      ["box", TOP, [0, 0.725, 0], [2.1, 0.05, 0.95]],
      ["box", LEG, [1.0, 0.35, 0.02], [0.05, 0.7, 0.85]],
      ["box", LEG, [-1.0, 0.35, 0.02], [0.05, 0.7, 0.85]],
      ["box", LEG, [0, 0.48, 0.42], [1.9, 0.34, 0.03]],
      // monitor
      ["box", INK, [0, 1.1, 0.28], [0.74, 0.46, 0.04]],
      ["box", "#3a3f4b", [0, 0.86, 0.31], [0.06, 0.22, 0.04]],
      ["box", "#3a3f4b", [0, 0.76, 0.3], [0.26, 0.02, 0.18]],
      // keyboard and mouse
      ["box", "#e4e4df", [0, 0.762, -0.2], [0.5, 0.025, 0.16]],
      ["box", "#e4e4df", [-0.42, 0.765, -0.2], [0.07, 0.03, 0.1]],
      // chair
      ["box", chair, [0, 0.44, -0.95], [0.5, 0.08, 0.48]],
      ["box", chair, [0, 0.78, -1.19], [0.48, 0.5, 0.06]],
      ["cyl", METAL, [0, 0.22, -0.95], [0.06, 0.36, 0.06]],
      ["cyl", METAL, [0, 0.04, -0.95], [0.5, 0.035, 0.5]],
    ]);
    const prop = new THREE.Object3D();
    prop.position.set(0.68, 0.75, -0.02);
    g.add(prop);
    parts(b, prop, PROPS[WEAR[key].prop], true);
  }

  for (const d of DEPARTMENTS) {
    // inked edge around the rug, like a hand-drawn frame
    const hx = 5.2;
    const hz = 4.6;
    b.add(root, "glowBox", "#2b2b2e", [d.cx, 0.012, d.cz - hz], [2 * hx + 0.035, 0.012, 0.035]);
    b.add(root, "glowBox", "#2b2b2e", [d.cx, 0.012, d.cz + hz], [2 * hx + 0.035, 0.012, 0.035]);
    b.add(root, "glowBox", "#2b2b2e", [d.cx - hx, 0.012, d.cz], [0.035, 0.012, 2 * hz]);
    b.add(root, "glowBox", "#2b2b2e", [d.cx + hx, 0.012, d.cz], [0.035, 0.012, 2 * hz]);
    // privacy screen between the two rows of desks, and plants in two corners
    b.add(root, "box", shade(d.color, 0.62), [d.cx, 0.97, d.cz], [2 * (DESK_GAP + 1.05), 0.46, 0.05]);
    const corners: [number, number][] = [
      [d.cx - 4.6, d.cz + (d.cz < 0 ? -3.95 : 3.95)],
      [d.cx + 4.6, d.cz + (d.cz < 0 ? -3.95 : 3.95)],
    ];
    for (const [x, z] of corners) plant(b, root, x, z);
  }

  // back wall with windows
  b.add(root, "box", "#e7e2d7", [0, 0.8, -11.25], [39.4, 1.6, 0.3]);
  for (let i = 0; i < 6; i += 1) b.add(root, "box", "#d6e6f2", [-15.5 + i * 6.2, 1.0, -11.08], [4.2, 0.9, 0.04]);

  // lounge: table, sofa, coffee counter, run board
  const L = LOUNGE;
  parts(b, root, [
    ["cyl", TOP, [L.cx, 0.74, L.cz - 0.1], [2.2, 0.06, 2.2]],
    ["cyl", METAL, [L.cx, 0.38, L.cz - 0.1], [0.12, 0.7, 0.12]],
    ["cyl", METAL, [L.cx, 0.03, L.cz - 0.1], [0.9, 0.04, 0.9]],
    ["box", "#8f98e8", [L.cx, 0.24, L.cz + 3.7], [3.6, 0.42, 0.9]],
    ["box", "#7b84d6", [L.cx, 0.62, L.cz + 4.05], [3.6, 0.62, 0.24]],
    ["box", "#7b84d6", [L.cx - 1.9, 0.42, L.cz + 3.7], [0.24, 0.5, 0.9]],
    ["box", "#7b84d6", [L.cx + 1.9, 0.42, L.cz + 3.7], [0.24, 0.5, 0.9]],
    ["box", "#e2d9c8", [L.cx + 4.4, 0.48, L.cz + 2.6], [1.6, 0.95, 0.7]],
    ["box", "#2b2f3a", [L.cx + 4.1, 1.2, L.cz + 2.65], [0.42, 0.5, 0.36]],
    ["glowBox", "#86efac", [L.cx + 4.1, 1.3, L.cz + 2.46], [0.08, 0.04, 0.01]],
    ["cyl", "#f4f4f1", [L.cx + 4.8, 1.01, L.cz + 2.55], [0.1, 0.12, 0.1]],
    ["box", "#ffffff", [L.cx - 4.3, 1.45, L.cz + 2.4], [2.3, 1.25, 0.06]],
    ["box", METAL, [L.cx - 5.35, 0.7, L.cz + 2.42], [0.05, 1.4, 0.05]],
    ["box", METAL, [L.cx - 3.25, 0.7, L.cz + 2.42], [0.05, 1.4, 0.05]],
  ]);
  plant(b, root, L.cx - 6.6, L.cz + 4.1);
  plant(b, root, L.cx + 6.6, L.cz + 4.1);

  root.updateMatrixWorld(true);
  return root;
}

function plant(b: Batch, parent: THREE.Object3D, x: number, z: number) {
  b.add(parent, "cyl", "#c8754f", [x, 0.22, z], [0.46, 0.44, 0.46]);
  b.add(parent, "sphere", "#4c9a5f", [x, 0.9, z], [0.8, 0.95, 0.8]);
  b.add(parent, "sphere", "#5fb070", [x + 0.16, 1.2, z + 0.05], 0.5);
}

/* ---------- screens (change with status and progress) ---------- */

/** What each department's screens show while working. */
export type ScreenKind = "chart" | "scan" | "image" | "code" | "check";
const SCREEN_KIND: Record<string, ScreenKind> = {
  strategy: "chart",
  research: "scan",
  content: "image",
  technical: "code",
  publishing: "check",
};

export interface Screen {
  group: THREE.Object3D;
  face: THREE.Object3D;
  lines: THREE.Object3D[];
  marks: THREE.Object3D[];
  bar: THREE.Object3D;
  kind: ScreenKind;
}

// screen-local layout: the glass spans x -0.33..0.33, y 0.92..1.30, the progress bar sits at the bottom
const LINE_Y = [1.22, 1.15, 1.08];
const Z_LINE = 0.252;
const Z_MARK = 0.25;

export function buildScreens(b: Batch): Record<string, Screen> {
  const out: Record<string, Screen> = {};
  for (const key of OFFICE_KEYS) {
    const kind = SCREEN_KIND[DESKS[key].dept.key] ?? "code";
    const group = deskGroup(key);
    const face = b.add(group, "glowBox", "#2a2d36", [0, 1.11, 0.257], [0.66, 0.38, 0.006]);
    const lines = LINE_Y.map((y) => b.add(group, "glowBox", "#c7d0ff", [0, y, Z_LINE], [0.3, 0.028, 0.004], undefined, true));
    const tint = DESKS[key].dept.color;
    const marks =
      kind === "image"
        ? [
            b.add(group, "glowBox", shade(tint, 0.35), [-0.17, 1.15, Z_MARK], [0.22, 0.18, 0.004], undefined, true),
            b.add(group, "glowBox", "#ffd166", [-0.11, 1.2, Z_MARK - 0.002], [0.04, 0.04, 0.004], undefined, true),
          ]
        : kind === "scan"
          ? [b.add(group, "glowBox", "#ffd166", [0, 1.22, Z_MARK], [0.07, 0.05, 0.004], undefined, true)]
          : kind === "check"
            ? LINE_Y.map((y) => b.add(group, "glowBox", "#4a5268", [-0.27, y, Z_MARK], [0.045, 0.045, 0.004], undefined, true))
            : [];
    const bar = b.add(group, "glowBox", "#3d4bf2", [0, 0.965, 0.252], [0.58, 0.03, 0.004]);
    out[key] = { group, face, lines, marks, bar, kind };
  }
  return out;
}

/** Moves the screen contents. `working` = the agent is busy; otherwise the screen is blank. */
export function animateScreen(b: Batch, sc: Screen, working: boolean, t: number, ph: number) {
  const hide = (o: THREE.Object3D) => o.scale.set(0, 0, 0);
  if (!working) {
    sc.lines.forEach(hide);
    sc.marks.forEach(hide);
    return;
  }
  const wave = (i: number, speed: number) => 0.5 + 0.5 * Math.sin(t * speed + ph + i * 1.7);
  switch (sc.kind) {
    case "chart": {
      // three bars growing and shrinking from the bottom of the glass
      sc.lines.forEach((ln, i) => {
        const h = 0.06 + 0.2 * wave(i, 1.3 + i * 0.4);
        ln.scale.set(0.08, h, 0.004);
        ln.position.set(-0.13 + i * 0.13, 1.0 + h / 2, Z_LINE);
      });
      break;
    }
    case "scan": {
      // text lines with a highlighter moving across them
      const widths = [0.5, 0.36, 0.44];
      sc.lines.forEach((ln, i) => {
        ln.scale.set(widths[i], 0.028, 0.004);
        ln.position.set(-0.29 + widths[i] / 2, LINE_Y[i], Z_LINE);
      });
      const k = (t * 0.55 + ph) % 3;
      const row = Math.floor(k);
      const f = k - row;
      const m = sc.marks[0];
      m.scale.set(0.07, 0.05, 0.004);
      m.position.set(-0.27 + f * widths[row], LINE_Y[row], Z_MARK);
      break;
    }
    case "image": {
      // a picture on the left, its caption being written on the right
      sc.marks[0].scale.set(0.22, 0.18, 0.004);
      sc.marks[1].scale.set(0.04, 0.04, 0.004);
      sc.lines.forEach((ln, i) => {
        const wd = 0.05 + 0.17 * wave(i, 1.1 + i * 0.5);
        ln.scale.set(wd, 0.026, 0.004);
        ln.position.set(0.0 + wd / 2, LINE_Y[i], Z_LINE);
      });
      break;
    }
    case "check": {
      // a checklist ticking itself off, one row after another
      const step = Math.floor((t * 0.8 + ph) % 4);
      sc.lines.forEach((ln, i) => {
        ln.scale.set(0.4, 0.026, 0.004);
        ln.position.set(0.02, LINE_Y[i], Z_LINE);
      });
      sc.marks.forEach((m, i) => {
        m.scale.set(0.045, 0.045, 0.004);
        b.setColor(m, i < step ? "#4ade80" : "#4a5268");
      });
      break;
    }
    default: {
      // code being typed
      sc.lines.forEach((ln, i) => {
        const wd = 0.12 + 0.4 * wave(i, 1.5 + i * 0.45);
        ln.scale.set(wd, 0.028, 0.004);
        ln.position.set(-0.29 + wd / 2, LINE_Y[i], Z_LINE);
      });
    }
  }
}
