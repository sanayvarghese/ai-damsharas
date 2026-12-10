# Cloudflare Workers AI image service

A tiny Worker that generates images with **FLUX.1 schnell** on Cloudflare's free Workers AI tier and stores them in KV so every device in a room can load the same URL.

Free tier: 10,000 Neurons/day for Workers AI, 1,000 KV writes/day. That is plenty for a stall (roughly one image per turn).

## One-time setup

You need a free Cloudflare account. No credit card is required for Workers AI or KV.

```bash
cd worker
npm install
```

Authenticate with either a browser login or your API token:

```bash
# Option A — browser login
npx wrangler login

# Option B — API token (use the token you already have)
export CLOUDFLARE_API_TOKEN="your-api-token"
export CLOUDFLARE_ACCOUNT_ID="your-account-id"
```

The token needs **Workers AI: Edit** and **Workers KV Storage: Edit** permissions.

Create the KV namespace:

```bash
npx wrangler kv namespace create IMAGES
```

Copy the `id` it prints into `worker/wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "IMAGES"
id = "the-id-from-the-command"
```

Deploy:

```bash
npm run deploy
```

Wrangler prints a URL like:

```
https://prompt-pictures-images.<your-subdomain>.workers.dev
```

Test it:

```bash
curl -X POST "https://prompt-pictures-images.<your-subdomain>.workers.dev/generate" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"a lonely astronaut on a red planet, cinematic","seed":42}'
```

You should get `{"url":"https://.../img/..."}`. Open the URL to see the image.

## Point the app at it

Add the Worker URL to the Next.js app:

**Local:** create `.env.local` in the project root:

```
NEXT_PUBLIC_IMAGE_WORKER_URL=https://prompt-pictures-images.<your-subdomain>.workers.dev
```

**Vercel:** Project → Settings → Environment Variables → add `NEXT_PUBLIC_IMAGE_WORKER_URL`, then redeploy.

The app uses the Worker when the variable is set and falls back to Pollinations if the Worker errors.

## Notes

- Images are kept in KV for 7 days (`expirationTtl`), then expire automatically.
- `steps: 4` keeps FLUX schnell fast; raise it in `src/index.js` if you want more detail.
- If you hit the daily Neuron limit, the Worker returns a 502 and the app falls back to Pollinations.
