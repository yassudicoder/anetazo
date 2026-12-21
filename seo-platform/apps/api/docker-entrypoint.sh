#!/bin/sh
# api:    migrate (Neon, idempotent) + bootstrap,
#         check the agent registry, then serve
# worker: process jobs (the api container runs the migrations)
set -eu

case "${1:-api}" in
  api)
    python -m autoseo.cli migrate
    python -m autoseo.cli bootstrap
    # Registry check: prints problems (bad manifest, missing runner/contract/prompt) without blocking the API.
    python -m autoseo.cli doctor || echo "WARNING: agent registry problems (see above); fix before onboarding clients"
    exec uvicorn autoseo.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips='*' --log-level "${LOG_LEVEL:-info}"
    ;;
  worker)
    exec python -m autoseo.worker
    ;;
  migrate)
    exec python -m autoseo.cli migrate
    ;;
  *)
    exec "$@"
    ;;
esac
