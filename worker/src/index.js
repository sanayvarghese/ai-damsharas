/**
 * Prompt Pictures image service.
 *
 * POST /generate  { prompt, seed }  -> { url }
 * GET  /img/:key                    -> image/jpeg
 *
 * Uses Cloudflare Workers AI (FLUX.1 schnell) and KV so the generated image
 * has a stable, shareable URL that every device in the room can load.
 */

const MODEL = "@cf/black-forest-labs/flux-1-schnell";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }

    if (request.method === "POST" && url.pathname === "/generate") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON" }, 400);
      }

      const prompt = String(body?.prompt || "").trim().slice(0, 2000);
      const seed = Number(body?.seed) || 42;
      if (!prompt) return json({ error: "Missing prompt" }, 400);

      try {
        const result = await env.AI.run(MODEL, { prompt, seed, steps: 4 });
        const b64 = typeof result === "string" ? result : result?.image;
        if (!b64) return json({ error: "No image returned" }, 502);

        const key = crypto.randomUUID();
        await env.IMAGES.put(key, b64, { expirationTtl: 60 * 60 * 24 * 7 });
        return json({ url: `${url.origin}/img/${key}` });
      } catch (err) {
        return json({ error: err?.message || "Generation failed" }, 502);
      }
    }

    if (request.method === "GET" && url.pathname.startsWith("/img/")) {
      const key = url.pathname.slice("/img/".length);
      const b64 = await env.IMAGES.get(key);
      if (!b64) return new Response("Not found", { status: 404, headers: CORS });

      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      return new Response(bytes, {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
          ...CORS,
        },
      });
    }

    return new Response("Prompt Pictures image service", { headers: CORS });
  },
};

export default worker;
