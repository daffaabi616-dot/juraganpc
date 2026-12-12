FROM oven/bun:1.4.2-alpine AS builder
WORKDIR /app

# Variabel ini dibaca saat build untuk rewrite /svc/* ke API.
ARG API_URL=http://127.0.0.1:4000
ENV API_URL=${API_URL}

COPY . .
RUN bun install --frozen-lockfile && bun run --filter @juraganpc/web build

FROM oven/bun:1.4.2-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=builder /app/apps/web/.next ./apps/web/.next
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/package.json ./apps/web/package.json
COPY --from=builder /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
EXPOSE 3000
CMD ["bun", "run", "--filter", "@juraganpc/web", "start"]
