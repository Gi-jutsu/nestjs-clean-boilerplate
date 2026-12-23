# syntax=docker/dockerfile:1
FROM node:26-alpine3.25@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base
WORKDIR /opt/backend

FROM base AS dependencies
RUN --mount=type=cache,id=nestjs-npm,target=/root/.npm \
    npm install -g pnpm@12.30.1 && pnpm config set store-dir /pnpm/store
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
# Export the store with the layer so fresh CI runners can install offline.
RUN pnpm fetch
COPY package.json ./
RUN --network=none pnpm install --offline --frozen-lockfile

FROM dependencies AS production-dependencies
# Installer timestamps must not change an otherwise identical runtime tree.
RUN --network=none pnpm prune --prod && \
    rm -f node_modules/.modules.yaml node_modules/.pnpm/lock.yaml \
      node_modules/.pnpm-workspace-state-v1.json

FROM dependencies AS builder
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN --network=none pnpm build

FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS release
WORKDIR /opt/backend
ENV NODE_ENV=production
RUN apk upgrade --no-cache && \
    apk add --no-cache ca-certificates libatomic libstdc++ && \
    addgroup -S -g 10001 app_group && \
    adduser -S -D -H -u 10001 -G app_group app_user
COPY --link --from=base /usr/local/bin/node /usr/local/bin/node
COPY --link --from=production-dependencies --chmod=u=rwX,go=rX /opt/backend/node_modules ./node_modules
COPY --link --from=builder --chmod=u=rwX,go=rX /opt/backend/build ./build
COPY --link --chmod=0644 package.json ./
USER 10001:10001
EXPOSE 8080
CMD ["node", "build/main.js"]
