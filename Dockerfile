FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY server.js ./
COPY lib ./lib
COPY routes ./routes
COPY public ./public
COPY data ./data

ENV NODE_ENV=production
ENV PORT=8080
ENV DATA_DIR=/mnt/data

EXPOSE 8080

CMD ["node", "server.js"]
