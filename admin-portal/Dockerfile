FROM node:22-bookworm-slim
WORKDIR /app
ENV PORT=4100
COPY --chown=node:node server.mjs ./
COPY --chown=node:node public ./public
USER node
EXPOSE 4100
HEALTHCHECK --interval=12s --timeout=3s --retries=4 CMD node -e "fetch('http://127.0.0.1:4100/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
