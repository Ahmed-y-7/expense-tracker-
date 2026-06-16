# --- Stage 1: build the React app ---
FROM node:22-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build      # outputs static files to /app/dist

# --- Stage 2: serve the built files with nginx ---
FROM nginx:alpine

# Our nginx config: serve the SPA and proxy /api to the backend.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy only the built static files from stage 1 (the image stays small).
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
