import * as THREE from "three";
import { shade } from "../landing/ap/agent-looks";
import type { Batch, V3 } from "./batch";
import type { Activity, Hat, Wear } from "./office-data";

/*
 * Low-poly people with real joints (hips, knees, shoulders, elbows, neck), posed
 * in code every frame. Facing +z; arm A is the person's left (+x), arm B the
 * right (-x, the mouse hand). Arms hang along -y, so a negative x rotation swings
 * them forward.
 */

const INK = "#1f2430";
const SHOE = "#23262f";

export interface Rig {
  root: THREE.Object3D;
  hips: THREE.Object3D;
  torso: THREE.Object3D;
  head: THREE.Object3D;
  shA: THREE.Object3D;
  elA: THREE.Object3D;
  shB: THREE.Object3D;
  elB: THREE.Object3D;
  hipA: THREE.Object3D;
  knA: THREE.Object3D;
  hipB: THREE.Object3D;
  knB: THREE.Object3D;
  paper: THREE.Object3D;
  mug: THREE.Object3D;
}

function joint(parent: THREE.Object3D, pos: V3) {
  const o = new THREE.Object3D();
  o.position.set(pos[0], pos[1], pos[2]);
  parent.add(o);
  return o;
}

function hat(b: Batch, head: THREE.Object3D, kind: Hat, color: string) {
  switch (kind) {
    case "glasses":
      b.add(head, "torus", INK, [0.074, 0.235, 0.198], [0.11, 0.11, 0.2], undefined, true);
      b.add(head, "torus", INK, [-0.074, 0.235, 0.198], [0.11, 0.11, 0.2], undefined, true);
      b.add(head, "box", INK, [0, 0.238, 0.205], [0.04, 0.012, 0.012], undefined, true);
      return;
    case "headset":
      b.add(head, "arc", "#374151", [0, 0.22, 0], 0.47);
      b.add(head, "cyl", "#374151", [0.222, 0.2, 0], [0.12, 0.06, 0.12], [0, 0, Math.PI / 2]);
      b.add(head, "cyl", "#374151", [-0.222, 0.2, 0], [0.12, 0.06, 0.12], [0, 0, Math.PI / 2]);
      b.add(head, "box", "#374151", [0.19, 0.13, 0.1], [0.018, 0.018, 0.16], [0, -0.55, 0], true);
      return;
    case "cap":
      b.add(head, "dome", color, [0, 0.245, 0], [0.445, 0.4, 0.445]);
      b.add(head, "box", shade(color, -0.25), [0, 0.262, 0.215], [0.26, 0.022, 0.17], [0.16, 0, 0]);
      return;
    case "beanie":
      b.add(head, "dome", color, [0, 0.235, 0], [0.45, 0.46, 0.45]);
      b.add(head, "cyl", shade(color, -0.18), [0, 0.25, 0], [0.455, 0.06, 0.455]);
      b.add(head, "sphere", shade(color, 0.3), [0, 0.475, 0], 0.09);
      return;
    case "visor":
      b.add(head, "torus", color, [0, 0.33, 0], [0.43, 0.43, 0.3], [Math.PI / 2, 0, 0]);
      b.add(head, "box", "#16a34a", [0, 0.318, 0.215], [0.26, 0.016, 0.13], [0.22, 0, 0]);
      return;
    case "antenna":
      b.add(head, "cyl", INK, [0, 0.5, 0], [0.022, 0.18, 0.022]);
      b.add(head, "glowSphere", "#8b9bff", [0, 0.605, 0], 0.085);
      return;
    case "bow":
      b.add(head, "cone", "#e0607e", [0.06, 0.39, 0.02], [0.1, 0.11, 0.1], [0, 0, -Math.PI / 2]);
      b.add(head, "cone", "#e0607e", [0.18, 0.39, 0.02], [0.1, 0.11, 0.1], [0, 0, Math.PI / 2]);
      b.add(head, "sphere", "#c2405f", [0.12, 0.39, 0.02], 0.055);
      return;
    case "hardhat":
    case "miner":
      b.add(head, "dome", color, [0, 0.27, 0], [0.48, 0.42, 0.48]);
      b.add(head, "cyl", color, [0, 0.275, 0.02], [0.56, 0.022, 0.58]);
      b.add(head, "box", shade(color, -0.12), [0, 0.47, 0], [0.04, 0.03, 0.36], undefined, true);
      if (kind === "miner") b.add(head, "glowCyl", "#fde68a", [0, 0.37, 0.235], [0.085, 0.05, 0.085], [Math.PI / 2, 0, 0]);
      return;
    case "fedora":
      b.add(head, "cyl", color, [0, 0.36, 0], [0.62, 0.022, 0.62]);
      b.add(head, "taper", color, [0, 0.45, 0], [0.37, 0.16, 0.37]);
      b.add(head, "cyl", "#111827", [0, 0.395, 0], [0.375, 0.04, 0.375]);
      return;
    case "beret":
      b.add(head, "sphere", color, [0.035, 0.385, -0.01], [0.47, 0.14, 0.47], [0, 0, 0.2]);
      b.add(head, "cyl", color, [0.05, 0.47, -0.01], [0.02, 0.05, 0.02], undefined, true);
      return;
    case "pilot":
      b.add(head, "taper", color, [0, 0.42, 0], [0.47, 0.12, 0.47], [Math.PI, 0, 0]);
      b.add(head, "cyl", "#111827", [0, 0.37, 0], [0.415, 0.05, 0.415]);
      b.add(head, "box", "#111827", [0, 0.36, 0.205], [0.25, 0.016, 0.13], [0.26, 0, 0]);
      b.add(head, "box", "#eab308", [0, 0.42, 0.236], [0.07, 0.04, 0.012], undefined, true);
      return;
    default:
      return;
  }
}

