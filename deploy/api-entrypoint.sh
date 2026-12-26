#!/bin/sh
# Writes the API key file from MILLE_MORALES_API_KEY at start-up, so the key
# never lives in the image. Same rules as the keys-init service of the compose file.
set -eu
key="${MILLE_MORALES_API_KEY:-}"
if [ -n "$key" ]; then
  case "$key" in
    [0-9a-fA-F]*-[0-9a-fA-F]*-[0-9a-fA-F]*-[0-9a-fA-F]*-[0-9a-fA-F]*) ;;
    *) echo "MILLE_MORALES_API_KEY is not a UUID" >&2; exit 1 ;;
  esac
  umask 077
  printf "{\"%s\":{\"name\":\"beta-front\",\"limit\":1200}}\n" "$key" > /tmp/keys.json
  export API_KEY_URL="file:///tmp/keys.json"
fi
unset MILLE_MORALES_API_KEY
exec node src/cobalt
