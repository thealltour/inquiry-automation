# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm install --filter @customer-inquiry-automation/api... --frozen-lockfile=false

FROM base AS build
WORKDIR /app
RUN pnpm --filter @customer-inquiry-automation/api build

FROM node:20-alpine AS prod
WORKDIR /app
RUN apk add --no-cache curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages ./packages
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/api/node_modules ./apps/api/node_modules

ENV NODE_ENV=production
ENV BACKEND_PORT=3001

WORKDIR /app/apps/api
EXPOSE 3001
CMD ["node", "dist/main.js"]
