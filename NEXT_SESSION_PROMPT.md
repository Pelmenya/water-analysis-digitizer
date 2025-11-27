# Промпт для следующей сессии Claude

Привет! Это проект **Water Analysis Digitizer** - система для оцифровки и ML-анализа протоколов качества воды.

## 📋 Быстрый контекст

### Цель проекта:
Оцифровать ~21,000 протоколов анализа воды (.docx) → построить ML модели → предсказывать качество воды по координатам БЕЗ физического анализа.

### Команда:
- 3 человека: Fullstack (Node.js), Frontend, Designer
- Fullstack применяет научные наработки 2006 года (диссертация по интервальному анализу)
- Маленькая компания, недавно появилось время на исследования

### Статус:
- ✅ Исследовано 200 протоколов из 21,000
- ✅ Документация готова и отправлена руководству на одобрение
- ✅ Базовая инфраструктура написана
- ⏳ Ждём одобрения для продолжения

---

## ✅ Что УЖЕ СДЕЛАНО (27 ноября 2025)

### 1. Исследования (в `docs/`)
- `ADDRESS_MANAGEMENT_CONCEPT.md` - Трёхуровневая система адресов с кешированием (экономия 88%)
- `ML_MODELING_CONCEPT.md` - Концепция статических и динамических ML моделей
- `INTERVAL_DATA_RATIONALE.md` - Научное обоснование интервального подхода (детерминизм)
- `EXECUTIVE_SUMMARY_FOR_MANAGEMENT.md` - Бизнес-план, монетизация, дорожная карта

**Ключевые находки:**
- 81% протоколов с полным адресом
- 15-17 параметров воды (100% стабильность)
- ~15 территорий МО, ~60-80 уникальных локаций
- Сезонность: 68% анализов летом/осенью

### 2. Backend инфраструктура (NestJS + TypeScript)

**Entities (✅ полностью готовы):**
```typescript
// src/entities/water-analysis.entity.ts
@Entity('water_analyses')
class WaterAnalysis {
  - protocolNumber, protocolDate
  - clientFullName, clientContact
  - sampleAddress, territory, location, fullLocation
  - waterSourceType (enum), waterSourceDepth
  - appearanceClear/Turbid/TurbidOverTime
  - samplingDate, testingDate
  - responsiblePerson, sanpinReference
  - originalFilename, rawDocumentText, parsingMetadata
  - OneToMany → parameters
}

// src/entities/water-parameter.entity.ts
@Entity('water_parameters')
class WaterParameter {
  - parameterName (enum из 20 параметров)
  - displayName, unit
  - measuredValue (decimal)
  - isLessThan, isGreaterThan, isApproximate (для <0.01, >100)
  - originalValueText (сохраняем "1н", "2 н")
  - limitRussia/Eec/Who
  - isCompliant, exceedsByFactor
  - testMethod
}

enum WaterParameterName {
  TEMPERATURE, ODOR, PH, COLOR, TURBIDITY, CONDUCTIVITY,
  MINERALIZATION, HARDNESS, MAGNESIUM, OXIDABILITY,
  IRON, MANGANESE, SULFIDES, HYDROGEN_SULFIDE, NITRATES, FLUORIDES,
  // + опциональные: AMMONIA, CHLORIDES, SULFATES, NITRITES
}
```

**Types (✅ готовы):**
```typescript
// src/common/types/parsed-water-analysis.types.ts
type TParsedWaterAnalysis = {
  protocolNumber, protocolDate,
  client: { fullName, contact },
  sample: { address, territory, location, waterSource, appearance, dates },
  parameters: TParsedWaterParameter[],
  metadata: { responsiblePerson, sanpinReference, notes },
  parsing: { originalFilename, rawText }
}

// + PARAMETER_NAME_MAPPING (русские названия → enum)
// + STANDARD_UNITS (единицы измерения)
```

**Инфраструктура:**
- ✅ Docker (dev + prod)
- ✅ PostgreSQL 17 + PostGIS 3.5
- ✅ Redis (настроен)
- ✅ Winston Logger (ротация логов)
- ✅ Swagger UI
- ✅ Health check endpoint

**Модули:**
- ✅ `health/` (работает)
- ⏳ `upload/` (папка создана, пустая)
- ⏳ `parser/` (папка создана, пустая)
- ⏳ `analysis/` (папка создана, пустая)

