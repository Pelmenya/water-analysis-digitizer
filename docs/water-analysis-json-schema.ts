/**
 * JSON Schema для парсинга протоколов анализа воды
 *
 * На основе анализа 50+ реальных .docx файлов (2020-2023)
 * Всего 17 параметров воды (15 обязательных + 2 опциональных)
 */

export interface WaterAnalysisResult {
  // Основная информация о протоколе
  protocolNumber: string;              // Номер протокола: "6984", "10618"
  protocolDate: string;                // Дата протокола в ISO: "2020-07-10"

  // Информация о заказчике
  client: {
    fullName: string;                  // ФИО заказчика: "Волков Алексей"
    contact?: string;                  // Телефон или другой контакт
  };

  // Информация об образце воды
  sampleInfo: {
    address?: string;                  // Адрес объекта исследования
    waterSource: {
      // Тип источника воды (может быть несколько отмечено)
      type: 'centralWater' | 'localWater' | 'well' | 'borehole' | 'unknown';
      depth?: number;                  // Глубина скважины в метрах
    };
    appearance: {
      // Описание внешнего вида
      clear?: boolean;                 // Прозрачная
      turbid?: boolean;                // Мутная
      turbidOverTime?: boolean;        // Мутнеет со временем
      description?: string;            // Дополнительное описание
    };
    samplingDate: string;              // Дата отбора воды ISO: "2020-07-03"
    testingDate: string;               // Дата проведения испытаний ISO: "2020-07-10"
  };

  // Параметры воды (15-17 показателей)
  parameters: WaterParameter[];

  // Метаданные
  metadata: {
    responsiblePerson?: string;        // ФИО ответственного: "Алябьева Н.В."
    position?: string;                 // Должность: "менеджер по качеству"
    sanpinReference?: string;          // Ссылка на СанПиН
    laboratory?: string;               // Название лаборатории
    notes?: string[];                  // Примечания из документа
  };
}

export interface WaterParameter {
  // Название параметра
  name: string;                        // "Температура", "pH", "Железо (Fe, суммарно)"

  // Единица измерения
  unit: string;                        // "°C", "мг/л", "ед. рН", "баллы", "мкСм/см"

  // Измеренное значение
  measuredValue: number | string;      // 21.7, "1н", "<0,01", "2 н"

  // Предельно допустимые концентрации (ПДК) и нормативы
  limits: {
    russia?: string | number;          // СанПиН Россия: "В пределах 6-9", 0.3
    eec?: string | number;             // Европейское экономическое сообщество
    who?: string | number;             // Всемирная организация здравоохранения
  };

  // Результат сравнения с нормой (вычисляется автоматически)
  compliance?: {
    isCompliant: boolean;              // Соответствует ли нормативам
    exceedsBy?: number;                // Во сколько раз превышает (если превышает)
    details?: string;                  // Детали: "Превышает российский норматив в 6 раз"
  };

  // Методика измерения
  testMethod?: string;                 // "ГОСТ 3351", "ФР.1.31.2012.13736 длина волны 525"
}

/**
 * Список стандартных параметров воды
 * (в порядке их появления в протоколах)
 */
export const STANDARD_WATER_PARAMETERS = [
  { name: 'Температура', unit: '°C', required: true },
  { name: 'Запах', unit: 'баллы', required: true },
  { name: 'Водородный показатель', unit: 'ед. рН', alias: 'pH', required: true },
  { name: 'Цветность', unit: 'градусы', required: true },
  { name: 'Мутность', unit: 'ЕМФ', required: true },
  { name: 'Электропроводность', unit: 'мкСм/см', required: false }, // Добавлен с 2023г
  { name: 'Общая минерализация', unit: 'мг/л', alias: 'сухой остаток', required: true },
  { name: 'Жесткость общая', unit: 'мг-экв/л', required: true },
  { name: 'Магний', unit: 'мг/л', formula: 'Mg2+', required: true },
  { name: 'Окисляемость перманганатная', unit: 'мгО2/л', required: true },
  { name: 'Железо', unit: 'мг/л', formula: 'Fe, суммарно', required: true },
  { name: 'Марганец', unit: 'мг/л', formula: 'Mn, суммарно', required: true },
  { name: 'Сульфиды', unit: 'мг/л', formula: 'S2-', required: true },
  { name: 'Сероводород', unit: 'мг/л', formula: 'H2S', required: true },
  { name: 'Нитраты', unit: 'мг/л', formula: 'NO3-', required: true },
  { name: 'Фториды', unit: 'мг/л', formula: 'F-', required: false }, // 88% встречаемость
] as const;

/**
 * Промпт для Claude API
 */
export const CLAUDE_PARSING_PROMPT = `
Ты - эксперт по анализу документов с результатами исследований воды.

Проанализируй предоставленный протокол аналитического исследования воды и извлеки все данные в структурированном JSON формате.

ВАЖНЫЕ ПРАВИЛА:

1. **Извлечение данных:**
   - Извлеки ВСЕ параметры воды из таблицы (обычно 15-17 параметров)
   - Обрати внимание на номер протокола (№xxxxxx)
   - Определи дату протокола, дату отбора и дату испытаний
   - Извлеки ФИО заказчика и контактные данные

2. **Типы данных:**
   - Числовые значения → number (21.7, 0.3, 7.3)
   - Текстовые значения → string ("<0,01", "1н", "2 н", "не норм.")
   - Даты → ISO формат "YYYY-MM-DD"

3. **Источник воды:**
   - Определи тип по галочкам/отметкам в документе
   - Возможные значения: "centralWater", "localWater", "well", "borehole"
   - Если указана скважина - извлеки глубину в метрах

4. **Параметры воды:**
   - Для каждого параметра извлеки: название, единицу, измеренное значение
   - Извлеки ПДК по трем нормативам (Россия/ЕЭС/ВОЗ)
   - Сохрани методику испытания если указана

5. **Соответствие нормам:**
   - Определи, соответствует ли параметр российским нормативам
   - Если превышает - вычисли во сколько раз
   - Учитывай диапазоны типа "6-9", "не норм.", "отсутствие"

6. **Метаданные:**
   - Извлеки ФИО и должность ответственного за испытания
   - Найди ссылки на СанПиН (например: "СанПиН 2.1.4.1074-01" или "СанПиН 1.2.3685-21")
   - Сохрани примечания из нижней части документа

ФОРМАТ ОТВЕТА - верни только JSON, без дополнительного текста:

{
  "protocolNumber": "...",
  "protocolDate": "YYYY-MM-DD",
  "client": {
    "fullName": "...",
    "contact": "..."
  },
  "sampleInfo": {
    "address": "...",
    "waterSource": {
      "type": "...",
      "depth": ...
    },
    "appearance": {
      "clear": true/false,
      "turbid": true/false,
      "turbidOverTime": true/false
    },
    "samplingDate": "YYYY-MM-DD",
    "testingDate": "YYYY-MM-DD"
  },
  "parameters": [
    {
      "name": "...",
      "unit": "...",
      "measuredValue": ...,
      "limits": {
        "russia": ...,
        "eec": ...,
        "who": ...
      },
      "compliance": {
        "isCompliant": true/false,
        "exceedsBy": ...,
        "details": "..."
      },
      "testMethod": "..."
    },
    ...
  ],
  "metadata": {
    "responsiblePerson": "...",
    "position": "...",
    "sanpinReference": "...",
    "notes": [...]
  }
}

НЕ добавляй дополнительные поля. НЕ пропускай параметры из таблицы.
Верни только валидный JSON, без markdown блоков и комментариев.
`;
