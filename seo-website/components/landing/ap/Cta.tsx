import { WebsiteForm } from "./WebsiteForm";

export function Cta() {
  return (
    <section className="cta wash">
      <div className="wrap">
        <h2>
          Stop doing SEO{" "}
          <span className="cta-mark">
            by hand.
            <svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 12c38-7 98-9 140-6s52 4 72-1" fill="none" stroke="#3d4bf2" strokeWidth="3" strokeLinecap="round" filter="url(#sketch)" />
            </svg>
          </span>
        </h2>
        <p>Give the agents your URL. Your first audit and keyword map are ready in minutes.</p>
        <div className="cta-form">
          <WebsiteForm id="cta-site" />
        </div>
      </div>
    </section>
  );
}