function layers(b: Batch, torso: THREE.Object3D, w: Wear) {
  const L = w.layer;
  const strip = (h: number, y: number, wd = 0.12) => b.add(torso, "box", w.shirt, [0, y, 0.15], [wd, h, 0.012]);
  if (w.tie) b.add(torso, "box", w.tie, [0, 0.44, 0.158], [0.045, 0.22, 0.01]);
  if (!L) return;
  switch (L.kind) {
    case "jacket":
    case "pilot":
      strip(0.26, 0.5);
      if (L.kind === "pilot") {
        b.add(torso, "box", "#111827", [0, 0.44, 0.158], [0.045, 0.22, 0.01]);
        b.add(torso, "box", "#eab308", [0.1, 0.5, 0.157], [0.08, 0.02, 0.01], undefined, true);
      }
      return;
    case "coat":
      strip(0.42, 0.42, 0.085);
      b.add(torso, "taper", L.color, [0, 0.02, 0], [0.49, 0.24, 0.34]);
      return;
    case "trench":
      strip(0.2, 0.56, 0.1);
      b.add(torso, "taper", L.color, [0, -0.02, 0], [0.5, 0.32, 0.35]);
      b.add(torso, "cyl", "#5b3a1e", [0, 0.2, 0], [0.475, 0.04, 0.33]);
      return;
    case "vest":
      b.add(torso, "cyl", L.color, [0, 0.36, 0], [0.47, 0.36, 0.33]);
      b.add(torso, "cyl", "#e5e7eb", [0, 0.3, 0], [0.476, 0.03, 0.336]);
      b.add(torso, "cyl", "#e5e7eb", [0, 0.43, 0], [0.476, 0.03, 0.336]);
      return;
    case "utility":
      b.add(torso, "cyl", L.color, [0, 0.36, 0], [0.47, 0.36, 0.33]);
      b.add(torso, "box", shade(L.color, -0.15), [0.09, 0.3, 0.165], [0.08, 0.07, 0.02], undefined, true);
      b.add(torso, "box", shade(L.color, -0.15), [-0.09, 0.3, 0.165], [0.08, 0.07, 0.02], undefined, true);
      return;
    case "apron":
      b.add(torso, "box", L.color, [0, 0.24, 0.155], [0.3, 0.5, 0.02]);
      b.add(torso, "box", L.color, [0, 0.56, 0.14], [0.03, 0.14, 0.02]);
      return;
    case "robe":
      b.add(torso, "taper", L.color, [0, -0.14, 0], [0.52, 0.46, 0.37]);
      b.add(torso, "box", "#ffffff", [0.03, 0.6, 0.15], [0.028, 0.08, 0.01]);
      b.add(torso, "box", "#ffffff", [-0.03, 0.6, 0.15], [0.028, 0.08, 0.01]);
      return;
    case "overalls":
      b.add(torso, "box", L.color, [0, 0.36, 0.15], [0.26, 0.24, 0.02]);
      b.add(torso, "cyl", L.color, [0, 0.1, 0], [0.47, 0.22, 0.33]);
      b.add(torso, "box", L.color, [0.09, 0.55, 0.14], [0.035, 0.16, 0.02]);
      b.add(torso, "box", L.color, [-0.09, 0.55, 0.14], [0.035, 0.16, 0.02]);
      b.add(torso, "sphere", "#facc15", [0.09, 0.46, 0.165], 0.03, undefined, true);
      b.add(torso, "sphere", "#facc15", [-0.09, 0.46, 0.165], 0.03, undefined, true);
      return;
    case "guard":
      b.add(torso, "cyl", L.color, [0.1, 0.48, 0.152], [0.06, 0.012, 0.06], [Math.PI / 2, 0, 0], true);
      b.add(torso, "cyl", "#111827", [0, 0.12, 0], [0.475, 0.05, 0.335]);
      return;
    case "lanyard":
      b.add(torso, "box", L.color, [0.05, 0.5, 0.152], [0.02, 0.2, 0.01], [0, 0, -0.35]);
      b.add(torso, "box", L.color, [-0.05, 0.5, 0.152], [0.02, 0.2, 0.01], [0, 0, 0.35]);
      b.add(torso, "box", "#ffffff", [0, 0.36, 0.158], [0.08, 0.1, 0.012]);
      return;
  }
}

