FROM node:22-alpine

WORKDIR /app

# Install Angular CLI globally
RUN npm install -g @angular/cli@20

# Copy dependency files first (better cache)
COPY package*.json ./

# Install deps
RUN npm install --legacy-peer-deps


# Copy project files
COPY . .


# Run Angular
CMD ["ng", "serve", "--host", "0.0.0.0", "--poll=2000"]
