# syntax=docker/dockerfile:1.4

FROM node:20-alpine AS builder

WORKDIR /frontend

RUN apk add --no-cache wget zip

COPY package*.json ./

RUN --mount=type=cache,target=/root/.npm \
  npm ci --legacy-peer-deps

RUN npm install caniuse-lite --legacy-peer-deps
RUN npx update-browserslist-db@latest

COPY . .

RUN npm run build

FROM alpine AS dockerize
ENV DOCKERIZE_VERSION v0.7.0
RUN wget https://github.com/jwilder/dockerize/releases/download/$DOCKERIZE_VERSION/dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
  && tar -C /usr/local/bin -xzvf dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
  && rm dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz

FROM alpine AS dumb-init
ADD https://github.com/Yelp/dumb-init/releases/download/v1.2.5/dumb-init_1.2.5_x86_64 /usr/local/bin/dumb-init
RUN chmod +x /usr/local/bin/dumb-init

FROM node:20-alpine

WORKDIR /frontend

COPY --from=builder /frontend/build ./build
COPY --from=builder /frontend/server.js ./server.js
COPY --from=builder /frontend/node_modules ./node_modules
COPY --from=dockerize /usr/local/bin/dockerize /usr/local/bin/dockerize
COPY --from=dumb-init /usr/local/bin/dumb-init /usr/local/bin/dumb-init

RUN --mount=type=cache,target=/var/cache/apk \
  apk add --no-cache tzdata bash dos2unix

ENV TZ=America/Sao_Paulo

RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

COPY env.sh /frontend/env.sh
RUN dos2unix /frontend/env.sh
RUN chmod +x /frontend/env.sh

COPY start.sh /start.sh
RUN dos2unix /start.sh
RUN chmod +x /start.sh

ARG SOURCE_REPO=https://github.com/oplanov2-entrega/entrega-oplanov2
LABEL org.opencontainers.image.source="${SOURCE_REPO}"
EXPOSE 3000

ARG SOURCE_REPO=https://github.com/oplanov2-entrega/entrega-oplanov2
LABEL org.opencontainers.image.source="${SOURCE_REPO}"

ENTRYPOINT ["dumb-init", "--"]
CMD ["/start.sh"]