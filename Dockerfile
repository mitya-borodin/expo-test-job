FROM node:lts-krypton AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS backend
COPY apps/backend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY apps/backend/ ./
RUN npm run build
ENV NODE_ENV=production
USER node
CMD ["sh", "-ec", "npm run migrate && npm run seed && exec node dist/src/main.js"]

FROM base AS frontend
COPY apps/frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY apps/frontend/ ./
ARG EXPIM_API_URL
RUN npm run build
ENV NODE_ENV=production
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]
