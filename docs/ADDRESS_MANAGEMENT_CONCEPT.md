# Концепция: Система управления адресами с fallback и кешированием

**Дата:** 27 ноября 2025
**Версия:** 1.0
**Статус:** Утверждено

---

## 🎯 Цель

Создать эффективную систему определения и нормализации адресов для ~21,000 протоколов анализа воды с минимальными издержками на геокодирование.

---

## 📊 Масштаб задачи

### Текущие данные (на основе анализа 200 файлов):

| Параметр | Значение |
|----------|----------|
| **Файлов с адресом в документе** | 81% |
| **Файлов с только телефоном** | 17% |
| **Файлов без адреса** | 2% |
| **Уникальных территорий** | ~15 |
| **Уникальных локаций** | ~30-40 |
| **Уникальных комбинаций** | ~60-80 |

### Прогноз для всей базы (~21,000 файлов):

| Параметр | Прогноз |
|----------|---------|
| **Всего файлов** | ~21,000 |
| **Файлов с адресом** | ~17,000 (81%) |
| **Требуют fallback** | ~4,000 (19%) |
| **Уникальных локаций** | ~400-600 |
| **Требуют ручного ввода** | ~80-150 записей |

### Особенности:

⚠️ **Старые бланки** - могут содержать другие параметры воды
⚠️ **Разные форматы** - эволюция бланков с 2015+ года
⚠️ **Вариации названий** - одна локация может иметь разные написания

---

## 🏗️ Архитектура решения

### Трёхуровневая система определения адреса:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. АДРЕС ИЗ ДОКУМЕНТА (Primary Source)                      │
│    - Парсинг поля "Адрес объекта исследования"             │
│    - Проверка: не является ли только телефоном             │
│    ✓ 81% файлов                                             │
└─────────────────────────────────────────────────────────────┘
                            ↓ (если нет или некорректный)
┌─────────────────────────────────────────────────────────────┐
│ 2. ГЕОКОДИНГ ЧЕРЕЗ API (Secondary Source)                   │
│    - Ahunter API: валидация и нормализация адреса          │
│    - Получение координат (lat, lon)                        │
│    - КЕШИРОВАНИЕ результатов в БД                          │
│    ✓ Автоматическая обработка                              │
└─────────────────────────────────────────────────────────────┘
                            ↓ (если API не справился)
┌─────────────────────────────────────────────────────────────┐
│ 3. СПРАВОЧНИК FALLBACK-АДРЕСОВ (Tertiary Source)           │
│    - Ручное заполнение для уникальных локаций              │
│    - Применяется ко ВСЕМ файлам с этой локацией            │
│    - Приоритет по частоте использования                    │
│    ✓ ~80-150 записей (ручная работа 2-3 часа)             │
└─────────────────────────────────────────────────────────────┘
```

---

## 💾 Структура базы данных

### 1. Основная таблица: `water_analyses`

```sql
-- Уже существует, добавляем поля:
ALTER TABLE water_analyses ADD COLUMN address_source VARCHAR(50);
-- Значения: 'document', 'geocoded', 'fallback', 'manual'

ALTER TABLE water_analyses ADD COLUMN address_verified BOOLEAN DEFAULT FALSE;
-- Проверен ли адрес вручную

ALTER TABLE water_analyses ADD COLUMN geocoding_quality INTEGER;
-- Качество геокодинга (0-100) от Ahunter
```

### 2. Справочник fallback-адресов: `location_fallback_addresses`

```sql
CREATE TABLE location_fallback_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Уникальный ключ локации
  location_key VARCHAR(500) UNIQUE NOT NULL,
  -- Формат: "{territory} {location}"
  -- Примеры: "Раменское ТЦ Карусель", "ИП Макрушин Р."

  -- Компоненты
  territory VARCHAR(100),
  location VARCHAR(255),

  -- Проверенный адрес
  verified_address TEXT NOT NULL,

  -- Геоданные
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),

  -- Данные от Ahunter API (полный JSON ответ)
  ahunter_data JSONB,

  -- Метаданные
  source VARCHAR(50) NOT NULL DEFAULT 'manual',
  -- 'manual', 'ahunter', 'dadata'

  is_verified BOOLEAN DEFAULT TRUE,
  notes TEXT,

  -- Статистика
  usage_count INTEGER DEFAULT 0,
  -- Сколько протоколов используют этот fallback

  -- Временные метки
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by VARCHAR(100)
);