export function buildPerson(b: Batch, w: Wear, skin: string, hair: string): Rig {
  const root = new THREE.Object3D();
  const hips = joint(root, [0, 0.5, 0]);

  // legs
  const hipA = joint(hips, [0.1, 0, 0]);
  const hipB = joint(hips, [-0.1, 0, 0]);
  const knA = joint(hipA, [0, -0.4, 0]);
  const knB = joint(hipB, [0, -0.4, 0]);
  for (const [h, k] of [
    [hipA, knA],
    [hipB, knB],
  ] as const) {
    b.add(h, "capsule", w.legs, [0, -0.2, 0], [0.17, 0.21, 0.17]);
    b.add(k, "capsule", w.legs, [0, -0.19, 0], [0.15, 0.2, 0.15]);
    b.add(k, "box", SHOE, [0, -0.4, 0.05], [0.13, 0.08, 0.24]);
  }

  // torso and clothes
  const torso = joint(hips, [0, 0, 0]);
  const top = w.layer && ["jacket", "pilot", "coat", "trench", "robe"].includes(w.layer.kind) ? w.layer.color : w.shirt;
  b.add(torso, "capsule", top, [0, 0.32, 0], [0.46, 0.34, 0.31]);
  layers(b, torso, w);
  b.add(torso, "cyl", skin, [0, 0.68, 0], [0.11, 0.1, 0.11]);

  // head
  const head = joint(torso, [0, 0.68, 0]);
  b.add(head, "sphere", skin, [0, 0.2, 0], 0.4);
  b.add(head, "dome", hair, [0, 0.215, -0.012], [0.43, 0.43, 0.43], [-0.38, 0, 0]);
  b.add(head, "sphere", hair, [0, 0.17, -0.07], [0.39, 0.34, 0.3]);
  b.add(head, "sphere", INK, [0.072, 0.225, 0.183], 0.05, undefined, true);
  b.add(head, "sphere", INK, [-0.072, 0.225, 0.183], 0.05, undefined, true);
  b.add(head, "box", shade(skin, -0.45), [0, 0.135, 0.192], [0.06, 0.014, 0.012], undefined, true);
  hat(b, head, w.hat, w.hatColor);

  // arms
  const shA = joint(torso, [0.255, 0.56, 0]);
  const shB = joint(torso, [-0.255, 0.56, 0]);
  const elA = joint(shA, [0, -0.29, 0]);
  const elB = joint(shB, [0, -0.29, 0]);
  for (const [s, e] of [
    [shA, elA],
    [shB, elB],
  ] as const) {
    b.add(s, "capsule", w.sleeve, [0, -0.14, 0], [0.13, 0.16, 0.13]);
    b.add(e, "capsule", w.sleeve, [0, -0.13, 0], [0.115, 0.15, 0.115]);
    b.add(e, "sphere", skin, [0, -0.29, 0], 0.13);
  }
  const paper = b.add(elA, "box", "#ffffff", [0, -0.31, 0.1], [0.2, 0.012, 0.27], [0.25, 0, 0]);
  const mug = b.add(elB, "cyl", "#f4f4f1", [0, -0.33, 0.05], [0.09, 0.11, 0.09]);
  paper.userData.full = paper.scale.clone();
  mug.userData.full = mug.scale.clone();
  paper.scale.setScalar(0);
  mug.scale.setScalar(0);

  return { root, hips, torso, head, shA, elA, shB, elB, hipA, knA, hipB, knB, paper, mug };
}

