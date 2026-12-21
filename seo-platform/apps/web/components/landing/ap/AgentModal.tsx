"use client";

import { useEffect, useRef } from "react";
import { findAgent } from "../agents-data";
import { AgentAvatar } from "../../office/avatar/AgentAvatar";

const TEAM_NAMES: Record<string, string> = { seo: "SEO", scraper: "Scrapers", images: "Images", quality: "Quality", platform: "Platform", leads: "Leads" };

export function AgentModal({ agentKey, onClose }: { agentKey: string | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!agentKey) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      // Keep Tab inside the dialog while it is open.
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, a[href]"));
      if (!items.length) return;
      const first = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [agentKey, onClose]);

  if (!agentKey) return null;
  const ag = findAgent(agentKey);

  return (
    <div
      className="ag-modal-bg"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ag-modal" role="dialog" aria-modal="true" aria-labelledby="ag-modal-title" ref={dialogRef}>
        <div className="ag-modal-top">
          <div className="ag-modal-art av-host is-on">
            <AgentAvatar agent={ag} happy tools />
          </div>
          <div>
            <span className="tag acc">{TEAM_NAMES[ag.team] ?? ag.team} team</span>
            <h3 id="ag-modal-title">{ag.name}</h3>
            <code className="ag-modal-key">{ag.key}</code>
          </div>
          <button ref={closeRef} className="ag-modal-close" type="button" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <p className="ag-modal-does">{ag.does}</p>
        <h4 className="ag-modal-h">The steps it runs</h4>
        <ol className="ag-modal-steps">
          {ag.steps.map((st) => (
            <li key={st}>
              <code>{st}</code>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
