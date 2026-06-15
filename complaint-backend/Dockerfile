# install production dependencies 
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install

# generate Prisma client + copy source
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY prisma ./prisma
COPY src ./src
COPY package*.json ./

RUN npx prisma generate

EXPOSE 5000
CMD ["node", "src/server.js"]
