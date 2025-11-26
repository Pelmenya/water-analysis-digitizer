/**
 * Глубокий анализ .docx файлов с фокусом на:
 * - Корректное извлечение дат из имен файлов
 * - Извлечение телефонов
 * - Извлечение адресов
 * - Территориальная принадлежность из имени файла
 *
 * Использование: node scripts/deep-analysis.js
 */

const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

// Список файлов для анализа
const filesToAnalyze = fs.readFileSync(path.join(__dirname, 'random_files.txt'), 'utf-8')
  .split('\n')
  .filter(f => f.trim());

// Статистика
const stats = {
  totalFiles: 0,
  successfullyParsed: 0,
  failed: 0,

  // Даты и годы
  filenameDates: [],        // Даты из имен файлов
  documentDates: [],        // Даты из содержимого
  years: {},                // Распределение по годам

  // Телефоны
  phones: [],               // Все найденные телефоны
  phoneFormats: {},         // Форматы телефонов

  // Адреса
  addresses: [],            // Все найденные адреса
  addressPatterns: {},      // Паттерны адресов

  // Территория из имени файла
  territories: {},          // Города/районы из имен файлов
  locations: {},            // Конкретные локации (ТЦ, офисы)

  // Детальные данные для отчета
  detailedExamples: [],

  errors: []
};

/**
 * Парсинг имени файла
 */
function parseFilename(fileName) {
  const result = {
    protocolNumber: null,
    territory: null,      // Город/район
    location: null,       // ТЦ/офис
    clientName: null,
    date: null,
    year: null,
    fullLocation: null    // Полная локация для адреса
  };

  // Извлечь номер протокола (первые цифры)
  const protocolMatch = fileName.match(/^(\d+)/);
  if (protocolMatch) {
    result.protocolNumber = protocolMatch[1];
  }

  // Извлечь дату из имени файла (формат: от ДД.ММ.ГГГГ)
  const dateMatch = fileName.match(/от\s+(\d{2})\.(\d{2})\.(\d{4})/);
  if (dateMatch) {
    const day = dateMatch[1];
    const month = dateMatch[2];
    const year = dateMatch[3];
    result.date = `${year}-${month}-${day}`;
    result.year = year;
  }

  // Извлечь территорию и локацию
  // Паттерн: "Город Локация (Клиент) от Дата"
  const locationMatch = fileName.match(/^\d+\s+(.+?)\s+\((.+?)\)\s+от/);
  if (locationMatch) {
    const fullLocation = locationMatch[1].trim();
    result.fullLocation = fullLocation;

    // Попробовать разделить на город и место
    const parts = fullLocation.split(/\s+/);
    if (parts.length >= 2) {
      result.territory = parts[0]; // Первое слово - город
      result.location = parts.slice(1).join(' '); // Остальное - локация
    } else {
      result.territory = fullLocation;
    }

    result.clientName = locationMatch[2].trim();
  }

  return result;
}

/**
 * Извлечение телефонов из текста
 */
function extractPhones(text) {
  const phones = [];

  // Различные форматы российских номеров
  const patterns = [
    /8\s*\d{3}\s*\d{3}\s*\d{2}\s*\d{2}/g,           // 8 925 803 78 14
    /\+7\s*\d{3}\s*\d{3}\s*\d{2}\s*\d{2}/g,         // +7 925 803 78 14
    /8\(\d{3}\)\d{3}-\d{2}-\d{2}/g,                 // 8(925)803-78-14
    /\d{11}/g,                                       // 89258037814
    /8-\d{3}-\d{3}-\d{2}-\d{2}/g,                   // 8-925-803-78-14
  ];

  patterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(phone => {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 11 && cleaned.startsWith('8')) {
          phones.push({
            original: phone,
            cleaned: cleaned,
            format: detectPhoneFormat(phone)
          });
        }
      });
    }
  });

  return phones;
}

function detectPhoneFormat(phone) {
  if (/^\d{11}$/.test(phone)) return 'compact';
  if (/\d{3}\s+\d{3}\s+\d{2}\s+\d{2}/.test(phone)) return 'spaced';
  if (/\(\d{3}\)/.test(phone)) return 'parentheses';
  if (/-/.test(phone)) return 'dashed';
  return 'unknown';
}

/**
 * Извлечение адреса из текста
 */
