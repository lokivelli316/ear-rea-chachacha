#!/usr/bin/env bash
# Install REA once, on purpose, from a tarball whose checksum matches the pinned one.
# The adapter itself only ever runs the installed `rea-agents` binary; it never downloads.
set -euo pipefail
VERSION="6.8.0"
INTEGRITY="sha512-9QDeRnGqEDzABZyr04eLnBXBv/c6I9/TWu/6M0MD4pEfkySI/BIgwTODIbAReX3C1x6hjw9+Jlx4A2yUSPZ9ww=="
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cd "$work"
npm pack "rea-agents@${VERSION}" --silent >/dev/null
tgz="rea-agents-${VERSION}.tgz"
got="sha512-$(openssl dgst -sha512 -binary "$tgz" | base64 | tr -d '\n')"
if [ "$got" != "$INTEGRITY" ]; then
  echo "REFUSED: rea-agents@${VERSION} does not match the pinned checksum." >&2
  echo "  expected $INTEGRITY" >&2; echo "  got      $got" >&2
  exit 1
fi
npm install --global --no-fund --no-audit "./$tgz"
echo "PASS: rea-agents@${VERSION} installed (checksum verified). Adapter command: rea-agents mcp"
