import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** GET /api/img/:key — serve an image stored in Cloudflare KV. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const kv = process.env.CLOUDFLARE_KV_NAMESPACE_ID;

  if (!account || !token || !kv) {
    return new NextResponse("Not configured", { status: 503 });
  }

  const { key } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(key)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces/${kv}/values/${key}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
  );

  if (!res.ok) {
    return new NextResponse("Not found", { status: 404 });
  }

  const b64 = await res.text();
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

  return new NextResponse(new Blob([bytes], { type: "image/jpeg" }), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
