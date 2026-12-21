"""Assemble the Anetazo website into one static folder, dist/, ready to upload anywhere.

  /                  Anetazo group home page (anetazo-website/index.html)
  /agents/improved   Anetazo AI page in the home page's design (anetazo-website/ai.html)
  /agents            Older Anetazo AI agents page (anetazo-website/old-agents-page/, phones get the mobile build)
  /agents/lab        Earlier motion-lab version of the agents page
  /desktop, /mobile  Older direct links to the agents page
  /seo               redirect to the AutoSEO site (code in seo-platform/, which runs as its own app)

The pretty URLs above (/agents, /agents/improved, ...) are rewrites. They live in
deploy/vercel/vercel.json for Vercel and in seo-platform/Caddyfile for the AWS server.

    python deploy/build_site.py
    Vercel:  cd dist && vercel deploy --prod     (needs the project link in deploy/vercel/.vercel)
    AWS:     see deploy/aws/README.md
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEBSITE = ROOT / 'anetazo-website'
AGENTS = WEBSITE / 'old-agents-page'
VERCEL = ROOT / 'deploy' / 'vercel'
OUT = ROOT / 'dist'

AGENT_PAGES = [
    'anetazo_ai_homepage_graphite_emerald_desktop.html',
    'anetazo_ai_homepage_graphite_emerald_mobile.html',
    'anetazo_ai_homepage_graphite_emerald_desktop_lab.html',
    'anetazo_ai_homepage_graphite_emerald_mobile_lab.html',
]

# Empty dist/ but keep the folder itself: on the AWS server Caddy has it mounted, and a deleted and
# re-created folder would leave Caddy serving the old, empty one until it restarts.
OUT.mkdir(exist_ok=True)
for item in OUT.iterdir():
    if item.is_dir() and not item.is_symlink():
        shutil.rmtree(item)
    else:
        item.unlink()

for name in ['index.html', 'ai.html']:
    shutil.copy2(WEBSITE / name, OUT / name)
shutil.copytree(WEBSITE / 'assets', OUT / 'assets')
for name in AGENT_PAGES:
    shutil.copy2(AGENTS / name, OUT / name)

# Vercel settings ride along (harmless on other hosts). The project link exists only on a machine that ran `vercel link`.
for name in ['vercel.json', '.vercelignore']:
    shutil.copy2(VERCEL / name, OUT / name)
if (VERCEL / '.vercel').exists():
    shutil.copytree(VERCEL / '.vercel', OUT / '.vercel')

print(f'Built {OUT} ({sum(1 for p in OUT.rglob("*") if p.is_file())} files)')
