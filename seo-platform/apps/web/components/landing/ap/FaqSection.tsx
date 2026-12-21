"use client";

import { FAQS } from "../agents-data";

export function FaqSection() {
  return (
    <section id="faq">
      <div className="wrap">
        <div className="sec-head">
          <h2>Frequently asked questions</h2>
        </div>

        <div className="faq">
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
