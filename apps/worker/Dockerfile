# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/worker/package.json ./apps/worker/package.json
COPY packages ./packages
COPY apps/worker ./apps/worker

RUN pnpm install --filter @customer-inquiry-automation/worker... --frozen-lockfile=false

FROM base AS build
WORKDIR /app
RUN pnpm --filter @customer-inquiry-automation/worker build

FROM node:20-alpine AS prod
WORKDIR /app
RUN apk add --no-cache curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/worker/package.json ./apps/worker/package.json
COPY packages ./packages
COPY --from=build /app/apps/worker/dist ./apps/worker/dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/worker/node_modules ./apps/worker/node_modules

ENV NODE_ENV=production
ENV WORKER_PORT=4001

WORKDIR /app/apps/worker
EXPOSE 4001
CMD ["node", "dist/main.js"]
