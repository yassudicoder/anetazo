import Link from "next/link";
import { CONTACT_EMAIL, PLANS, SIGN_UP_URL } from "../data";

export function Pricing() {
  return (
    <section className="wash" id="pricing">
      <div className="wrap">
        <div className="sec-head">
          <h2>Pay for the work, not per word.</h2>
          <p>Open-weight models run on our own servers, so there&apos;s no per-token bill. Every plan includes all SEO agents.</p>
        </div>

        <ul className="plans">
          {PLANS.map((p) => (
            <li key={p.key} className={p.featured ? "plan featured" : "plan"}>
              <div className="plan-top">
                <h3>{p.name}</h3>
                {p.featured ? <span className="tag acc">Popular</span> : null}
              </div>
              <p className="plan-blurb">{p.blurb}</p>
              <p className="plan-price">
                <b>₹{(p.priceInr ?? 0).toLocaleString("en-IN")}</b>
                <span>/month</span>
              </p>
              <ul className="plan-points">
                {p.points.map((pt) => (
                  <li key={pt}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                    {pt}
                  </li>
                ))}
              </ul>
              <Link className={p.featured ? "btn dark" : "btn"} href={SIGN_UP_URL}>
                {p.priceInr ? `Choose ${p.name}` : "Start free"}
              </Link>
            </li>
          ))}
        </ul>

        <p className="plans-note">
          Need custom limits, self-hosting or an SLA? <a href={`mailto:${CONTACT_EMAIL}`}>Talk to us about Enterprise</a>.
        </p>
      </div>
    </section>
  );
}
