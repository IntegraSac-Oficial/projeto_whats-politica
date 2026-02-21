# syntax=docker/dockerfile:1.4

FROM node:22-alpine AS builder

WORKDIR /app

# Copy only package.json (no lock file - fresh resolve on Alpine)
COPY package.json ./

# Install deps with --force to handle peer conflicts AND install optional deps (rollup native binaries)
# --force > --legacy-peer-deps because it still installs optionalDependencies like @rollup/rollup-linux-x64-musl
RUN npm install --force

COPY . .

RUN npm run build

# --- Production ---
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
