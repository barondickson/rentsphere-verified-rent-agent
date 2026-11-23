#!/usr/bin/env bash
# Builds a self-contained Vercel deployment in vercel-deploy/ (git-ignored, rebuildable):
#   public/        static UI (ui/dist)
#   api/rent.mjs   Rent Agent API, bundled with esbuild (no node_modules needed)
#   vercel.json    rewrites; no build step on Vercel
# Secrets are NOT in here: set CONCORDIUM_X402_FACILITATOR_KEY and RENT_TOKEN_SECRET as Vercel env vars.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/vercel-deploy"
rm -rf "$OUT" && mkdir -p "$OUT/api"
(cd "$ROOT/ui" && npm run build >/dev/null)
cp -r "$ROOT/ui/dist" "$OUT/public"
(cd "$ROOT/agent" && npx --yes esbuild@0.25.0 src/vercel.ts --bundle --platform=node --target=node20 --format=esm \
  --outfile="$OUT/api/rent.mjs" --log-level=warning \
  --banner:js="import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);")
cat > "$OUT/vercel.json" <<'JSON'
{
  "functions": { "api/rent.mjs": { "maxDuration": 60 } },
  "rewrites": [
    { "source": "/api/:path*", "destination": "/api/rent?__path=:path*" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
JSON
echo "built $OUT"
