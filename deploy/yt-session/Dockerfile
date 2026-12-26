# Mille Morales YouTube session server, internal only.
#
# Wraps the upstream imputnet/yt-session-generator webserver image (AGPL-3.0)
# to add the /get_pot route that the pinned cobalt 11.8 API calls. The base
# image is pinned by digest. See README.md for the licence, maintenance state
# and known limits.
ARG YT_SESSION_BASE_IMAGE=ghcr.io/imputnet/yt-session-generator@sha256:95b801ce70c93dfa7a0732fa52d41ef0fe891489e72926360bd50aa001797d5d

FROM ${YT_SESSION_BASE_IMAGE}

COPY get_pot_compat.py /app/get_pot_compat.py
COPY startup-compat.sh /app/startup-compat.sh

RUN chmod 0755 /app/startup-compat.sh

CMD ["/app/startup-compat.sh"]
