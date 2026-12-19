"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, CameraControlsImpl, PerformanceMonitor } from "@react-three/drei";
import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { shade, skinHair } from "../landing/ap/agent-looks";
import { Batch, blobTexture, inkMaterial } from "./batch";
import { animateScreen, buildScreens, buildStatic } from "./furniture";
import {
  DEPARTMENTS,
  DESKS,
  LOUNGE,
  LOUNGE_AREA,
  LOUNGE_SPOTS,
  LOUNGE_TABLE,
  OFFICE_KEYS,
  STATUS_COLOR,
  WEAR,
  activityFor,
  aislePoint,
  areaOf,
  route,
  visitSpot,
  type AgentState,
  type DeptKey,
  type OfficeSnapshot,
  type OfficeStatus,
  type Pt,
} from "./office-data";
import { LABEL_ANCHORS, type LabelMap } from "./OfficeLabels";
import { buildPerson, pose, type Mode, type Rig } from "./rig";

export interface CameraApi {
  zoom: (step: number) => void;
  overview: () => void;
}

export interface SceneProps {
  snap: OfficeSnapshot;
  selected: string | null;
  dept: DeptKey | null;
  onHover: (key: string | null) => void;
  /** DOM labels the scene positions every frame */
  labels: LabelMap;
  /** desks close enough to the camera for full labels, comma separated */
  onNear: (keys: string) => void;
  onSelect: (key: string) => void;
  onDept: (key: DeptKey) => void;
  engaged: boolean;
  active: boolean;
  calm: boolean;
  /** the info panel covers part of the canvas: "right" on wide screens, "bottom" on phones */
  panelSide: "right" | "bottom";
  apiRef: MutableRefObject<CameraApi | null>;
  onReady: () => void;
}

const OFFICE_BOX = new THREE.Box3(new THREE.Vector3(-19, 0, -11.4), new THREE.Vector3(19, 2.2, 10.7));
const BOUNDS = new THREE.Box3(new THREE.Vector3(-23, 0, -14), new THREE.Vector3(23, 8, 14));

const SCREEN: Record<OfficeStatus, string> = {
  working: "#1f2a63",
  queued: "#3b2f17",
  waiting: "#33204a",
  completed: "#10372a",
  failed: "#4a1616",
  idle: "#2a2d36",
  paused: "#2a2d36",
  off: "#121318",
};
const RING: Record<OfficeStatus, string> = { ...STATUS_COLOR, idle: "#c9c8c2", paused: "#c9c8c2", off: "#d9d8d2" };

const BUSY = new Set<OfficeStatus>(["working", "queued", "waiting", "failed"]);

/* ---------- walkers: where each person is and what they are doing ---------- */

interface Walker {
  key: string;
  rig: Rig;
  seat: Pt & { face: number };
  x: number;
  z: number;
  rot: number;
  rotTo: number;
  mode: Mode;
  path: Pt[];
  trail: Pt[];
  goal: "visit" | "lounge" | "home" | null;
  visit: string | null;
  spot: number;
  standUntil: number;
  standAct: "talk" | "sip";
  walkPhase: number;
  carrying: boolean;
  ph: number;
  doneAt: number;
  last: OfficeStatus;
  nextTrip: number;
  attention: number | null;
}

const SPEED = 2.4;

/* ---------- little effects: paper planes for hand-offs, confetti, steam ---------- */

const PLANES = 4;
const TRAIL = 7;
const CONFETTI = 48;
const BURST = 12;
const PUFFS = 3;
const CONFETTI_COLORS = ["#f5c542", "#3d4bf2", "#e0457b", "#16a36a", "#ff8a3d"];

interface Flight {
  slot: number;
  start: number;
  dur: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
  arc: number;
}

interface Bit {
  obj: THREE.Object3D;
  p: THREE.Vector3;
  v: THREE.Vector3;
  spin: THREE.Vector3;
  born: number;
}

const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));

function flightPoint(f: Flight, u: number, out: THREE.Vector3) {
  out.lerpVectors(f.a, f.b, u);
  out.y += f.arc * 4 * u * (1 - u);
  return out;
}

/** Where a hand-off leaves from or lands: just above the keyboard. */
function deskPoint(key: string, y: number) {
  const d = DESKS[key];
  return new THREE.Vector3(d.seatX, y, d.seatZ + (d.deskZ - d.seatZ) * 0.55);
}

