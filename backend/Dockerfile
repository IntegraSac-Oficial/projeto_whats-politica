# syntax=docker/dockerfile:1.6
# Cache bust: 2026-01-27-v3

FROM node:20-slim AS builder

WORKDIR /backend

ARG GH_TOKEN

RUN apt-get update && apt-get install -y git openssh-client && rm -rf /var/lib/apt/lists/*

COPY backend/package*.json backend/tsconfig.json ./
COPY backend/.sequelizerc ./
RUN --mount=type=cache,target=/root/.npm \
    git config --global url."https://${GH_TOKEN}@github.com/".insteadOf "https://github.com/" && \
    npm ci && npm dedupe && npm cache clean --force

# Copiar pasta shared antes do src (necessaria para imports @shared/*)
COPY shared ../shared

COPY backend/src ./src

RUN npm run build && npm prune --omit=dev && npm dedupe && npm cache clean --force

FROM debian:bookworm-slim AS dockerize
ENV DOCKERIZE_VERSION=v0.7.0
RUN apt-get update && apt-get install -y wget && \
    wget https://github.com/jwilder/dockerize/releases/download/$DOCKERIZE_VERSION/dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz && \
    tar -C /usr/local/bin -xzvf dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz && \
    rm dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz && \
    rm -rf /var/lib/apt/lists/*

FROM node:20-slim AS runner
WORKDIR /backend

COPY --from=dockerize /usr/local/bin/dockerize /usr/local/bin/dockerize

RUN apt-get update && apt-get install -y --no-install-recommends \
    bash ffmpeg nano tzdata espeak-ng curl dumb-init ca-certificates && \
    ln -snf /usr/share/zoneinfo/America/Sao_Paulo /etc/localtime && echo America/Sao_Paulo > /etc/timezone && \
    mkdir -p /backend/public /backend/private /backend/piper-models /opt/piper && \
    # Baixar binario pre-compilado do Piper para amd64
    curl -L https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz | tar -xzf - -C /opt/piper --strip-components=1 && \
    chmod +x /opt/piper/piper && \
    ln -s /opt/piper/piper /usr/local/bin/piper && \
    # Baixar modelo Faber (masculino)
    curl -L -o /backend/piper-models/pt_BR-faber-medium.onnx https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx && \
    curl -L -o /backend/piper-models/pt_BR-faber-medium.onnx.json https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx.json && \
    # Baixar modelo Dii (feminino) da comunidade OpenVoiceOS
    curl -L -o /backend/piper-models/pt_BR-dii-medium.onnx https://huggingface.co/OpenVoiceOS/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx && \
    curl -L -o /backend/piper-models/pt_BR-dii-medium.onnx.json https://huggingface.co/OpenVoiceOS/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx.json && \
    rm -rf /var/lib/apt/lists/*

ENV TZ=America/Sao_Paulo
ENV NODE_ENV=production
ENV PORT=8080
ENV PIPER_MODELS_DIR=/backend/piper-models
ENV LD_LIBRARY_PATH=/opt/piper:$LD_LIBRARY_PATH

ARG SOURCE_REPO=https://github.com/oplanov2-entrega/entrega-oplanov2
LABEL org.opencontainers.image.source="${SOURCE_REPO}"
EXPOSE 8080

COPY --from=builder /backend/node_modules ./node_modules
COPY --from=builder /backend/package.json ./package.json
COPY --from=builder /backend/dist ./dist
COPY --from=builder /backend/.sequelizerc ./. 

# Symlink de segurança: garante que /backend/dist/backend/public aponte para /backend/public
# Isso cobre o caso onde __dirname resolve para dist/backend/src/config
RUN mkdir -p /backend/dist/backend && \
    ln -sf /backend/public /backend/dist/backend/public

ENTRYPOINT ["dumb-init", "--"]
CMD ["/bin/sh", "-c", "dockerize -wait tcp://${DB_HOST}:${DB_PORT} -wait tcp://${REDIS_HOST}:${REDIS_PORT} -wait tcp://${RABBITMQ_HOST}:${RABBITMQ_PORT} -timeout 60s && node dist/backend/src/server.js"]
