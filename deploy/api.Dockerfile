# Mille Morales API image: the upstream cobalt API, unmodified, pinned to one commit.
# Some platforms remove .git from the build context, so this file clones the pinned commit
# itself (the API reads its git commit at startup) and then follows the upstream
# Dockerfile steps exactly.
FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

FROM base AS build
ARG COBALT_REPO=https://github.com/zImPatrick/cobalt.git
ARG COBALT_COMMIT=b560379b4991b8cd7ff7f17f324a19a7cc207239
RUN apk add --no-cache git python3 alpine-sdk
RUN git clone "$COBALT_REPO" /app && cd /app && git checkout --detach "$COBALT_COMMIT" \
    && test "$(git rev-parse HEAD)" = "$COBALT_COMMIT"
WORKDIR /app
RUN corepack enable
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm deploy --filter=@imput/cobalt-api --prod /prod/api

FROM base AS api
WORKDIR /app
COPY --from=build --chown=node:node /prod/api /app
COPY --from=build --chown=node:node /app/.git /app/.git
COPY --chmod=755 deploy/api-entrypoint.sh /usr/local/bin/api-entrypoint.sh
USER node
EXPOSE 9000
CMD [ "/usr/local/bin/api-entrypoint.sh" ]
