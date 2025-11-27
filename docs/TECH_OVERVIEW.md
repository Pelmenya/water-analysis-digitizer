# Техническая справка: Что уже в коде

**Дата:** 27 ноября 2025

---

## ✅ Entities (полностью готовы к миграциям)

### `src/entities/water-analysis.entity.ts`

**Таблица:** `water_analyses`

**Поля:**
```typescript
id: UUID (primary key)

// Протокол
protocolNumber: varchar(50) UNIQUE
protocolDate: date

// Заказчик
clientFullName: varchar(255)
clientContact: varchar(255) nullable

// Образец
sampleAddress: text nullable
territory: varchar(100) nullable          // Из имени файла
location: varchar(255) nullable           // Из имени файла
fullLocation: varchar(500) nullable       // Fallback адрес

// Источник
waterSourceType: enum ['central_water', 'local_water', 'well', 'borehole', 'unknown']
waterSourceDepth: decimal(6,2) nullable

// Внешний вид
appearanceClear: boolean
appearanceTurbid: boolean
appearanceTurbidOverTime: boolean
appearanceDescription: text nullable

// Даты
samplingDate: date
testingDate: date

// Метаданные
responsiblePerson: varchar(255) nullable
responsiblePosition: varchar(255) nullable
sanpinReference: varchar(255) nullable
laboratoryName: varchar(255) nullable
notes: text[] nullable

// Сырые данные
originalFilename: varchar(500)
rawDocumentText: text nullable
parsingMetadata: jsonb nullable

// Связи
parameters: OneToMany → WaterParameter

// Служебные
createdAt: timestamp
updatedAt: timestamp
```

**Индексы:**
- PRIMARY KEY (id)
- UNIQUE (protocol_number)

---

### `src/entities/water-parameter.entity.ts`

**Таблица:** `water_parameters`

**Enum параметров (20 типов):**
```typescript
enum WaterParameterName {
  TEMPERATURE,        // Температура
  ODOR,              // Запах
  PH,                // pH
  COLOR,             // Цветность
  TURBIDITY,         // Мутность
  CONDUCTIVITY,      // Электропроводность
  MINERALIZATION,    // Минерализация (сухой остаток)
  HARDNESS,          // Жесткость
  MAGNESIUM,         // Магний
  OXIDABILITY,       // Окисляемость
  IRON,              // Железо
  MANGANESE,         // Марганец
  SULFIDES,          // Сульфиды
  HYDROGEN_SULFIDE,  // Сероводород
  NITRATES,          // Нитраты
  FLUORIDES,         // Фториды

  // Опциональные (могут быть добавлены)
  AMMONIA,           // Аммиак
  CHLORIDES,         // Хлориды
  SULFATES,          // Сульфаты
  NITRITES,          // Нитриты
}
```

**Поля:**
```typescript
id: UUID (primary key)
analysisId: UUID (foreign key → water_analyses)

// Параметр
parameterName: enum WaterParameterName
displayName: varchar(255)                // "Железо (Fe, суммарно)"
unit: varchar(50)                        // "мг/л", "°C"

// Значение
measuredValue: decimal(12,4)

// Флаги для специальных случаев
isLessThan: boolean                      // true для "<0.01"
isGreaterThan: boolean                   // true для ">100"
isApproximate: boolean                   // true для "~5.0"
originalValueText: varchar(100) nullable // "1н", "2 н", "<0,01"

// ПДК (могут быть текстом)
limitRussia: varchar(100) nullable       // "0.3", "В пределах 6-9"
limitEec: varchar(100) nullable
limitWho: varchar(100) nullable

// Соответствие нормам
isCompliant: boolean nullable
exceedsByFactor: decimal(8,2) nullable   // Во сколько раз превышает
complianceDetails: text nullable

// Методика
testMethod: varchar(500) nullable

// Служебные
createdAt: timestamp
```

**Индексы:**
- PRIMARY KEY (id)
- UNIQUE INDEX (analysis_id, parameter_name) - нельзя дублировать параметр в одном анализе
- INDEX (analysis_id) - для JOIN

**Связи:**
- ManyToOne → WaterAnalysis (ON DELETE CASCADE)

---

## ✅ Types (готовы для парсинга)

### `src/common/types/parsed-water-analysis.types.ts`

**Тип для Claude API (парсинг результата):**
```typescript
type TParsedWaterAnalysis = {
  protocolNumber: string;
  protocolDate: string; // ISO format

  client: {
    fullName: string;
    contact?: string;
  };

  sample: {
    address?: string;
    territory?: string;
    location?: string;
    fullLocation?: string;
    waterSource: {
      type: TWaterSourceType;
      depth?: number;
    };
    appearance: {
      clear: boolean;
      turbid: boolean;
      turbidOverTime: boolean;
      description?: string;
    };
    samplingDate: string; // ISO
    testingDate: string;  // ISO
  };

  parameters: TParsedWaterParameter[];

  metadata: {
    responsiblePerson?: string;
    responsiblePosition?: string;
    sanpinReference?: string;
    laboratoryName?: string;
    notes?: string[];
  };

  parsing: {
    originalFilename: string;
    rawText?: string;
  };
}
```

