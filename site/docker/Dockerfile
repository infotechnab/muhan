# syntax=docker/dockerfile:1

# The Muhan release page (muhan.salyani.org): what Muhan is, the Android and
# iPhone test builds, and links to the web app and the dashboard. Build it
# from the repository's root folder:
#
#   docker build -f site/docker/Dockerfile -t muhan-page .
#   docker run -p 8081:8081 -e PORT=8081 muhan-page
#
# or use site/docker-compose.yml. The page is written when the container
# starts, from its environment (see site/.env.example), so one image works on
# any server. It asks GitHub for the newest Android build at that moment.

# Node runs the page builder once at start. It comes from the official Node
# image (both are Alpine, so the same C library), with the two libraries it
# needs.
FROM node:22-alpine AS node

FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/lib/libstdc++.so.6 /usr/lib/libgcc_s.so.1 /usr/lib/
USER root
# nginx writes its settings to /tmp, so the container can run with a
# read-only file system.
RUN node --version \
 && rm -f /etc/nginx/conf.d/default.conf \
 && sed -i 's#include /etc/nginx/conf.d/\*.conf;#include /tmp/nginx/conf.d/*.conf;#' /etc/nginx/nginx.conf \
 && grep -q 'include /tmp/nginx/conf.d/\*.conf;' /etc/nginx/nginx.conf
USER 101
ENV PORT=8081 \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp/nginx/conf.d \
    OUT_DIR=/tmp/page/html \
    FETCH_ANDROID_RELEASE=true
COPY app.json /opt/page/app.json
COPY scripts/build-release-page.mjs /opt/page/scripts/build-release-page.mjs
COPY site/index.html site/style.css /opt/page/site/
COPY site/img /opt/page/site/img
COPY site/docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY site/docker/page-headers.inc.template /etc/nginx/templates/page-headers.inc.template
COPY --chmod=0755 site/docker/05-muhan-page.envsh /docker-entrypoint.d/05-muhan-page.envsh
EXPOSE 8081
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthz" || exit 1
