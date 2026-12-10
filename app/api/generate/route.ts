import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MODEL = "@cf/black-forest-labs/flux-1-schnell";

/**
 * POST /api/generate
 * { prompt, seed } -> { url }
 *
 * Calls Cloudflare Workers AI (FLUX.1 schnell), stores the image in KV, and
 * returns a stable URL that every device in the room can load.
 */
export async function POST(request: Request) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const kv = process.env.CLOUDFLARE_KV_NAMESPACE_ID;

  if (!account || !token || !kv) {
    return NextResponse.json(
      { error: "Image service is not configured." },
      { status: 503 },
    );
  }

  let body: { prompt?: string; seed?: number };
  try {
    body = (await request.json()) as { prompt?: string; seed?: number };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const prompt = String(body.prompt || "").trim().slice(0, 2000);
  if (!prompt) {
    return NextResponse.json({ error: "Missing prompt." }, { status: 400 });
  }

  try {
    const aiRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, steps: 4 }),
      },
    );

    if (!aiRes.ok) {
      const text = await aiRes.text();
      return NextResponse.json(
        { error: `Workers AI ${aiRes.status}: ${text.slice(0, 200)}` },
        { status: 502 },
      );
    }

    const data = (await aiRes.json()) as { result?: { image?: string } };
    const b64 = data?.result?.image;
    if (!b64) {
      return NextResponse.json(
        { error: "No image returned." },
        { status: 502 },
      );
    }

    const key = crypto.randomUUID();
    const kvRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces/${kv}/values/${key}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "text/plain",
        },
        body: b64,
      },
    );

    if (!kvRes.ok) {
      return NextResponse.json(
        { error: "Could not store the image." },
        { status: 502 },
      );
    }

    return NextResponse.json({ url: `/api/img/${key}` });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed." },
      { status: 502 },
    );
  }
}
