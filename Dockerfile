# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies with YouTube DL check skipped
ENV YOUTUBE_DL_SKIP_PYTHON_CHECK=1
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Runtime stage
FROM node:22-alpine

WORKDIR /app

# Install dumb-init and required system packages
# ffmpeg: needed by youtube-dl-exec
# ca-certificates: for HTTPS
# python3: the bundled yt-dlp is a Python script (#!/usr/bin/env python3)
RUN apk add --no-cache \
    dumb-init \
    ffmpeg \
    ca-certificates \
    python3

# Copy package files
COPY package*.json ./

# Install production dependencies only
# Skip the Python version check as we won't use youtube-dl-exec for downloading
ENV YOUTUBE_DL_SKIP_PYTHON_CHECK=1
RUN npm ci --omit=dev

# Copy built application from builder
COPY --from=builder /app/dist ./dist

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001
USER nestjs

# Expose port
EXPOSE 3001

# Use dumb-init to handle signals
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "dist/main.js"]
