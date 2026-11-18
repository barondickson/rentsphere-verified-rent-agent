# RentSphere deploy notes

## Prep (done)
- `vercel.json` SPA rewrites → `/index.html`
- `netlify.toml` + `public/_redirects` SPA fallbacks
- `npm run build` succeeds (`dist/`)

## Vercel (preferred)
```bash
export PATH="$HOME/.local/bin:$PATH"
cd /workspace/rentsphere
# Auth: either `vercel login` OR set VERCEL_TOKEN
vercel --prod --yes --scope barondixon-technologies
```
Redeploy: same command from `/workspace/rentsphere` (scope required for team project).

## Netlify
```bash
export PATH="$HOME/.local/bin:$PATH"
cd /workspace/rentsphere
npm run build
netlify deploy --prod --dir=dist --no-build
```
