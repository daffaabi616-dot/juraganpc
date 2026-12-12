FROM oven/bun:1.4.2-alpine AS base
WORKDIR /app

# Salin manifest workspace
COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages/catalog/package.json ./packages/catalog/package.json

RUN bun install --frozen-lockfile

# Salin source
COPY apps/api ./apps/api
COPY packages/catalog ./packages/catalog
COPY tsconfig.base.json ./tsconfig.base.json
COPY tsconfig.base.json ./tsconfig.json

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000
CMD ["bun", "apps/api/src/main.ts"]