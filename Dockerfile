# Build Angular app
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci --legacy-peer-deps

COPY . .

RUN npm run build -- --configuration production


# Serve Angular app
FROM node:22-alpine

WORKDIR /app

RUN npm install -g serve

COPY --from=builder /app/dist/saas-panel ./dist

EXPOSE 80

CMD ["serve", "-s", "dist", "-l", "80"]