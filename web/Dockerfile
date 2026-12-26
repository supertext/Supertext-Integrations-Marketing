# Next.js website. Railway: Dockerfile path web/Dockerfile, build context = repo root.
# STRAPI_PUBLIC_URL is needed at build time (image hosts and the frame-ancestors header).
FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS build
WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
ARG STRAPI_PUBLIC_URL
ENV STRAPI_PUBLIC_URL=$STRAPI_PUBLIC_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build && node scripts/precompress.js

FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
# Not as root: the server only writes its cache (.next/cache: fetched content, optimised images),
# so the files belong to the node user.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Brotli and gzip in front of Next.js (server/compress.js); serve.js starts server.js.
COPY --from=build --chown=node:node /app/server/serve.js /app/server/compress.js ./
USER node
EXPOSE 3000
CMD ["node", "serve.js"]