function angleTo(a: number, b: number, k: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

function goHome(w: Walker, spots: (string | null)[]) {
  if (w.mode === "seated" || w.goal === "home") return;
  const back = [...w.trail].reverse();
  if (back.length && Math.hypot(back[0].x - w.x, back[0].z - w.z) < 0.05) back.shift();
  w.path = [...back, { x: w.seat.x, z: w.seat.z }];
  w.trail = [];
  w.goal = "home";
  w.mode = "walking";
  w.carrying = false;
  w.visit = null;
  if (w.spot >= 0) spots[w.spot] = null;
  w.spot = -1;
}

/* ---------- the canvas ---------- */

export default function OfficeCanvas(props: SceneProps) {
  const [dpr, setDpr] = useState(() => (typeof window === "undefined" ? 1.5 : Math.min(1.75, window.devicePixelRatio || 1)));
  return (
    <Canvas
      className="ow-canvas"
      dpr={[1, dpr]}
      flat
      camera={{ fov: 30, near: 0.5, far: 220, position: [0, 34, 30] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={props.active ? "always" : "never"}
      onCreated={() => props.onReady()}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(Math.min(1.75, window.devicePixelRatio || 1))}
        onFallback={() => setDpr(1)}
      />
      <hemisphereLight args={["#ffffff", "#d9d4c7", 2.1]} />
      <directionalLight position={[10, 18, 9]} intensity={1.5} />
      <World {...props} />
    </Canvas>
  );
}

function World(p: SceneProps) {
  const snapRef = useRef(p.snap);
  snapRef.current = p.snap;
  const calmRef = useRef(p.calm);
  calmRef.current = p.calm;

  const mats = useMemo(
    () => ({
      lambert: new THREE.MeshLambertMaterial({ color: "#ffffff" }),
      basic: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
      ink: inkMaterial(),
    }),
    [],
  );

  const stat = useMemo(() => {
    const b = new Batch(mats.lambert, mats.basic, mats.ink);
    buildStatic(b);
    return b.build();
  }, [mats]);

  const dyn = useMemo(() => {
    const b = new Batch(mats.lambert, mats.basic, mats.ink);
    const screens = buildScreens(b);
    const board = new THREE.Object3D();
    const runBars = [0, 1, 2, 3].map((i) => ({
      track: b.add(board, "glowBox", "#e8e7e1", [LOUNGE.cx - 4.3, 1.82 - i * 0.26, LOUNGE.cz + 2.44], [1.9, 0.07, 0.01]),
      fill: b.add(board, "glowBox", "#3d4bf2", [LOUNGE.cx - 4.3, 1.82 - i * 0.26, LOUNGE.cz + 2.445], [0.01, 0.07, 0.012]),
    }));
    const rigs: Record<string, Rig> = {};
    for (const key of OFFICE_KEYS) {
      const { skin, hair } = skinHair(key);
      rigs[key] = buildPerson(b, WEAR[key], skin, hair);
    }
    // paper planes (a flattened cone with a keel) and the dotted line they leave behind
    const fx = new THREE.Object3D();
    const planes = Array.from({ length: PLANES }, () => {
      const root = new THREE.Object3D();
      b.add(root, "cone", "#ffffff", [0, 0, 0], [0.34, 0.6, 0.045], [Math.PI / 2, 0, 0]);
      b.add(root, "box", "#e6e7f2", [0, -0.035, -0.06], [0.02, 0.06, 0.34]);
      root.scale.setScalar(0);
      return root;
    });
    const trails = planes.map(() => Array.from({ length: TRAIL }, () => b.add(fx, "glowSphere", "#2b2b2e", [0, -5, 0], 0)));
    const bits: Bit[] = Array.from({ length: CONFETTI }, (_, i) => ({
      obj: b.add(fx, "glowBox", CONFETTI_COLORS[i % CONFETTI_COLORS.length], [0, -5, 0], 0),
      p: new THREE.Vector3(0, -5, 0),
      v: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      born: -99,
    }));
    const puffs = Array.from({ length: PUFFS }, () => b.add(fx, "sphere", "#ffffff", [0, -5, 0], 0, undefined, true));
    const meshes = b.build();
    return { b, screens, rigs, meshes, board, runBars, fx, planes, trails, bits, puffs };
  }, [mats]);

  const walkers = useRef<Record<string, Walker> | null>(null);
  if (!walkers.current) {
    const out: Record<string, Walker> = {};
    OFFICE_KEYS.forEach((key, i) => {
      const d = DESKS[key];
      const st = p.snap.agents[key]?.status ?? "idle";
      out[key] = {
        key,
        rig: dyn.rigs[key],
        seat: { x: d.seatX, z: d.seatZ, face: d.face },
        x: d.seatX,
        z: d.seatZ,
        rot: d.face,
        rotTo: d.face,
        mode: "seated",
        path: [],
        trail: [],
        goal: null,
        visit: null,
        spot: -1,
        standUntil: 0,
        standAct: "talk",
        walkPhase: 0,
        carrying: false,
        ph: (i * 1.37) % 6.28,
        doneAt: -10,
        last: st,
        nextTrip: 6 + ((i * 7.3) % 30),
        attention: null,
      };
    });
    walkers.current = out;
  }
  const spots = useRef<(string | null)[]>(LOUNGE_SPOTS.map(() => null));
  const seen = useRef<Set<string>>(new Set(p.snap.handoffs.map((h) => h.id)));
  const lastScreen = useRef<Record<string, string>>({});
  const flights = useRef<Flight[]>([]);
  const nextBit = useRef(0);
  const inkRes = useMemo(() => new THREE.Vector2(), []);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  // instanced extras: status rings, soft shadows under people and desks
  const extras = useMemo(() => {
    const tex = blobTexture();
    const ring = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.66, 0.8, 40),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }),
      OFFICE_KEYS.length,
    );
    const shadowMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    const people = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), shadowMat, OFFICE_KEYS.length);
    const desks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), shadowMat, OFFICE_KEYS.length);
    const m = new THREE.Object3D();
    OFFICE_KEYS.forEach((key, i) => {
      const d = DESKS[key];
      m.position.set(d.deskX, 0.006, (d.deskZ + d.seatZ) / 2);
      m.rotation.set(-Math.PI / 2, 0, 0);
      m.scale.set(2.9, 2.3, 1);
      m.updateMatrix();
      desks.setMatrixAt(i, m.matrix);
      ring.setColorAt(i, new THREE.Color(RING.idle));
    });
    for (const mesh of [ring, people, desks]) {
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
    }
    return { ring, people, desks, m };
  }, []);

  useEffect(
    () => () => {
      dyn.b.dispose();
      for (const mesh of stat) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [dyn, stat],
  );

  const ringColor = useRef<Record<string, OfficeStatus>>({});
  const controls = useRef<CameraControlsImpl | null>(null);
  const nearRef = useRef("");
  const lastLod = useRef(0);
  const proj = useMemo(() => new THREE.Vector3(), []);
  const placed = useRef<Record<string, string>>({});
  const frameN = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const calm = calmRef.current;
    const clock = state.clock.elapsedTime;
    const t = calm ? 0 : clock;
    const snap = snapRef.current;
    const W = walkers.current!;
    const c = controls.current;
    const dist = c ? c.distance : 40;
    const far = dist > 44;
    frameN.current += 1;

    // ink outlines: about 1px from far away, about 2px up close
    state.gl.getDrawingBufferSize(inkRes);
    mats.ink.uniforms.uRes.value.copy(inkRes);
    mats.ink.uniforms.uWidth.value = THREE.MathUtils.clamp(2.3 - (dist - 8) * 0.03, 1.1, 2.2) * state.viewport.dpr;

    // hand-offs start a walk to the next agent's desk
    for (const h of snap.handoffs) {
      if (seen.current.has(h.id)) continue;
      seen.current.add(h.id);
      if (!calm && DESKS[h.from] && DESKS[h.to] && h.from !== h.to) {
        const a = deskPoint(h.from, 1.15);
        const bb = deskPoint(h.to, 0.95);
        const d = a.distanceTo(bb);
        const used = new Set(flights.current.map((f) => f.slot));
        let slot = [...Array(PLANES).keys()].find((i) => !used.has(i));
        if (slot === undefined) {
          slot = flights.current[0].slot;
          flights.current.shift();
        }
        flights.current.push({ slot, start: clock, dur: 1.1 + d * 0.05, a, b: bb, arc: 1.1 + d * 0.09 });
      }
      const w = W[h.from];
      if (!w || calm || w.mode !== "seated" || !DESKS[h.to]) continue;
      const start = aislePoint(w.key);
      w.path = [start, ...route(start, areaOf(w.key), visitSpot(h.to), DESKS[h.to].aisleZ, areaOf(h.to))];
      w.trail = [];
      w.goal = "visit";
      w.visit = h.to;
      w.mode = "walking";
      w.carrying = true;
    }

    let out = 0;
    for (const key of OFFICE_KEYS) if (W[key].mode !== "seated") out += 1;

    for (const key of OFFICE_KEYS) {
      const w = W[key];
      const a: AgentState | undefined = snap.agents[key];
      const st: OfficeStatus = a?.status ?? "idle";
      if (st !== w.last) {
        if (st === "completed") {
          w.doneAt = clock;
          if (!calm) {
            const d = DESKS[key];
            for (let k = 0; k < BURST; k += 1) {
              const bit = dyn.bits[nextBit.current];
              nextBit.current = (nextBit.current + 1) % CONFETTI;
              const ang = (k / BURST) * Math.PI * 2 + Math.random() * 0.4;
              const sp = 0.8 + Math.random() * 1.1;
              bit.p.set(d.seatX, 2.1, d.seatZ);
              bit.v.set(Math.cos(ang) * sp, 2.6 + Math.random() * 1.6, Math.sin(ang) * sp);
              bit.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
              bit.obj.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
              bit.born = clock;
            }
          }
        }
        if (st === "idle") w.nextTrip = clock + 8 + ((w.ph * 13) % 25);
        w.last = st;
      }
      if (BUSY.has(st) && w.mode !== "seated") goHome(w, spots.current);
      if (calm && w.mode !== "seated") {
        w.mode = "seated";
        w.path = [];
        w.trail = [];
        w.goal = null;
        w.carrying = false;
        if (w.spot >= 0) spots.current[w.spot] = null;
        w.spot = -1;
      }

      if (w.mode === "seated") {
        w.x = w.seat.x;
        w.z = w.seat.z;
        w.rotTo = w.seat.face;
        if (!calm && st === "idle" && clock > w.nextTrip && out < 3) {
          const free = spots.current.findIndex((s) => s === null);
          w.nextTrip = clock + 20 + ((w.ph * 31) % 30);
          if (free >= 0) {
            spots.current[free] = key;
            const start = aislePoint(key);
            const spot = LOUNGE_SPOTS[free];
            w.spot = free;
            w.path = [start, ...route(start, areaOf(key), spot, spot.z, LOUNGE_AREA)];
            w.trail = [];
            w.goal = "lounge";
            w.mode = "walking";
            out += 1;
          }
        }
      } else if (w.mode === "walking") {
        let left = SPEED * dt;
        while (left > 0 && w.path.length) {
          const tgt = w.path[0];
          const dx = tgt.x - w.x;
          const dz = tgt.z - w.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.001) w.rotTo = Math.atan2(dx, dz);
          if (d <= left) {
            w.x = tgt.x;
            w.z = tgt.z;
            left -= d;
            w.trail.push(w.path.shift()!);
          } else {
            w.x += (dx / d) * left;
            w.z += (dz / d) * left;
            left = 0;
          }
        }
        w.walkPhase += dt * 9.5;
        if (!w.path.length) {
          if (w.goal === "home" || w.goal === null) {
            w.mode = "seated";
            w.goal = null;
            w.trail = [];
          } else if (w.goal === "visit" && w.visit) {
            w.mode = "standing";
            w.standAct = "talk";
            w.standUntil = clock + 2.8;
            const s = DESKS[w.visit];
            w.rotTo = Math.atan2(s.seatX - w.x, s.seatZ - w.z);
          } else if (w.goal === "lounge") {
            w.mode = "standing";
            w.standAct = "sip";
            w.carrying = false;
            w.standUntil = clock + 6 + ((w.ph * 7) % 5);
            w.rotTo = Math.atan2(LOUNGE_TABLE.x - w.x, LOUNGE_TABLE.z - w.z);
          }
        }
      } else if (clock > w.standUntil) {
        goHome(w, spots.current);
      }
      w.rot = angleTo(w.rot, w.rotTo, 1 - Math.exp(-dt * 10));
      w.attention = null;
    }

    // whoever is being visited turns to the visitor
    for (const key of OFFICE_KEYS) {
      const v = W[key];
      if (v.mode !== "standing" || v.goal !== "visit" || !v.visit) continue;
      const host = W[v.visit];
      if (!host || host.mode !== "seated") continue;
      let ang = Math.atan2(v.x - host.x, v.z - host.z) - host.rot;
      while (ang > Math.PI) ang -= Math.PI * 2;
      while (ang < -Math.PI) ang += Math.PI * 2;
      host.attention = ang;
    }

    // pose people (half rate when far away), screens, rings, shadows
    const poseNow = !far || frameN.current % 2 === 0;
    const m = extras.m;
    OFFICE_KEYS.forEach((key, i) => {
      const w = W[key];
      const a = snap.agents[key];
      const st: OfficeStatus = a?.status ?? "idle";
      const rig = w.rig;
      const hidden = st === "off";
      if (poseNow) {
        pose(
          rig,
          {
            mode: w.mode,
            activity: w.mode === "seated" ? activityFor(key, st, a?.stepKey ?? null) : w.mode === "standing" ? w.standAct : "idle",
            sinceDone: clock - w.doneAt,
            walkPhase: w.walkPhase,
            carrying: w.carrying,
            ph: w.ph,
            attention: w.attention,
          },
          t,
          far ? dt * 2 : dt,
        );
      }
      rig.root.position.set(w.x, 0, w.z);
      rig.root.rotation.y = w.rot;
      rig.root.scale.setScalar(hidden ? 0 : 1);
      rig.root.updateMatrixWorld(true);

      // screen
      const sc = dyn.screens[key];
      if (lastScreen.current[key] !== st) {
        dyn.b.setColor(sc.face, SCREEN[st]);
        dyn.b.setColor(sc.bar, STATUS_COLOR[st]);
        lastScreen.current[key] = st;
      }
      animateScreen(dyn.b, sc, st === "working", t, w.ph);
      const pr = a?.progress;
      const frac = st === "completed" ? 1 : pr && pr.total ? Math.min(1, pr.done / pr.total) : 0;
      const showBar = st === "working" || st === "queued" || st === "completed" || st === "failed" || st === "waiting";
      const bw = Math.max(0.03, 0.58 * frac);
      sc.bar.scale.set(showBar ? bw : 0, 0.03, 0.004);
      sc.bar.position.x = -0.29 + bw / 2;
      sc.group.updateMatrixWorld(true);

      // status ring
      if (ringColor.current[key] !== st) {
        extras.ring.setColorAt(i, new THREE.Color(RING[st]));
        if (extras.ring.instanceColor) extras.ring.instanceColor.needsUpdate = true;
        ringColor.current[key] = st;
      }
      const pulse = st === "working" && !calm ? 1 + 0.07 * Math.sin(clock * 4 + w.ph) : 1;
      m.position.set(w.seat.x, 0.012, w.seat.z);
      m.rotation.set(-Math.PI / 2, 0, 0);
      m.scale.setScalar(hidden ? 0 : pulse);
      m.updateMatrix();
      extras.ring.setMatrixAt(i, m.matrix);

      m.position.set(w.x, 0.009, w.z);
      m.scale.set(hidden ? 0 : 1.05, hidden ? 0 : 1.05, 1);
      m.updateMatrix();
      extras.people.setMatrixAt(i, m.matrix);
    });
    extras.ring.instanceMatrix.needsUpdate = true;
    extras.people.instanceMatrix.needsUpdate = true;

    // run board in the lounge
    dyn.runBars.forEach((rb, i) => {
      const r = snap.runs[i];
      if (!r) {
        rb.track.scale.set(0, 0, 0);
        rb.fill.scale.set(0, 0, 0);
      } else {
        rb.track.scale.set(1.9, 0.07, 0.01);
        const f = r.total ? Math.min(1, r.done / r.total) : 0;
        const wd = Math.max(0.04, 1.9 * f);
        rb.fill.scale.set(wd, 0.07, 0.012);
        rb.fill.position.x = LOUNGE.cx - 4.3 - 0.95 + wd / 2;
        dyn.b.setColor(rb.fill, r.status === "failed" ? STATUS_COLOR.failed : r.status === "done" ? STATUS_COLOR.completed : STATUS_COLOR.working);
      }
    });
    dyn.board.updateMatrixWorld(true);

    // paper planes along their arcs, with a dotted trail
    flights.current = flights.current.filter((f) => clock - f.start < f.dur);
    dyn.planes.forEach((root, slot) => {
      const f = flights.current.find((x) => x.slot === slot);
      const dots = dyn.trails[slot];
      if (!f || calm) {
        root.scale.setScalar(0);
        root.updateMatrixWorld(true);
        dots.forEach((d) => d.scale.setScalar(0));
        return;
      }
      const raw = (clock - f.start) / f.dur;
      const u = ease(raw);
      flightPoint(f, u, tmp.a);
      flightPoint(f, Math.min(1, u + 0.02), tmp.b);
      root.position.copy(tmp.a);
      if (tmp.b.distanceToSquared(tmp.a) > 1e-8) root.lookAt(tmp.b);
      root.rotateZ(Math.sin(raw * Math.PI * 2) * 0.35);
      root.scale.setScalar(raw > 0.92 ? Math.max(0, (1 - raw) / 0.08) : 1);
      root.updateMatrixWorld(true);
      dots.forEach((d, k) => {
        const uk = ease(raw - (k + 1) * 0.045);
        if (raw - (k + 1) * 0.045 <= 0) {
          d.scale.setScalar(0);
          return;
        }
        flightPoint(f, uk, d.position);
        d.scale.setScalar(0.055 * (1 - k / TRAIL));
      });
    });

    // confetti: thrown up, falls, rests on the floor for a moment, then goes
    for (const bit of dyn.bits) {
      const age = clock - bit.born;
      if (age > 2.2 || calm) {
        if (bit.obj.scale.x !== 0) bit.obj.scale.setScalar(0);
        continue;
      }
      if (bit.p.y > 0.03) {
        bit.v.y -= 7 * dt;
        bit.p.addScaledVector(bit.v, dt);
        bit.obj.rotation.x += bit.spin.x * dt;
        bit.obj.rotation.y += bit.spin.y * dt;
        bit.obj.rotation.z += bit.spin.z * dt;
        if (bit.p.y <= 0.03) {
          bit.p.y = 0.03;
          bit.obj.rotation.set(Math.PI / 2 * Math.round(bit.obj.rotation.x / (Math.PI / 2)), bit.obj.rotation.y, 0);
        }
      }
      bit.obj.position.copy(bit.p);
      const k = age > 1.8 ? (2.2 - age) / 0.4 : 1;
      bit.obj.scale.set(0.11 * k, 0.016 * k, 0.07 * k);
    }

    // steam from the coffee machine
    dyn.puffs.forEach((pf, i) => {
      if (calm) {
        pf.scale.setScalar(0);
        return;
      }
      const k = ((clock * 0.42 + i / PUFFS) % 1 + 1) % 1;
      pf.position.set(LOUNGE.cx + 4.8 + Math.sin(clock * 1.7 + i * 2) * 0.06, 1.12 + k * 0.85, LOUNGE.cz + 2.55);
      pf.scale.setScalar((0.07 + 0.13 * k) * (k > 0.7 ? (1 - k) / 0.3 : 1));
    });
    dyn.fx.updateMatrixWorld(true);

    dyn.b.hideFine = far;
    dyn.b.sync();

    // which desks are close enough for full labels (checked a few times a second)
    if (clock - lastLod.current > 0.25) {
      lastLod.current = clock;
      const cam = state.camera.position;
      const near = OFFICE_KEYS.filter((k) => {
        const d = DESKS[k];
        return Math.hypot(cam.x - d.seatX, cam.y - 1.5, cam.z - d.seatZ) < 17;
      }).join(",");
      if (near !== nearRef.current) {
        nearRef.current = near;
        p.onNear(near);
      }
    }

    // move the DOM labels over their desks
    const { width, height } = state.size;
    for (const a of LABEL_ANCHORS) {
      const el = p.labels.current.get(a.id);
      if (!el) continue;
      const at = a.full && el.dataset.mode === "full" ? a.full : a;
      proj.set(at.x, at.y, at.z).project(state.camera);
      const off = proj.z > 1 || proj.x < -1.2 || proj.x > 1.2 || proj.y < -1.2 || proj.y > 1.2;
      let x = Math.round(((proj.x + 1) / 2) * width);
      const y = Math.round(((1 - proj.y) / 2) * height);
      if (at.side === "center" && !off) {
        // department signs stay fully inside the frame (the portrait view puts some at the edge)
        const half = el.offsetWidth / 2 + 6;
        x = Math.round(Math.min(Math.max(x, half), Math.max(half, width - half)));
      }
      const key = off ? "off" : `${x},${y},${at.side}`;
      if (placed.current[a.id] === key) continue;
      placed.current[a.id] = key;
      el.style.visibility = off ? "hidden" : "visible";
      const shift = at.side === "above" ? "translate(-50%, calc(-100% - 4px))" : at.side === "below" ? "translate(-50%, 4px)" : "translate(-50%, -50%)";
      el.style.transform = `translate3d(${x}px, ${y}px, 0) ${shift}`;
      el.style.zIndex = String(Math.round((1 - proj.z) * 100000));
    }
  });

  return (
    <>
      <Floor onDept={p.onDept} />
      {stat.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      {dyn.meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <primitive object={extras.desks} />
      <primitive object={extras.people} />
      <primitive object={extras.ring} />
      <Hitboxes onSelect={p.onSelect} onHover={p.onHover} />
      <CameraRig controls={controls} {...p} />
    </>
  );
}

/* ---------- floor, rugs, click targets ---------- */

function Floor({ onDept }: { onDept: (k: DeptKey) => void }) {
  const click = (k: DeptKey) => (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    onDept(k);
  };
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -0.3]}>
        <planeGeometry args={[40, 22.6]} />
        <meshLambertMaterial color="#f1eee6" />
      </mesh>
      {DEPARTMENTS.map((d) => (
        <group key={d.key}>
          <mesh rotation-x={-Math.PI / 2} position={[d.cx, 0.002, d.cz]}>
            <planeGeometry args={[10.7, 9.5]} />
            <meshLambertMaterial color={shade(d.tint, -0.07)} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[d.cx, 0.004, d.cz]} onClick={click(d.key)}>
            <planeGeometry args={[10.4, 9.2]} />
            <meshLambertMaterial color={d.tint} />
          </mesh>
        </group>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[LOUNGE.cx, 0.004, LOUNGE.cz + 0.6]}>
        <circleGeometry args={[3.2, 48]} />
        <meshLambertMaterial color="#e9e1d2" />
      </mesh>
      <WindowLight />
    </group>
  );
}

