FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
LABEL org.opencontainers.image.licenses="AGPL-3.0-only"
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV BODY_SIZE_LIMIT=64K
ENV DATABASE_PATH=/data/matana.sqlite

COPY package.json LICENSE ./
COPY --chmod=755 scripts/admin.mjs ./scripts/
COPY --from=build /app/build ./build
RUN ln -s /app/scripts/admin.mjs /usr/local/bin/matana-cli \
    && install -d -o node -g node /data
USER node
EXPOSE 3000
CMD ["node", "build"]
