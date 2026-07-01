# Build Stage
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./

RUN npm ci

COPY src ./src

# Generate Prisma client and compile TypeScript
RUN npx prisma generate --schema=src/prisma/schema.prisma
RUN npm run build

# Production Stage
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --only=production

# Copy generated Prisma engine binaries
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/prisma ./dist/prisma

# Ensure upload directories exist
RUN mkdir -p uploads/photos uploads/documents

EXPOSE 5000

CMD ["node", "dist/index.js"]
