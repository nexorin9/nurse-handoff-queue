# Build stage for Golang
FROM golang:1.21 AS builder

WORKDIR /build

# Copy Go modules
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY pkg/ ./pkg/
COPY cmd/ ./cmd/

# Build Golang binary
WORKDIR /build/cmd/queue-engine
RUN CGO_ENABLED=0 GOOS=linux go build -o /build/queue-engine .

# Build stage for Node.js
FROM node:20 AS node-builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./
RUN npm ci --only=production

# Copy TypeScript source and build
COPY tsconfig.json ./
COPY src/ ./src/

RUN npm run build

# Final stage
FROM node:20-alpine AS runner

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

# Copy Golang binary from builder
COPY --from=builder /build/queue-engine /usr/local/bin/queue-engine

# Copy Node.js dist from node-builder
COPY --from=node-builder /app/dist /app/dist
COPY --from=node-builder /app/node_modules /app/node_modules
COPY --from=node-builder /app/package.json /app/package.json
COPY --from=node-builder /app/templates /app/templates

# Copy data files
COPY data/ /app/data/

# Set ownership
RUN chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 3000 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "/app/dist/api/server.js"]