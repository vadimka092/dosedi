FROM node:20.11.1-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY --chown=node:node app.js knexfile.js ./
COPY --chown=node:node views ./views
COPY --chown=node:node public ./public
COPY --chown=node:node migrations ./migrations

ENV NODE_ENV=production
ENV PORT=8081
EXPOSE 8081

USER node
CMD ["node", "app.js"]