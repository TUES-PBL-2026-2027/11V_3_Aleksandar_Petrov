FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html tsconfig*.json vite.config.ts ./
COPY src ./src
COPY public ./public
COPY scripts/compress.mjs ./scripts/
RUN npm run build && node scripts/compress.mjs dist

FROM nginx:alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY start.sh /start.sh
COPY --from=build /app/dist /srv
USER 101:101
EXPOSE 8080
ENTRYPOINT ["sh", "/start.sh"]
