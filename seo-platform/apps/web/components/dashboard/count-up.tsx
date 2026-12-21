"use client";

import { useEffect, useRef, useState } from "react";
import { num } from "@/lib/format";

/** Animates 0 -> value once (and between later values) with rAF; jumps straight to value under prefers-reduced-motion. */
export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || duration <= 0) {
      from.current = target;
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = origin + (target - origin) * eased;
      from.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return Math.round(value);
}

export function CountUp({ value, suffix = "" }: { value: number | null | undefined; suffix?: string }) {
  const v = useCountUp(value ?? 0);
  if (value === null || value === undefined) return <span aria-label="no data">—</span>;
  return (
    <span className="as-num" aria-label={`${num(value)}${suffix}`}>
      {num(v)}
      {suffix}
    </span>
  );
}
