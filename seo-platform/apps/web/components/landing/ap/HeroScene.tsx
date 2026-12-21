"use client";

import { useEffect, useRef } from "react";
import { WebsiteForm } from "./WebsiteForm";
import { N_AGENTS } from "./counts";
import { findAgent } from "../agents-data";
import { AgentAvatar } from "../../office/avatar/AgentAvatar";

const HERO_SLOTS = [
  { key: "business_profile", label: "Business", x: 350, tx: 419, ty: 221, px: 419, py: 235 },
  { key: "site_crawler", label: "Crawler", x: 510, tx: 579, ty: 221, px: 579, py: 235 },
  { key: "blog_writer", label: "Blog Writer", x: 670, tx: 739, ty: 221, px: 739, py: 235 },
  { key: "quality_fact_gate", label: "Fact Gate", x: 830, tx: 899, ty: 221, px: 899, py: 235 },
  { key: "publisher_verifier", label: "Publisher", x: 990, tx: 1059, ty: 221, px: 1059, py: 235 },
];

export function HeroScene({ onOpenAgent }: { onOpenAgent: (k: string) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const sc = svgRef.current;
    if (!sc || !window.requestAnimationFrame) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const guys = Array.from(sc.querySelectorAll<SVGGElement>(".sc-guy"));
    const plane = sc.querySelector<SVGGElement>("#sc-plane");
    const trail = sc.querySelector<SVGPathElement>("#sc-trail");
    const fx = sc.querySelector<SVGGElement>(".sc-fx");
    if (!guys.length || !plane || !trail || !fx) return;
    const sv: SVGSVGElement = sc;
    const pl: SVGGElement = plane;
    const tr: SVGPathElement = trail;
    const fxe: SVGGElement = fx;

    sv.classList.add("js");
    tr.style.opacity = "0";
    pl.style.opacity = "0";

    const S = { x: 176, y: 238 };
    const ORDER = [0, 2, 3, 1, 4];
    let k = 0;
    let visible = true;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let raf = 0;

    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
    const clearAll = () => {
      timers.forEach(clearTimeout);
      timers = [];
      cancelAnimationFrame(raf);
    };

    function cycle() {
      if (!visible) return;
      const g = guys[ORDER[k++ % ORDER.length]];
      const E = { x: Number(g.dataset.tx), y: Number(g.dataset.ty) };
      const C = { x: (S.x + E.x) / 2, y: Math.min(S.y, E.y) - 130 - (E.x - S.x) * 0.08 };
      guys.forEach((o) => o.classList.remove("on"));
      sv.classList.remove("landed");
      sv.classList.add("typing");

      later(() => {
        const t0 = performance.now();
        const dur = 880 + (E.x - S.x) * 0.8;
        pl.style.opacity = "1";
        tr.style.opacity = "1";

        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / dur);
          const e = ease(t);
          const a = lerp(S, C, e);
          const b = lerp(C, E, e);
          const p = lerp(a, b, e);
          tr.setAttribute("d", `M${S.x} ${S.y}Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          pl.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
          if (t < 1) {
            raf = requestAnimationFrame(step);
          } else {
            pl.style.opacity = "0";
            void g.getBoundingClientRect();
            g.classList.add("on");
            sv.classList.add("landed");
            fxe.setAttribute("transform", `translate(${g.dataset.px} ${g.dataset.py})`);
            fxe.classList.remove("go");
            void fxe.getBoundingClientRect();
            fxe.classList.add("go");
            later(() => {
              tr.style.opacity = "0";
              sv.classList.remove("typing");
            }, 1100);
            later(cycle, 2200);
          }
        };
        raf = requestAnimationFrame(step);
      }, 620);
    }

    const start = () => {
      clearAll();
      cycle();
    };

    const io = new IntersectionObserver((es) => {
      const v = es[0].isIntersecting;
      if (v && !visible) {
        visible = true;
        start();
      } else if (!v) {
        visible = false;
        clearAll();
      }
    });
    io.observe(sv);

    const onVis = () => {
      if (document.hidden) {
        visible = false;
        clearAll();
      } else {
        visible = true;
        start();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      clearAll();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <header className="hero">
      <div className="wrap">
        <h1>Turn your SEO pipeline into an autonomous team.</h1>
        <p className="lead">
          {N_AGENTS} specialised agents understand your business, crawl every page, map local and global keywords, write
          evidence-backed articles, apply JSON&#8209;LD schema and verify the live page. Every claim is checked against a source.
        </p>
        <div className="hero-form"><WebsiteForm id="hero-site" /></div>
        <p className="works">
          Works with WordPress, Next.js, Ghost, Google Search Console, webhooks and self-hosted Ollama.{" "}
          <a href="#office">See the {N_AGENTS} agents at work</a>
        </p>
      </div>

      <div className="scene">
        <svg ref={svgRef} className="sc" viewBox="0 58 1200 372" aria-hidden="true">
          <rect x="0" y="352" width="1200" height="78" fill="url(#hatch-light)" opacity=".7" />

          <g className="sc-cloud sc-c1">
            <path filter="url(#sketch)" d="M290 102c-6-14 10-22 20-16 4-12 26-12 28 2 12-2 18 12 8 18h-52c-6 0-6-4-4-4z" fill="#fff" stroke="#2b2b2e" strokeWidth="2.2" />
          </g>
          <g className="sc-cloud sc-c2">
            <path filter="url(#sketch)" d="M900 86c-5-12 9-19 17-14 4-10 22-10 24 2 10-2 15 10 7 15h-44c-5 0-5-3-4-3z" fill="#fff" stroke="#2b2b2e" strokeWidth="2.2" />
          </g>
          <g className="sc-cloud sc-c3">
            <path filter="url(#sketch)" d="M560 120c-4-10 7-15 13-11 3-8 17-8 18 1 8-1 11 8 5 11h-33c-4 0-4-2-3-2z" fill="#fff" stroke="#2b2b2e" strokeWidth="1.8" opacity=".8" />
          </g>

          <g className="sc-sun" filter="url(#sketch)" fill="none" stroke="#2b2b2e" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="1110" cy="128" r="30" fill="url(#hatch-light)" />
            <path d="M1110 82v-14M1110 188v-14M1064 128h-14M1170 128h-14M1078 96l-10-10M1152 170l-10-10M1142 96l10-10M1068 170l10-10" />
          </g>

          <g filter="url(#sketch)" fill="none" stroke="#2b2b2e" strokeWidth="2.2" strokeLinecap="round">
            <path d="M20 352c200-3 420 2 640-1s380 3 520 0" />
            <rect x="70" y="248" width="150" height="88" rx="6" fill="#fff" />
            <path d="M50 336h190l-12 8H62z" fill="#fff" />
            <rect x="92" y="268" width="106" height="12" rx="6" />
            <path d="M70 344v8M220 344v8" />
          </g>
          <rect className="sc-type" x="104" y="296" width="72" height="12" rx="6" fill="#3d4bf2" />
          <rect className="sc-caret" x="180" y="294" width="2.5" height="16" fill="#2b2b2e" />

          <text x="96" y="224" fontFamily="Caveat, cursive" fontSize="28" fill="#2b2b2e" transform="rotate(-4 96 224)">
            you ask
          </text>
          <path id="sc-trail" d="M176 238Q300 40 419 221" fill="none" stroke="#2b2b2e" strokeWidth="1.8" strokeDasharray="5 7" strokeLinecap="round" />

          <text x="86" y="398" fontFamily="Caveat, cursive" fontSize="26" fill="#3d4bf2">
            the right SEO agent steps in →
          </text>
          <path className="sc-under" d="M86 406c40 8 175 8 225 0" fill="none" stroke="#3d4bf2" strokeWidth="1.6" strokeDasharray="4 6" />

          {HERO_SLOTS.map((slot, idx) => {
            const ag = findAgent(slot.key);
            return (
              <g
                key={slot.key}
                className="sc-guy"
                data-tx={slot.tx}
                data-ty={slot.ty}
                data-px={slot.px}
                data-py={slot.py}
                onClick={() => onOpenAgent(ag.key)}
              >
                <g transform={`translate(${slot.x} 202) scale(1.38)`}>
                  <g className="sc-bob" style={{ animationDelay: `-${(idx * 0.55).toFixed(2)}s` }}>
                    <g className="sc-hop">
                      <g transform="translate(-20 0)">
                        <AgentAvatar agent={ag} happy innerOnly />
                      </g>
                    </g>
                  </g>
                </g>
                <text className="sc-label" x={slot.tx} y="376" textAnchor="middle">
                  {slot.label}
                </text>
              </g>
            );
          })}

          <g className="sc-fx" transform="translate(419 235)">
            <circle className="sc-ping" cx="0" cy="0" r="18" fill="none" stroke="#3d4bf2" strokeWidth="2.4" />
            <g className="sc-spark" stroke="#3d4bf2" strokeWidth="2.2" strokeLinecap="round">
              <path d="M0-28v-10M0 28v10M-28 0h-10M28 0h10M-20-20l-7-7M20-20l7-7" />
            </g>
          </g>

          <g id="sc-plane" transform="translate(176 238)">
            <path d="M-12 6 L16 0 L-10 -8 L-5 0 Z" fill="#fff" stroke="#2b2b2e" strokeWidth="2" strokeLinejoin="round" />
            <path d="M-5 0 L16 0" stroke="#3d4bf2" strokeWidth="1.8" />
          </g>
        </svg>
      </div>
    </header>
  );
}
