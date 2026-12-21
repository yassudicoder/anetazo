"use client";

// "Connect your website": the place finished articles are delivered to. The Full SEO run refuses to start without one
// (409 connection_required), so the setup asks for it up front and shows the real status.
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, Globe } from "lucide-react";
import { Badge, Button, Spinner } from "@/components/ui";
import { get } from "@/lib/api";
import type { Connection } from "@/lib/platform-types";

const NOT_A_SITE = new Set(["google_search_console", "dataforseo", "x"]);

export function useSiteConnected() {
  const q = useQuery({ queryKey: ["connections"], queryFn: () => get<{ items: Connection[] }>("/connections") });
  const site = (q.data?.items ?? []).find((c) => !NOT_A_SITE.has(c.kind) && c.status === "connected");
  return { loading: q.isPending, site };
}

export function SiteConnect({ platform }: { platform?: string }) {
  const { loading, site } = useSiteConnected();
  if (loading) return <Spinner />;
  const kind = platform && platform !== "later" ? platform : "";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <Globe className="mt-0.5 size-4 text-muted" aria-hidden />
        <div>
          <p className="text-[13px] font-medium text-ink">Your website {site ? <Badge tone="ok">Connected: {site.name}</Badge> : <Badge tone="warn">Not connected</Badge>}</p>
          <p className="mt-0.5 text-[12px] text-muted">
            {site
              ? "Finished articles are delivered here."
              : "Connect it before the agents run: without it they have nowhere to deliver, and “Run full SEO” stays locked."}
          </p>
        </div>
      </div>
      {site ? (
        <CheckCircle2 className="size-4 text-ok" aria-hidden />
      ) : (
        <a href={`/connections${kind ? `?kind=${encodeURIComponent(kind)}` : ""}`} target="_blank" rel="noopener noreferrer">
          <Button variant="secondary" icon={<ExternalLink className="size-3.5" />}>
            Connect website
          </Button>
        </a>
      )}
    </div>
  );
}