**Параметр:**
```typescript
type TParsedWaterParameter = {
  parameterName: WaterParameterName;      // Enum
  displayName: string;
  unit: string;
  measuredValue: number;

  flags: {
    isLessThan?: boolean;
    isGreaterThan?: boolean;
    isApproximate?: boolean;
  };

  originalValueText?: string;

  limits: {
    russia?: string;
    eec?: string;
    who?: string;
  };

  compliance?: {
    isCompliant: boolean;
    exceedsByFactor?: number;
    details?: string;
  };

  testMethod?: string;
}
```

**Маппинги:**
```typescript
// Русские названия → enum
PARAMETER_NAME_MAPPING = {
  'температура': WaterParameterName.TEMPERATURE,
  'запах': WaterParameterName.ODOR,
  'железо': WaterParameterName.IRON,
  'fe': WaterParameterName.IRON,
  // ... всего ~30 вариантов
}

// Стандартные единицы
STANDARD_UNITS = {
  TEMPERATURE: '°C',
  ODOR: 'баллы',
  PH: 'ед. рН',
  IRON: 'мг/л',
  // ... для всех параметров
}
```

---

## ✅ Инфраструктура

### Docker
```yaml
# docker-compose.yml (dev)
services:
  - app (NestJS + hot-reload)
  - postgres (PostgreSQL 17 + PostGIS 3.5)
  - redis
  - pgadmin (опционально)

# docker-compose.prod.yml
services:
  - app (production build)
  - postgres
  - redis (с паролем)
```

### TypeORM Config
```typescript
// src/config/typeorm.config.ts
{
  type: 'postgres',
  host: DB_HOST,
  port: 5432,
  entities: [WaterAnalysis, WaterParameter],
  migrations: [src/migrations/**/*],
  synchronize: DB_SYNCHRONIZE // false в prod!
}
```

### Logger (Winston)
```typescript
// src/common/logger/
- application-*.log (14 дней)
- error-*.log (30 дней)
- warn-*.log (14 дней)
- http-*.log (7 дней)
- exceptions/rejections (30 дней)
```

### Health Check
```
GET /api/v1/health
→ { status: 'ok', timestamp, environment }
```

### Swagger
```
GET /api/docs (только dev)
```

---

## ⏳ Что НЕ сделано (TODO)

### Миграции БД
```bash
# Нужно создать:
npm run migration:generate -- src/migrations/InitialSchema

# Применить:
npm run migration:run
```

### Модули (пустые папки созданы)

**Upload:**
```typescript
// src/modules/upload/
POST /api/v1/upload/file
  - multipart/form-data
  - Сохранение .docx
  - Возврат file_id
```

**Parser:**
```typescript
// src/modules/parser/
POST /api/v1/parser/parse-file
  - file_id или raw upload
  - Mammoth.js → текст
  - Claude API → TParsedWaterAnalysis
  - Валидация
  - Сохранение в БД
  - Возврат analysis_id

GET /api/v1/parser/status/:file_id
  - Статус парсинга (pending/processing/completed/failed)
```

**Analysis:**
```typescript
// src/modules/analysis/
GET /api/v1/analyses
  - Фильтры: territory, date_from, date_to, parameter, compliance
  - Пагинация
  - Сортировка

GET /api/v1/analyses/:id
  - Детали анализа + все параметры

GET /api/v1/analyses/stats
  - Общая статистика
  - По территориям
  - По параметрам

GET /api/v1/analyses/map-data
  - Все точки с координатами для карты
  - GeoJSON format
```

### ML (новая папка)
```
ml/
├── requirements.txt          # Python dependencies
├── notebooks/               # Jupyter для экспериментов
│   └── 01_baseline.ipynb
├── scripts/
│   ├── prepare_data.py      # Подготовка данных
│   ├── baseline_model.py    # Простая модель
│   └── train.py             # Обучение
└── models/                  # Сохранённые модели
    └── baseline_v1.pkl
```

### Геокодирование
```typescript
// Ahunter API интеграция
// Кеш (address_geocoding_cache)
// Fallback справочник (location_fallback_addresses)
```

---

## 📊 Оценка готовности

| Компонент | Статус | Готовность |
|-----------|--------|------------|
| **Entities** | ✅ Готово | 100% |
| **Types** | ✅ Готово | 100% |
| **Docker** | ✅ Работает | 100% |
| **Logger** | ✅ Работает | 100% |
| **Health** | ✅ Работает | 100% |
| **Migrations** | ⏳ TODO | 0% |
| **Upload** | ⏳ TODO | 0% |
| **Parser** | ⏳ TODO | 0% |
| **Analysis** | ⏳ TODO | 0% |
| **ML** | ⏳ TODO | 0% |
| **Frontend** | ⏳ TODO | 0% |

**Общая готовность:** ~30% (инфраструктура + схема БД)

---

## 🎯 Следующие шаги (код)

1. **Создать миграции** (критично!)
2. **Parser модуль** (основной функционал)
3. **Analysis CRUD** (API для фронтенда)
4. **Baseline ML** (proof of concept)

---

**Дата:** 27 ноября 2025
**Технический лид:** Fullstack (Node.js)
**Инструменты:** NestJS, TypeORM, PostgreSQL, Docker, Winston

---

_Обновляется по мере разработки_
