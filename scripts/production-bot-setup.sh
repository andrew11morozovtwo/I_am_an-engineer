#!/usr/bin/env bash
# Production pre-build: install Python bot dependencies into a venv and initialize DB.
# Runs at repo root before artifact-specific builds.
set -euo pipefail

BOT_DIR="I_am_an-engineer"
VENV_DIR="${BOT_DIR}/.venv"

echo "==> Creating Python virtual environment (without pip) at ${VENV_DIR}..."
python3 -m venv --without-pip "${VENV_DIR}"

echo "==> Bootstrapping pip via get-pip.py..."
curl -sS https://bootstrap.pypa.io/get-pip.py -o /tmp/get-pip.py
"${VENV_DIR}/bin/python3" /tmp/get-pip.py --quiet
rm -f /tmp/get-pip.py

echo "==> Installing Python bot dependencies into venv..."
"${VENV_DIR}/bin/pip" install --quiet \
  "aiogram[fast]>=3.7.0" \
  "sqlalchemy>=2.0.51" \
  "aiosqlite>=0.19.0" \
  "pydantic>=2.8.0" \
  "pydantic-settings>=2.1.0" \
  "python-dotenv>=1.0.0" \
  "openpyxl>=3.1.2" \
  "python-docx>=1.1.0" \
  "python-pptx>=0.6.23" \
  "openai>=1.0.0" \
  "google-genai>=0.2.0" \
  "aiohttp>=3.9.0" \
  "beautifulsoup4>=4.12.0" \
  "pypdf>=3.17.0"

echo "==> Initializing bot database..."
cd "${BOT_DIR}"
"${VENV_DIR}/bin/python3" -m app.scripts.migrate_db || echo "DB already initialized, continuing"
cd ..

echo "==> Bot setup complete."
