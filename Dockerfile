# syntax=docker/dockerfile:1.7

# ======================================================
# STAGE 1: ติดตั้ง Dependencies (Cache Layer แยกจากโค้ด)
# ======================================================
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then \
      npm ci --no-audit --no-fund; \
    else \
      npm install --no-audit --no-fund; \
    fi

# ======================================================
# STAGE 2: Build Next.js Production (คัดลอกเฉพาะไฟล์ที่จำเป็น)
# ======================================================
FROM node:22-alpine AS builder
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=4096"

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY next.config.* tsconfig.json* postcss.config.* eslint.config.* ./
COPY src ./src
COPY public ./public

# คัดลอกโฟลเดอร์เสริม (ถ้ามีในโปรเจกต์) เช่น messages หรือ drizzle
RUN --mount=type=bind,target=/ctx \
    [ -d /ctx/messages ] && cp -r /ctx/messages ./messages || true; \
    [ -d /ctx/drizzle ] && cp -r /ctx/drizzle ./drizzle || true

# Build พร้อมแคช .next/cache เพื่อเร่งความเร็วรอบถัดไป
RUN --mount=type=cache,target=/app/.next/cache \
    npm run build

# ======================================================
# STAGE 3: Production Runner (ขนาดเล็ก ปลอดภัย พอร์ต 2025)
# ======================================================
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=2025
ENV HOSTNAME="0.0.0.0"
ENV TZ="Asia/Bangkok"

RUN apk add --no-cache tzdata \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# เตรียมไฟล์สำหรับรัน (รองรับทั้งโหมด standalone และ standard)
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.* ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules

RUN mkdir -p /app/public/uploads/personnel \
    && chown -R nextjs:nodejs /app/public/uploads /app/.next

USER nextjs

EXPOSE 2025

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:2025/person-yth/ >/dev/null || exit 1

CMD ["sh", "-c", "if [ -f .next/standalone/server.js ]; then cp -rn public .next/standalone/ 2>/dev/null || true; exec node .next/standalone/server.js; else exec npx next start -p 2025 -H 0.0.0.0; fi"]
