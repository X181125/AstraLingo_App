FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG EXPO_PUBLIC_ADMIN_URL=
ENV EXPO_PUBLIC_ADMIN_URL=$EXPO_PUBLIC_ADMIN_URL
ENV EXPO_PUBLIC_API_URL=/api
ENV CI=1
RUN npm run typecheck && npm run export:web -- --max-workers 2

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
