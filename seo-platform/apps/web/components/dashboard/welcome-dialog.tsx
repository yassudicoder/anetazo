"use client";

import { ArrowRight, Globe, Link2, Rocket, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Dialog } from "@/components/ui";

const STEPS = [
  { icon: Globe, title: "Read your website", body: "Paste your address. We read it and fill in your business, cities and keywords. You check every value." },
  { icon: Search, title: "Choose what to rank for", body: "Keywords, locations, tone and how often to publish blogs. Nothing is posted without your say-so unless you switch approval off." },
  { icon: Link2, title: "Connect and switch on", body: "Link your site and Google Search Console, then turn on the SEO team. It works from there." },
];

/**
 * Shown right after sign-in while a workspace has not finished onboarding. "Maybe later" hides it for this browser
 * session only, so it comes back at the next sign-in until setup is done.
 */
export function WelcomeDialog({ workspace, ready, completed, step, name }: { workspace: string; ready: boolean; completed: boolean; step: number; name?: string }) {
  const router = useRouter();
  const key = `as-welcome-dismissed:${workspace}`;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || completed) return;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      /* storage unavailable: still show it once */
    }
    setOpen(true);
  }, [ready, completed, key]);

  const dismiss = () => {
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  const started = step > 0;
  return (
    <Dialog
      open={open}
      onClose={dismiss}
      size="md"
      title={name ? `Welcome, ${name}` : "Welcome"}
      description={started ? "Your setup is saved. Pick up where you left off." : "Set up your AI SEO team in about 5 minutes."}
      footer={
        <>
          <Button onClick={dismiss}>Maybe later</Button>
          <Button
            variant="primary"
            size="md"
            icon={<Rocket className="size-4" />}
            data-autofocus
            onClick={() => {
              dismiss();
              router.push("/onboarding");
            }}
          >
            {started ? "Continue setup" : "Start setup"} <ArrowRight className="size-4" />
          </Button>
        </>
      }
    >
      <ol className="space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <s.icon className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-ink">
                {i + 1}. {s.title}
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Dialog>
  );
}
