# Water Analysis Digitizer

Система для автоматической отцифровки данных анализов воды из бланков в формате .docx.

## Особенности

- 🚀 **NestJS** + TypeScript (strict mode, без any)
- 🐘 **PostgreSQL** для хранения данных
- 🔴 **Redis** для кеширования
- 🐳 **Docker** для dev и production окружений
- 📄 **Mammoth** для парсинга .docx файлов
- 📝 **Winston** для логирования с ротацией
- 📚 **Swagger** для документации API
- ✅ **TypeORM** для работы с БД

## Быстрый старт

### Требования

- Docker Desktop
- Node.js 22+ (для локальной разработки без Docker)
- Git

### Установка и запуск

```bash
# 1. Клонировать репозиторий
git clone <repository-url>
cd water-analysis-digitizer

# 2. Скопировать переменные окружения
cp .env.example .env
# Отредактировать .env при необходимости

# 3. Запустить в Docker (Development)
docker-compose up --build

# Приложение доступно на:
# - API: http://localhost:3000/api/v1
# - Swagger: http://localhost:3000/api/docs
# - pgAdmin: http://localhost:5050
```

### Проверка работоспособности

```bash
# Health check
curl http://localhost:3000/api/v1/health

# Swagger UI
открыть http://localhost:3000/api/docs
```

## Разработка

### Локальная разработка (без Docker)

```bash
# Установить зависимости
npm install

# Запустить PostgreSQL и Redis в Docker
docker-compose up postgres redis

# Запустить приложение локально
npm run start:dev

# Приложение запустится на http://localhost:3000
```

### С Docker (рекомендуется)

```bash
# Запуск с hot-reload
docker-compose up

# Логи
docker-compose logs -f app

# Войти в контейнер
docker-compose exec app sh

# Установить новый пакет
docker-compose exec app npm install package-name
# Затем пересобрать
docker-compose up --build

# Остановка
docker-compose down

# Полная очистка (включая volumes)
docker-compose down -v
```

### Структура проекта

```
water-analysis-digitizer/
├── .claude/                    # Документация для Claude AI
├── src/
│   ├── common/                 # Общие компоненты
│   │   ├── logger/            # Winston logger
│   │   └── interceptors/      # HTTP interceptors
│   ├── config/                # Конфигурация
│   ├── modules/               # Функциональные модули
│   │   ├── health/           # Health check endpoint
│   │   ├── upload/           # Загрузка .docx (TODO)
│   │   ├── parser/           # Парсинг документов (TODO)
│   │   └── analysis/         # CRUD анализов (TODO)
│   ├── main.ts               # Entry point
│   └── app.module.ts         # Root module
├── blanks/                    # .docx файлы (~600MB)
├── logs/                      # Логи приложения
├── backups/                   # Бэкапы PostgreSQL
├── docker-compose.yml         # Dev окружение
├── docker-compose.prod.yml    # Production окружение
└── package.json
```

### Работа с бланками .docx

Папка `./blanks` содержит файлы .docx для обработки:

```bash
# Скопировать файлы в blanks
cp /path/to/*.docx ./blanks/

# Файлы автоматически доступны в контейнере
docker-compose exec app ls /app/blanks
```

**Важно:**
- Папка `blanks` НЕ коммитится в Git
- НЕ включается в Docker image
- Монтируется как volume
- Размер ~600MB

### Логирование

Логи пишутся в папку `./logs/`:

```bash
# Просмотр логов на хосте
tail -f logs/application-*.log
tail -f logs/error-*.log

# Или через Docker
docker-compose logs -f app
```

**Типы логов:**
- `application-*.log` - все логи (14 дней)
- `error-*.log` - ошибки (30 дней)
- `warn-*.log` - предупреждения (14 дней)
- `http-*.log` - HTTP запросы (7 дней)
- `exceptions-*.log` - необработанные исключения (30 дней)
- `rejections-*.log` - Promise rejections (30 дней)

### База данных

#### Миграции

```bash
# Создать миграцию
npm run migration:generate -- src/migrations/MigrationName

# Применить миграции
npm run migration:run

# Откатить миграцию
npm run migration:revert
```

#### pgAdmin

Доступен на http://localhost:5050

**Credentials:**
- Email: admin@admin.com
- Password: admin

**Подключение к PostgreSQL:**
- Host: postgres
- Port: 5432
- Username: water_analysis
- Password: water_analysis_dev_password
- Database: water_analysis_dev

