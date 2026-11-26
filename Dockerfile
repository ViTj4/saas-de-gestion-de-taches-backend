FROM node:22-alpine

RUN apk add --no-cache openssl \
    && npm install --global npm@12.2.3 \
    && npm cache clean --force

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN DATABASE_URL=mongodb://mongodb:27017/abricot npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

USER node
EXPOSE 8000

CMD ["sh", "-c", "npx prisma db push --skip-generate && exec node dist/index.js"]
