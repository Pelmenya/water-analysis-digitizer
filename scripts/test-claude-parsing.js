/**
 * Тестовый скрипт для проверки парсинга .docx через Claude API
 * Использование: ANTHROPIC_API_KEY=your-key node scripts/test-claude-parsing.js "путь/к/файлу.docx"
 */

const Anthropic = require('@anthropic-ai/sdk');
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

// Промпт для Claude с учетом стандартизированной схемы
const CLAUDE_PARSING_PROMPT = `
Ты - эксперт по анализу документов с результатами исследований воды.

Проанализируй предоставленный протокол аналитического исследования воды и извлеки все данные в структурированном JSON формате.

ВАЖНЫЕ ПРАВИЛА:

1. **Извлечение данных:**
   - Извлеки ВСЕ параметры воды из таблицы (обычно 15-17 параметров)
   - Номер протокола (№xxxxxx)
   - Даты в формате ISO "YYYY-MM-DD"
   - ФИО заказчика и контакт

2. **Стандартизация параметров:**
   Каждый параметр должен иметь стандартное название (parameterName):
   - "temperature" для Температура
   - "odor" для Запах
   - "ph" для Водородный показатель/pH
   - "color" для Цветность
   - "turbidity" для Мутность
   - "conductivity" для Электропроводность
   - "mineralization" для Общая минерализация/Сухой остаток
   - "hardness" для Жесткость общая
   - "magnesium" для Магний (Mg2+)
   - "oxidability" для Окисляемость перманганатная
   - "iron" для Железо (Fe)
   - "manganese" для Марганец (Mn)
   - "sulfides" для Сульфиды (S2-)
   - "hydrogen_sulfide" для Сероводород (H2S)
   - "nitrates" для Нитраты (NO3-)
   - "fluorides" для Фториды (F-)

3. **Нормализация значений:**
   - "<0,01" → measuredValue: 0.01, flags: { isLessThan: true }, originalValueText: "<0,01"
   - "1н" → measuredValue: 1, originalValueText: "1н"
   - "2 н" → measuredValue: 2, originalValueText: "2 н"
   - Обычное число → measuredValue: число, flags: {}

4. **Источник воды:**
   - type: "central_water" | "local_water" | "well" | "borehole" | "unknown"
   - Определи по галочкам в документе

5. **Соответствие нормам:**
   - Сравни measuredValue с российским нормативом
   - Вычисли exceedsByFactor если превышает
   - Учитывай диапазоны типа "6-9", "не норм."

ФОРМАТ ОТВЕТА (только JSON, без markdown):

{
  "protocolNumber": "6984",
  "protocolDate": "2020-07-10",
  "client": {
    "fullName": "Волков Алексей",
    "contact": "89258037814"
  },
  "sample": {
    "address": "89258037814",
    "waterSource": {
      "type": "borehole",
      "depth": 47
    },
    "appearance": {
      "clear": true,
      "turbid": false,
      "turbidOverTime": false
    },
    "samplingDate": "2020-07-03",
    "testingDate": "2020-07-10"
  },
  "parameters": [
    {
      "parameterName": "temperature",
      "displayName": "Температура",
      "unit": "°C",
      "measuredValue": 21.7,
      "flags": {},
      "limits": {
        "russia": "-"
      },
      "testMethod": "Hanna waterproof"
    },
    {
      "parameterName": "iron",
      "displayName": "Железо (Fe, суммарно)",
      "unit": "мг/л",
      "measuredValue": 1.8,
      "flags": {},
      "limits": {
        "russia": "0.3",
        "eec": "0.2",
        "who": "0.3"
      },
      "compliance": {
        "isCompliant": false,
        "exceedsByFactor": 6,
        "details": "Превышает российский норматив в 6 раз"
      },
      "testMethod": "ФР.1.31.2012.13736 длина волны 525"
    }
  ],
  "metadata": {
    "responsiblePerson": "Алябьева Н.В.",
    "responsiblePosition": "менеджер по качеству",
    "sanpinReference": "СанПиН 2.1.4.1074-01"
  },
  "parsing": {
    "originalFilename": "6984 Ступино ТЦ Компас (Волков А.) от 10.07.2020 г..docx"
  }
}

Верни ТОЛЬКО валидный JSON, без текста до и после.
`;

