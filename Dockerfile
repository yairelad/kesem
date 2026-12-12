FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.ts vite.server.config.ts index.html ./
COPY public ./public
COPY src ./src
COPY server ./server
RUN npm run build

FROM node:24-alpine AS api
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001 DB_PATH=/data/kesem.db TRUST_PROXY=true
COPY --from=build /app/dist-server ./dist-server
RUN echo '{"type":"module"}' > package.json && mkdir /data && chown node:node /data
USER node
EXPOSE 3001
CMD ["node", "dist-server/index.js"]

FROM nginx:1.27-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80

# One container for hosts such as Render: the API also serves the site. Last, so it is the default target.
# Behind Cloudflare, which overwrites CF-Connecting-IP. docker-compose uses the api and web stages above.
FROM api AS standalone
COPY --from=build /app/dist ./dist
ENV STATIC_DIR=/app/dist CLIENT_IP_HEADER=cf-connecting-ip COOKIE_SECURE=true
