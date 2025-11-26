# План следующей сессии

## С чего начать

### 1. Прочитай файлы контекста
- `.claude/docs/current-status.md` - текущий статус проекта
- `.claude/docs/logging.md` - система логирования
- `.claude/docs/project-overview.md` - обзор проекта (если существует)

### 2. Завершить базовую инфраструктуру
Если не завершено в текущей сессии:
- Health endpoint (`/api/v1/health`)
- Redis/Cache модуль
- README.md

### 3. Запустить и проверить проект
```bash
# Установить зависимости
cd water-analysis-digitizer
npm install

# Запустить Docker
docker-compose up --build

# Проверить endpoints
curl http://localhost:3000/api/v1/health
```

Проверить:
- ✅ Приложение запустилось
- ✅ Swagger доступен на http://localhost:3000/api/docs
- ✅ PostgreSQL работает (pgAdmin на http://localhost:5050)
- ✅ Redis работает
- ✅ Логи пишутся в `./logs/`
- ✅ Hot-reload работает при изменении файлов

## Основная работа - изучение бланков

### 4. Изучить .docx файлы в ./blanks

**Цель:** Понять структуру данных для проектирования entities

**Что нужно выяснить:**

#### О структуре документов:
1. Какие разделы есть в документах?
2. Как расположены данные (таблицы, списки, параграфы)?
3. Есть ли заголовки секций?
4. Единый формат или разные шаблоны?

#### О метаданных анализа:
1. Дата проведения анализа (формат?)
2. Место отбора пробы
3. Название лаборатории
4. Номер протокола/акта
5. Кто проводил анализ (ФИО)
6. Другие метаданные?

#### О параметрах воды:
1. Какие параметры измеряются?
   - pH
   - Жесткость
   - Железо
   - Марганец
   - Минерализация
   - Мутность
   - Запах, привкус
   - Микробиологические показатели
   - Другие?

2. Как указаны значения?
   - Число + единица измерения?
   - Диапазон значений?
   - "Менее X", "Более X"?

3. Есть ли нормативы (ПДК, СанПиН)?
   - Указаны рядом с измерением?
   - В отдельном столбце?
   - Нужно брать из справочника?

4. Есть ли заключение/вывод?
   - "Соответствует/не соответствует нормам"
   - Рекомендации

### 5. Создать примеры парсинга

Написать тестовый скрипт для проверки mammoth:

```typescript
// test-parser.ts
import * as mammoth from 'mammoth';
import * as fs from 'fs';

async function testParse(filePath: string) {
  const result = await mammoth.extractRawText({ path: filePath });
  console.log('Text length:', result.value.length);
  console.log('First 500 chars:', result.value.substring(0, 500));

  // Попробовать найти паттерны
  // - Даты
  // - Числа с единицами измерения
  // - Названия параметров
}
```

### 6. Спроектировать схему БД

На основе изученных бланков создать:

#### WaterAnalysis entity
```typescript
{
  id: uuid
  documentName: string
  uploadDate: timestamp
  analysisDate?: timestamp  // из документа
  samplingLocation?: string
  laboratoryName?: string
  protocolNumber?: string
  // ... другие поля на основе бланков
  rawDocumentText?: text
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### WaterParameter entity
```typescript
{
  id: uuid
  analysisId: uuid (FK)
  parameterName: string  // "pH", "Железо общее"
  value: decimal
  unit: string  // "мг/л", "ед. pH"
  normValue?: decimal
  isWithinNorm: boolean
  // ... возможно категория параметра?
  createdAt: timestamp
}
```

#### Возможно дополнительные таблицы:
- `ParameterNorm` - справочник нормативов
- `Laboratory` - справочник лабораторий
- `ParameterCategory` - категории параметров

### 7. Создать миграции
```bash
npm run migration:generate -- src/migrations/InitialSchema
```

### 8. Начать разработку модулей

#### Upload Module
```
src/modules/upload/
├── upload.controller.ts
├── upload.service.ts
├── upload.module.ts
├── dto/
│   └── upload-file.dto.ts
└── guards/
    └── file-validation.guard.ts
```

#### Parser Module
```
src/modules/parser/
├── parser.service.ts
├── parser.module.ts
├── strategies/          # Разные стратегии для разных форматов
│   ├── base.strategy.ts
│   └── default.strategy.ts
└── dto/
    └── parsed-data.dto.ts
```

## Вопросы для пользователя

При следующей сессии уточнить:

1. **Форматы бланков**
   - Сколько разных форматов/шаблонов?
   - Можно ли определить формат автоматически?
   - Есть ли эталонные примеры?

2. **Бизнес-логика**
   - Нужна ли проверка на дубликаты (тот же файл загружен дважды)?
   - Что делать с некорректными данными?
   - Можно ли редактировать распарсенные данные вручную?

3. **Нормативы**
   - Нормативы берем из документа или из справочника?
   - Какие нормативные документы (СанПиН 2.1.4.1074-01, другие)?

4. **Функциональность**
   - Нужен ли поиск/фильтрация анализов?
   - Экспорт в Excel/CSV/PDF?
   - Статистика и аналитика?
   - Графики и визуализация?

5. **Производительность**
   - Сколько файлов в день обрабатывается?
   - Нужна ли пакетная обработка?
   - Фоновая обработка (queue)?

## Полезные команды

```bash
# Запуск dev
docker-compose up

# Логи
docker-compose logs -f app
tail -f logs/application-*.log

# Подключиться к контейнеру
docker-compose exec app sh

# Установить пакет
docker-compose exec app npm install package-name

# Миграции
docker-compose exec app npm run migration:generate
docker-compose exec app npm run migration:run

# Перезапуск
docker-compose restart app

# Полная пересборка
docker-compose down -v
docker-compose up --build
```

## Чеклист перед началом кодинга

- [ ] Прочитан current-status.md
- [ ] Проект запущен и работает
- [ ] Изучены примеры .docx из ./blanks
- [ ] Определена структура данных
- [ ] Спроектирована схема БД
- [ ] Понятны требования пользователя
- [ ] Можно начинать разработку модулей

## Приоритеты

1. **Высокий** - Изучить бланки и спроектировать entities
2. **Высокий** - Parser модуль (основная функциональность)
3. **Средний** - Upload модуль
4. **Средний** - Analysis CRUD
5. **Низкий** - Дополнительная функциональность (экспорт, статистика)

Удачи! 🚀
