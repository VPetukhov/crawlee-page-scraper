FROM node:20-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends procps \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src
COPY .env.example ./.env

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "src/server.js"]
