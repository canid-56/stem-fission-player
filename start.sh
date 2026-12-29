#!/usr/bin/env bash
# Start Stem Fission Player on macOS / Linux:  bash start.sh   (options: --cpu, --port 8001)
# The first run installs uv, Python and the libraries into this folder (a few GB); later runs start at once.
set -e
cd "$(dirname "$0")"
export PYTHONIOENCODING=utf-8 UV_PYTHON_PREFERENCE=only-managed
unset PYTHONPATH PYTHONHOME VIRTUAL_ENV CONDA_PREFIX
command -v uv >/dev/null 2>&1 || export PATH="$HOME/.local/bin:$PATH"
if ! command -v uv >/dev/null 2>&1; then
  echo "  Installing uv (installs Python and the libraries for this app only)…"
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi
uv sync --frozen
exec uv run --frozen python -m backend --open "$@"
