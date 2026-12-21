# deploy/vercel: hosting on Vercel (what is live today)

The Anetazo website is live on Vercel at https://anetazo.vercel.app (Vercel project "anetazo").

| File | What it does |
| --- | --- |
| `vercel.json` | The short addresses (`/agents`, `/agents/improved`, `/agents/lab`, `/desktop`, `/mobile`) and the `/seo` redirect to https://seo.layerflow.dev/ |
| `.vercelignore` | Files Vercel should not upload |
| `.gitignore` | Keeps the local Vercel link (`.vercel/`) and `.env*` files out of git |

`deploy/build_site.py` copies these files into `dist/`.

## Deploy

You need the Vercel CLI (`npm i -g vercel`) and access to the Vercel project.

1. Link this folder to the project once:

   ```bash
   cd deploy/vercel
   vercel link
   ```

   This creates `deploy/vercel/.vercel/`, which is not in git. The build copies it into `dist/`.

2. Build and deploy:

   ```bash
   python deploy/build_site.py
   cd dist
   vercel deploy --prod
   ```

Deploying to production updates the public site immediately.
