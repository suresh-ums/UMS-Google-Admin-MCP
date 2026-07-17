FROM node:20-alpine

WORKDIR /app

# Copy package files and install production deps
COPY package*.json ./
RUN npm install --production --ignore-scripts

# Copy application source
COPY . .

# Cloud Run requires port 8080
ENV PORT=8080
ENV NODE_ENV=production
EXPOSE 8080

# Health check for Cloud Run
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

# Run the server
CMD ["node", "main.js"]