/* ---------- posing ---------- */

export type Mode = "seated" | "walking" | "standing";

export interface PoseState {
  mode: Mode;
  activity: Activity;
  /** seconds since the agent last completed (for the cheer) */
  sinceDone: number;
  walkPhase: number;
  carrying: boolean;
  /** individual offset so people don't move in sync */
  ph: number;
  /** head turn toward someone, radians relative to the body; null = none */
  attention: number | null;
}

type Targets = {
  hipsY: number;
  torsoX: number;
  headX: number;
  headY: number;
  headZ: number;
  shAx: number;
  shAz: number;
  elAx: number;
  shBx: number;
  shBz: number;
  elBx: number;
  hipAx: number;
  knAx: number;
  hipBx: number;
  knBx: number;
};

const S = Math.sin;
const HALF = Math.PI / 2;

function targets(p: PoseState, t: number): Targets {
  const ph = p.ph;
  const seated = p.mode === "seated";
  const o: Targets = {
    hipsY: seated ? 0.5 : 0.84,
    torsoX: 0,
    headX: 0,
    headY: 0,
    headZ: 0,
    shAx: -0.12,
    shAz: 0.06,
    elAx: -0.15,
    shBx: -0.12,
    shBz: -0.06,
    elBx: -0.15,
    hipAx: seated ? -HALF : 0,
    knAx: seated ? HALF : 0,
    hipBx: seated ? -HALF : 0,
    knBx: seated ? HALF : 0,
  };

  if (p.mode === "walking") {
    const w = p.walkPhase;
    o.hipsY = 0.84 + 0.025 * Math.abs(S(w));
    o.hipAx = 0.5 * S(w);
    o.hipBx = -0.5 * S(w);
    o.knAx = 0.6 * Math.max(0, S(w + 1.1));
    o.knBx = 0.6 * Math.max(0, S(w + 1.1 + Math.PI));
    o.torsoX = 0.05;
    o.shAx = -0.4 * S(w);
    o.shBx = 0.4 * S(w);
    o.elAx = -0.3;
    o.elBx = -0.3;
    if (p.carrying) {
      o.shAx = -0.6;
      o.elAx = -0.95;
    }
    return o;
  }

  if (p.mode === "standing") {
    if (p.activity === "sip") {
      const up = S(t * 0.8 + ph) > 0.72;
      o.shBx = up ? -0.85 : -0.55;
      o.shBz = 0.18;
      o.elBx = up ? -2.05 : -1.5;
      o.headX = up ? -0.12 : 0.02;
      o.headY = 0.25 * S(t * 0.5 + ph);
      return o;
    }
    // talking with a colleague
    o.shAx = -0.4 + 0.25 * S(t * 2.2 + ph);
    o.shAz = 0.12;
    o.elAx = -1.0 + 0.2 * S(t * 2.2 + ph);
    o.headX = 0.06 * S(t * 2.5 + ph);
    if (p.carrying) {
      o.shAx = -1.05;
      o.elAx = -0.35;
    }
    return o;
  }

  // seated activities
  const look = (amp: number, speed: number) => amp * S(t * speed + ph);
  switch (p.activity) {
    case "type": {
      const burst = S(t * 0.9 + ph) > -0.35 ? 1 : 0.15;
      o.torsoX = 0.1;
      o.headX = 0.12 + 0.03 * S(t * 2.1 + ph);
      o.shAx = -0.75;
      o.shAz = -0.12;
      o.elAx = -0.95 + 0.08 * burst * S(t * 15 + ph);
      o.shBx = -0.75;
      o.shBz = 0.12;
      o.elBx = -0.95 + 0.08 * burst * S(t * 15 + ph + Math.PI);
      break;
    }
    case "read":
      o.torsoX = 0.14;
      o.headX = 0.18;
      o.headY = look(0.22, 0.8);
      o.shAx = -0.45;
      o.shAz = -0.18;
      o.elAx = -1.15;
      o.shBx = -0.72;
      o.shBz = 0.1;
      o.elBx = -0.85 + 0.05 * S(t * 3 + ph);
      break;
    case "analyze": {
      const pointing = (t + ph * 2) % 5 < 0.9;
      o.torsoX = 0.06;
      o.headZ = 0.1;
      o.headX = 0.08 + 0.04 * S(t * 1.3 + ph);
      o.shAx = -0.55;
      o.shAz = -0.35;
      o.elAx = -2.25;
      o.shBx = pointing ? -1.35 : -0.7;
      o.shBz = 0.1;
      o.elBx = pointing ? -0.25 : -0.9;
      break;
    }
    case "click":
      o.torsoX = 0.1;
      o.headX = 0.12;
      o.headY = look(0.08, 1.1);
      o.shAx = -0.55;
      o.shAz = -0.15;
      o.elAx = -1.05;
      o.shBx = -0.72 + 0.05 * S(t * 5 + ph);
      o.shBz = 0.12 + 0.05 * Math.cos(t * 5 + ph);
      o.elBx = -0.9 + 0.05 * S(t * 5 + ph + 1);
      break;
    case "queued":
      o.headX = 0.05;
      o.headY = look(0.35, 0.35);
      o.shAx = -0.5;
      o.shAz = -0.15;
      o.elAx = -0.9;
      o.shBx = -0.5;
      o.shBz = 0.15;
      o.elBx = -0.9 + 0.12 * Math.max(0, S(t * 9 + ph));
      break;
    case "waiting":
      o.headY = look(0.3, 0.6);
      o.shAx = -0.5;
      o.shAz = -0.15;
      o.elAx = -0.9;
      o.shBx = -2.85;
      o.shBz = 0.1 + 0.14 * S(t * 3 + ph);
      o.elBx = -0.3;
      break;
    case "done":
      if (p.sinceDone < 1.8) {
        const hop = Math.abs(S(t * 9));
        o.hipsY = 0.5 + 0.04 * hop;
        o.shAx = -2.8;
        o.shAz = 0.35;
        o.shBx = -2.8;
        o.shBz = -0.35;
        o.elAx = -0.2;
        o.elBx = -0.2;
        o.headX = -0.15;
      } else {
        o.torsoX = -0.16;
        o.shAx = -2.5;
        o.shAz = 0.75;
        o.elAx = -2.3;
        o.shBx = -2.5;
        o.shBz = -0.75;
        o.elBx = -2.3;
        o.headX = -0.1;
        o.headY = look(0.2, 0.3);
      }
      break;
    case "failed": {
      const shake = S(t * 0.7 + ph) > 0.2 ? 1 : 0;
      o.torsoX = 0.25;
      o.headX = 0.35;
      o.headY = 0.15 * shake * S(t * 2.6);
      o.shAx = -1.0;
      o.shAz = -0.25;
      o.elAx = -1.9;
      o.shBx = -1.0;
      o.shBz = 0.25;
      o.elBx = -1.9;
      break;
    }
    default: {
      // idle: lean back, look around, stretch now and then
      const cycle = (t + ph * 3) % 13;
      o.torsoX = -0.08;
      o.headY = look(0.4, 0.4);
      o.shAx = -0.35;
      o.shAz = -0.12;
      o.elAx = -0.7;
      o.shBx = -0.35;
      o.shBz = 0.12;
      o.elBx = -0.7;
      if (cycle < 1.6) {
        o.shAx = -2.9;
        o.shAz = 0.15;
        o.shBx = -2.9;
        o.shBz = -0.15;
        o.elAx = 0;
        o.elBx = 0;
        o.torsoX = -0.18;
        o.headX = -0.2;
      }
    }
  }
  if (p.attention !== null) {
    o.headY = Math.max(-1, Math.min(1, p.attention));
    o.headX = 0;
  }
  return o;
}

