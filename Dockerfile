# ---- Backend ----
FROM node:20-alpine AS server

WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --production
COPY server/ ./

# ---- Frontend ----
FROM node:20-alpine AS client-build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---- Production ----
FROM node:20-alpine

WORKDIR /app

# Copy server
COPY --from=server /app/server ./server

# Copy built frontend
COPY --from=client-build /app/client/dist ./client/dist

# Serve frontend from Express in production
WORKDIR /app/server

EXPOSE 5000

CMD ["node", "server.js"]
