#!/bin/bash
cd "$(dirname "$0")"

echo "=== npm install (doinstalowanie brakujących paczek) ==="
# Bez internetu instalacja się nie uda, ale OKO i tak ma wystartować z tym, co już jest.
npm install --no-audit --no-fund --no-package-lock \
  || echo "UWAGA: npm install nie powiódł się, uruchamiam z obecnymi paczkami"

npm run run
