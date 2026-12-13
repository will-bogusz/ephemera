FROM node:24-alpine AS build
WORKDIR /game
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY index.html ./
COPY public public
COPY src src
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /game/dist /srv
