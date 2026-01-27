# syntax=docker/dockerfile:1.6
# Cache bust: 2026-01-27-v2

FROM node:20.19.5-alpine AS builder

WORKDIR /backend

ARG GH_TOKEN

RUN apk add --no-cache git openssh

COPY backend/package*.json backend/tsconfig.json ./
COPY backend/.sequelizerc ./
RUN --mount=type=cache,target=/root/.npm \
    git config --global url."https://${GH_TOKEN}@github.com/".insteadOf "https://github.com/" && \
    npm ci && npm dedupe && npm cache clean --force

# Copiar pasta shared antes do src (necessária para imports @shared/*)
# O contexto do build é a raiz, então shared está em ./shared
COPY shared ../shared

COPY backend/src ./src

RUN npm run build && npm prune --omit=dev && npm dedupe && npm cache clean --force

FROM alpine AS dockerize
ENV DOCKERIZE_VERSION=v0.7.0
RUN wget https://github.com/jwilder/dockerize/releases/download/$DOCKERIZE_VERSION/dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
  && tar -C /usr/local/bin -xzvf dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
  && rm dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz

FROM alpine AS dumb-init
ADD https://github.com/Yelp/dumb-init/releases/download/v1.2.5/dumb-init_1.2.5_x86_64 /usr/local/bin/dumb-init
RUN chmod +x /usr/local/bin/dumb-init

FROM node:20.19.5-alpine AS runner
WORKDIR /backend

COPY --from=dockerize /usr/local/bin/dockerize /usr/local/bin/dockerize
COPY --from=dumb-init /usr/local/bin/dumb-init /usr/local/bin/dumb-init

RUN --mount=type=cache,target=/var/cache/apk \
    apk add --no-cache bash ffmpeg nano tzdata espeak-ng curl && \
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
    curl -L -o /backend/piper-models/pt_BR-dii-medium.onnx.json https://huggingface.co/OpenVoiceOS/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx.json

ENV TZ=America/Sao_Paulo
ENV NODE_ENV=production
ENV PORT=8080
ENV PIPER_MODELS_DIR=/backend/piper-models

ARG SOURCE_REPO=https://github.com/oplanov2-entrega/entrega-oplanov2
LABEL org.opencontainers.image.source="${SOURCE_REPO}"
EXPOSE 8080

COPY --from=builder /backend/node_modules ./node_modules
COPY --from=builder /backend/package.json ./package.json
COPY --from=builder /backend/dist ./dist
COPY --from=builder /backend/.sequelizerc ./. 

ENTRYPOINT ["dumb-init", "--"]
CMD ["dockerize", "-wait", "tcp://${DB_HOST}:${DB_PORT}", "-wait", "tcp://${REDIS_HOST}:${REDIS_PORT}", "-wait", "tcp://${RABBITMQ_HOST}:${RABBITMQ_PORT}", "-timeout", "60s"]