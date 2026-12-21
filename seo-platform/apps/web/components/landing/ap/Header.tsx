"use client";

import { useEffect, useRef, useState } from "react";
import { N_AGENTS, N_SUB } from "./counts";
import Link from "next/link";
import { SIGN_IN_URL, SIGN_UP_URL } from "../data";
import { findAgent } from "../agents-data";
import { AgentAvatar } from "../../office/avatar/AgentAvatar";
import { DEPARTMENTS } from "../../office/office-data";

const NAV = [
  { href: "#office", label: "Office" },
  { href: "#platforms", label: "Platforms" },
  { href: "#brain", label: "SEO Brain" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function Header({ onOpenAgent }: { onOpenAgent: (k: string) => void }) {
  const [megaOpen, setMegaOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  return (
    <header className="ap-header" ref={headerRef}>
      <div className="ap-wrap ap-bar">
        <a className="ap-logo" href="#main" aria-label="AutoSEO, back to top">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect x="2" y="6" width="60" height="56" rx="16" fill="#2b2b2e" />
            <circle cx="32" cy="36" r="16" fill="#f3d2b6" />
            <path d="M16 35 C16 22 24 19 32 19 C40 19 48 22 48 35 C44 29 38 28 32 28.5 C26 28 20 30 16 35 Z" fill="#2d2a32" />
            <circle cx="26" cy="37" r="2.6" fill="#1f2430" />
            <circle cx="38" cy="37" r="2.6" fill="#1f2430" />
            <path d="M27.5 44.5 Q32 48.5 36.5 44.5" fill="none" stroke="#1f2430" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="32" y1="19" x2="32" y2="10" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="32" cy="8" r="4.5" fill="#3d4bf2" stroke="#2b2b2e" strokeWidth="2" />
          </svg>
          <span className="ap-word">
            autoseo<i>.agents</i>
          </span>
        </a>

        <ul className="ap-nav">
          <li>
            <button
              type="button"
              aria-expanded={megaOpen}
              aria-controls="ap-mega"
              onClick={() => setMegaOpen((v) => !v)}
            >
              All agents
              <svg className="ap-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </li>
          {NAV.map((n) => (
            <li key={n.href}><a href={n.href}>{n.label}</a></li>
          ))}
        </ul>

        <div className="ap-actions">
          <Link className="ap-signin" href={SIGN_IN_URL}>Sign in</Link>
          <Link className="ap-start" href={SIGN_UP_URL}>Start free</Link>
        </div>

        <button
          className="ap-burger"
          type="button"
          aria-expanded={drawerOpen}
          aria-controls="ap-drawer"
          aria-label={drawerOpen ? "Close menu" : "Open menu"}
          onClick={() => setDrawerOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>

      <div className={`ap-mega${megaOpen ? " open" : ""}`} id="ap-mega" role="region" aria-label="All SEO agents">
        <div className="ap-wrap">
          <div className="ap-mega-grid">
            {DEPARTMENTS.map((d) => (
              <div key={d.key} style={{ ["--dc" as string]: d.color }}>
                <h3>
                  <i aria-hidden="true" />
                  {d.name}
                </h3>
                <ul>
                  {d.agents.map((k) => {
                    const ag = findAgent(k);
                    return (
                      <li key={ag.key}>
                        <button
                          type="button"
                          onClick={() => {
                            setMegaOpen(false);
                            onOpenAgent(ag.key);
                          }}
                        >
                          <AgentAvatar agent={ag} />
                          <span>{ag.name}</span>
                          <small>{ag.steps.length} steps</small>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <div className="ap-mega-foot">
            <span>{N_AGENTS} agents and {N_SUB} deterministic sub-agents. Pick one to see the steps it runs.</span>
            <a href="#office" onClick={() => setMegaOpen(false)}>See them all at work</a>
          </div>
        </div>
      </div>

      <div className={`ap-drawer${drawerOpen ? " open" : ""}`} id="ap-drawer">
        <div className="ap-drawer-links">
          <ul>
            {NAV.map((n) => (
              <li key={n.href}><a href={n.href} onClick={() => setDrawerOpen(false)}>{n.label}</a></li>
            ))}
            <li><a href="#install" onClick={() => setDrawerOpen(false)}>Self-hosting</a></li>
            <li><Link href={SIGN_IN_URL}>Sign in</Link></li>
            <li><Link href={SIGN_UP_URL}>Start free</Link></li>
          </ul>
        </div>
      </div>
    </header>
  );
}
