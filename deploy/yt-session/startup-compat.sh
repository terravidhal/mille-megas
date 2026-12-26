#!/bin/sh
set -eu

XVFB_WHD="${XVFB_WHD:-1280x720x16}"

Xvfb :99 -ac -screen 0 "$XVFB_WHD" -nolisten tcp >/dev/null 2>&1 &
sleep 2

DISPLAY=:99 exec python /app/get_pot_compat.py --bind 0.0.0.0 "$@"
