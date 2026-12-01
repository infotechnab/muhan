# syntax=docker/dockerfile:1

# Muhan on the web: the release page at the site's root (site/) and the web
# app under /app (app.json experiments.baseUrl). The Android and iOS apps are
# built with EAS instead (see eas.json).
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
# Node writes the release page once when the container starts (its links and
# the newest Android build come from the environment and GitHub). It comes
# from the build stage, which is Alpine too (the same C library), with the two
# libraries it needs.
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /usr/lib/libstdc++.so.6 /usr/lib/libgcc_s.so.1 /usr/lib/
# nginx writes its settings to /tmp when it starts, so the container can run
# with a read-only file system (see docker-compose.yml).
USER root
RUN node --version \
 && rm -f /etc/nginx/conf.d/default.conf \
 && sed -i 's#include /etc/nginx/conf.d/\*.conf;#include /tmp/nginx/conf.d/*.conf;#' /etc/nginx/nginx.conf \
 && grep -q 'include /tmp/nginx/conf.d/\*.conf;' /etc/nginx/nginx.conf
USER 101
ENV PORT=8080 \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp/nginx/conf.d
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/muhan-headers.inc.template /etc/nginx/templates/muhan-headers.inc.template
COPY docker/page-headers.inc.template /etc/nginx/templates/page-headers.inc.template
COPY --chmod=0755 docker/05-muhan-env.envsh /docker-entrypoint.d/05-muhan-env.envsh
COPY --from=build /app/dist/web /usr/share/nginx/html/app
COPY app.json /opt/page/app.json
COPY scripts/build-release-page.mjs /opt/page/scripts/build-release-page.mjs
COPY site/index.html site/style.css /opt/page/site/
COPY site/img /opt/page/site/img
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthz" || exit 1