function extractAddress(text) {
  const addresses = [];

  // Ищем раздел "Адрес объекта исследования"
  const addressSectionMatch = text.match(/Адрес объекта исследования[:\s]+(.*?)(?:\n|Объект исследования)/i);
  if (addressSectionMatch) {
    const addressText = addressSectionMatch[1].trim();
    if (addressText.length > 0 && addressText.length < 500) {
      addresses.push({
        type: 'from_section',
        value: addressText
      });
    }
  }

  // Ищем паттерны адресов
  const addressPatterns = [
    /г\.\s*[А-Яа-я]+,?\s+[А-Яа-я\s]+,?\s+\d+/g,    // г. Москва, ул. Ленина, 10
    /[А-Яа-я]+\s+обл\.,?\s+[А-Яа-я\s]+/g,          // Московская обл., г. Химки
  ];

  addressPatterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(addr => {
        addresses.push({
          type: 'pattern_match',
          value: addr
        });
      });
    }
  });

  return addresses;
}

/**
 * Анализ одного файла
 */
async function analyzeFile(fileName) {
  const filePath = path.join('blanks', fileName);

  try {
    // Парсинг имени файла
    const fileInfo = parseFilename(fileName);

    // Чтение документа
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value;

    // Извлечение даты протокола из документа
    const protocolDateMatch = text.match(/Протокол исследований\s+№\s*\d+\s+от\s+(\d{2})\.(\d{2})\.(\d{4})/);
    let documentDate = null;
    if (protocolDateMatch) {
      const day = protocolDateMatch[1];
      const month = protocolDateMatch[2];
      const year = protocolDateMatch[3];
      documentDate = `${year}-${month}-${day}`;
    }

    // Извлечение телефонов
    const phones = extractPhones(text);

    // Извлечение адресов
    const addresses = extractAddress(text);

    // Собираем статистику
    if (fileInfo.year) {
      stats.years[fileInfo.year] = (stats.years[fileInfo.year] || 0) + 1;
      stats.filenameDates.push({
        fileName: fileName,
        date: fileInfo.date,
        year: fileInfo.year
      });
    }

    if (documentDate) {
      stats.documentDates.push({
        fileName: fileName,
        date: documentDate
      });
    }

    if (fileInfo.territory) {
      stats.territories[fileInfo.territory] = (stats.territories[fileInfo.territory] || 0) + 1;
    }

    if (fileInfo.location) {
      stats.locations[fileInfo.location] = (stats.locations[fileInfo.location] || 0) + 1;
    }

    phones.forEach(phone => {
      stats.phones.push({
        fileName: fileName,
        ...phone
      });
      stats.phoneFormats[phone.format] = (stats.phoneFormats[phone.format] || 0) + 1;
    });

    addresses.forEach(addr => {
      stats.addresses.push({
        fileName: fileName,
        ...addr
      });
      stats.addressPatterns[addr.type] = (stats.addressPatterns[addr.type] || 0) + 1;
    });

    // Детальный пример для первых 5 файлов
    if (stats.detailedExamples.length < 5) {
      stats.detailedExamples.push({
        fileName: fileName,
        fileInfo: fileInfo,
        documentDate: documentDate,
        phones: phones,
        addresses: addresses,
        textSample: text.substring(0, 800) // Первые 800 символов
      });
    }

    stats.successfullyParsed++;
    return {
      success: true,
      phones: phones.length,
      addresses: addresses.length,
      territory: fileInfo.territory,
      year: fileInfo.year
    };

  } catch (error) {
    stats.failed++;
    stats.errors.push({ file: fileName, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Главная функция
 */
async function main() {
  console.log(`\n📊 Глубокий анализ ${filesToAnalyze.length} файлов...\n`);

  stats.totalFiles = filesToAnalyze.length;

  for (let i = 0; i < filesToAnalyze.length; i++) {
    const fileName = filesToAnalyze[i];
    process.stdout.write(`[${i + 1}/${filesToAnalyze.length}] ${fileName.substring(0, 40)}... `);

    const result = await analyzeFile(fileName);

    if (result.success) {
      console.log(`✅ ${result.year} | ${result.territory} | tel:${result.phones} addr:${result.addresses}`);
    } else {
      console.log(`❌ ${result.error}`);
    }
  }

  // Вывод статистики
  console.log('\n' + '='.repeat(80));
  console.log('📈 РЕЗУЛЬТАТЫ ГЛУБОКОГО АНАЛИЗА');
  console.log('='.repeat(80));

  console.log(`\n📁 Файлы:`);
  console.log(`  Всего: ${stats.totalFiles}`);
  console.log(`  Успешно: ${stats.successfullyParsed}`);
  console.log(`  Ошибки: ${stats.failed}`);

  console.log(`\n📅 Годы (из имен файлов):`);
  Object.keys(stats.years).sort().forEach(year => {
    console.log(`  ${year}: ${stats.years[year]} файлов`);
  });

  console.log(`\n🌍 Территории (города/районы):`);
  const sortedTerritories = Object.entries(stats.territories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  sortedTerritories.forEach(([territory, count]) => {
    console.log(`  ${territory.padEnd(25)} ${count}`);
  });

  console.log(`\n🏢 Локации (ТЦ, офисы):`);
  const sortedLocations = Object.entries(stats.locations)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  sortedLocations.forEach(([location, count]) => {
    console.log(`  ${location.padEnd(30)} ${count}`);
  });

  console.log(`\n📱 Телефоны:`);
  console.log(`  Всего найдено: ${stats.phones.length}`);
  console.log(`  Форматы:`);
  Object.entries(stats.phoneFormats).forEach(([format, count]) => {
    console.log(`    ${format.padEnd(20)} ${count}`);
  });

  if (stats.phones.length > 0) {
    console.log(`\n  Примеры телефонов:`);
    stats.phones.slice(0, 5).forEach(phone => {
      console.log(`    ${phone.original} → ${phone.cleaned} (${phone.format})`);
    });
  }

  console.log(`\n🏠 Адреса:`);
  console.log(`  Всего найдено: ${stats.addresses.length}`);
  console.log(`  Типы:`);
  Object.entries(stats.addressPatterns).forEach(([type, count]) => {
    console.log(`    ${type.padEnd(20)} ${count}`);
  });

  if (stats.addresses.length > 0) {
    console.log(`\n  Примеры адресов:`);
    stats.addresses.slice(0, 5).forEach(addr => {
      console.log(`    [${addr.type}] ${addr.value.substring(0, 60)}`);
    });
  }

  if (stats.errors.length > 0) {
    console.log(`\n❌ Ошибки при обработке:`);
    stats.errors.forEach(err => {
      console.log(`  ${err.file}: ${err.error}`);
    });
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ Анализ завершен!');
  console.log('='.repeat(80) + '\n');

  // Сохранить детальную статистику
  const statsFile = 'docs/deep-analysis-stats.json';
  fs.writeFileSync(statsFile, JSON.stringify(stats, null, 2));
  console.log(`📄 Статистика сохранена в: ${statsFile}\n`);

  // Создать детальный отчет
  createDetailedReport();
}

/**
 * Создание детального отчета
 */
function createDetailedReport() {
  let report = `# Детальный анализ протоколов анализа воды\n\n`;
  report += `**Дата:** ${new Date().toISOString().split('T')[0]}\n`;
  report += `**Файлов проанализировано:** ${stats.successfullyParsed}\n\n`;
  report += `---\n\n`;

  report += `## 📅 Исправление парсинга дат\n\n`;
  report += `**Проблема:** Годы извлекались из номера протокола вместо даты файла.\n\n`;
  report += `**Решение:** Извлечение даты из имени файла по паттерну "от ДД.ММ.ГГГГ".\n\n`;
  report += `**Результаты:**\n\n`;
  report += `| Год | Количество файлов |\n`;
  report += `|-----|------------------|\n`;
  Object.keys(stats.years).sort().forEach(year => {
    report += `| ${year} | ${stats.years[year]} |\n`;
  });

  report += `\n---\n\n`;

  report += `## 🌍 Территориальная принадлежность\n\n`;
  report += `Из имени файла извлекается:\n`;
  report += `- **Территория** (город/район): первое слово после номера протокола\n`;
  report += `- **Локация** (ТЦ/офис): остальная часть до скобок с именем клиента\n\n`;

  report += `**ТОП-10 территорий:**\n\n`;
  report += `| Территория | Количество |\n`;
  report += `|------------|------------|\n`;
  const topTerritories = Object.entries(stats.territories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  topTerritories.forEach(([territory, count]) => {
    report += `| ${territory} | ${count} |\n`;
  });

  report += `\n**ТОП-10 локаций:**\n\n`;
  report += `| Локация | Количество |\n`;
  report += `|---------|------------|\n`;
  const topLocations = Object.entries(stats.locations)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  topLocations.forEach(([location, count]) => {
    report += `| ${location} | ${count} |\n`;
  });

  report += `\n---\n\n`;

  report += `## 📱 Анализ телефонов\n\n`;
  report += `**Всего найдено:** ${stats.phones.length} телефонов\n\n`;
  report += `**Форматы телефонов:**\n\n`;
  report += `| Формат | Количество | Пример |\n`;
  report += `|--------|------------|--------|\n`;
  Object.entries(stats.phoneFormats).forEach(([format, count]) => {
    const example = stats.phones.find(p => p.format === format);
    report += `| ${format} | ${count} | ${example ? example.original : '-'} |\n`;
  });

  report += `\n---\n\n`;

  report += `## 🏠 Анализ адресов\n\n`;
  report += `**Всего найдено:** ${stats.addresses.length} адресов\n\n`;

  if (stats.addresses.length > 0) {
    report += `**Примеры найденных адресов:**\n\n`;
    stats.addresses.slice(0, 10).forEach((addr, idx) => {
      report += `${idx + 1}. **[${addr.type}]** ${addr.value}\n`;
    });
  }

  report += `\n**Рекомендация:** Если адрес отсутствует в документе, использовать территорию и локацию из имени файла.\n\n`;

  report += `---\n\n`;

  report += `## 📋 Детальные примеры\n\n`;

  stats.detailedExamples.forEach((example, idx) => {
    report += `### Пример ${idx + 1}: ${example.fileName}\n\n`;
    report += `**Информация из имени файла:**\n`;
    report += `- Номер протокола: ${example.fileInfo.protocolNumber}\n`;
    report += `- Территория: ${example.fileInfo.territory}\n`;
    report += `- Локация: ${example.fileInfo.location}\n`;
    report += `- Клиент: ${example.fileInfo.clientName}\n`;
    report += `- Дата из имени: ${example.fileInfo.date}\n`;
    report += `- Полная локация: ${example.fileInfo.fullLocation}\n\n`;

    report += `**Дата из документа:** ${example.documentDate || 'не найдена'}\n\n`;

    if (example.phones.length > 0) {
      report += `**Телефоны:**\n`;
      example.phones.forEach(phone => {
        report += `- ${phone.original} → ${phone.cleaned} (${phone.format})\n`;
      });
      report += `\n`;
    } else {
      report += `**Телефоны:** не найдены\n\n`;
    }

    if (example.addresses.length > 0) {
      report += `**Адреса:**\n`;
      example.addresses.forEach(addr => {
        report += `- [${addr.type}] ${addr.value}\n`;
      });
      report += `\n`;
    } else {
      report += `**Адреса:** не найдены\n\n`;
    }

    report += `**Начало текста документа:**\n\`\`\`\n${example.textSample}\n\`\`\`\n\n`;
    report += `---\n\n`;
  });

  report += `## 🎯 Выводы и рекомендации\n\n`;
  report += `### Извлечение даты\n`;
  report += `✅ Использовать дату из имени файла (паттерн: "от ДД.ММ.ГГГГ")\n`;
  report += `✅ Сверять с датой из документа для валидации\n\n`;

  report += `### Территориальная принадлежность\n`;
  report += `✅ Извлекать из имени файла (первое слово после номера)\n`;
  report += `✅ Сохранять полную локацию (город + ТЦ/офис)\n\n`;

  report += `### Телефоны\n`;
  report += `✅ Найдено ${stats.phones.length} телефонов в ${stats.successfullyParsed} файлах (${((stats.phones.length / stats.successfullyParsed) * 100).toFixed(1)}%)\n`;
  report += `✅ Нормализовать формат при сохранении\n\n`;

  report += `### Адреса\n`;
  report += `✅ Найдено ${stats.addresses.length} адресов в ${stats.successfullyParsed} файлах (${((stats.addresses.length / stats.successfullyParsed) * 100).toFixed(1)}%)\n`;
  report += `✅ При отсутствии адреса в документе использовать данные из имени файла\n`;
  report += `✅ Формат fallback: "[Территория] [Локация]"\n\n`;

  const reportFile = 'docs/DEEP_ANALYSIS_REPORT.md';
  fs.writeFileSync(reportFile, report);
  console.log(`📄 Детальный отчет создан: ${reportFile}\n`);
}

main().catch(console.error);
