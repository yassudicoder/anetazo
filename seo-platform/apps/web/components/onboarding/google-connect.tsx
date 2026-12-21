"use client";

// "Connect Google Search Console": read-only (webmasters.readonly) with the workspace's existing Google OAuth client and
// its one registered redirect URI. Shows the real status (connected / property / last error) and lets the client
// pick the property, reconnect or disconnect. Nothing is counted as connected until Google returned a token.
import { CheckCircle2, ExternalLink, Search, Unplug } from "lucide-react";
import { useEffect, useState } from "react";
import { usePermissions } from "@/components/platform/kit";
import { Badge, Banner, Button, Select, Spinner } from "@/components/ui";
import { useGoogleDataStatus } from "@/lib/autoseo-api";
import { del, errorMessage, googleConnectHref, patch } from "@/lib/api";
import { useAction } from "@/lib/hooks";

const RESULT: Record<string, { tone: "ok" | "warn" | "bad"; text: string }> = {
  connected: { tone: "ok", text: "Search Console is connected." },
  pick: { tone: "warn", text: "Connected. Pick the Search Console property of your website below." },
  cancelled: { tone: "warn", text: "Google sign-in was cancelled. Nothing was connected." },
  failed: { tone: "bad", text: "Google did not return access. Try again, or check that this Google account is a Test user of the app." },
  forbidden: { tone: "bad", text: "Only an owner, admin or developer can connect Google data." },
  signed_out: { tone: "bad", text: "Your session ended during the Google sign-in. Sign in and try again." },
  state: { tone: "bad", text: "The Google sign-in could not be matched to this page (it expired). Try again." },
};

export function GoogleConnect({ back }: { back: "/onboarding" | "/settings/setup" | "/connections" }) {
  const status = useGoogleDataStatus();
  const perms = usePermissions();
  const reason = perms.reason("integrations.manage");
  const [result, setResult] = useState<string | null>(null);
  useEffect(() => setResult(new URLSearchParams(window.location.search).get("gsc")), []);
  const st = status.data;
  const pick = useAction((property: string) => patch(`/connections/${st?.connection_id}`, { config: { property } }), {
    success: "Search Console property saved",
    invalidate: [["integrations", "google"], ["connections"]],
  });
  const disconnect = useAction(() => del(`/connections/${st?.connection_id}`), {
    success: "Search Console disconnected",
    invalidate: [["integrations", "google"], ["connections"]],
  });

  if (status.isPending) return <Spinner />;
  if (status.isError) return <p className="text-[12.5px] text-bad">{errorMessage(status.error)}</p>;
  const shown = result ? RESULT[result] : null;
  return (
    <div className="space-y-3">
      {shown ? (
        <Banner tone={shown.tone} title={shown.text} />
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <Search className="size-4 text-accent" /> Google Search Console
            {st?.connected ? <Badge tone="ok">Connected</Badge> : <Badge>Not connected</Badge>}
          </p>
          <p className="mt-1 text-[12.5px] text-ink-2">
            Read-only access ({st?.scopes.join(", ")}). Keyword clicks, impressions and positions come only from here; without it the keyword step says
            so instead of guessing numbers.
          </p>
          {st?.property ? <p className="mt-1 text-[12.5px] text-ink"><CheckCircle2 className="mr-1 inline size-3.5 text-ok" />Property: {st.property}</p> : null}
          {st?.last_error ? <p className="mt-1 text-[12.5px] text-bad">{st.last_error}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!st?.available ? (
            <span className="text-[12px] text-muted">Google sign-in is not configured on this server.</span>
          ) : reason ? (
            <span className="text-[12px] text-muted">{reason}</span>
          ) : (
            <>
              <a href={googleConnectHref(back)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-white">
                {st.connected ? "Reconnect" : "Connect with Google"} <ExternalLink className="size-3.5" />
              </a>
              {st.connection_id ? (
                <Button size="sm" variant="ghost" icon={<Unplug className="size-3.5" />} loading={disconnect.isPending} onClick={() => disconnect.mutate(undefined)}>
                  Disconnect
                </Button>
              ) : null}
            </>
          )}
        </div>
      </div>
      {st?.connected && st.properties.length > 1 && !reason ? (
        <label className="block max-w-md text-[12.5px] text-ink-2">
          Search Console property
          <Select className="mt-1 h-9" value={st.property ?? ""} onChange={(e) => e.target.value && pick.mutate(e.target.value)} disabled={pick.isPending}>
            <option value="">Choose…</option>
            {st.properties.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </label>
      ) : null}
    </div>
  );
}
