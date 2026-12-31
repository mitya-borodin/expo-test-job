#!/bin/sh
set -eu
cd "$(dirname "$0")"
docker compose up --build --wait --wait-timeout 180
url=http://127.0.0.1:4281/
echo "$url"
case "$(uname -s)" in
  Darwin) open "$url" ;;
  *) xdg-open "$url" ;;
esac
