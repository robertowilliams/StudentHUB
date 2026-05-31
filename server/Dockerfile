FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer cache)
COPY package.json ./
RUN npm install --omit=dev

# Copy source
COPY index.js ./
COPY lib/ ./lib/

# Ensure temp dir exists inside the container
RUN mkdir -p /app/temp

EXPOSE 3001

CMD ["node", "index.js"]
