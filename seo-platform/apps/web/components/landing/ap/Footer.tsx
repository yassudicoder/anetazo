import Link from "next/link";
import { BRAND, SIGN_IN_URL, SIGN_UP_URL } from "../data";
import { N_AGENTS, N_SUB } from "./counts";

export function Footer() {
  return (
    <footer className="ap-footer">
      <div className="ap-wrap">
        <div className="ap-fcols">
          <div>
            <a className="ap-logo" href="#main">
              <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true">
                <rect x="2" y="6" width="60" height="56" rx="16" fill="#2b2b2e" />
                <circle cx="32" cy="36" r="16" fill="#f3d2b6" />
                <circle cx="26" cy="37" r="2.6" fill="#1f2430" />
                <circle cx="38" cy="37" r="2.6" fill="#1f2430" />
                <path d="M27.5 44.5 Q32 48.5 36.5 44.5" fill="none" stroke="#1f2430" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              <span className="ap-word">
                autoseo<i>.agents</i>
              </span>
            </a>
            <p>
              {N_AGENTS} agents and {N_SUB} sub-agents that audit, write, publish and verify, with a person in the loop
              wherever it matters.
            </p>
          </div>
          <div>
            <h4>Product</h4>
            <ul>
              <li><a href="#office">The office</a></li>
              <li><a href="#platforms">Platforms</a></li>
              <li><a href="#brain">SEO Brain</a></li>
            </ul>
          </div>
          <div>
            <h4>Get started</h4>
            <ul>
              <li><Link href={SIGN_UP_URL}>Start free</Link></li>
              <li><Link href={SIGN_IN_URL}>Sign in</Link></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#install">Self-hosting</a></li>
              <li><a href="#faq">FAQ</a></li>
            </ul>
          </div>
        </div>
        <p className="ap-legal">{BRAND} · Built with deterministic rules first, evidence-locked AI second.</p>
      </div>
    </footer>
  );
}