/** Warm sunlight falling through the six back windows, with the window bars' shadows. */
function WindowLight() {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.PlaneGeometry(4.2, 2.4, 1, 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i += 1) pos.setX(i, pos.getX(i) + (pos.getZ(i) + 1.2) * 0.55);
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const x = c.getContext("2d")!;
    const grd = x.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, "rgba(255,226,150,0.55)");
    grd.addColorStop(1, "rgba(255,226,150,0)");
    x.fillStyle = grd;
    x.fillRect(0, 0, 128, 64);
    x.clearRect(41, 0, 4, 64);
    x.clearRect(84, 0, 4, 64);
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    return { geo: g, mat: m };
  }, []);
  return (
    <group>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} geometry={geo} material={mat} position={[-15.5 + i * 6.2, 0.007, -9.9]} renderOrder={1} />
      ))}
    </group>
  );
}

const Hitboxes = memo(function Hitboxes({ onSelect, onHover }: { onSelect: (k: string) => void; onHover: (k: string | null) => void }) {
  const gl = useThree((s) => s.gl);
  const geo = useMemo(() => new THREE.BoxGeometry(2.3, 2.3, 2.5), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);
  return (
    <group>
      {OFFICE_KEYS.map((key) => {
        const d = DESKS[key];
        return (
          <mesh
            key={key}
            geometry={geo}
            material={mat}
            position={[d.seatX, 1.15, (d.deskZ + d.seatZ) / 2]}
            onClick={(e) => {
              if (e.delta > 6) return;
              e.stopPropagation();
              onSelect(key);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(key);
              gl.domElement.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              onHover(null);
              gl.domElement.style.cursor = "";
            }}
          />
        );
      })}
    </group>
  );
});