const NONE = new THREE.Vector3(0, 0, 0);

function damp(cur: number, to: number, k: number) {
  return cur + (to - cur) * k;
}

/** Moves every joint toward the pose for `p`. `t` is seconds; `dt` the frame delta. */
export function pose(r: Rig, p: PoseState, t: number, dt: number) {
  const g = targets(p, t);
  const k = 1 - Math.exp(-dt * (p.mode === "walking" ? 16 : 9));
  r.hips.position.y = damp(r.hips.position.y, g.hipsY, k);
  r.torso.rotation.x = damp(r.torso.rotation.x, g.torsoX, k);
  r.head.rotation.x = damp(r.head.rotation.x, g.headX, k);
  r.head.rotation.y = damp(r.head.rotation.y, g.headY, k);
  r.head.rotation.z = damp(r.head.rotation.z, g.headZ, k);
  r.shA.rotation.x = damp(r.shA.rotation.x, g.shAx, k);
  r.shA.rotation.z = damp(r.shA.rotation.z, g.shAz, k);
  r.elA.rotation.x = damp(r.elA.rotation.x, g.elAx, k);
  r.shB.rotation.x = damp(r.shB.rotation.x, g.shBx, k);
  r.shB.rotation.z = damp(r.shB.rotation.z, g.shBz, k);
  r.elB.rotation.x = damp(r.elB.rotation.x, g.elBx, k);
  r.hipA.rotation.x = damp(r.hipA.rotation.x, g.hipAx, k);
  r.knA.rotation.x = damp(r.knA.rotation.x, g.knAx, k);
  r.hipB.rotation.x = damp(r.hipB.rotation.x, g.hipBx, k);
  r.knB.rotation.x = damp(r.knB.rotation.x, g.knBx, k);

  const showPaper = p.carrying;
  const showMug = p.mode === "standing" && p.activity === "sip";
  r.paper.scale.copy(showPaper ? (r.paper.userData.full as THREE.Vector3) : NONE);
  r.mug.scale.copy(showMug ? (r.mug.userData.full as THREE.Vector3) : NONE);
}
