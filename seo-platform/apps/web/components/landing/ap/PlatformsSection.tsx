const PLATFORMS = [
  {
    name: "WordPress",
    desc: "Publishes drafts or live posts through the REST API, with featured images, alt text and SEO meta.",
    icon: (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#eceefe" stroke="#2b2b2e" strokeWidth="2" />
        <path d="M18 24l8 20 6-14 6 14 8-20" fill="none" stroke="#3d4bf2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: "Next.js",
    desc: "A drop-in MDX/JSON kit for the App Router, plus code patches for metadata and JSON-LD that a person approves.",
    icon: (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="10" y="10" width="44" height="44" rx="12" fill="#fff" stroke="#2b2b2e" strokeWidth="2" />
        <path d="M22 42V22l20 22V22" fill="none" stroke="#2b2b2e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: "Ghost",
    desc: "Publishes through the Admin API with canonical tags, author profiles and structured excerpts.",
    icon: (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="10" y="12" width="44" height="40" rx="10" fill="url(#hatch-light)" stroke="#2b2b2e" strokeWidth="2" />
        <path d="M20 26h24M20 34h16M20 42h10" stroke="#2b2b2e" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: "Search Console",
    desc: "Read-only query and impression data from your own site feeds Topic Finder and Growth Advisor.",
    icon: (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="28" cy="28" r="14" fill="#fff" stroke="#2b2b2e" strokeWidth="2" />
        <path d="M38 38l12 12" stroke="#3d4bf2" strokeWidth="3" strokeLinecap="round" />
        <path d="M22 30l4-4 4 3 5-6" fill="none" stroke="#1f9d6b" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: "Webhooks & REST",
    desc: "Sends signed JSON payloads to any custom backend, static site generator or CMS.",
    icon: (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M16 32h32M32 16v32" stroke="#3d4bf2" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="32" r="22" fill="none" stroke="#2b2b2e" strokeWidth="2" strokeDasharray="4 4" />
      </svg>
    ),
  },
  {
    name: "Self-hosted Ollama",
    desc: "Runs the agents on open-weight models on your own servers, with no per-token bill.",
    icon: (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="14" y="14" width="36" height="36" rx="8" fill="#e8f6ef" stroke="#2b2b2e" strokeWidth="2" />
        <circle cx="32" cy="32" r="8" fill="#fff" stroke="#1f9d6b" strokeWidth="2.2" />
      </svg>
    ),
  },
];

export function PlatformsSection() {
  return (
    <section id="platforms">
      <div className="wrap plats-split">
        <div className="sec-head">
          <h2>Connect your site once. Every agent respects your stack.</h2>
          <p>Read-only Search Console insights, safe CMS drafts, and human-gated code patches for modern frameworks.</p>
        </div>

        <ul className="plat-list">
          {PLATFORMS.map((p) => (
            <li key={p.name}>
              {p.icon}
              <h3>{p.name}</h3>
              <p>{p.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
