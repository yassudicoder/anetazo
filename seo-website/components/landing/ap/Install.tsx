"use client";

import { useState } from "react";
import { DEPLOY_CMDS } from "../agents-data";
import { N_AGENTS } from "./counts";

export function Install() {
  const [target, setTarget] = useState("docker");
  const [copied, setCopied] = useState(false);

  const cmd = DEPLOY_CMDS[target] || DEPLOY_CMDS.docker;

  const handleCopy = () => {
    if (!navigator.clipboard || !cmd) return;
    navigator.clipboard.writeText(cmd).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => undefined,
    );
  };

  return (
    <section id="install">
      <div className="wrap">
        <div className="sec-head">
          <h2>Run the full {N_AGENTS}-agent stack on your own server.</h2>
          <p>Prefer not to run servers? Start free on the hosted app. Want it on your own machine? Copy the command.</p>
        </div>

        <div className="cmd">
          <label htmlFor="pack-select">
            Deployment target:
            <select id="pack-select" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="docker">Docker Compose (API, SEO engine and web)</option>
              <option value="ollama">Self-hosted Ollama (no per-token cost)</option>
            </select>
          </label>
          <div className="codeline">
            <code>{cmd}</code>
            <button className="copy" type="button" onClick={handleCopy} aria-live="polite">
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
