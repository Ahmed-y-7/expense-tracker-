# --- Backend image: Node running the Express API ---
FROM node:22-alpine

WORKDIR /app

# Install dependencies first (this layer is cached unless package.json changes).
COPY package*.json ./
RUN npm install

# Copy the rest of the source.
COPY . .

EXPOSE 4000

# Run the API. Dependencies (incl. tsx) are installed inside the Linux container.
CMD ["npm", "run", "start"]
