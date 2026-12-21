FROM node:lts-alpine AS base

RUN addgroup -S app_group && adduser -S app_user -G app_group
WORKDIR /opt/backend

FROM base AS builder
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g pnpm@11.22.0 && pnpm install --frozen-lockfile
COPY .swcrc tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN pnpm build && pnpm prune --prod

FROM base AS release
COPY --from=builder --chown=app_user:app_group /opt/backend/package.json ./
COPY --from=builder --chown=app_user:app_group /opt/backend/node_modules ./node_modules
COPY --from=builder --chown=app_user:app_group /opt/backend/build ./build

USER app_user
CMD ["node", "build/main.js"]
