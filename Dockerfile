FROM node:22-alpine

RUN apk add --no-cache bash dcron

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY index.js uploadToS3.js cron.sh docker-entrypoint.sh ./
RUN chmod +x /app/cron.sh /app/docker-entrypoint.sh \
    && echo "*/5 * * * * /app/cron.sh >> /var/log/cron.log 2>&1" > /etc/crontabs/root

ENTRYPOINT ["/app/docker-entrypoint.sh"]
