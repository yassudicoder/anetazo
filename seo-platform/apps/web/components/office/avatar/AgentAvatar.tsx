"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import { BODY, INK, LOOKS, REST_L, REST_R, classic, hashSeed, hatShape, shade, skinHair, type Pose } from "./agent-looks";

function AccessoryShape({ accessory, color }: { accessory: string; color: string }) {
  const dark = shade(color, -0.35);
  switch (accessory) {
    case "glasses":
      return (
        <g>
          <circle cx="64" cy="48" r="4.6" fill="rgba(255,255,255,0.28)" stroke={INK} strokeWidth="1.5" />
          <circle cx="76" cy="48" r="4.6" fill="rgba(255,255,255,0.28)" stroke={INK} strokeWidth="1.5" />
          <path d="M68.6 48 h2.8" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case "headset":
      return (
        <g>
          <path d="M52.5 47 C52 29 88 29 87.5 47" fill="none" stroke="#374151" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="49" y="43" width="6" height="10" rx="3" fill="#374151" />
          <rect x="85" y="43" width="6" height="10" rx="3" fill="#374151" />
          <path d="M52 52 C54 60 60 62 65.5 61" fill="none" stroke="#374151" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="66" cy="61" r="1.8" fill="#374151" />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M53 41 C53 27 87 27 87 41 Z" fill={dark} />
          <path d="M70 38.5 C80 37.5 92 38.5 98 41.5 C90 42.6 80 42 70 41.8 Z" fill={shade(color, -0.5)} />
          <circle cx="70" cy="29" r="1.6" fill={shade(color, -0.55)} />
        </g>
      );
    case "bow":
      return (
        <g>
          <path d="M59 31 L50.5 26 L51.5 36 Z" fill="#e0607e" />
          <path d="M59 31 L67 25.5 L66.5 36 Z" fill="#e0607e" />
          <circle cx="59" cy="31" r="2.4" fill="#c2405f" />
        </g>
      );
    case "antenna":
      return (
        <g>
          <path d="M70 30 V18" stroke="#4b5160" strokeWidth="1.8" strokeLinecap="round" />
          <circle className="av-ant" cx="70" cy="15.5" r="3.4" fill={color} stroke={dark} strokeWidth="1.1" />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d="M52.6 42 C52 27 88 27 87.4 42 Z" fill={dark} />
          <rect x="52" y="38.5" width="36" height="5.5" rx="2.75" fill={shade(color, -0.5)} />
          <circle cx="70" cy="26.5" r="3.6" fill={shade(color, 0.35)} />
        </g>
      );
    case "visor":
      return (
        <rect x="55.5" y="43.5" width="29" height="9" rx="4.5" fill="#38bdf8" fillOpacity="0.52" stroke="#0e7490" strokeWidth="1.1" />
      );
    default:
      return null;
  }
}

function Arm({ side, pose, sleeve, skin, children }: { side: "l" | "r"; pose: Pose; sleeve: string; skin: string; children?: ReactNode }) {
  return (
    <g className={`av-arm av-arm-${side}`}>
      <path d={pose.d} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <path d={pose.d} fill="none" stroke={sleeve} strokeWidth="6.2" strokeLinecap="round" />
      {children}
      <circle cx={pose.hx} cy={pose.hy} r="3" fill={skin} stroke={INK} strokeWidth=".9" />
    </g>
  );
}

/**
 * Hand-drawn agent. Every roster agent wears its profession (agent-looks.tsx).
 * `tools` adds the job prop and working pose; the work loop plays when an ancestor
 * with class `av-host` is hovered, focused, or marked `is-on` / `on` (see ap.css).
 */
export function AgentAvatar({
  agent,
  happy = true,
  innerOnly = false,
  tools = false,
}: {
  agent: { key: string; color: string; accessory: string };
  happy?: boolean;
  innerOnly?: boolean;
  tools?: boolean;
}) {
  const uid = `av${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const c = /^#[0-9a-f]{6}$/i.test(agent?.color || "") ? agent.color : "#3d4bf2";
  const h = hashSeed(agent?.key || "agent");
  const { skin, hair } = skinHair(agent?.key || "agent");
  const blinkDelay = `-${((h % 7) * 0.6).toFixed(1)}s`;

  const look = LOOKS[agent?.key];
  const outfit = look ? look.outfit(c) : classic(c);
  const headKind = look?.hat ?? agent?.accessory;
  const hat = hatShape(headKind);
  const showHair = hat ? true : headKind !== "cap" && headKind !== "beanie";

  const gear = tools ? look : undefined;
  const ctx = { c, skin, uid };
  const style = gear?.t ? ({ "--av-t": gear.t } as CSSProperties) : undefined;

  const inner = (
    <g className={gear?.motion ? `av ${gear.motion}` : "av"} style={style}>
      <defs>
        <clipPath id={`${uid}b`}>
          <path d={BODY} />
        </clipPath>
        <pattern id={`${uid}h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#2b2b2e" strokeWidth="0.9" opacity="0.55" />
        </pattern>
      </defs>
      <ellipse cx="70" cy="103" rx="26" ry="4.5" fill={`url(#${uid}h)`} opacity="0.7" />
      {gear?.back?.(ctx)}
      {outfit.under}
      <path d={BODY} fill={outfit.base} />
      {outfit.inner && <g clipPath={`url(#${uid}b)`}>{outfit.inner}</g>}
      <path d={BODY} fill="none" stroke={INK} strokeWidth="1.6" />
      <rect x="66" y="61" width="8" height="10" rx="3" fill={skin} />
      {outfit.collar}
      <g className="av-head">
        <circle cx="53" cy="48" r="3.3" fill={skin} stroke={INK} strokeWidth="1.1" />
        <circle cx="87" cy="48" r="3.3" fill={skin} stroke={INK} strokeWidth="1.1" />
        <circle cx="70" cy="46" r="17" fill={skin} stroke={INK} strokeWidth="1.6" />
        {showHair && (
          <path
            d="M53 45 C53 31 61 27.5 70 27.5 C80 27.5 87.2 32 87 44 C83 38 77 36.5 70 37.2 C63 36.6 57 39 53 45 Z"
            fill={hair}
          />
        )}
        <g className="ap-blink" style={{ animationDelay: blinkDelay }}>
          <ellipse cx="64" cy="48" rx="1.9" ry="2.3" fill={INK} />
          <ellipse cx="76" cy="48" rx="1.9" ry="2.3" fill={INK} />
        </g>
        <circle cx="59.5" cy="53.5" r="2.6" fill="#f29a9a" fillOpacity="0.4" />
        <circle cx="80.5" cy="53.5" r="2.6" fill="#f29a9a" fillOpacity="0.4" />
        {happy ? (
          <path d="M65 54.5 Q70 60.5 75 54.5" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        ) : (
          <path d="M66.5 55.5 Q70 58 73.5 55.5" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        )}
        {hat ?? <AccessoryShape accessory={headKind} color={c} />}
      </g>
      {gear?.mid?.(ctx)}
      <Arm side="l" pose={gear?.armL ?? REST_L} sleeve={outfit.sleeve} skin={skin}>
        {gear?.inL?.(ctx)}
      </Arm>
      <Arm side="r" pose={gear?.armR ?? REST_R} sleeve={outfit.sleeve} skin={skin}>
        {gear?.inR?.(ctx)}
      </Arm>
      {gear?.front?.(ctx)}
    </g>
  );

  if (innerOnly) return inner;

  return (
    <svg viewBox="30 10 80 100" aria-hidden="true">
      {inner}
    </svg>
  );
}
