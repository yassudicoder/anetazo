"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SIGN_UP_URL } from "../data";

/** The visitor's website goes straight into sign-up on the product (register reads ?website=). Without JavaScript
 * the form still submits there as a plain GET. */
export function WebsiteForm({ id }: { id: string }) {
  const router = useRouter();
  const [site, setSite] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = site.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    router.push(clean ? `${SIGN_UP_URL}?website=${encodeURIComponent(clean)}` : SIGN_UP_URL);
  };
  return (
    <form className="site-form" action={SIGN_UP_URL} method="get" onSubmit={submit}>
      <label htmlFor={id} className="sr-only">
        Your website
      </label>
      <div className="site-field">
        <span aria-hidden="true">https://</span>
        <input
          id={id}
          name="website"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yourwebsite.com"
          value={site}
          onChange={(e) => setSite(e.target.value)}
        />
      </div>
      <button type="submit" className="btn accent">
        Start free
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  );
}