#### Бэкапы

```bash
# Создать бэкап
docker-compose exec postgres pg_dump -U water_analysis water_analysis_dev > ./backups/backup_$(date +%Y%m%d_%H%M%S).sql

# Восстановить бэкап
docker-compose exec -T postgres psql -U water_analysis water_analysis_dev < ./backups/backup.sql
```

### API документация

Swagger доступен на http://localhost:3000/api/docs

**Endpoints:**

- `GET /api/v1/health` - Health check

_(Другие endpoints будут добавлены после создания модулей)_

## Production

### Запуск Production

```bash
# Обновить .env.production с реальными паролями
nano .env.production

# Запустить
docker-compose -f docker-compose.prod.yml up --build -d

# С pgAdmin (опционально)
docker-compose -f docker-compose.prod.yml --profile admin up -d

# Логи
docker-compose -f docker-compose.prod.yml logs -f app

# Остановка
docker-compose -f docker-compose.prod.yml down
```

### Отличия Production от Dev

- Нет hot-reload
- Swagger отключен
- Минимальный размер образа (multi-stage build)
- Redis с паролем
- Оптимизированные healthchecks
- Только production зависимости

## Переменные окружения

### .env (Development)

```env
NODE_ENV=development
PORT=3000
DB_HOST=postgres
DB_SYNCHRONIZE=true
LOG_LEVEL=debug
SWAGGER_ENABLED=true
```

### .env.production (Production)

```env
NODE_ENV=production
PORT=3000
DB_HOST=postgres
DB_SYNCHRONIZE=false  # Только миграции!
LOG_LEVEL=info
SWAGGER_ENABLED=false
```

### .env.docker (Docker настройки)

```env
APP_PORT=3000
POSTGRES_HOST_PORT=5432
REDIS_HOST_PORT=6379
PGADMIN_HOST_PORT=5050
```

## Troubleshooting

### Проблема: Порт уже занят

```bash
# Изменить порты в .env.docker
APP_PORT=3001
POSTGRES_HOST_PORT=5433
```

### Проблема: node_modules не синхронизируются

```bash
# Пересоздать volumes
docker-compose down -v
docker-compose up --build
```

### Проблема: Hot-reload не работает

```bash
# Проверить volumes в docker-compose.yml
# Перезапустить
docker-compose restart app
```

### Проблема: Нет подключения к БД

```bash
# Проверить логи PostgreSQL
docker-compose logs postgres

# Проверить переменные окружения
docker-compose exec app env | grep DB
```

## Разработка модулей

### Создание нового модуля

```bash
# Через NestJS CLI в контейнере
docker-compose exec app nest g module modules/module-name
docker-compose exec app nest g controller modules/module-name
docker-compose exec app nest g service modules/module-name
```

### Соглашения по коду

- **Strict TypeScript** - НИКОГДА не использовать `any`
- **Именование файлов** - kebab-case (`water-analysis.service.ts`)
- **Классы** - PascalCase (`WaterAnalysisService`)
- **Методы** - camelCase (`getAnalysisById`)
- **DTO для всех endpoints** - с Swagger декораторами
- **Логирование всех операций** - через LoggerService

## Команды

```bash
# Development
npm run start:dev          # Запуск с watch
npm run build              # Сборка
npm run lint               # Линтинг
npm run format             # Форматирование

# Production
npm run start:prod         # Запуск prod

# Testing
npm run test               # Unit тесты
npm run test:watch         # Watch mode
npm run test:cov           # Coverage

# Docker
docker-compose up          # Dev
docker-compose -f docker-compose.prod.yml up  # Prod
```

## TODO

- [ ] Создать entities на основе реальных .docx бланков
- [ ] Upload модуль для загрузки файлов
- [ ] Parser модуль для парсинга .docx
- [ ] Analysis модуль для CRUD операций
- [ ] Redis/Cache интеграция
- [ ] Тесты
- [ ] CI/CD pipeline

## Полезные ссылки

- [NestJS Documentation](https://docs.nestjs.com)
- [TypeORM Documentation](https://typeorm.io)
- [Mammoth.js](https://github.com/mwilliamson/mammoth.js)
- [Winston Logger](https://github.com/winstonjs/winston)

## Лицензия

MIT

## Поддержка

Для вопросов и предложений создавайте Issues в репозитории.
