/**
 * Стандартизированная структура данных для парсинга анализов воды
 * Соответствует схеме БД (WaterAnalysis + WaterParameter entities)
 */

import { WaterParameterName } from '@/entities';

/**
 * Основной тип результата парсинга
 * Claude API должен возвращать данные строго в этом формате
 */
export type TParsedWaterAnalysis = {
  // Информация о протоколе
  protocolNumber: string;              // "6984"
  protocolDate: string;                // ISO: "2020-07-10"

  // Заказчик
  client: {
    fullName: string;                  // "Волков Алексей"
    contact?: string;                  // "89258037814"
  };

  // Образец воды
  sample: {
    address?: string;                  // Адрес объекта (может быть только телефон!)
    territory?: string;                // Территория из имени файла (Раменское, Чехов, ИП)
    location?: string;                 // Локация из имени файла (ТЦ Карусель, ФМ Молодежный)
    fullLocation?: string;             // Полная локация (fallback для адреса если его нет)
    waterSource: {
      type: TWaterSourceType;
      depth?: number;                  // Глубина в метрах (только для скважин)
    };
    appearance: {
      clear: boolean;
      turbid: boolean;
      turbidOverTime: boolean;
      description?: string;
    };
    samplingDate: string;              // ISO: "2020-07-03"
    testingDate: string;               // ISO: "2020-07-10"
  };

  // Параметры воды (ВСЕГДА стандартизированный список)
  parameters: TParsedWaterParameter[];

  // Метаданные
  metadata: {
    responsiblePerson?: string;
    responsiblePosition?: string;
    sanpinReference?: string;
    laboratoryName?: string;
    notes?: string[];
  };

  // Технические данные парсинга
  parsing: {
    originalFilename: string;
    rawText?: string;                  // Сырой текст документа (опционально)
  };
};

/**
 * Тип источника воды
 */
export type TWaterSourceType =
  | 'central_water'
  | 'local_water'
  | 'well'
  | 'borehole'
  | 'unknown';

/**
 * Стандартизированный параметр воды
 */
export type TParsedWaterParameter = {
  // Стандартное имя параметра (enum)
  parameterName: WaterParameterName;

  // Отображаемое название из документа
  displayName: string;                 // "Железо (Fe, суммарно)", "Температура"

  // Единица измерения
  unit: string;                        // "мг/л", "°C", "ед. рН"

  // Измеренное значение (нормализованное)
  measuredValue: number;               // 1.8, 21.7, 7.3

  // Специальные флаги для значений
  flags: {
    isLessThan?: boolean;              // true для "<0,01"
    isGreaterThan?: boolean;           // true для ">100"
    isApproximate?: boolean;           // true для "~5.0"
  };

  // Оригинальный текст значения (если не число)
  originalValueText?: string;          // "1н", "2 н", "<0,01"

  // Пределы (ПДК)
  limits: {
    russia?: string;                   // "0.3", "В пределах 6-9", "не норм."
    eec?: string;                      // "0.2", "6.2-8.5"
    who?: string;                      // "0.3", "6.5-8.5", "отсутствие"
  };

  // Соответствие нормам
  compliance?: {
    isCompliant: boolean;
    exceedsByFactor?: number;          // 6 (если превышает в 6 раз)
    details?: string;                  // "Превышает российский норматив в 6 раз"
  };

  // Методика испытания
  testMethod?: string;                 // "ФР.1.31.2012.13736 длина волны 525"
};

/**
 * Маппинг русских названий параметров на enum
 * Используется Claude для правильной стандартизации
 */
export const PARAMETER_NAME_MAPPING: Record<string, WaterParameterName> = {
  'температура': WaterParameterName.TEMPERATURE,
  'запах': WaterParameterName.ODOR,
  'водородный показатель': WaterParameterName.PH,
  'ph': WaterParameterName.PH,
  'цветность': WaterParameterName.COLOR,
  'мутность': WaterParameterName.TURBIDITY,
  'электропроводность': WaterParameterName.CONDUCTIVITY,
  'общая минерализация': WaterParameterName.MINERALIZATION,
  'сухой остаток': WaterParameterName.MINERALIZATION,
  'жесткость общая': WaterParameterName.HARDNESS,
  'жесткость': WaterParameterName.HARDNESS,
  'магний': WaterParameterName.MAGNESIUM,
  'mg2+': WaterParameterName.MAGNESIUM,
  'окисляемость перманганатная': WaterParameterName.OXIDABILITY,
  'окисляемость': WaterParameterName.OXIDABILITY,
  'железо': WaterParameterName.IRON,
  'fe': WaterParameterName.IRON,
  'марганец': WaterParameterName.MANGANESE,
  'mn': WaterParameterName.MANGANESE,
  'сульфиды': WaterParameterName.SULFIDES,
  's2-': WaterParameterName.SULFIDES,
  'сероводород': WaterParameterName.HYDROGEN_SULFIDE,
  'h2s': WaterParameterName.HYDROGEN_SULFIDE,
  'нитраты': WaterParameterName.NITRATES,
  'no3-': WaterParameterName.NITRATES,
  'фториды': WaterParameterName.FLUORIDES,
  'f-': WaterParameterName.FLUORIDES,
  'аммиак': WaterParameterName.AMMONIA,
  'nh3': WaterParameterName.AMMONIA,
  'хлориды': WaterParameterName.CHLORIDES,
  'cl-': WaterParameterName.CHLORIDES,
  'сульфаты': WaterParameterName.SULFATES,
  'so4': WaterParameterName.SULFATES,
  'нитриты': WaterParameterName.NITRITES,
  'no2-': WaterParameterName.NITRITES,
};

/**
 * Стандартные единицы измерения для каждого параметра
 */
export const STANDARD_UNITS: Record<WaterParameterName, string> = {
  [WaterParameterName.TEMPERATURE]: '°C',
  [WaterParameterName.ODOR]: 'баллы',
  [WaterParameterName.PH]: 'ед. рН',
  [WaterParameterName.COLOR]: 'градусы',
  [WaterParameterName.TURBIDITY]: 'ЕМФ',
  [WaterParameterName.CONDUCTIVITY]: 'мкСм/см',
  [WaterParameterName.MINERALIZATION]: 'мг/л',
  [WaterParameterName.HARDNESS]: 'мг-экв/л',
  [WaterParameterName.MAGNESIUM]: 'мг/л',
  [WaterParameterName.OXIDABILITY]: 'мгО2/л',
  [WaterParameterName.IRON]: 'мг/л',
  [WaterParameterName.MANGANESE]: 'мг/л',
  [WaterParameterName.SULFIDES]: 'мг/л',
  [WaterParameterName.HYDROGEN_SULFIDE]: 'мг/л',
  [WaterParameterName.NITRATES]: 'мг/л',
  [WaterParameterName.FLUORIDES]: 'мг/л',
  [WaterParameterName.AMMONIA]: 'мг/л',
  [WaterParameterName.CHLORIDES]: 'мг/л',
  [WaterParameterName.SULFATES]: 'мг/л',
  [WaterParameterName.NITRITES]: 'мг/л',
};
