# جلسة — صورة بسيطة بلا اعتماديات (Node مدمج فقط)
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY config ./config
COPY server ./server
COPY games ./games
COPY public ./public
COPY scripts ./scripts
# Cloud Run يحقن PORT (الافتراضي 8080)؛ الخادم يقرؤه من platform.config.js
EXPOSE 8080
USER node
CMD ["node", "server/index.js"]
