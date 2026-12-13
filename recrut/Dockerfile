# ---- build the static site ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
# Leave empty to call the API on the same address (nginx forwards /api to the backend).
# Set it only if the API lives on another address, e.g. https://api.example.com/api
ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---- serve it with nginx ----
FROM nginx:1.27-alpine
# where nginx forwards /api requests (replaced at start-up from this variable)
ENV BACKEND_URL=http://host.docker.internal:4500
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
