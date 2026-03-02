# Visual Feast Next.js

A high-performance visual effects playground built with Next.js App Router.

## Highlights

- Canvas-based visual renderer with automatic performance adaptation
- Supabase-backed effect presets (with zero-config fallback demo data)
- Production-safe build behavior (won't fail when Supabase env vars are absent)

## Local development

```bash
npm ci
npm run dev
```

Open http://localhost:3000

## Environment variables (optional)

If you want live data from Supabase, provide:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

If these are missing or query fails, app automatically uses built-in demo effects so deployments stay healthy.

## Build

```bash
npm run build
npm run start
```

## Deploy

This project is ready for Vercel deployment.
