FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./
RUN npm install

# Copy source
COPY . .

# Final stage
FROM node:20-slim

WORKDIR /app

# Install git as it is required by the backend
RUN apt-get update && apt-get install -y git && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app ./

EXPOSE 3001

# Default data directory environment variable
ENV PORT=3001

CMD ["npm", "start"]
