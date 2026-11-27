FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app

# No npm dependencies, so there is no install step.
COPY package.json ./
COPY src ./src
COPY public ./public

# Run as a non-root user.
USER node

# Local default. Render supplies its own PORT value at runtime.
ENV PORT=3000
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1
CMD ["node", "src/server.js"]
