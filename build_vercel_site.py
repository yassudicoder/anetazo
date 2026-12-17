"""Assemble the password-protected preview site for the Vercel project "anetazo".

  /                  Anetazo group home page (ripple-website/index.html)
  /agents            Anetazo AI agents page (phones get the mobile build)
  /agents/improved   Motion-lab version of the agents page
  /desktop, /mobile  Older direct links to the agents page

Routing and the password gate live in homepage/vercel.json and homepage/middleware.js.

    python build_vercel_site.py
    cd vercel-site && vercel deploy --prod
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOME = ROOT / 'ripple-website'
AGENTS = ROOT / 'homepage'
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

shutil.copy2(HOME / 'index.html', OUT / 'index.html')
shutil.copytree(HOME / 'assets', OUT / 'assets')
for name in AGENT_PAGES + ['vercel.json', 'middleware.js', '.vercelignore']:
    shutil.copy2(AGENTS / name, OUT / name)
shutil.copytree(AGENTS / '.vercel', OUT / '.vercel')  # project link

print(f'Built {OUT} ({sum(1 for p in OUT.rglob("*") if p.is_file())} files)')
