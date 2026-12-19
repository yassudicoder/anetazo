import type { CSSProperties, ReactNode } from "react";

/*
 * Profession looks for the roster avatars.
 *
 * Every agent gets work clothes and headwear (always drawn) plus a job prop and a
 * pose (drawn only where there is room: the roster cards, the agent modal and the
 * run scene). The rest pose shows the job already done; hovering a card (or the
 * run reaching that agent) plays a short loop of the agent doing it. All motion
 * lives in ap.css under "agent avatars".
 *
 * Avatar space: viewBox 30 10 80 100, head centre (70,46) r17, torso BODY, shoulders
 * at (58,75) and (82,75). Props live in the free columns x 30-50 and x 90-110.
 */

export const INK = "#1f2430";
export const BODY = "M51 101 C51 80 56 70 70 70 C84 70 89 80 89 101 Z";
const PAPER = "#fbfbf9";
const LINE = "#d9d8d2";
const OK = "#1f9d6b";

export function shade(hex: string, amount: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  const v = m ? m[1] : "64748b";
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const mix = (c: number) => Math.max(0, Math.min(255, Math.round(c + (t - c) * p)));
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

const SKINS = ["#f3d2b6", "#e8b48f", "#d29a6f", "#a86d4a", "#7a4b31", "#f6dccb"];
const HAIRS = ["#2d2a32", "#4a3226", "#1f2937", "#7a4e33", "#3f3f46", "#5b4636"];

export function hashSeed(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Skin and hair colours an agent keeps everywhere (cards, 3D office). */
export function skinHair(key: string) {
  const h = hashSeed(key);
  return { skin: SKINS[h % SKINS.length], hair: HAIRS[(h >>> 3) % HAIRS.length] };
}

/* ---------- small helpers ---------- */

const f = (n: number) => +n.toFixed(2);
const thin = { stroke: INK, strokeWidth: 0.8, strokeLinejoin: "round" as const };
const tick = { fill: "none", stroke: OK, strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const rule = { stroke: LINE, strokeWidth: 1.6, strokeLinecap: "round" as const };
const bottom: CSSProperties = { transformOrigin: "50% 100%" };
const dl = (s: number, extra?: CSSProperties): CSSProperties => ({ ...extra, animationDelay: `${s}s` });
/** Rotation pivot in avatar units; pair with className "av-pv". */
const pv = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}px ${y}px` });
/** Travel distance for the fly-to keyframes (av-c1..3, av-suck). */
const mv = (dx: number, dy: number, extra?: CSSProperties) =>
  ({ ...extra, "--dx": `${dx}px`, "--dy": `${dy}px` }) as CSSProperties;

function star4(cx: number, cy: number, r: number) {
  const k = r * 0.24;
  return `M${f(cx)} ${f(cy - r)} L${f(cx + k)} ${f(cy - k)} L${f(cx + r)} ${f(cy)} L${f(cx + k)} ${f(cy + k)} L${f(cx)} ${f(cy + r)} L${f(cx - k)} ${f(cy + k)} L${f(cx - r)} ${f(cy)} L${f(cx - k)} ${f(cy - k)} Z`;
}

function star5(cx: number, cy: number, R: number, r: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const d = i % 2 ? r : R;
    return `${f(cx + d * Math.cos(a))} ${f(cy + d * Math.sin(a))}`;
  });
  return `M${pts.join(" L")} Z`;
}

function Check({ cx, cy, r = 5.4 }: { cx: number; cy: number; r?: number }) {
  const s = r / 5.4;
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#e8f6ef" stroke={OK} strokeWidth="1.4" />
      <path
        d={`M${f(cx - 2.6 * s)} ${f(cy + 0.2 * s)} L${f(cx - 0.7 * s)} ${f(cy + 2.1 * s)} L${f(cx + 2.7 * s)} ${f(cy - 1.7 * s)}`}
        {...tick}
        strokeWidth="1.6"
      />
    </>
  );
}

function Page({ x, y, w = 17, h = 22 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx="1.6" fill="#fff" stroke={INK} strokeWidth="1.1" />
      <path d={`M${x} ${y + 4.6} H${x + w}`} stroke={INK} strokeWidth=".7" />
    </>
  );
}

function MiniPage({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x} y={y} width="10" height="12.5" rx="1" fill="#fff" stroke={INK} strokeWidth=".9" />
      <path d={`M${x} ${y + 3} h10`} stroke={INK} strokeWidth=".6" />
      <path d={`M${x + 2} ${y + 6} h6 M${x + 2} ${y + 8.6} h4.5`} stroke={LINE} strokeWidth="1.1" strokeLinecap="round" />
    </>
  );
}

function Photo({ x, y, tint }: { x: number; y: number; tint: string }) {
  return (
    <>
      <rect x={x} y={y} width="9" height="10" rx=".6" fill="#fff" stroke={INK} strokeWidth=".8" />
      <rect x={x + 1.2} y={y + 1.2} width="6.6" height="5.8" fill={tint} />
    </>
  );
}

function Link({ x }: { x: number }) {
  return (
    <>
      <rect x={x} y="85" width="12.6" height="8" rx="4" fill="none" stroke={INK} strokeWidth="3.8" />
      <rect x={x} y="85" width="12.6" height="8" rx="4" fill="none" stroke="#34d399" strokeWidth="2.2" />
    </>
  );
}

/* ---------- poses: arm path from the shoulder + hand centre ---------- */

export type Pose = { d: string; hx: number; hy: number };
export const REST_L: Pose = { d: "M58 75 C51.5 84 55.5 91 62.5 93", hx: 62.5, hy: 93.5 };
export const REST_R: Pose = { d: "M82 75 C88.5 84 84.5 91 77.5 93", hx: 77.5, hy: 93.5 };
const HOLD_L: Pose = { d: "M58 75 C52.5 80 53 87 58 89", hx: 58.5, hy: 89 };
const HOLD_R: Pose = { d: "M82 75 C87.5 80 87 87 82 89", hx: 81.5, hy: 89 };
const RAISE_R: Pose = { d: "M82 75 C90 77 94 72 95 64.5", hx: 95, hy: 64 };
const RAISE_L: Pose = { d: "M58 75 C50 77 46 72 45 64.5", hx: 45, hy: 64 };

/* ---------- outfits: drawn on the torso (inner is clipped to BODY) ---------- */

export type Outfit = { base: string; sleeve: string; under?: ReactNode; inner?: ReactNode; collar?: ReactNode };

const collarPts = (fill: string) => (
  <path d="M65.2 69.4 L69.3 72.3 L66.3 75.6 Z M74.8 69.4 L70.7 72.3 L73.7 75.6 Z" fill={fill} {...thin} />
);

export function classic(c: string): Outfit {
  return {
    base: c,
    sleeve: c,
    inner: (
      <path d="M64 71 L70 79 L76 71" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    ),
  };
}

function suit(jacket: string, tie: string | null, shirt = PAPER, extra?: ReactNode): Outfit {
  const lap = shade(jacket, 0.16);
  return {
    base: jacket,
    sleeve: jacket,
    inner: (
      <>
        <path d="M61 69 L70 88 L79 69 Z" fill={shirt} />
        {tie && <path d="M68.4 71.6 H71.6 L72.8 82.6 L70 86.4 L67.2 82.6 Z" fill={tie} {...thin} />}
        <path d="M60.5 70 L70 88 L64.6 86.2 L61.8 80.5 L57.6 77.2 Z" fill={lap} {...thin} />
        <path d="M79.5 70 L70 88 L75.4 86.2 L78.2 80.5 L82.4 77.2 Z" fill={lap} {...thin} />
        <circle cx="70" cy="92.6" r="1" fill={INK} fillOpacity=".55" />
        <circle cx="70" cy="97.6" r="1" fill={INK} fillOpacity=".55" />
        {extra}
      </>
    ),
    collar: collarPts(shirt),
  };
}

function pilot(): Outfit {
  return suit(
    "#1f3a5f",
    "#111827",
    PAPER,
    <path d="M74.4 81 Q78 79.2 81.6 81 M75.4 82.6 Q78 81.4 80.6 82.6" fill="none" stroke="#eab308" strokeWidth="1" strokeLinecap="round" />,
  );
}

function hivis(shirt: string): Outfit {
  const vest = "#fb923c";
  return {
    base: shirt,
    sleeve: shirt,
    inner: (
      <>
        <path d="M46 68 H63.5 L66.5 102 H46 Z" fill={vest} {...thin} />
        <path d="M94 68 H76.5 L73.5 102 H94 Z" fill={vest} {...thin} />
        <path d="M46 86 H65.1 M46 93.5 H65.8 M94 86 H74.9 M94 93.5 H74.2" stroke="#eef2f6" strokeWidth="2.4" />
      </>
    ),
  };
}

function labcoat(shirt: string): Outfit {
  const coat = "#f7f8fa";
  const lap = "#e8ecf1";
  return {
    base: coat,
    sleeve: coat,
    inner: (
      <>
        <path d="M62.5 69 L70 85 L77.5 69 Z" fill={shirt} />
        <path d="M62 70 L70 85 L65.4 86.4 L59.6 77.5 Z" fill={lap} {...thin} />
        <path d="M78 70 L70 85 L74.6 86.4 L80.4 77.5 Z" fill={lap} {...thin} />
        <path d="M70 85 V102" stroke={INK} strokeWidth=".8" />
        <path d="M74.5 91 H82 V97 H74.5 Z" fill="none" {...thin} />
        <path d="M76.6 91 V87.6 M79.4 91 V88.4" stroke="#3d4bf2" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="72" cy="90" r=".9" fill={INK} fillOpacity=".5" />
        <circle cx="72" cy="96.5" r=".9" fill={INK} fillOpacity=".5" />
      </>
    ),
  };
}

function hoodie(color: string): Outfit {
  const dk = shade(color, -0.28);
  return {
    base: color,
    sleeve: color,
    under: <path d="M56.5 76 C54 63 86 63 83.5 76 Z" fill={dk} stroke={INK} strokeWidth="1.2" />,
    inner: (
      <>
        <path d="M56 71 C59 80 81 80 84 71" fill="none" stroke={dk} strokeWidth="4" />
        <path d="M66.2 77.5 V85.5 M73.8 77.5 V85.5" stroke="#f8fafc" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M58.5 102 L60.8 91.2 C64 89.4 76 89.4 79.2 91.2 L81.5 102 Z" fill={shade(color, -0.12)} {...thin} />
      </>
    ),
  };
}

function turtleneck(color: string): Outfit {
  const dk = shade(color, -0.2);
  return {
    base: color,
    sleeve: color,
    inner: (
      <>
        <path
          d="M70 75 l-3.2 4 l3.2 4 l-3.2 4 l3.2 4 l-3.2 4 M70 75 l3.2 4 l-3.2 4 l3.2 4 l-3.2 4 l3.2 4"
          fill="none"
          stroke={shade(color, 0.3)}
          strokeWidth="1.1"
        />
        <rect x="46" y="96.5" width="48" height="6" fill={dk} />
        <path d="M55 96.5 V102 M59 96.5 V102 M63 96.5 V102 M67 96.5 V102 M71 96.5 V102 M75 96.5 V102 M79 96.5 V102 M83 96.5 V102" stroke={INK} strokeOpacity=".2" strokeWidth=".8" />
      </>
    ),
    collar: (
      <>
        <rect x="63.2" y="63.5" width="13.6" height="8.5" rx="3.4" fill={dk} {...thin} />
        <path d="M66.6 65 V71 M70 65 V71 M73.4 65 V71" stroke={INK} strokeOpacity=".22" strokeWidth=".7" />
      </>
    ),
  };
}

function cardigan(color: string, shirt = PAPER): Outfit {
  const edge = shade(color, -0.24);
  return {
    base: color,
    sleeve: color,
    inner: (
      <>
        <path d="M62.5 69 L70 90 L77.5 69 Z" fill={shirt} />
        <path d="M62.5 69 L70 90 L77.5 69" fill="none" stroke={edge} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M70 90 V102" stroke={edge} strokeWidth="1.2" />
        <circle cx="71.9" cy="93.6" r="1" fill={edge} />
        <circle cx="71.9" cy="98.4" r="1" fill={edge} />
      </>
    ),
    collar: collarPts(shirt),
  };
}

function polo(color: string): Outfit {
  return {
    base: color,
    sleeve: color,
    inner: (
      <>
        <path d="M70 71 V83" stroke={shade(color, -0.3)} strokeWidth="2.2" />
        <circle cx="70" cy="76" r=".85" fill="#fff" />
        <circle cx="70" cy="80.5" r=".85" fill="#fff" />
      </>
    ),
    collar: <path d="M64.2 69.2 L69.6 71 L66.6 76.8 Z M75.8 69.2 L70.4 71 L73.4 76.8 Z" fill={shade(color, 0.22)} {...thin} />,
  };
}

function lanyard(color: string): Outfit {
  return {
    base: color,
    sleeve: color,
    inner: (
      <>
        <path d="M63.4 70.5 L70 83 L76.6 70.5" fill="none" stroke="#f59e0b" strokeWidth="1.2" />
        <rect x="67.1" y="82.6" width="5.8" height="7.4" rx=".9" fill="#fff" {...thin} />
        <rect x="68.2" y="83.8" width="3.6" height="2.8" rx=".4" fill={shade(color, 0.45)} />
        <path d="M68.2 88.2 H71.8" stroke={INK} strokeWidth=".6" />
      </>
    ),
    collar: <path d="M64.4 69.8 C66.4 73.4 73.6 73.4 75.6 69.8" fill="none" stroke={shade(color, -0.25)} strokeWidth="1.6" />,
  };
}

function utility(shirt: string, vest = "#a8996b"): Outfit {
  const pocket = shade(vest, -0.12);
  return {
    base: shirt,
    sleeve: shirt,
    inner: (
      <>
        <path d="M46 68 H63.8 L66.4 102 H46 Z" fill={vest} {...thin} />
        <path d="M94 68 H76.2 L73.6 102 H94 Z" fill={vest} {...thin} />
        <path d="M54.5 84 H62.5 V91.5 H54.5 Z M77.5 84 H85.5 V91.5 H77.5 Z" fill={pocket} {...thin} />
        <path d="M54.5 86.4 H62.5 M77.5 86.4 H85.5" stroke={INK} strokeWidth=".6" />
        <path d="M56 76 H62.6 V80 H56 Z" fill={pocket} {...thin} />
      </>
    ),
  };
}

function coverall(color: string): Outfit {
  const dk = shade(color, -0.3);
  return {
    base: color,
    sleeve: color,
    inner: (
      <>
        <path d="M70 71 V102" stroke={dk} strokeWidth="1.3" strokeDasharray="1.2 .8" />
        <rect x="73.6" y="78" width="9.6" height="4.8" rx="1" fill={PAPER} {...thin} />
        <path d="M75.4 80.4 H81.4" stroke="#e11d48" strokeWidth="1" strokeLinecap="round" />
        <path d="M57 80 H65 V86 H57 Z" fill="none" stroke={dk} strokeWidth=".9" />
        <path d="M59.4 80 V76.8 M62 80 V77.6" stroke="#facc15" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M46 92.5 H94" stroke={dk} strokeWidth="2.4" />
      </>
    ),
    collar: collarPts(shade(color, -0.15)),
  };
}

function overalls(shirt: string, denim = "#35598f"): Outfit {
  return {
    base: shirt,
    sleeve: shirt,
    inner: (
      <>
        <path d="M46 78 H94 M46 85 H94 M57 68 V102 M83 68 V102" stroke={shade(shirt, -0.3)} strokeWidth="1" strokeOpacity=".55" />
        <rect x="46" y="96" width="48" height="7" fill={denim} />
        <path d="M60 82 H80 V97 H60 Z" fill={denim} {...thin} />
        <path d="M58.5 71.5 L61.4 83 M81.5 71.5 L78.6 83" stroke={denim} strokeWidth="3" strokeLinecap="round" />
        <path d="M64.5 86.5 H75.5 V91 H64.5 Z" fill="none" stroke="#c7d2fe" strokeWidth=".7" strokeDasharray="1.2 1" />
        <circle cx="61.4" cy="83" r="1.3" fill="#facc15" stroke={INK} strokeWidth=".5" />
        <circle cx="78.6" cy="83" r="1.3" fill="#facc15" stroke={INK} strokeWidth=".5" />
      </>
    ),
  };
}

function trench(tan = "#c49a62"): Outfit {
  const lap = shade(tan, -0.14);
  const dark = "#3b2a17";
  return {
    base: tan,
    sleeve: tan,
    inner: (
      <>
        <path d="M64 69 L70 81 L76 69 Z" fill={PAPER} />
        <path d="M59 70 L70 82 L63.4 88.5 L55.5 76.5 Z" fill={lap} {...thin} />
        <path d="M81 70 L70 82 L76.6 88.5 L84.5 76.5 Z" fill={lap} {...thin} />
        <rect x="46" y="91.2" width="48" height="3.4" fill={shade(tan, -0.38)} />
        <rect x="67.4" y="90.4" width="5.2" height="5" rx=".8" fill="none" stroke={dark} strokeWidth="1.1" />
        <circle cx="64.6" cy="86.4" r="1" fill={dark} />
        <circle cx="75.4" cy="86.4" r="1" fill={dark} />
        <circle cx="64.6" cy="98" r="1" fill={dark} />
        <circle cx="75.4" cy="98" r="1" fill={dark} />
      </>
    ),
  };
}

function apron(shirt: string, cloth = "#efe6d4"): Outfit {
  return {
    base: shirt,
    sleeve: shirt,
    inner: (
      <>
        <path d="M62.5 70.5 L61 81 M77.5 70.5 L79 81" stroke={cloth} strokeWidth="1.8" />
        <path d="M46 90 H94" stroke={cloth} strokeWidth="1.6" />
        <path d="M60 81 H80 L81 102 H59 Z" fill={cloth} {...thin} />
        <path d="M63.5 91 H76.5 V97 H63.5 Z M70 91 V97" fill="none" stroke={INK} strokeWidth=".6" strokeDasharray="1.2 1" />
      </>
    ),
    collar: collarPts(shade(shirt, 0.3)),
  };
}

function guard(color = "#2f4a6d"): Outfit {
  const dk = shade(color, -0.3);
  return {
    base: color,
    sleeve: color,
    inner: (
      <>
        <path d="M70 71 V102" stroke={dk} strokeWidth="1" />
        <path d="M68.6 71.6 H71.4 L72.2 80 L70 82.6 L67.8 80 Z" fill="#111827" />
        <path d="M56.5 81 H64.5 V87 H56.5 Z M75.5 81 H83.5 V87 H75.5 Z" fill="none" stroke={dk} strokeWidth=".9" />
        <path d="M56.5 81 H64.5 V83.2 H56.5 Z M75.5 81 H83.5 V83.2 H75.5 Z" fill={dk} />
        <path d={star5(79.5, 76.6, 3, 1.3)} fill="#facc15" stroke="#a16207" strokeWidth=".5" />
        <circle cx="71.8" cy="91" r=".9" fill="#e5e7eb" />
        <path d="M46 94 H94" stroke="#111827" strokeWidth="2.2" />
      </>
    ),
    collar: collarPts(shade(color, 0.14)),
  };
}

function robe(): Outfit {
  const r = "#272b38";
  const fold = "#454b5c";
  return {
    base: r,
    sleeve: r,
    inner: (
      <>
        <path d="M70 77 V102" stroke={fold} strokeWidth="1" />
        <path d="M61 82 Q62 92 60.6 102 M79 82 Q78 92 79.4 102" fill="none" stroke={fold} strokeWidth=".9" />
        <path d="M56 72.5 C61 80 79 80 84 72.5" fill="none" stroke={fold} strokeWidth="1.1" />
      </>
    ),
    collar: (
      <>
        <path d="M63.2 69.4 C65.6 73.8 74.4 73.8 76.8 69.4 L77.4 71.6 C74.4 77 65.6 77 62.6 71.6 Z" fill="#fff" {...thin} />
        <path d="M68 75.4 H69.8 V82.6 H67.6 Z M70.2 75.4 H72 L72.4 82.6 H70.2 Z" fill="#fff" {...thin} />
      </>
    ),
  };
}

function stripes(color: string): Outfit {
  return {
    base: PAPER,
    sleeve: color,
    inner: <path d="M46 76.5 H94 M46 82 H94 M46 87.5 H94 M46 93 H94 M46 98.5 H94" stroke={color} strokeWidth="2.4" />,
    collar: <path d="M63.5 70 C66 72.4 74 72.4 76.5 70" fill="none" stroke={color} strokeWidth="1.4" />,
  };
}

/* ---------- headwear (anything not listed falls back to the accessory set) ---------- */

export function hatShape(kind: string | undefined): ReactNode {
  switch (kind) {
    case "hardhat":
    case "miner": {
      const miner = kind === "miner";
      return (
        <g>
          <path d="M52.6 40.5 C52.6 23.5 87.4 23.5 87.4 40.5 Z" fill={miner ? "#ea7a1a" : "#facc15"} stroke={INK} strokeWidth="1.3" />
          {!miner && (
            <path d="M66.5 25.2 C66.8 31 66.8 36 66.5 40.5 M73.5 25.2 C73.2 31 73.2 36 73.5 40.5" fill="none" stroke="#ca8a04" strokeWidth="1.2" />
          )}
          <rect x="48.5" y="39" width="43" height="4.2" rx="2.1" fill={miner ? "#c2410c" : "#eab308"} stroke={INK} strokeWidth="1.1" />
          {miner && (
            <>
              <circle className="av-lamp" cx="70" cy="33" r="6" fill="#fef08a" fillOpacity=".55" />
              <rect x="65.5" y="29.4" width="9" height="7.2" rx="2" fill="#4b5563" stroke={INK} strokeWidth="1" />
              <circle cx="70" cy="33" r="2.6" fill="#fef9c3" stroke={INK} strokeWidth=".8" />
            </>
          )}
        </g>
      );
    }
    case "fedora":
      return (
        <g>
          <path d="M55.5 37.5 C54 23 86 23 84.5 37.5 Z" fill="#5a4636" stroke={INK} strokeWidth="1.2" />
          <path d="M63 26 Q70 30.5 77 26" fill="none" stroke="#3b2d22" strokeWidth="1.1" />
          <rect x="55.2" y="33" width="29.6" height="3.8" fill="#2a2019" />
          <ellipse cx="70" cy="38" rx="21.5" ry="3.4" fill="#4a3a2c" stroke={INK} strokeWidth="1.1" />
        </g>
      );
    case "beret":
      return (
        <g>
          <path d="M50.5 39 C48 28 68 21 85 28.5 C90 31 89.5 36.5 85.5 38 C74 41.5 60 41.5 50.5 39 Z" fill="#b91c1c" stroke={INK} strokeWidth="1.2" />
          <path d="M69.5 23.6 L70.6 20.4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case "pilot":
      return (
        <g>
          <path d="M53.5 37.5 C51.5 24.5 88.5 24.5 86.5 37.5 Z" fill="#1f3a5f" stroke={INK} strokeWidth="1.2" />
          <rect x="53.2" y="34.2" width="33.6" height="5" rx="1.4" fill="#111827" />
          <path d="M57 39 C62 43.6 78 43.6 83 39 Z" fill="#0b0f19" />
          <path d="M62.5 31.5 H67.5 M72.5 31.5 H77.5" stroke="#eab308" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="70" cy="31.5" r="2.2" fill="#eab308" stroke={INK} strokeWidth=".6" />
        </g>
      );
    default:
      return null;
  }
}

/* ---------- the 25 roster looks ---------- */

export type Ctx = { c: string; skin: string; uid: string };
type Layer = (x: Ctx) => ReactNode;
export type Look = {
  outfit: (c: string) => Outfit;
  /** Headwear override; falls back to the agent's accessory. */
  hat?: string;
  armL?: Pose;
  armR?: Pose;
  /** behind the body */
  back?: Layer;
  /** in front of the body, behind the arms (things held with both hands) */
  mid?: Layer;
  /** carried by the arm (moves with it) */
  inL?: Layer;
  inR?: Layer;
  /** over everything */
  front?: Layer;
  /** body-motion classes, see ap.css */
  motion?: string;
  /** loop length for this agent's effects */
  t?: string;
};

const CODE = [
  { x: 60, w: 9, col: "#38bdf8" },
  { x: 62.5, w: 12, col: "#a78bfa" },
  { x: 62.5, w: 7, col: "#4ade80" },
  { x: 60, w: 14, col: "#f472b6" },
];

export const LOOKS: Record<string, Look> = {
  /* Business Understanding: suit, presents a growth chart, briefcase in hand */
  business_profile: {
    outfit: (c) => suit(shade(c, -0.45), "#f59e0b"),
    armL: { d: "M58 75 C52 75 49 71 47.6 66.6", hx: 47.3, hy: 66 },
    motion: "m-point",
    back: ({ c }) => (
      <g>
        <path d="M35.5 69 L32.5 101 M46.5 69 L49.5 101 M41 69 V97" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
        <rect x="31" y="41" width="20" height="28" rx="1.6" fill="#fff" stroke={INK} strokeWidth="1.2" />
        <rect x="38.8" y="38.8" width="4.4" height="3" rx="1" fill={INK} />
        <path d="M33.6 65.5 H48.4" stroke={INK} strokeWidth=".7" />
        <rect className="av-fx av-grow" style={bottom} x="34.6" y="58.5" width="3.6" height="7" fill={c} fillOpacity=".45" />
        <rect className="av-fx av-grow" style={dl(0.12, bottom)} x="39.2" y="54.5" width="3.6" height="11" fill={c} fillOpacity=".7" />
        <rect className="av-fx av-grow" style={dl(0.24, bottom)} x="43.8" y="49.5" width="3.6" height="16" fill={c} />
        <path className="av-draw" pathLength={1} d="M33.6 55.5 L38 51.8 L41.6 52.8 L47.4 45.4" {...tick} strokeWidth="1.5" />
        <path className="av-fx av-pop" d="M44.6 45 L47.6 45.1 L47.6 48" {...tick} strokeWidth="1.5" />
      </g>
    ),
    inR: () => (
      <g>
        <path d="M74.6 96.6 C74.6 92.4 80.4 92.4 80.4 96.6" fill="none" stroke="#5b3a1e" strokeWidth="1.6" />
        <rect x="70.5" y="96" width="15" height="9.5" rx="1.8" fill="#8a5a2b" stroke={INK} strokeWidth="1.1" />
        <path d="M70.5 99.8 H85.5" stroke={INK} strokeWidth=".7" />
        <rect x="76.6" y="98.7" width="2.8" height="2.2" rx=".5" fill="#facc15" />
      </g>
    ),
  },

  /* Site Crawler & Auditor: hi-vis vest + hard hat, sweeps a magnifier over a page */
  site_crawler: {
    outfit: (c) => hivis(c),
    hat: "hardhat",
    armR: { d: "M82 75 C88 78.5 91 79.5 94 77.6", hx: 94.4, hy: 77.2 },
    motion: "m-sweep",
    back: () => (
      <g>
        <rect x="89.5" y="50" width="19.5" height="27" rx="1.8" fill="#fff" stroke={INK} strokeWidth="1.1" />
        <path d="M89.5 54.6 H109" stroke={INK} strokeWidth=".8" />
        <circle cx="92.2" cy="52.3" r=".75" fill="#e11d48" />
        <circle cx="94.5" cy="52.3" r=".75" fill="#f59e0b" />
        <path d="M92.5 59.5 H101 M92.5 64.5 H102.5 M92.5 69.5 H99.5" {...rule} strokeWidth="1.7" />
        <path className="av-fx av-pop" d="M103 59.6 L104.2 60.9 L106.6 58.2" {...tick} />
        <path className="av-fx av-p2" d="M104.4 64.6 L105.6 65.9 L108 63.2" {...tick} />
        <path className="av-fx av-p3" d="M101.8 69.6 L103 70.9 L105.4 68.2" {...tick} />
      </g>
    ),
    inR: () => (
      <g>
        <path d="M95.6 75.8 L98.6 71.2" stroke="#6b4423" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="100.8" cy="67" r="5.2" fill="#e0f2fe" fillOpacity=".55" stroke={INK} strokeWidth="1.6" />
        <path d="M98 65.3 A3.4 3.4 0 0 1 100.2 63.4" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    ),
  },

  /* Location & Geo SEO: holds a folded map, a pin drops on the spot */
  geo_location: {
    outfit: (c) => polo(c),
    armL: HOLD_L,
    armR: HOLD_R,
    t: "1.8s",
    mid: () => (
      <g>
        <path d="M56 80.5 L65 78.5 L75 81 L84 79 L84 97.5 L75 99.5 L65 97 L56 99 Z" fill="#fef3c7" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M65 78.5 L75 81 L75 99.5 L65 97 Z" fill="#fde68a" />
        <path d="M65 78.5 V97 M75 81 V99.5" stroke={INK} strokeWidth=".7" />
        <circle cx="60.4" cy="85" r="2.3" fill="#86efac" />
        <path d="M58.6 95 C61 91 64 93.4 67 90 S72.6 87.2 76.6 87.6" fill="none" stroke="#0e7490" strokeWidth="1.1" strokeDasharray="1.6 1.3" strokeLinecap="round" />
        <ellipse className="av-fx av-ripple av-hide" cx="77" cy="87.6" rx="3.4" ry="1.4" fill="none" stroke="#e11d48" strokeWidth="1" />
      </g>
    ),
    front: () => (
      <g className="av-fx av-drop" style={bottom}>
        <path d="M77 87.6 C74.2 83.6 73.4 82 73.4 80.4 A3.6 3.6 0 0 1 80.6 80.4 C80.6 82 79.8 83.6 77 87.6 Z" fill="#e11d48" stroke={INK} strokeWidth=".9" />
        <circle cx="77" cy="80.4" r="1.25" fill="#fff" />
      </g>
    ),
  },

  /* Keyword & Locale Engine: turns a big key, keyword/language tags pop */
  keyword_locale: {
    outfit: (c) => cardigan(c),
    armR: RAISE_R,
    motion: "m-raise",
    inR: () => (
      <g className="av-turn av-pv" style={pv(95, 64)}>
        <path d="M95 59 V73.6" stroke="#b7791f" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M95 69.6 H98.8 M95 72.8 H97.8" stroke="#b7791f" strokeWidth="2" strokeLinecap="round" />
        <circle cx="95" cy="53.6" r="5.4" fill="#facc15" stroke={INK} strokeWidth="1.2" />
        <circle cx="95" cy="53.6" r="1.8" fill="#fff" stroke={INK} strokeWidth=".8" />
      </g>
    ),
    back: () => (
      <g>
        <g className="av-fx av-pop">
          <path d="M33 22 H48 A2.5 2.5 0 0 1 50.5 24.5 V30.5 A2.5 2.5 0 0 1 48 33 H39 L36 36 V33 H33 A2.5 2.5 0 0 1 30.5 30.5 V24.5 A2.5 2.5 0 0 1 33 22 Z" fill="#fff" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
          <text className="av-t" x="40.5" y="29.3">Aa</text>
        </g>
        <g className="av-fx av-p2">
          <path d="M33 41 H46 L50 45 L46 49 H33 A1.6 1.6 0 0 1 31.4 47.4 V42.6 A1.6 1.6 0 0 1 33 41 Z" fill="#dbeafe" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
          <circle cx="46.4" cy="45" r=".9" fill="#fff" stroke={INK} strokeWidth=".6" />
          <text className="av-t" x="38.6" y="46.6">seo</text>
        </g>
        <g className="av-fx av-p3">
          <rect x="31.5" y="55" width="17.5" height="10" rx="2.5" fill="#fff" stroke={INK} strokeWidth="1" />
          <text className="av-t" x="40.2" y="61.6">en·es</text>
        </g>
      </g>
    ),
  },

  /* Topic / Blog Finder: points at an idea, the bulb flickers on */
  topic_finder: {
    outfit: (c) => hoodie(c),
    armR: RAISE_R,
    motion: "m-raise",
    inR: ({ skin }) => <path d="M95 61.5 V57.6" stroke={skin} strokeWidth="2.2" strokeLinecap="round" />,
    back: () => (
      <g>
        <circle className="av-fx av-glow av-hide" cx="96" cy="38.6" r="11" fill="#fde68a" />
        <path className="av-fx av-rays av-hide" d="M96 23 V19.6 M85.4 27.6 L83 25.2 M106.6 27.6 L109 25.2 M83.2 38.4 H80" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" />
        <path className="av-bulb" d="M96 30 A7.2 7.2 0 0 1 100.3 42.9 V46.4 H91.7 V42.9 A7.2 7.2 0 0 1 96 30 Z" fill="#fef9c3" stroke={INK} strokeWidth="1.2" />
        <path d="M93.6 42 L95 39 L96 41.6 L97 39 L98.4 42" fill="none" stroke="#d97706" strokeWidth=".9" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="92.2" y="46.4" width="7.6" height="4.2" rx="1.2" fill="#9ca3af" stroke={INK} strokeWidth=".9" />
        <path d="M92.4 48.5 H99.6" stroke={INK} strokeWidth=".6" />
      </g>
    ),
  },

  /* SEO Blog Writer: writes lines into an open notebook */
  blog_writer: {
    outfit: (c) => turtleneck(c),
    armL: { d: "M58 75 C52.5 81 53 88 57.6 91.4", hx: 58, hy: 91.4 },
    armR: { d: "M82 75 C88.5 81 88 88 82 90.4", hx: 81.6, hy: 90.6 },
    motion: "m-write m-nod",
    t: "3.6s",
    mid: ({ c }) => (
      <g>
        <path d="M55 84.5 L70 87 L85 84.5 L85 99.5 L70 102 L55 99.5 Z" fill="#fff" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M70 87 V102" stroke={INK} strokeWidth=".8" />
        <path d="M58.4 89.3 L66.6 90.6 M58.4 92.8 L66.6 94.1 M58.4 96.3 L64.4 97.3" {...rule} strokeWidth="1.2" />
        <path className="av-draw" pathLength={1} d="M73.4 90.6 L81.6 89.3" fill="none" stroke={c} strokeWidth="1.2" strokeLinecap="round" />
        <path className="av-d2" pathLength={1} d="M73.4 94.1 L81.6 92.8" fill="none" stroke={c} strokeWidth="1.2" strokeLinecap="round" />
        <path className="av-d3" pathLength={1} d="M73.4 97.3 L79.4 96.3" fill="none" stroke={c} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    ),
    inR: () => (
      <g>
        <path d="M80 93 L87.4 82.6" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M85.8 84.8 L87.4 82.6" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    ),
  },

  /* Image Finder & Inserter: photographer vest, camera flash, the photo slots in */
  image_agent: {
    outfit: (c) => utility(c),
    armL: HOLD_L,
    armR: HOLD_R,
    back: () => (
      <g className="av-fx av-eject">
        <g transform="rotate(8 99.5 67)">
          <rect x="92" y="58" width="15" height="18" rx="1" fill="#fff" stroke={INK} strokeWidth="1" />
          <rect x="94" y="60" width="11" height="10.5" fill="#bfdbfe" />
          <path d="M94 70.5 L97.6 66.4 L100 68.8 L102 66.8 L105 70.5 Z" fill="#16a34a" />
          <circle cx="102.4" cy="62.6" r="1.3" fill="#facc15" />
        </g>
      </g>
    ),
    mid: () => (
      <g>
        <path d="M63.5 80.5 L65.6 77.2 H74.4 L76.5 80.5 Z" fill="#374151" stroke={INK} strokeWidth=".9" strokeLinejoin="round" />
        <rect x="57" y="80" width="26" height="15.5" rx="3" fill="#2b2b2e" stroke={INK} strokeWidth="1" />
        <circle cx="70" cy="87.8" r="5.6" fill="#4b5563" stroke="#e5e7eb" strokeWidth="1.2" />
        <circle cx="70" cy="87.8" r="2.6" fill="#93c5fd" />
        <circle cx="68.9" cy="86.7" r=".9" fill="#fff" />
        <rect x="77.2" y="82.2" width="3.8" height="2.4" rx=".6" fill="#fef9c3" />
        <rect x="58.8" y="82" width="3" height="1.8" rx=".5" fill="#e11d48" />
      </g>
    ),
    front: () => <path className="av-fx av-flash av-hide" d={star4(79.1, 83.4, 7)} fill="#fef08a" stroke="#f59e0b" strokeWidth=".6" />,
  },

  /* SEO Applier: mechanic coverall, cranks a wrench, the gears turn */
  seo_applier: {
    outfit: (c) => coverall(c),
    armR: RAISE_R,
    motion: "m-crank",
    back: () => (
      <g>
        <g className="av-fx av-spin">
          <circle cx="100" cy="30" r="8" fill="none" stroke="#475569" strokeWidth="3.6" strokeDasharray="2.5 2.527" />
          <circle cx="100" cy="30" r="6.6" fill="#cbd5e1" stroke={INK} strokeWidth="1.1" />
          <circle cx="100" cy="30" r="2.2" fill="#fff" stroke={INK} strokeWidth=".9" />
        </g>
        <g className="av-fx av-spin-r">
          <circle cx="89.5" cy="19.4" r="4.9" fill="none" stroke="#475569" strokeWidth="2.8" strokeDasharray="2 2.398" />
          <circle cx="89.5" cy="19.4" r="4" fill="#e2e8f0" stroke={INK} strokeWidth="1" />
          <circle cx="89.5" cy="19.4" r="1.3" fill="#fff" stroke={INK} strokeWidth=".7" />
        </g>
      </g>
    ),
    inR: () => (
      <g>
        <path d="M95.6 62.6 L99.6 49" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M95.6 62.6 L99.6 49" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="100.6" cy="45.6" r="3.4" fill="none" stroke={INK} strokeWidth="4" strokeDasharray="15.4 6" transform="rotate(-20 100.6 45.6)" />
        <circle cx="100.6" cy="45.6" r="3.4" fill="none" stroke="#cbd5e1" strokeWidth="2.4" strokeDasharray="15.4 6" transform="rotate(-20 100.6 45.6)" />
      </g>
    ),
  },

  /* Schema & Structured Data: stacks typed data blocks */
  schema_agent: {
    outfit: (c) => hoodie(c),
    armL: { d: "M58 75 C52 74.5 49 72 47.6 68.4", hx: 47.3, hy: 68 },
    motion: "m-lift m-ant",
    back: ({ c }) => (
      <g>
        <rect x="32" y="89" width="17" height="11.5" rx="1.6" fill={c} stroke={INK} strokeWidth="1.1" />
        <text className="av-t av-tw" x="40.5" y="96.4">{"{ }"}</text>
        <rect x="33.4" y="78.5" width="15" height="10.5" rx="1.6" fill="#c4b5fd" stroke={INK} strokeWidth="1.1" />
        <text className="av-t" x="40.9" y="85.4">[ ]</text>
      </g>
    ),
    inL: () => (
      <g>
        <rect x="34.6" y="67.2" width="13" height="11.3" rx="1.6" fill="#fde68a" stroke={INK} strokeWidth="1.1" />
        <text className="av-t" x="41.1" y="74.4">&lt;/&gt;</text>
      </g>
    ),
    front: () => <path className="av-fx av-flash av-hide" style={dl(1.58)} d={star4(51.5, 66, 4)} fill="#fef08a" stroke="#f59e0b" strokeWidth=".5" />,
  },

  /* Internal Linking: joins two chain links, the pages connect */
  internal_linking: {
    outfit: (c) => cardigan(c),
    armL: HOLD_L,
    armR: HOLD_R,
    motion: "m-link",
    back: () => (
      <g>
        <rect x="34" y="31" width="12" height="15" rx="1.2" fill="#fff" stroke={INK} strokeWidth="1" />
        <path d="M36.4 35.4 H43.6 M36.4 38.6 H42 M36.4 41.8 H43" {...rule} strokeWidth="1.1" />
        <rect x="94" y="31" width="12" height="15" rx="1.2" fill="#fff" stroke={INK} strokeWidth="1" />
        <path d="M96.4 35.4 H103.6 M96.4 38.6 H102 M96.4 41.8 H103" {...rule} strokeWidth="1.1" />
        <path className="av-draw" pathLength={1} d="M45 31.4 C54 14 86 14 95 31.4" fill="none" stroke="#047857" strokeWidth="1.3" strokeLinecap="round" />
        <path className="av-fx av-pop" d="M92.2 29.6 L95 31.6 L95.6 28.2" fill="none" stroke="#047857" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    inL: () => <Link x={56} />,
    inR: () => <Link x={71.4} />,
    front: () => <path className="av-fx av-flash av-hide" style={dl(0.7)} d={star4(70, 89, 4.5)} fill="#fef08a" stroke="#f59e0b" strokeWidth=".5" />,
  },

  /* Publisher & Verifier: pilot uniform, launches the page, the live check lands */
  publisher_verifier: {
    outfit: () => pilot(),
    hat: "pilot",
    armR: RAISE_R,
    motion: "m-throw",
    back: () => (
      <g>
        <Page x={32} y={40} />
        <path d="M35 49.5 H45.5 M35 53.5 H43 M35 57.5 H46" {...rule} strokeWidth="1.5" />
        <g className="av-fx av-p2">
          <Check cx={47} cy={40.5} />
        </g>
      </g>
    ),
    inR: () => (
      <g className="av-fx av-fly">
        <path d="M88.5 60.5 L108 50.5 L98.6 64.4 Z" fill="#fff" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <path d="M98.6 64.4 L99.8 57.4 L108 50.5" fill="#e5e7eb" stroke={INK} strokeWidth=".8" strokeLinejoin="round" />
      </g>
    ),
  },

  /* SEO Growth Advisor: blazer, a rising chart on the tablet, the plant grows */
  growth_advisor: {
    outfit: (c) => suit(shade(c, 0.05), null),
    armL: HOLD_L,
    armR: HOLD_R,
    mid: () => (
      <g>
        <rect x="57" y="79" width="26" height="18.5" rx="2.6" fill="#1f2430" stroke={INK} strokeWidth="1" />
        <rect x="59" y="81" width="22" height="14.5" rx="1" fill="#f0fdf4" />
        <path d="M61 93.5 H79" stroke="#bbf7d0" strokeWidth=".8" />
        <path className="av-draw" pathLength={1} d="M61.2 92 L65.2 89 L68.8 90.2 L73 86.2 L78.4 83.4" {...tick} stroke="#16a34a" />
        <path className="av-fx av-pop" d="M75.6 83 L78.6 83.2 L77.8 86" {...tick} stroke="#16a34a" />
      </g>
    ),
    back: () => (
      <g>
        <path className="av-fx av-grow" style={bottom} d="M99.5 90 C99 83 100.6 77 99.6 68.5" fill="none" stroke="#15803d" strokeWidth="1.6" strokeLinecap="round" />
        <path className="av-fx av-pop" d="M99.6 80.5 C95 80 92.8 77 93.3 74.2 C97 74.6 99.2 77 99.6 80.5 Z" fill="#22c55e" stroke="#15803d" strokeWidth=".6" />
        <path className="av-fx av-p2" d="M99.9 75 C104.2 74.4 106.6 71.4 106.2 68.6 C102.6 69.2 100.3 71.8 99.9 75 Z" fill="#22c55e" stroke="#15803d" strokeWidth=".6" />
        <path className="av-fx av-p3" d="M99.6 69 C97.6 66.4 98 63.6 99.8 62 C101.8 63.6 102 66.4 99.6 69 Z" fill="#4ade80" stroke="#15803d" strokeWidth=".6" />
        <path d="M92.6 89.6 H106.6 L105 101 H94.2 Z" fill="#c2410c" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <rect x="91.6" y="88" width="16" height="3.4" rx="1" fill="#ea580c" stroke={INK} strokeWidth=".9" />
      </g>
    ),
  },

  /* Competitor Content Watch: trench coat + fedora, scans with binoculars */
  competitor_watch: {
    outfit: () => trench(),
    hat: "fedora",
    armL: { d: "M58 75 C52.5 70 54 61.5 60.6 57.6", hx: 61, hy: 57.2 },
    armR: { d: "M82 75 C87.5 70 86 61.5 79.4 57.6", hx: 79, hy: 57.2 },
    motion: "m-scan",
    back: () => (
      <g>
        <rect x="93" y="15" width="15" height="19" rx="1.4" fill="#fff" stroke={INK} strokeWidth="1" />
        <path d="M95.6 20 H105.4 M95.6 23.6 H103 M95.6 27.2 H105" {...rule} strokeWidth="1.4" />
        <circle className="av-fx av-ping" cx="107" cy="16" r="2.6" fill="#e11d48" stroke="#fff" strokeWidth="1" />
      </g>
    ),
    front: () => (
      <g className="av-binos">
        <rect x="56" y="41.6" width="11.6" height="13" rx="3.2" fill="#2b2f3a" stroke={INK} strokeWidth="1" />
        <rect x="72.4" y="41.6" width="11.6" height="13" rx="3.2" fill="#2b2f3a" stroke={INK} strokeWidth="1" />
        <rect x="66.6" y="45.2" width="6.8" height="5" rx="1.2" fill="#4b5563" stroke={INK} strokeWidth=".8" />
        <circle cx="61.8" cy="48.1" r="3.9" fill="#60a5fa" stroke="#cbd5e1" strokeWidth="1.1" />
        <circle cx="78.2" cy="48.1" r="3.9" fill="#60a5fa" stroke="#cbd5e1" strokeWidth="1.1" />
        <path className="av-glint" d="M59.6 46.8 A2.4 2.4 0 0 1 61.4 45.3 M76 46.8 A2.4 2.4 0 0 1 77.8 45.3" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
      </g>
    ),
  },

  /* Backlink Monitor: handheld radar sweeps, new links blip in */
  backlink_monitor: {
    outfit: (c) => polo(c),
    armL: RAISE_L,
    inL: () => (
      <g>
        <path d="M45 62 L43.6 56" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="42" cy="46" r="10" fill="#ecfdf5" stroke={INK} strokeWidth="1.3" />
        <circle cx="42" cy="46" r="6.2" fill="none" stroke="#6ee7b7" strokeWidth=".8" />
        <circle cx="42" cy="46" r="2.4" fill="none" stroke="#6ee7b7" strokeWidth=".8" />
        <path d="M32.6 46 H51.4 M42 36.6 V55.4" stroke="#a7f3d0" strokeWidth=".6" />
        <path className="av-fx av-sweep av-pv" style={pv(42, 46)} d="M42 46 L42 36 A10 10 0 0 1 50.66 41 Z" fill="#10b981" fillOpacity=".35" />
        <circle className="av-fx av-pop" cx="46.5" cy="41.5" r="1.4" fill="#047857" />
        <circle className="av-fx av-p2" cx="36.8" cy="49.4" r="1.4" fill="#047857" />
        <circle className="av-fx av-p3" cx="45.4" cy="51" r="1.4" fill="#047857" />
      </g>
    ),
    front: () => (
      <g className="av-fx av-p2">
        <rect x="89.5" y="38" width="19" height="9.4" rx="4.7" fill="#fff" stroke={INK} strokeWidth="1" />
        <rect x="92.2" y="41" width="4.6" height="3.4" rx="1.7" fill="none" stroke="#0f766e" strokeWidth="1" />
        <rect x="95" y="41" width="4.6" height="3.4" rx="1.7" fill="none" stroke="#0f766e" strokeWidth="1" />
        <text className="av-t" x="104" y="44.4">+1</text>
      </g>
    ),
  },

  /* Short Video Maker: director's beret, the clapperboard snaps */
  video_maker: {
    outfit: (c) => turtleneck(shade(c, -0.55)),
    hat: "beret",
    armR: RAISE_R,
    motion: "m-raise",
    back: () => (
      <g>
        <circle className="av-fx av-blinkfx" cx="35.5" cy="27" r="2.4" fill="#e11d48" />
        <text className="av-t" x="44" y="28.7">REC</text>
      </g>
    ),
    inR: () => (
      <g>
        <rect x="86" y="49" width="19" height="13" rx="1.2" fill="#2b2b2e" stroke={INK} strokeWidth="1" />
        <path d="M88.5 53.5 H102.5 M88.5 57.5 H98" stroke="#fff" strokeWidth=".8" strokeOpacity=".7" />
        <g className="av-clap av-pv" style={pv(86.5, 48.6)}>
          <rect x="86" y="44.6" width="19" height="4" rx=".8" fill="#fff" stroke={INK} strokeWidth="1" />
          <path d="M89.5 44.6 L87.5 48.6 M93.5 44.6 L91.5 48.6 M97.5 44.6 L95.5 48.6 M101.5 44.6 L99.5 48.6" stroke={INK} strokeWidth="1.5" />
        </g>
      </g>
    ),
  },

  /* Deep Crawler: miner's helmet + overalls, swings a pickaxe at the rock */
  deep_crawler: {
    outfit: (c) => overalls(c),
    hat: "miner",
    armR: RAISE_R,
    motion: "m-pick m-lamp",
    t: "1.4s",
    back: () => (
      <g>
        <path d="M110 22 L104.5 25 L102.6 33 L105.5 40 L103 47 L106 53 L110 55 Z" fill="#a8a29e" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M106.5 31 l1.6 1.2 M105.6 45 l1.8 .6" stroke="#78716c" strokeWidth=".8" />
        <path d="M107.4 36 l1.4 -1.6 l1.2 1.6 l-1.3 1.4 Z" fill="#38bdf8" stroke={INK} strokeWidth=".5" />
      </g>
    ),
    inR: () => (
      <g>
        <path d="M95.6 67 L100.4 42.6" stroke="#7c4a1e" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M92.6 44.6 C96.4 39.6 104.4 39.8 108 45" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M92.6 44.6 C96.4 39.6 104.4 39.8 108 45" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
    front: () => <path className="av-fx av-flash av-hide" style={dl(0.73)} d={star4(104, 44, 4.5)} fill="#fef08a" stroke="#f59e0b" strokeWidth=".5" />,
  },

  /* Web Researcher: lab coat, reads (page flips), the globe turns */
  web_researcher: {
    outfit: (c) => labcoat(c),
    armL: HOLD_L,
    armR: HOLD_R,
    motion: "m-nod",
    mid: () => (
      <g>
        <path d="M54.5 83 C60.5 80.4 66.4 81.2 70 84.2 C73.6 81.2 79.5 80.4 85.5 83 L85.5 99.6 C79.5 97.4 73.6 98 70 100.8 C66.4 98 60.5 97.4 54.5 99.6 Z" fill="#115e59" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M56 82.4 C61 80.4 66.4 81 70 83.8 V99.2 C66.4 96.8 61 96.2 56 97.8 Z" fill="#fff" stroke={INK} strokeWidth=".9" strokeLinejoin="round" />
        <path d="M84 82.4 C79 80.4 73.6 81 70 83.8 V99.2 C73.6 96.8 79 96.2 84 97.8 Z" fill="#fff" stroke={INK} strokeWidth=".9" strokeLinejoin="round" />
        <path d="M58.6 86 C61.6 85 64.6 85.2 67.6 86.4 M58.6 89.4 C61.6 88.4 64.6 88.6 67.6 89.8 M58.6 92.8 C61 92 63.4 92.1 65.6 93" fill="none" {...rule} strokeWidth="1.1" />
        <path d="M72.4 86.4 C75.4 85.2 78.4 85 81.4 86 M72.4 89.8 C75.4 88.6 78.4 88.4 81.4 89.4 M72.4 93.2 C75.4 92 78.4 91.8 81.4 92.8" fill="none" {...rule} strokeWidth="1.1" />
        <g className="av-fx av-flip av-pv av-hide" style={pv(70, 91)}>
          <path d="M84 82.4 C79 80.4 73.6 81 70 83.8 V99.2 C73.6 96.8 79 96.2 84 97.8 Z" fill="#eef2f6" stroke={INK} strokeWidth=".9" strokeLinejoin="round" />
        </g>
      </g>
    ),
    back: () => (
      <g>
        <path d="M100 54.2 V60.4 M95 61 H105" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M90.4 44 A9.6 9.6 0 0 0 100 53.6" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="100" cy="44" r="8" fill="#bfdbfe" stroke={INK} strokeWidth="1.1" />
        <path d="M94.8 40.6 C96.6 38.4 99 41.4 101.6 39.6 C103.2 41.6 102 44 99.6 44.4 C97.6 46.4 94.8 44.6 94.8 40.6 Z M100.6 48 C102.4 46.8 105 47.8 104.4 50 C102.6 51.2 100.4 50.2 100.6 48 Z" fill="#4ade80" stroke="#15803d" strokeWidth=".5" />
        <ellipse className="av-fx av-spinx" cx="100" cy="44" rx="4" ry="8" fill="none" stroke="#1d4ed8" strokeWidth=".7" strokeOpacity=".7" />
      </g>
    ),
  },

  /* Structured Extractor: lifts highlighted fields off a page into a table */
  field_extractor: {
    outfit: (c) => apron(c),
    armL: { d: "M58 75 C52.5 73 49.5 69 48.6 64.6", hx: 48.4, hy: 64 },
    armR: { d: "M82 75 C87.5 76.5 90 78.6 91.4 81.6", hx: 91.6, hy: 82 },
    motion: "m-ext",
    t: "3s",
    back: () => (
      <g>
        <rect x="31" y="38" width="18" height="24" rx="1.6" fill="#fff" stroke={INK} strokeWidth="1.1" />
        <path d="M34 43.5 H46 M34 48 H44 M34 52.5 H46 M34 57 H42" stroke="#e5e5e0" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="34" y="46.9" width="7" height="2.2" rx=".8" fill="#fde68a" />
        <rect x="38" y="51.4" width="6" height="2.2" rx=".8" fill="#c7d2fe" />
        <rect x="34" y="55.9" width="5" height="2.2" rx=".8" fill="#bbf7d0" />
        <rect x="91" y="56" width="17" height="24" rx="1.6" fill="#fff" stroke={INK} strokeWidth="1.1" />
        <rect x="91.6" y="56.6" width="15.8" height="5" rx="1" fill="#eef2ff" />
        <path d="M91 62 H108 M91 68 H108 M91 74 H108 M98 62 V80" stroke={INK} strokeWidth=".6" strokeOpacity=".5" />
        <path d="M93 65 H96.4 M93 71 H96 M93 77 H96.4" stroke="#cfcfca" strokeWidth="1.3" strokeLinecap="round" />
        <rect className="av-cell" x="99.2" y="63.2" width="7.6" height="3.6" rx=".6" fill="#fde68a" />
        <rect className="av-cell" x="99.2" y="69.2" width="7.6" height="3.6" rx=".6" fill="#c7d2fe" />
        <rect className="av-cell" x="99.2" y="75.2" width="7.6" height="3.6" rx=".6" fill="#bbf7d0" />
      </g>
    ),
    front: () => (
      <g>
        <rect className="av-fx av-c1" style={mv(65.4, 17)} x="34" y="46.9" width="7" height="2.2" rx=".8" fill="#fde68a" stroke="#d97706" strokeWidth=".4" />
        <rect className="av-fx av-c2" style={mv(62, 18.5)} x="38" y="51.4" width="6" height="2.2" rx=".8" fill="#c7d2fe" stroke="#6366f1" strokeWidth=".4" />
        <rect className="av-fx av-c3" style={mv(66.4, 20)} x="34" y="55.9" width="5" height="2.2" rx=".8" fill="#bbf7d0" stroke="#16a34a" strokeWidth=".4" />
      </g>
    ),
  },

  /* Change Watcher: guard uniform, the alarm clock rings when a page changes */
  change_watcher: {
    outfit: () => guard(),
    armR: RAISE_R,
    back: () => (
      <g>
        <Page x={31} y={44} h={24} />
        <path d="M34 52.6 H46 M34 56.6 H43 M34 64.6 H45" stroke="#e5e5e0" strokeWidth="1.6" strokeLinecap="round" />
        <rect className="av-fx av-blinkfx" x="33" y="58.6" width="14" height="3.6" rx=".8" fill="#fde68a" />
        <path d="M34.4 60.4 H44" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    ),
    inR: () => (
      <g className="av-fx av-ring av-pv" style={pv(95, 63)}>
        <path d="M88.6 48.4 C87.8 44.2 90.6 42.2 93.2 43.8 Z M103.4 48.4 C104.2 44.2 101.4 42.2 98.8 43.8 Z" fill="#facc15" stroke={INK} strokeWidth=".9" strokeLinejoin="round" />
        <path d="M91.2 58.8 L89.8 61.4 M100.8 58.8 L102.2 61.4" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="96" cy="53" r="7.2" fill="#fff" stroke={INK} strokeWidth="1.4" />
        <path d="M96 53 V48.8" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
        <path className="av-fx av-spin av-pv" style={pv(96, 53)} d="M96 53 L100 55" stroke="#e11d48" strokeWidth="1" strokeLinecap="round" />
        <circle cx="96" cy="53" r=".9" fill={INK} />
      </g>
    ),
    front: () => (
      <path className="av-fx av-buzz av-hide" d="M86.4 48 L83.8 46.4 M85.8 53 H82.8 M105.6 48 L108.2 46.4 M106.2 53 H109.2" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" />
    ),
  },

  /* Image Collector: striped tee, photos drop into the crate */
  image_collector: {
    outfit: (c) => stripes(c),
    armR: { d: "M82 75 C87.5 80 89.6 84 92 86.2", hx: 92.4, hy: 86.4 },
    back: () => (
      <g>
        <g className="av-fx av-fall av-hide">
          <Photo x={95.5} y={29} tint="#fbcfe8" />
        </g>
        <g className="av-fx av-fall av-hide" style={dl(0.8)}>
          <Photo x={97.5} y={27} tint="#bfdbfe" />
        </g>
        <g className="av-fx av-fall av-hide" style={dl(1.6)}>
          <Photo x={94.5} y={28} tint="#bbf7d0" />
        </g>
        <g transform="rotate(-10 99 83.5)">
          <Photo x={94.5} y={78.5} tint="#fde68a" />
        </g>
        <g transform="rotate(12 103.5 82.5)">
          <Photo x={99.5} y={77.5} tint="#fbcfe8" />
        </g>
        <path d="M90.6 85 H109 L107.4 101 H92.2 Z" fill="#d9a066" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M91.1 90.4 H108.5 M91.6 95.8 H108" stroke="#9a6a3a" strokeWidth=".9" />
      </g>
    ),
  },

  /* Image SEO Auditor: scans the image, swings an alt tag onto it */
  image_seo_auditor: {
    outfit: (c) => lanyard(c),
    armR: { d: "M82 75 C88 74.6 90.4 70.4 91 65.4", hx: 91, hy: 64.8 },
    back: () => (
      <g>
        <rect x="90" y="40" width="19" height="17" rx="1" fill="#fff" stroke={INK} strokeWidth="1.2" />
        <rect x="92" y="42" width="15" height="13" fill="#ede9fe" />
        <path d="M92 55 L97 48.5 L100.2 51.6 L102.6 49.4 L107 55 Z" fill="#a855f7" />
        <circle cx="103.6" cy="45" r="1.5" fill="#facc15" />
        <rect className="av-fx av-scanl av-hide" x="91" y="41.2" width="17" height="1.6" fill="#22d3ee" fillOpacity=".85" />
        <g className="av-fx av-swing av-pv" style={pv(104, 57)}>
          <path d="M104 57 L104 61" stroke={INK} strokeWidth=".7" />
          <path d="M99 61 H109 V67 H99 L97 64 Z" fill="#fef3c7" stroke={INK} strokeWidth=".8" strokeLinejoin="round" />
          <text className="av-t" x="104.2" y="65.4">alt</text>
        </g>
        <g className="av-fx av-p3">
          <Check cx={90.5} cy={40.5} r={4} />
        </g>
      </g>
    ),
  },

  /* Quality & Fact Gate: judge's robe, the gavel comes down, the fact sheet gets its check */
  quality_fact_gate: {
    outfit: () => robe(),
    hat: "glasses",
    armR: { d: "M82 75 C87 79 90.5 79.6 93.6 77.2", hx: 94, hy: 76.8 },
    motion: "m-gavel",
    t: "1.8s",
    back: () => (
      <g>
        <Page x={31} y={46} h={23} />
        <path d="M34 55 H46 M34 59 H44 M34 63 H40" stroke="#e5e5e0" strokeWidth="1.6" strokeLinecap="round" />
        <g className="av-fx av-verdict">
          <Check cx={44} cy={63} r={5.2} />
        </g>
        <rect x="94.6" y="81.6" width="14.4" height="19.4" rx="1" fill="#a0632f" stroke={INK} strokeWidth="1" />
        <rect x="96.8" y="84.6" width="10" height="13.4" rx=".8" fill="none" stroke="#6b3f17" strokeWidth=".9" />
        <rect x="96.6" y="77.2" width="11" height="4.4" rx="1.1" fill="#7c3f12" stroke={INK} strokeWidth="1" />
      </g>
    ),
    inR: () => (
      <g>
        <path d="M94.6 76.4 L101.6 73.8" stroke="#7c4a1e" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="100.4" y="67.6" width="5.6" height="9.4" rx="1.4" fill="#92400e" stroke={INK} strokeWidth="1" transform="rotate(-20 103.2 72.3)" />
      </g>
    ),
    front: () => (
      <path className="av-fx av-impact av-hide" d="M95.2 75.6 L92.8 74.2 M95.6 78.6 H92.8 M108.4 75 L109.6 73.4" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" />
    ),
  },

  /* Client Onboarding: blazer with a name tag, waves hello */
  onboarding: {
    outfit: (c) =>
      suit(
        shade(c, 0.08),
        "#0d9488",
        "#e0f2fe",
        <>
          <rect x="74.6" y="82" width="9" height="6" rx="1" fill="#fff" {...thin} />
          <path d="M74.6 83 Q74.6 82 75.6 82 H82.6 Q83.6 82 83.6 83 V84 H74.6 Z" fill="#e11d48" />
        </>,
      ),
    armR: RAISE_R,
    motion: "m-wave",
    front: () => (
      <g className="av-fx av-pop">
        <path d="M91 20 H106 A3 3 0 0 1 109 23 V31 A3 3 0 0 1 106 34 H96.5 L92.5 38 V34 H91 A3 3 0 0 1 88 31 V23 A3 3 0 0 1 91 20 Z" fill="#fff" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <text className="av-t av-th" x="98.5" y="30.4">Hi!</text>
      </g>
    ),
  },

  /* Review & Approval Assistant: ticks off a checklist on a clipboard */
  review_assistant: {
    outfit: (c) => cardigan(c, "#e0f2fe"),
    armL: { d: "M58 75 C52.5 81 53 88 57 91", hx: 57.5, hy: 91.2 },
    armR: { d: "M82 75 C88.5 81 88 88 81.5 89.5", hx: 81, hy: 89.8 },
    motion: "m-tick",
    mid: () => (
      <g>
        <rect x="56" y="78" width="23" height="23" rx="2" fill="#c08a52" stroke={INK} strokeWidth="1.1" />
        <rect x="58" y="81" width="19" height="18" rx=".8" fill="#fff" />
        <rect x="63.5" y="76.4" width="8" height="3.8" rx="1" fill="#94a3b8" stroke={INK} strokeWidth=".8" />
        <path d="M60 85 H68 M60 90 H67 M60 95 H68.5" {...rule} strokeWidth="1.4" />
        <path d="M71 83.4 h3.2 v3.2 h-3.2 Z M71 88.4 h3.2 v3.2 h-3.2 Z M71 93.4 h3.2 v3.2 h-3.2 Z" fill="none" stroke={INK} strokeWidth=".7" />
        <path className="av-draw" pathLength={1} d="M71.4 85 L72.6 86.3 L75.4 82.8" {...tick} strokeWidth="1.3" />
        <path className="av-d2" pathLength={1} d="M71.4 90 L72.6 91.3 L75.4 87.8" {...tick} strokeWidth="1.3" />
        <path className="av-d3" pathLength={1} d="M71.4 95 L72.6 96.3 L75.4 92.8" {...tick} strokeWidth="1.3" />
      </g>
    ),
    inR: () => (
      <g>
        <path d="M79.4 92 L86.4 83.6" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M85.2 85 L86.4 83.6" stroke="#f472b6" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M79.4 92 L78.6 93.3" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    ),
  },

  /* Web Scraper: hoodie at a laptop, pages get pulled in, code scrolls */
  web_collector: {
    outfit: (c) => hoodie(c),
    armL: { d: "M58 75 C52.5 82 52.5 90 55.5 94", hx: 56, hy: 94.5 },
    armR: { d: "M82 75 C87.5 82 87.5 90 84.5 94", hx: 84, hy: 94.5 },
    motion: "m-type",
    back: () => (
      <g>
        <g className="av-fx av-suck" style={mv(-31, 54)}>
          <MiniPage x={96} y={22} />
        </g>
        <g className="av-fx av-suck" style={mv(31, 54, { animationDelay: "1.2s" })}>
          <MiniPage x={34} y={22} />
        </g>
      </g>
    ),
    mid: ({ uid }) => (
      <g>
        <defs>
          <clipPath id={`${uid}s`}>
            <rect x="58" y="76.5" width="24" height="15" rx=".8" />
          </clipPath>
        </defs>
        <rect x="56" y="74.5" width="28" height="19" rx="2" fill="#334155" stroke={INK} strokeWidth="1.1" />
        <rect x="58" y="76.5" width="24" height="15" rx=".8" fill="#0f172a" />
        <g clipPath={`url(#${uid}s)`}>
          <g className="av-scroll">
            {Array.from({ length: 9 }, (_, i) => {
              const l = CODE[i % 4];
              return <path key={i} d={`M${l.x} ${f(79.2 + i * 2.6)} h${l.w}`} stroke={l.col} strokeWidth="1.2" strokeLinecap="round" />;
            })}
          </g>
        </g>
        <path d="M52.5 93.5 H87.5 L85 97.6 H55 Z" fill="#cbd5e1" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <path d="M66 95.6 H74" stroke="#94a3b8" strokeWidth=".9" strokeLinecap="round" />
      </g>
    ),
  },
};