/* ---------- camera ---------- */

function CameraRig({ controls, ...p }: SceneProps & { controls: MutableRefObject<CameraControlsImpl | null> }) {
  const size = useThree((s) => s.size);
  const portrait = size.width / Math.max(1, size.height) < 0.95;
  const saved = useRef<{ pos: THREE.Vector3; tgt: THREE.Vector3 } | null>(null);
  const prevSel = useRef<string | null>(null);
  const anim = !p.calm;

  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const probe = useMemo(() => new THREE.PerspectiveCamera(), []);

  /** Camera position that shows the whole box from this angle (fitToBox would snap the angle to 90° steps). */
  const fit = (box: THREE.Box3, az: number, polar: number, padX: number, padY: number) => {
    probe.fov = camera.fov;
    probe.aspect = size.width / Math.max(1, size.height);
    probe.near = camera.near;
    probe.far = camera.far;
    probe.updateProjectionMatrix();
    const center = box.getCenter(new THREE.Vector3());
    const dir = new THREE.Vector3(Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az));
    const corners: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    const v = new THREE.Vector3();
    let lo = 2;
    let hi = 240;
    for (let i = 0; i < 30; i += 1) {
      const d = (lo + hi) / 2;
      probe.position.copy(center).addScaledVector(dir, d);
      probe.lookAt(center);
      probe.updateMatrixWorld();
      const ok = corners.every((c) => {
        v.copy(c).project(probe);
        return v.z < 1 && Math.abs(v.x) <= 1 - padX && Math.abs(v.y) <= 1 - padY;
      });
      if (ok) hi = d;
      else lo = d;
    }
    return { pos: center.clone().addScaledVector(dir, hi), center };
  };

  const lookAt = (pos: THREE.Vector3, tgt: THREE.Vector3, animate: boolean) =>
    controls.current?.setLookAt(pos.x, pos.y, pos.z, tgt.x, tgt.y, tgt.z, animate);

  const overviewFit = () => fit(OFFICE_BOX, portrait ? Math.PI / 2 : 0, portrait ? 0.6 : 0.68, 0.03, portrait ? 0.04 : 0.07);

  const overview = (animate: boolean) => {
    const c = controls.current;
    if (!c) return;
    c.setFocalOffset(0, 0, 0, animate);
    const f = overviewFit();
    lookAt(f.pos, f.center, animate);
  };



  const zoomDept = (key: DeptKey, animate: boolean) => {
    const c = controls.current;
    const d = DEPARTMENTS.find((x) => x.key === key);
    if (!c || !d) return;
    c.setFocalOffset(0, 0, 0, animate);
    const box = new THREE.Box3(new THREE.Vector3(d.cx - 5.2, 0, d.cz - 4.6), new THREE.Vector3(d.cx + 5.2, 2.6, d.cz + 4.6));
    const f = fit(box, c.azimuthAngle, 0.8, 0.04, 0.1);
    lookAt(f.pos, f.center, animate);
  };

  const focus = (key: string, animate: boolean) => {
    const c = controls.current;
    const d = DESKS[key];
    if (!c || !d) return;
    const az = c.azimuthAngle;
    const polar = 0.92;
    const dist = portrait ? 9.5 : 7.8;
    const tx = d.seatX;
    const tz = (d.seatZ + d.deskZ) / 2;
    c.setLookAt(
      tx + Math.sin(polar) * Math.sin(az) * dist,
      0.9 + Math.cos(polar) * dist,
      tz + Math.sin(polar) * Math.cos(az) * dist,
      tx,
      0.9,
      tz,
      animate,
    );
    if (p.panelSide === "right") c.setFocalOffset(size.width > 900 ? 1.6 : 1.1, 0, 0, animate);
    else c.setFocalOffset(0, 1.9, 0, animate);
  };

  useEffect(() => {
    p.apiRef.current = {
      zoom: (step) => controls.current?.dolly(step, anim),
      overview: () => overview(anim),
    };
  });

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    c.setBoundary(BOUNDS);
    overview(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portrait]);

  // the first time the office is on screen, glide in from high up and turned a little
  const introDone = useRef(false);
  const introTimer = useRef<number | null>(null);
  useEffect(() => {
    const c = controls.current;
    if (!c || !p.active || introDone.current) return;
    introDone.current = true;
    if (!anim || p.selected || p.dept) return;
    const f = overviewFit();
    const az = (portrait ? Math.PI / 2 : 0) - 0.8;
    const polar = 0.28;
    const d = Math.min(70, f.pos.distanceTo(f.center) * 1.3);
    const from = f.center.clone().add(new THREE.Vector3(Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az)).multiplyScalar(d));
    c.setLookAt(from.x, from.y, from.z, f.center.x, f.center.y, f.center.z, false);
    c.smoothTime = 1.1;
    lookAt(f.pos, f.center, true);
    introTimer.current = window.setTimeout(() => {
      if (controls.current) controls.current.smoothTime = 0.45;
    }, 2600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.active]);
  useEffect(() => () => {
    if (introTimer.current) window.clearTimeout(introTimer.current);
  }, []);

  useEffect(() => {
    if (p.selected) return;
    if (p.dept) zoomDept(p.dept, anim);
    else if (!saved.current) overview(anim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.dept]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    if (p.selected && !prevSel.current) {
      saved.current = { pos: c.getPosition(new THREE.Vector3()), tgt: c.getTarget(new THREE.Vector3()) };
    }
    if (p.selected) focus(p.selected, anim);
    else if (prevSel.current && saved.current) {
      const s = saved.current;
      c.setFocalOffset(0, 0, 0, anim);
      c.setLookAt(s.pos.x, s.pos.y, s.pos.z, s.tgt.x, s.tgt.y, s.tgt.z, anim);
      saved.current = null;
    }
    prevSel.current = p.selected;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.selected]);

  useEffect(() => {
    if (controls.current) controls.current.enabled = p.engaged;
  }, [p.engaged]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={5}
      maxDistance={72}
      minPolarAngle={0.12}
      maxPolarAngle={1.25}
      smoothTime={0.45}
      dollyToCursor
      mouseButtons={{
        left: CameraControlsImpl.ACTION.ROTATE,
        middle: CameraControlsImpl.ACTION.DOLLY,
        right: CameraControlsImpl.ACTION.TRUCK,
        wheel: CameraControlsImpl.ACTION.DOLLY,
      }}
      touches={{
        one: CameraControlsImpl.ACTION.TOUCH_ROTATE,
        two: CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK,
        three: CameraControlsImpl.ACTION.TOUCH_TRUCK,
      }}
    />
  );
}
