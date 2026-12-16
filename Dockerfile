# Stage 1: Build React Frontend
FROM node:20-alpine AS builder

WORKDIR /app

# Build-time environment variable for API base URL (set in Vercel Environment Variables)
ARG REACT_APP_API_BASE_URL
ENV REACT_APP_API_BASE_URL=$REACT_APP_API_BASE_URL
ENV CI=false

# Install dependencies (matches project README: avoids peer dep conflicts & preinstall script)
COPY Frontend/package.json Frontend/package-lock.json ./
RUN npm install --legacy-peer-deps --ignore-scripts

# Copy frontend source and build production bundle
COPY Frontend/ ./
RUN npm run build

# Stage 2: Serve static files with Nginx (supports Vercel dynamic $PORT)
FROM nginx:alpine

# Copy built React app
COPY --from=builder /app/build /usr/share/nginx/html

# Configure Nginx template with dynamic ${PORT} and React Router SPA fallback
RUN mkdir -p /etc/nginx/templates && \
    printf 'server {\n\
    listen ${PORT};\n\
    server_name _;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
\n\
    location / {\n\
        try_files $uri $uri/ /index.html;\n\
    }\n\
\n\
    location ~* \\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {\n\
        expires 1y;\n\
        add_header Cache-Control "public, immutable";\n\
    }\n\
}\n' > /etc/nginx/templates/default.conf.template

# Vercel injects PORT at runtime (defaults to 80)
ENV PORT=80
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
