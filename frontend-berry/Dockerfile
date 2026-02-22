# syntax=docker/dockerfile:1.4

FROM node:22-alpine AS builder

WORKDIR /app

# Increase Node.js memory for Vite build (large project with 12k+ modules)
ENV NODE_OPTIONS="--max-old-space-size=4096"

# Vite base path - must be set at build time
ENV VITE_APP_BASE_NAME=/

# Copy only package.json (no lock file - fresh resolve on Alpine)
COPY package.json ./

# Install deps with --force to handle peer conflicts AND install optional deps (rollup native binaries)
RUN npm install --force

COPY . .

RUN npm run build

# --- Production ---
FROM nginx:alpine

# Copiar build
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar scripts de runtime env
COPY env.sh /env.sh
COPY start.sh /start.sh
RUN chmod +x /env.sh /start.sh

# Criar env-config.js vazio para evitar 404 no dev/fallback
RUN echo "window.ENV = {}" > /usr/share/nginx/html/env-config.js

EXPOSE 3000

CMD ["/start.sh"]
