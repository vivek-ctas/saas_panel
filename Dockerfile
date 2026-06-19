FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci --legacy-peer-deps

COPY . .

RUN npm run build -- --configuration production

FROM httpd:2.4-alpine AS runner

RUN apk add --no-cache wget

COPY --from=builder /app/dist/saas-panel /usr/local/apache2/htdocs/
COPY deploy/apache/httpd-panel.conf /usr/local/apache2/conf/extra/httpd-vhosts.conf

RUN sed -i \
    's/#LoadModule rewrite_module/LoadModule rewrite_module/' \
    /usr/local/apache2/conf/httpd.conf && \
    sed -i \
    's/#LoadModule headers_module/LoadModule headers_module/' \
    /usr/local/apache2/conf/httpd.conf && \
    sed -i \
    's/#Include conf\/extra\/httpd-vhosts.conf/Include conf\/extra\/httpd-vhosts.conf/' \
    /usr/local/apache2/conf/httpd.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1
