"""Assemble the public preview site for the Vercel project "anetazo".

  /                  Anetazo group home page (ripple-website/index.html)
  /agents            Anetazo AI agents page (phones get the mobile build)
  /agents/improved   Anetazo AI page in the home page's design (ripple-website/ai.html, one responsive page)
  /agents/lab        Earlier motion-lab version of the agents page
  /seo               AutoSEO landing page (seo-website/, a Next.js static export built with basePath /seo)
  /desktop, /mobile  Older direct links to the agents page

Routing lives in homepage/vercel.json. This script runs the seo-website build (pnpm) before copying it.

    python build_vercel_site.py
    cd vercel-site && vercel deploy --prod
"""
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOME = ROOT / 'ripple-website'
AGENTS = ROOT / 'homepage'
SEO = ROOT / 'seo-website'
OUT = ROOT / 'vercel-site'

AGENT_PAGES = [
    'anetazo_ai_homepage_graphite_emerald_desktop.html',
    'anetazo_ai_homepage_graphite_emerald_mobile.html',
    'anetazo_ai_homepage_graphite_emerald_desktop_lab.html',
    'anetazo_ai_homepage_graphite_emerald_mobile_lab.html',
]

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

for name in ['index.html', 'ai.html']:
    shutil.copy2(HOME / name, OUT / name)
shutil.copytree(HOME / 'assets', OUT / 'assets')
for name in AGENT_PAGES + ['vercel.json', '.vercelignore']:
    shutil.copy2(AGENTS / name, OUT / name)
shutil.copytree(AGENTS / '.vercel', OUT / '.vercel')  # project link

if not (SEO / 'node_modules').exists():
    subprocess.run('pnpm install --frozen-lockfile', cwd=SEO, shell=True, check=True)
subprocess.run('pnpm build', cwd=SEO, shell=True, check=True, env={**os.environ, 'NEXT_TELEMETRY_DISABLED': '1'})
shutil.copytree(SEO / 'out', OUT / 'seo')

print(f'Built {OUT} ({sum(1 for p in OUT.rglob("*") if p.is_file())} files)')