CREATE INDEX idx_location_key ON location_fallback_addresses(location_key);
CREATE INDEX idx_usage_count ON location_fallback_addresses(usage_count DESC);
```

### 3. Кеш геокодирования: `address_geocoding_cache`

```sql
CREATE TABLE address_geocoding_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Оригинальный адрес (hash для быстрого поиска)
  original_address TEXT NOT NULL,
  address_hash VARCHAR(64) UNIQUE NOT NULL,
  -- MD5 или SHA256 от normalized lowercase адреса

  -- Нормализованный адрес от API
  normalized_address TEXT NOT NULL,

  -- Геоданные
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),

  -- Качество геокодинга (0-100)
  quality_score INTEGER,

  -- Полный ответ от API
  api_response JSONB,
  api_provider VARCHAR(50) NOT NULL,
  -- 'ahunter', 'dadata', 'google', etc.

  -- Статистика использования
  hit_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP,

  -- Срок действия
  expires_at TIMESTAMP,
  -- NULL = не истекает

  -- Временные метки
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_address_hash ON address_geocoding_cache(address_hash);
CREATE INDEX idx_expires_at ON address_geocoding_cache(expires_at);
CREATE INDEX idx_hit_count ON address_geocoding_cache(hit_count DESC);
```

### 4. Очередь валидации: `address_validation_queue`

```sql
CREATE TABLE address_validation_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Связь с протоколом
  analysis_id UUID REFERENCES water_analyses(id) ON DELETE CASCADE,

  -- Адрес для валидации
  address_to_validate TEXT NOT NULL,

  -- Приоритет
  priority VARCHAR(20) DEFAULT 'medium',
  -- 'low', 'medium', 'high', 'critical'

  -- Статус
  status VARCHAR(50) DEFAULT 'pending',
  -- 'pending', 'processing', 'completed', 'failed', 'manual_review'

  -- Результат
  validation_result JSONB,
  error_message TEXT,

  -- Попытки
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,

  -- Временные метки
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP,
  completed_at TIMESTAMP
);

CREATE INDEX idx_status ON address_validation_queue(status);
CREATE INDEX idx_priority ON address_validation_queue(priority);
CREATE INDEX idx_created_at ON address_validation_queue(created_at);
```

---

## 🔄 Алгоритм обработки адресов

### Псевдокод основной логики:

```typescript
async function resolveAddress(analysis: ParsedWaterAnalysis): Promise<AddressResult> {
  // ========================================
  // УРОВЕНЬ 1: Адрес из документа
  // ========================================
  if (analysis.sample.address && !isOnlyPhone(analysis.sample.address)) {
    const documentAddress = analysis.sample.address;

    // Проверяем КЕШ (экономим деньги!)
    const cached = await findInCache(documentAddress);
    if (cached) {
      await incrementCacheHit(cached.id);
      return {
        address: cached.normalizedAddress,
        latitude: cached.latitude,
        longitude: cached.longitude,
        source: 'document',
        quality: cached.qualityScore,
        fromCache: true
      };
    }

    // Если не в кеше - валидируем через API
    try {
      const ahunterResult = await ahunterService.validate(documentAddress);

      if (ahunterResult.quality >= 70) {  // Порог качества
        // Сохраняем в КЕШ
        await saveToCache({
          originalAddress: documentAddress,
          normalizedAddress: ahunterResult.cleanedAddress,
          latitude: ahunterResult.latitude,
          longitude: ahunterResult.longitude,
          qualityScore: ahunterResult.quality,
          apiResponse: ahunterResult.rawData,
          apiProvider: 'ahunter'
        });

        return {
          address: ahunterResult.cleanedAddress,
          latitude: ahunterResult.latitude,
          longitude: ahunterResult.longitude,
          source: 'geocoded',
          quality: ahunterResult.quality,
          fromCache: false
        };
      }
    } catch (error) {
      // API недоступен или ошибка - переходим к уровню 2
      console.warn('Ahunter API error:', error);
    }
  }

  // ========================================
  // УРОВЕНЬ 2: Справочник fallback
  // ========================================
  const locationKey = buildLocationKey(
    analysis.sample.territory,
    analysis.sample.location
  );

  const fallback = await fallbackRepo.findByLocationKey(locationKey);

  if (fallback) {
    // Увеличиваем счётчик использования
    await fallbackRepo.increment({ usageCount: 1 }, { where: { id: fallback.id } });

    return {
      address: fallback.verifiedAddress,
      latitude: fallback.latitude,
      longitude: fallback.longitude,
      source: 'fallback',
      quality: 100,  // Ручная проверка = максимальное качество
      fromCache: false
    };
  }

  // ========================================
  // УРОВЕНЬ 3: Pending (требует ручного ввода)
  // ========================================
  await createPendingFallback({
    locationKey,
    territory: analysis.sample.territory,
    location: analysis.sample.location,
    analysisId: analysis.id,
    priority: calculatePriority(locationKey)  // Чем чаще встречается - тем выше
  });

  // Возвращаем временный адрес (из имени файла)
  return {
    address: analysis.sample.fullLocation ||
             `${analysis.sample.territory}, ${analysis.sample.location}`,
    latitude: null,
    longitude: null,
    source: 'filename_fallback',
    quality: 0,
    requiresManualReview: true
  };
}