async function parseWithClaude(filePath) {
  console.log('\n' + '='.repeat(80));
  console.log(`🔬 Тестирование парсинга через Claude 3.5 Sonnet`);
  console.log('='.repeat(80));
  console.log(`\n📄 Файл: ${path.basename(filePath)}\n`);

  try {
    // 1. Извлечь текст из .docx
    console.log('📖 Шаг 1: Извлечение текста из .docx...');
    const result = await mammoth.extractRawText({ path: filePath });
    const documentText = result.value;
    console.log(`   ✅ Извлечено ${documentText.length} символов`);
    console.log(`   📝 Первые 200 символов: ${documentText.substring(0, 200)}...\n`);

    // 2. Проверить API ключ
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('❌ ANTHROPIC_API_KEY не установлен в переменных окружения');
    }

    // 3. Инициализировать Claude client
    console.log('🤖 Шаг 2: Подключение к Claude API...');
    const anthropic = new Anthropic({
      apiKey: apiKey,
    });
    console.log('   ✅ Клиент инициализирован\n');

    // 4. Отправить запрос к Claude
    console.log('💭 Шаг 3: Отправка документа Claude для анализа...');
    console.log('   ⏳ Ожидание ответа...\n');
    const startTime = Date.now();

    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      temperature: 0, // Детерминированный вывод для парсинга
      messages: [
        {
          role: 'user',
          content: `${CLAUDE_PARSING_PROMPT}\n\n--- ТЕКСТ ДОКУМЕНТА ---\n\n${documentText}`
        }
      ]
    });

    const duration = Date.now() - startTime;
    console.log(`   ✅ Ответ получен за ${(duration / 1000).toFixed(2)}s\n`);

    // 5. Извлечь JSON из ответа
    console.log('📊 Шаг 4: Парсинг JSON ответа...');
    const responseText = message.content[0].text;

    // Убрать markdown блоки если есть
    let jsonText = responseText.trim();
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```json?\n/, '').replace(/\n```$/, '');
    }

    const parsedData = JSON.parse(jsonText);
    console.log('   ✅ JSON успешно распарсен\n');

    // 6. Вывести результаты
    console.log('='.repeat(80));
    console.log('📋 РЕЗУЛЬТАТЫ ПАРСИНГА');
    console.log('='.repeat(80));

    console.log(`\n🔢 Протокол: №${parsedData.protocolNumber} от ${parsedData.protocolDate}`);
    console.log(`👤 Заказчик: ${parsedData.client.fullName}`);
    if (parsedData.client.contact) {
      console.log(`📞 Контакт: ${parsedData.client.contact}`);
    }

    console.log(`\n💧 Источник воды: ${parsedData.sample.waterSource.type}`);
    if (parsedData.sample.waterSource.depth) {
      console.log(`📏 Глубина скважины: ${parsedData.sample.waterSource.depth} м`);
    }

    console.log(`📅 Дата отбора: ${parsedData.sample.samplingDate}`);
    console.log(`🔬 Дата испытаний: ${parsedData.sample.testingDate}`);

    console.log(`\n🧪 Параметры воды (${parsedData.parameters.length} показателей):\n`);

    let nonCompliantCount = 0;
    parsedData.parameters.forEach((param, index) => {
      const status = param.compliance?.isCompliant === false ? '❌' : '✅';
      const exceed = param.compliance?.exceedsByFactor
        ? ` (⚠️  превышение в ${param.compliance.exceedsByFactor}x)`
        : '';

      if (param.compliance?.isCompliant === false) nonCompliantCount++;

      const valueText = param.flags?.isLessThan
        ? `<${param.measuredValue}`
        : param.measuredValue;

      console.log(`   ${index + 1}. ${status} ${param.displayName}: ${valueText} ${param.unit}${exceed}`);
    });

    if (nonCompliantCount > 0) {
      console.log(`\n   ⚠️  Найдено ${nonCompliantCount} параметр(ов) с превышением нормативов`);
    }

    if (parsedData.metadata.responsiblePerson) {
      console.log(`\n👨‍🔬 Ответственный: ${parsedData.metadata.responsiblePerson} (${parsedData.metadata.responsiblePosition || 'N/A'})`);
    }

    if (parsedData.metadata.sanpinReference) {
      console.log(`📖 Норматив: ${parsedData.metadata.sanpinReference}`);
    }

    // 7. Сохранить результат в файл
    const outputFileName = path.basename(filePath, '.docx') + '_parsed.json';
    const outputPath = path.join('docs', outputFileName);
    fs.writeFileSync(outputPath, JSON.stringify(parsedData, null, 2), 'utf-8');

    console.log(`\n💾 Результат сохранен: ${outputPath}`);

    // 8. Статистика использования и стоимость
    console.log('\n' + '='.repeat(80));
    console.log('💰 СТАТИСТИКА И СТОИМОСТЬ');
    console.log('='.repeat(80));

    const inputTokens = message.usage.input_tokens;
    const outputTokens = message.usage.output_tokens;

    console.log(`\n📊 Токены:`);
    console.log(`   Входные:  ${inputTokens.toLocaleString()}`);
    console.log(`   Выходные: ${outputTokens.toLocaleString()}`);
    console.log(`   Всего:    ${(inputTokens + outputTokens).toLocaleString()}`);

    // Claude 3.5 Sonnet цены (на 2024)
    const inputCost = (inputTokens / 1000000) * 3;   // $3 за 1M входных токенов
    const outputCost = (outputTokens / 1000000) * 15; // $15 за 1M выходных токенов
    const totalCost = inputCost + outputCost;

    console.log(`\n💵 Стоимость:`);
    console.log(`   Входные токены:  $${inputCost.toFixed(5)}`);
    console.log(`   Выходные токены: $${outputCost.toFixed(5)}`);
    console.log(`   ИТОГО:           $${totalCost.toFixed(5)} (~${(totalCost * 100).toFixed(3)}₽ по курсу 100₽/$)`);

    console.log(`\n⏱️  Время обработки: ${(duration / 1000).toFixed(2)}s`);

    // Экстраполяция на весь объем
    const totalFiles = 600; // Примерное количество файлов
    const estimatedTotalCost = totalCost * totalFiles;

    console.log(`\n📈 Оценка для обработки всех файлов:`);
    console.log(`   Файлов в blanks: ~${totalFiles}`);
    console.log(`   Общая стоимость: ~$${estimatedTotalCost.toFixed(2)} (~${(estimatedTotalCost * 100).toFixed(0)}₽)`);
    console.log(`   Время обработки: ~${((duration / 1000) * totalFiles / 60).toFixed(1)} минут`);

    console.log('\n' + '='.repeat(80) + '\n');

    return parsedData;

  } catch (error) {
    console.error('\n❌ ОШИБКА:', error.message);
    if (error.response) {
      console.error('Детали:', JSON.stringify(error.response.data, null, 2));
    }
    if (error.stack) {
      console.error('\nStack trace:', error.stack);
    }
    throw error;
  }
}

async function main() {
  // Получить путь к файлу из аргументов
  const filePath = process.argv[2];

  if (!filePath) {
    console.error('\n❌ Использование: node scripts/test-claude-parsing.js "путь/к/файлу.docx"\n');
    console.error('Примеры:');
    console.error('  node scripts/test-claude-parsing.js "blanks/6984 Ступино ТЦ Компас (Волков А.) от 10.07.2020 г..docx"');
    console.error('  node scripts/test-claude-parsing.js "blanks/10618 Чехов ТЦ Карусель (Созыкин В.В.) от 05.01.2022 г..docx"');
    console.error('\n💡 Не забудьте установить ANTHROPIC_API_KEY:');
    console.error('  Windows: set ANTHROPIC_API_KEY=your-api-key-here');
    console.error('  Linux/Mac: export ANTHROPIC_API_KEY=your-api-key-here\n');
    process.exit(1);
  }

  if (!fs.existsSync(filePath)) {
    console.error(`\n❌ Файл не найден: ${filePath}\n`);
    process.exit(1);
  }

  await parseWithClaude(filePath);
}

main().catch(console.error);
