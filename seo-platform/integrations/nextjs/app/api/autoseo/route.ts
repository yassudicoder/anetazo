// Webhook receiver: AutoSEO calls this when content is published, so your site refreshes instantly.
// Copy into your Next.js site as `app/api/autoseo/route.ts`.
// In AutoSEO → Connections → Next.js site, set the URL to https://yoursite.com/api/autoseo
// and use the same secret as AUTOSEO_WEBHOOK_SECRET.

import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

function validSignature(raw: string, header: string | null, secret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const given = header.slice("sha256=".length);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given, "hex"), Buffer.from(expected, "hex"));
}

export async function POST(req: Request) {
  const secret = process.env.AUTOSEO_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "AUTOSEO_WEBHOOK_SECRET not set" }, { status: 500 });

  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-autoseo-signature"), secret)) {
    return Response.json({ error: "invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(raw) as { event: string; content?: { slug: string } };

  // Content lives in AutoSEO and is fetched through lib/autoseo.ts, so all we do is drop caches.
  // ("layout" on "/" refreshes every page that reads AutoSEO data; narrow it if your site is large.)
  revalidatePath("/", "layout");
  if (event.content?.slug) revalidatePath(`/blog/${event.content.slug}`);  // adjust to your post route

  return Response.json({ ok: true, event: event.event });
}