// Построение ключа локации
function buildLocationKey(territory: string, location: string): string {
  return `${territory?.trim() || ''} ${location?.trim() || ''}`.trim();
}

// Проверка, является ли адрес только телефоном
function isOnlyPhone(address: string): boolean {
  const cleaned = address.replace(/\D/g, '');
  return cleaned.length === 11 && /^[87]/.test(cleaned);
}

// Вычисление приоритета для pending fallback
function calculatePriority(locationKey: string): 'low' | 'medium' | 'high' | 'critical' {
  const count = await countAnalysesByLocation(locationKey);

  if (count >= 50) return 'critical';  // Используется в 50+ протоколах
  if (count >= 20) return 'high';
  if (count >= 5) return 'medium';
  return 'low';
}
```

---

## 💰 Экономия на геокодировании

### Расчёт стоимости БЕЗ кеша:

```
21,000 файлов × 1 запрос/файл = 21,000 запросов к Ahunter API

Ahunter тарифы:
- 1,000 запросов = ~500₽
- 21,000 запросов = 10,500₽
```

### Расчёт стоимости С кешем:

```
Уникальных адресов: ~3,000-5,000 (оценка)
Из них:
- С нормальным адресом: ~2,500 (проверяем через API)
- Без адреса: ~500 (используем fallback)

Реальных запросов к API: ~2,500
Стоимость: 2,500 × 0.50₽ = 1,250₽

ЭКОНОМИЯ: 10,500₽ - 1,250₽ = 9,250₽ (88% экономия!)
```

### Дополнительная экономия:

- **Повторные запросы:** 0₽ (из кеша)
- **Batch обработка:** можно договориться о скидке
- **Fallback для ИП:** не тратим деньги на геокодинг адресов ИП

---

## 📋 Рабочий процесс

### Этап 1: Первичная обработка

1. **Парсинг всех 21,000 файлов через Claude API**
   - Извлечение всех данных
   - Сохранение в БД

2. **Анализ уникальных локаций**
   ```sql
   SELECT
     CONCAT(territory, ' ', location) as location_key,
     COUNT(*) as usage_count
   FROM water_analyses
   WHERE sample_address IS NULL OR sample_address ~ '^\d{11}$'
   GROUP BY location_key
   ORDER BY usage_count DESC;
   ```

3. **Создание fallback записей для TOP локаций**
   - Сортировка по `usage_count` (DESC)
   - Ручное заполнение ТОП-50 самых частых

### Этап 2: Геокодирование

1. **Batch обработка адресов из документов**
   ```sql
   -- Выбираем уникальные адреса для геокодинга
   SELECT DISTINCT sample_address
   FROM water_analyses
   WHERE sample_address IS NOT NULL
     AND sample_address !~ '^\d{11}$'  -- не телефон
     AND address_source IS NULL;       -- ещё не обработан
   ```

2. **Асинхронная обработка через очередь**
   - Rate limiting: 10 запросов/сек
   - Retry логика при ошибках
   - Автоматическое кеширование результатов

### Этап 3: Ручное дозаполнение

1. **Админ-панель: /admin/fallback-addresses**
   - Список pending локаций
   - Сортировка по приоритету и usage_count
   - Форма ввода с autocomplete (через Ahunter)

2. **Приоритизация:**
   - 🔴 Critical: >50 использований (заполнить ПЕРВЫМ)
   - 🟠 High: 20-50 использований
   - 🟡 Medium: 5-20 использований
   - 🟢 Low: <5 использований

3. **Автоматический пересчёт**
   - После сохранения fallback-адреса
   - Обновление всех связанных протоколов
   ```sql
   UPDATE water_analyses
   SET
     sample_address = (SELECT verified_address FROM location_fallback_addresses WHERE location_key = ...),
     address_source = 'fallback',
     latitude = ...,
     longitude = ...,
     updated_at = NOW()
   WHERE CONCAT(territory, ' ', location) = :location_key;
   ```

---

## 🚀 API Endpoints

### Управление fallback-адресами

```typescript
// GET /api/v1/fallback-addresses
// Список всех fallback-адресов
interface GetFallbackAddressesQuery {
  page?: number;
  limit?: number;
  sortBy?: 'usage_count' | 'created_at' | 'location_key';
  order?: 'ASC' | 'DESC';
  search?: string;
}