### 3. Git история
```
5653fe0 - Исследования (27.11.2025)
c6cf76d - Обновление PostgreSQL до версии 17 с PostGIS 3.5 (26.11.2025)
7bfcecb - Initial commit: Water Analysis Digitizer (25.11.2025)
```

---

## ⏳ Что СЕЙЧАС (статус)

**Ждём одобрения руководства:**
- Прочтение документации
- Одобрение бюджета (~10,000₽)
- Одобрение дорожной карты

**НЕ сделано (приоритеты после одобрения):**
1. ❌ Миграции БД (критично!)
2. ❌ Upload модуль (загрузка .docx)
3. ❌ Parser модуль (Mammoth + Claude API)
4. ❌ Analysis CRUD
5. ❌ ML baseline модель
6. ❌ Frontend (карта)
7. ❌ Геокодирование (Ahunter API)

---

## 🎯 Что делать ДАЛЬШЕ (после одобрения)

### Приоритет 1: Миграции БД (1-2 дня)
```bash
# Создать первую миграцию на основе entities
npm run migration:generate -- src/migrations/InitialSchema
npm run migration:run

# Seed данных для тестирования
```

### Приоритет 2: Parser модуль (3-5 дней)
```typescript
// Модуль для парсинга .docx через Claude API
POST /api/v1/parser/parse-file
  - Upload .docx
  - Mammoth.js → HTML/текст
  - Claude API → TParsedWaterAnalysis
  - Валидация
  - Сохранение в БД
```

### Приоритет 3: Analysis CRUD (2-3 дня)
```typescript
GET /api/v1/analyses - список с фильтрами
GET /api/v1/analyses/:id - детали
GET /api/v1/analyses/stats - статистика
GET /api/v1/analyses/map-data - данные для карты
```

### Приоритет 4: ML Baseline (5-7 дней)
```python
# ml/scripts/baseline_model.py
- Подготовка данных (50-100 протоколов)
- Features: lat, lon, sourceType
- Target: iron (один параметр для начала)
- Linear Regression / Simple NN
- R² > 0.5 - уже победа!
```

### Приоритет 5: Frontend (параллельно)
```typescript
// Карта с точками (Leaflet/MapBox)
// Форма прогноза (ввод координат)
// Визуализация результата
```

---

## 💡 Важные детали для работы

### 1. Интервальный подход (из научной базы)
```typescript
// НЕ просто число, а интервал!
// Пример: "<0.01" → [0.0, 0.01]
// Пример: ">0.5" → [0.5, physical_max]
// Пример: "1.8" → [1.78, 1.82] (с учётом погрешности ±0.02)

// Это ключевое преимущество - сохраняем физическую информацию!
```

### 2. Геокодирование с fallback
```
УРОВЕНЬ 1: Адрес из документа (81% файлов)
    ↓
УРОВЕНЬ 2: Ahunter API + Кеш (экономия 88%)
    ↓
УРОВЕНЬ 3: Fallback справочник (ручное заполнение ~80-150 локаций)
```

### 3. Структура .docx файлов
```
blanks/
├── Раменское ТЦ Карусель адрес Раменское БЦ Карусель этаж 3 каб 3 077.docx
├── Чехов Малинка 67 адрес Чехов Молодежная 12 кв 4 кухня 5 014.docx
└── ...

Паттерн имени: {territory} {location} адрес {address} {protocol_number}.docx
```

### 4. Типичные проблемы в данных
- Адрес может быть только телефоном (17% файлов)
- Старые бланки - другие параметры
- Значения: "<0.01", ">100", "1н", "2 н", "не норм."
- Даты: разные форматы (03.07.2020, 3 июля 2020)

---

## 📂 Структура проекта

