FROM node:22-alpine AS builder

WORKDIR /app

# Копируем package files
COPY package*.json ./

# Устанавливаем все зависимости (включая devDependencies для сборки)
RUN npm ci

# Копируем исходный код
COPY . .

# Билд приложения
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Установка production зависимостей
COPY package*.json ./
RUN npm ci --only=production && \
    npm cache clean --force

# Копируем собранное приложение из builder
COPY --from=builder /app/dist ./dist

# Создаем директории для логов и файлов
RUN mkdir -p logs blanks && \
    chown -R node:node /app

# Используем непривилегированного пользователя
USER node

# Открываем порт
EXPOSE 3000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Запуск приложения
CMD ["node", "dist/main"]