// GET /api/v1/fallback-addresses/pending
// Список локаций без адреса (требуют заполнения)
interface PendingFallbackResponse {
  items: Array<{
    locationKey: string;
    territory: string;
    location: string;
    usageCount: number;
    priority: 'low' | 'medium' | 'high' | 'critical';
    exampleAnalysisIds: string[];  // Примеры протоколов
  }>;
  stats: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

// POST /api/v1/fallback-addresses
// Создание нового fallback-адреса
interface CreateFallbackAddressDto {
  locationKey: string;
  verifiedAddress: string;
  notes?: string;
  // Опционально: можно сразу добавить геоданные
  latitude?: number;
  longitude?: number;
}

// PUT /api/v1/fallback-addresses/:id
// Обновление адреса (+ автоматический пересчёт всех связанных протоколов)

// DELETE /api/v1/fallback-addresses/:id
// Удаление fallback (связанные протоколы вернутся в pending)

// POST /api/v1/fallback-addresses/bulk-geocode
// Массовый геокодинг через Ahunter для всех pending
interface BulkGeocodeResponse {
  processed: number;
  successful: number;
  failed: number;
  cost: number;  // Стоимость в рублях
}
```

### Управление кешем

```typescript
// GET /api/v1/geocoding-cache/stats
// Статистика по кешу
interface CacheStatsResponse {
  totalEntries: number;
  hitCount: number;
  cacheSize: string;  // "15.3 MB"
  topAddresses: Array<{
    address: string;
    hitCount: number;
  }>;
}

// DELETE /api/v1/geocoding-cache/expired
// Очистка просроченных записей

// POST /api/v1/geocoding-cache/clear
// Полная очистка кеша (с подтверждением)
```

---

## 🔐 Безопасность и мониторинг

### API Rate Limiting

```typescript
@Injectable()
export class AhunterRateLimiter {
  private requests: number = 0;
  private resetTime: Date;

  // Лимиты
  private readonly MAX_REQUESTS_PER_SECOND = 10;
  private readonly MAX_REQUESTS_PER_DAY = 5000;

  async checkLimit() {
    // Проверка лимитов
    // Если превышен - ждём или возвращаем ошибку
  }
}
```

### Мониторинг расходов

```typescript
// Таблица для учёта расходов
CREATE TABLE api_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_provider VARCHAR(50) NOT NULL,
  endpoint VARCHAR(255),
  request_count INTEGER DEFAULT 1,
  estimated_cost DECIMAL(10, 2),
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

// Ежедневный отчёт
SELECT
  date,
  api_provider,
  SUM(request_count) as total_requests,
  SUM(estimated_cost) as total_cost
FROM api_usage_log
WHERE date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY date, api_provider
ORDER BY date DESC;
```

---

## 📊 Метрики эффективности

### KPI для отслеживания:

| Метрика | Целевое значение |
|---------|------------------|
| **Процент адресов из документа** | >80% |
| **Процент успешного геокодинга** | >90% |
| **Cache Hit Rate** | >70% |
| **Требуют ручного ввода** | <5% |
| **Средняя стоимость на 1 протокол** | <0.10₽ |

---

## 🎯 Итоговая оценка

### Для 21,000 протоколов:

| Параметр | Значение |
|----------|----------|
| **Уникальных адресов** | ~3,000-5,000 |
| **API запросов** | ~2,500 |
| **Стоимость геокодинга** | ~1,250₽ |
| **Ручное заполнение** | ~80-150 записей |
| **Время ручной работы** | 2-4 часа |
| **ИТОГО затраты** | 1,250₽ + 4 часа работы |

### Экономия:

- **На геокодинге:** 9,250₽ (88% экономия благодаря кешу)
- **На ручном труде:** ~1,000 часов (автоматизация vs ручной ввод всех адресов)

---

## ✅ Чек-лист реализации

- [ ] Создать entities для новых таблиц
- [ ] Создать миграции БД
- [ ] Реализовать сервис кеширования
- [ ] Интеграция с Ahunter API
- [ ] Реализовать логику fallback
- [ ] Создать API endpoints
- [ ] Разработать админ-панель для ручного ввода
- [ ] Настроить rate limiting
- [ ] Добавить мониторинг расходов
- [ ] Написать тесты

---

**Концепция утверждена для реализации**
**Следующий шаг:** Создание entities и миграций
