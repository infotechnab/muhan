# syntax=docker/dockerfile:1

# The Muhan web app (muhan.salyani.com). The Android and iOS apps are built
# with EAS instead (see eas.json).
#
#   docker build -t muhan-web .
#   docker run -p 8080:8080 --env-file .env muhan-web
#
# Settings come from the container's environment when it starts (PORT and
# the EXPO_PUBLIC_* variables in .env.example), so the same image works on
# the test and the live server.

FROM node:22-alpine AS build
WORKDIR /app
ENV CI=1 EXPO_NO_TELEMETRY=1
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
# No .env is copied (.dockerignore), so no dashboard address is built in: the
# container passes its settings to the browser when it starts, and doesn't
# start without EXPO_PUBLIC_APP_URL (docker/05-muhan-env.envsh).
RUN npx expo export --platform web --output-dir /app/dist/web

FROM nginxinc/nginx-unprivileged:1.29-alpine
# nginx writes its settings to /tmp when it starts, so the container can run
# with a read-only file system (see docker-compose.yml).
USER root
RUN rm -f /etc/nginx/conf.d/default.conf \
 && sed -i 's#include /etc/nginx/conf.d/\*.conf;#include /tmp/nginx/conf.d/*.conf;#' /etc/nginx/nginx.conf \
 && grep -q 'include /tmp/nginx/conf.d/\*.conf;' /etc/nginx/nginx.conf
USER 101
ENV PORT=8080 \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp/nginx/conf.d
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/muhan-headers.inc.template /etc/nginx/templates/muhan-headers.inc.template
COPY --chmod=0755 docker/05-muhan-env.envsh /docker-entrypoint.d/05-muhan-env.envsh
COPY --from=build /app/dist/web /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthz" || exit 1
