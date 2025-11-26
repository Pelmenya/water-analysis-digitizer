# Система логирования

## Обзор

Проект использует **Winston** для логирования с автоматической ротацией файлов через **winston-daily-rotate-file**.

## Структура логов

```
logs/
├── application-YYYY-MM-DD.log    # Все логи (debug и выше)
├── error-YYYY-MM-DD.log          # Только ошибки
├── warn-YYYY-MM-DD.log           # Предупреждения
├── http-YYYY-MM-DD.log           # HTTP запросы/ответы
├── exceptions-YYYY-MM-DD.log     # Необработанные исключения
└── rejections-YYYY-MM-DD.log     # Необработанные Promise rejections
```

## Ротация логов

- **Ротация**: ежедневная (по дате)
- **Архивирование**: автоматическое сжатие (gzip)
- **Размер файла**: максимум 20MB
- **Хранение**:
  - application, warn, http: 14 дней
  - error, exceptions, rejections: 30 дней

## Уровни логирования

1. **error** - Ошибки приложения
2. **warn** - Предупреждения
3. **info** - Информационные сообщения
4. **http** - HTTP запросы/ответы
5. **debug** - Отладочная информация
6. **verbose** - Подробная информация

## Использование

### В контроллерах и сервисах

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@/common/logger';

@Injectable()
export class MyService {
  constructor(private readonly logger: LoggerService) {}

  async someMethod(): Promise<void> {
    // Простое логирование
    this.logger.log('Operation started', 'MyService');

    // Логирование с контекстом
    this.logger.debug('Processing data', 'MyService');

    // Логирование ошибок
    try {
      // ... code
    } catch (error) {
      this.logger.error(
        'Operation failed',
        error.stack,
        'MyService'
      );
    }
  }
}
```

### Специализированные методы

#### Логирование операций

```typescript
// Начало операции
this.logger.logOperationStart('parseDocument', 'ParserService', {
  filename: 'analysis.docx',
  size: 1024
});

// Успешное завершение
this.logger.logOperationSuccess('parseDocument', 'ParserService', {
  parametersFound: 15
}, 245); // duration in ms

// Ошибка операции
this.logger.logOperationError('parseDocument', 'ParserService', error, {
  filename: 'analysis.docx'
});
```

#### Логирование HTTP запросов

```typescript
// Запрос (автоматически через interceptor)
this.logger.logApiRequest('POST', '/api/upload', '127.0.0.1', 'Mozilla/5.0');

// Ответ (автоматически через interceptor)
this.logger.logApiResponse('POST', '/api/upload', 201, 150);
```

#### Логирование работы с БД

```typescript
this.logger.logDatabaseQuery('INSERT', 'WaterAnalysis', 45);
this.logger.logDatabaseQuery('SELECT', 'WaterParameter', 12);
```

#### Логирование файловых операций

```typescript
this.logger.logFileOperation('upload', 'analysis.docx', 2048, true);
this.logger.logFileOperation('parse', 'analysis.docx', undefined, false);
```

### Логирование с метаданными

```typescript
this.logger.logWithMeta('info', 'Custom log', {
  userId: 123,
  action: 'download',
  resourceId: 'abc-123',
  timestamp: new Date().toISOString()
});
```

## Автоматическое логирование HTTP

HTTP запросы логируются автоматически через `LoggingInterceptor`.

### Подключение в main.ts

```typescript
import { LoggingInterceptor } from '@/common/interceptors';
import { LoggerService } from '@/common/logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const logger = app.get(LoggerService);

  // Глобальный interceptor для логирования
  app.useGlobalInterceptors(new LoggingInterceptor(logger));

  // Использовать наш logger вместо стандартного
  app.useLogger(logger);

  await app.listen(3000);
}
```

## Формат логов

### Console (development)

```
[Nest] 12345  - 2025-11-26 10:30:45   LOG [MyService] Operation started
[Nest] 12345  - 2025-11-26 10:30:46 ERROR [MyService] Operation failed
```

### File (JSON)

```json
{
  "level": "info",
  "message": "Operation started",
  "context": "MyService",
  "timestamp": "2025-11-26 10:30:45"
}
```

## Примеры использования в модулях

### Upload Module

```typescript
@Injectable()
export class UploadService {
  constructor(private readonly logger: LoggerService) {}

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const startTime = Date.now();

    this.logger.logOperationStart('uploadFile', 'UploadService', {
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });

    try {
      // ... upload logic

      const duration = Date.now() - startTime;
      this.logger.logFileOperation('upload', file.originalname, file.size, true);
      this.logger.logOperationSuccess('uploadFile', 'UploadService', {
        path: savedPath
      }, duration);

      return savedPath;
    } catch (error) {
      this.logger.logFileOperation('upload', file.originalname, file.size, false);
      this.logger.logOperationError('uploadFile', 'UploadService', error, {
        filename: file.originalname
      });
      throw error;
    }
  }
}
```

### Parser Module

```typescript
@Injectable()
export class ParserService {
  constructor(private readonly logger: LoggerService) {}

  async parseDocument(filePath: string): Promise<ParsedData> {
    this.logger.logOperationStart('parseDocument', 'ParserService', {
      filePath
    });

    try {
      const result = await mammoth.extractRawText({ path: filePath });

      this.logger.debug(`Extracted ${result.value.length} characters`, 'ParserService');

      const parsedData = this.extractParameters(result.value);

      this.logger.logOperationSuccess('parseDocument', 'ParserService', {
        parametersCount: parsedData.parameters.length
      });

      return parsedData;
    } catch (error) {
      this.logger.logOperationError('parseDocument', 'ParserService', error, {
        filePath
      });
      throw error;
    }
  }
}
```

## Конфигурация

### Переменные окружения

```env
# В .env файле (опционально)
LOG_LEVEL=debug          # Минимальный уровень логирования
LOG_DIR=logs             # Директория для логов
LOG_MAX_FILES=14d        # Срок хранения логов
LOG_MAX_SIZE=20m         # Максимальный размер файла
```

### Изменение конфигурации

Редактировать файл `src/common/logger/logger.config.ts`

## Best Practices

1. **Всегда указывайте контекст** - имя класса/модуля
2. **Логируйте начало и конец операций** - для трейсинга
3. **Включайте метаданные** - параметры, результаты, duration
4. **Не логируйте sensitive данные** - пароли, токены
5. **Используйте правильный уровень**:
   - `error` - только для реальных ошибок
   - `warn` - для потенциальных проблем
   - `info` - для важных событий
   - `debug` - для отладки
6. **Логируйте структурированные данные** - используйте объекты
7. **Добавляйте timestamp и duration** - для анализа производительности

## Мониторинг логов

### В development

```bash
# Следить за всеми логами
tail -f logs/application-*.log

# Следить за ошибками
tail -f logs/error-*.log

# Поиск по логам
grep "ParserService" logs/application-*.log
```

### В production

Рекомендуется интеграция с системами мониторинга:
- **ELK Stack** (Elasticsearch, Logstash, Kibana)
- **Grafana Loki**
- **Datadog**
- **New Relic**

## Производительность

- Логирование асинхронное (не блокирует приложение)
- Автоматическая ротация предотвращает переполнение диска
- Сжатие старых логов экономит место
- JSON формат упрощает парсинг и анализ