```
water-analysis-digitizer/
├── docs/                           # ✅ Документация готова
│   ├── ADDRESS_MANAGEMENT_CONCEPT.md
│   ├── EXECUTIVE_SUMMARY_FOR_MANAGEMENT.md
│   ├── INTERVAL_DATA_RATIONALE.md
│   └── ML_MODELING_CONCEPT.md
│
├── src/
│   ├── entities/                   # ✅ WaterAnalysis, WaterParameter
│   ├── common/
│   │   ├── types/                  # ✅ TParsedWaterAnalysis
│   │   └── logger/                 # ✅ Winston
│   ├── config/                     # ✅ TypeORM config
│   ├── modules/
│   │   ├── health/                 # ✅ Работает
│   │   ├── upload/                 # ⏳ TODO
│   │   ├── parser/                 # ⏳ TODO
│   │   └── analysis/               # ⏳ TODO
│   └── migrations/                 # ⏳ TODO (приоритет!)
│
├── ml/                             # ⏳ TODO (новая папка для Python)
│   ├── notebooks/                  # Jupyter для экспериментов
│   ├── models/                     # Обученные модели
│   └── scripts/                    # Baseline модель
│
├── blanks/                         # ~600MB .docx файлов (не в git)
├── docker-compose.yml              # ✅ Dev
├── docker-compose.prod.yml         # ✅ Prod
└── NEXT_SESSION_PROMPT.md          # ← Этот файл
```

---

## 🚀 План действий для следующей сессии

### Если одобрено руководством:
1. **Создать миграции** (критично!)
   ```bash
   npm run migration:generate -- src/migrations/InitialSchema
   ```

2. **Реализовать Parser модуль**
   - Endpoint для upload .docx
   - Интеграция Mammoth.js
   - Промпт для Claude API (парсинг в TParsedWaterAnalysis)
   - Сохранение в БД

3. **Парсинг первых 50 файлов** (валидация)

### Если НЕ одобрено:
1. Уточнить требования
2. Скорректировать документацию
3. Сделать упрощённую версию

---

## 💰 Бюджет (напоминание)

**Капитальные затраты:**
- Оцифровка ~21,000 файлов (Claude API): ~1,250₽
- Геокодирование (Ahunter API): ~1,250₽
- Домен + SSL: 1,500₽/год
- VPS сервер: 500₽/мес
**ИТОГО:** ~10,000₽ на первый год

**Операционные:**
- ~1,000₽/мес (сервер + backup)

---

## 🎯 Метрики успеха MVP

- [ ] 50-100 протоколов в БД
- [ ] Baseline модель с R² > 0.5 (хотя бы для железа)
- [ ] Простая карта с точками
- [ ] Демо для 5-10 потенциальных клиентов

---

## 📞 Контакты

**Команда:**
- Fullstack (TypeScript/Node.js + немного Python)
- Frontend (React)
- Designer

**Внешние API:**
- Claude API (парсинг)
- Ahunter API (геокодинг)

---

## 🔑 Ключевые файлы для изучения

Если нужно быстро войти в контекст:

1. **Entities:**
   - `src/entities/water-analysis.entity.ts`
   - `src/entities/water-parameter.entity.ts`

2. **Types:**
   - `src/common/types/parsed-water-analysis.types.ts`

3. **Документация:**
   - `docs/ML_MODELING_CONCEPT.md` (ML подход)
   - `docs/INTERVAL_DATA_RATIONALE.md` (научная база)
   - `docs/ADDRESS_MANAGEMENT_CONCEPT.md` (геокодинг)

4. **Бизнес:**
   - `docs/EXECUTIVE_SUMMARY_FOR_MANAGEMENT.md`

---

## 💡 Философия проекта

> **"Погрешность измерения несёт в себе меру информации, которая более точно и предопределённо даёт нам результат"**

**Детерминизм.** "Бог не играет в кости" (А. Эйнштейн)

Мы НЕ используем точечные оценки. Мы работаем с **интервалами**, которые сохраняют физическую информацию о погрешностях измерений. Это даёт преимущество над классическими методами (Kriging, IDW).

---

## ✅ Чек-лист для следующей сессии

- [ ] Проверить статус одобрения руководством
- [ ] Создать миграции БД
- [ ] Реализовать Parser модуль
- [ ] Интеграция Claude API для парсинга
- [ ] Тестовый парсинг 10-50 файлов
- [ ] CRUD для анализов
- [ ] Baseline ML модель (опционально, если успеем)

---

**Дата создания:** 27 ноября 2025
**Статус проекта:** ⏳ Ожидание одобрения → Готовы к разработке
**ETA для MVP:** 2-4 недели после старта

---

_Этот файл - мост между сессиями. Обновляется по мере прогресса._
