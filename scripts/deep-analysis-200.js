/**
 * Глубокий анализ 200 .docx файлов
 * Использование: node scripts/deep-analysis-200.js
 */

const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

// Список файлов для анализа (200 файлов)
const filesToAnalyze = fs.readFileSync(path.join(__dirname, 'random_files_200.txt'), 'utf-8')
  .split('\n')
  .filter(f => f.trim());

// Статистика
const stats = {
  totalFiles: 0,
  successfullyParsed: 0,
  failed: 0,

  // Даты и годы
  filenameDates: [],
  documentDates: [],
  years: {},

  // Телефоны
  phones: [],
  phoneFormats: {},
  filesWithPhones: 0,
  filesWithoutPhones: 0,

  // Адреса
  addresses: [],
  addressPatterns: {},
  filesWithAddress: 0,
  filesWithOnlyPhone: 0,

  // Территория
  territories: {},
  locations: {},

  // Параметры воды
  parameterCounts: {},
  uniqueParameters: new Set(),

  // Проблемные случаи
  filesWithoutDate: [],
  filesWithoutTerritory: [],
  filesWithMultiplePhones: [],

  // Детальные данные для отчета (увеличим до 10)
  detailedExamples: [],

  errors: []
};

/**
 * Парсинг имени файла
 */
function parseFilename(fileName) {
  const result = {
    protocolNumber: null,
    territory: null,
    location: null,
    clientName: null,
    date: null,
    year: null,
    fullLocation: null
  };

  // Номер протокола
  const protocolMatch = fileName.match(/^(\d+)/);
  if (protocolMatch) {
    result.protocolNumber = protocolMatch[1];
  }

  // Дата
  const dateMatch = fileName.match(/от\s+(\d{2})\.(\d{2})\.(\d{4})/);
  if (dateMatch) {
    const day = dateMatch[1];
    const month = dateMatch[2];
    const year = dateMatch[3];
    result.date = `${year}-${month}-${day}`;
    result.year = year;
  }

  // Территория и локация
  const locationMatch = fileName.match(/^\d+\s+(.+?)\s+\((.+?)\)\s+от/);
  if (locationMatch) {
    const fullLocation = locationMatch[1].trim();
    result.fullLocation = fullLocation;

    const parts = fullLocation.split(/\s+/);
    if (parts.length >= 2) {
      result.territory = parts[0];
      result.location = parts.slice(1).join(' ');
    } else {
      result.territory = fullLocation;
    }

    result.clientName = locationMatch[2].trim();
  }

  return result;
}

/**
 * Извлечение телефонов
 */
function extractPhones(text) {
  const phones = [];
  const patterns = [
    /8\s*\d{3}\s*\d{3}\s*\d{2}\s*\d{2}/g,
    /\+7\s*\d{3}\s*\d{3}\s*\d{2}\s*\d{2}/g,
    /8\(\d{3}\)\d{3}-\d{2}-\d{2}/g,
    /\d{11}/g,
    /8-\d{3}-\d{3}-\d{2}-\d{2}/g,
  ];

  const found = new Set();

  patterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(phone => {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 11 && cleaned.startsWith('8') && !found.has(cleaned)) {
          found.add(cleaned);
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
 * Извлечение адреса
 */
function extractAddress(text) {
  const addresses = [];

  // Секция адреса
  const addressSectionMatch = text.match(/Адрес объекта исследования[:\s]+(.*?)(?:\n|Объект исследования)/i);
  if (addressSectionMatch) {
    const addressText = addressSectionMatch[1].trim();
    if (addressText.length > 0 && addressText.length < 500) {
      // Проверить, является ли адрес только телефоном
      const isOnlyPhone = /^[8+]?\d{10,11}$/.test(addressText.replace(/\s/g, ''));

      addresses.push({
        type: isOnlyPhone ? 'only_phone' : 'from_section',
        value: addressText,
        isOnlyPhone: isOnlyPhone
      });
    }
  }

  // Паттерны адресов
  const addressPatterns = [
    /г\.\s*[А-Яа-я]+,?\s+[А-Яа-я\s]+,?\s+\d+/g,
    /[А-Яа-я]+\s+обл\.,?\s+[А-Яа-я\s]+/g,
  ];

  addressPatterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(addr => {
        addresses.push({
          type: 'pattern_match',
          value: addr,
          isOnlyPhone: false
        });
      });
    }
  });

  return addresses;
}

/**
 * Извлечение параметров воды
 */
function extractParameters(text) {
  const commonParams = [
    'Температура',
    'Запах',
    'Водородный показатель',
    'Цветность',
    'Мутность',
    'Электропровод',
    'Общая минерализация',
    'сухой остаток',
    'Жесткость общая',
    'Магний',
    'Окисляемость',
    'Железо',
    'Марганец',
    'Сульфиды',
    'Сероводород',
    'Нитраты',
    'Фториды',
    'Аммиак',
    'Хлориды',
    'Сульфаты',
    'Нитриты'
  ];

  const found = [];

  commonParams.forEach(param => {
    const regex = new RegExp(param, 'gi');
    if (regex.test(text)) {
      found.push(param);
    }
  });

  return found;
}

/**
 * Анализ одного файла
 */
async function analyzeFile(fileName) {
  const filePath = path.join('blanks', fileName);

  try {
    const fileInfo = parseFilename(fileName);
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value;

    // Дата из документа
    const protocolDateMatch = text.match(/Протокол исследований\s+№\s*\d+\s+от\s+(\d{2})\.(\d{2})\.(\d{4})/);
    let documentDate = null;
    if (protocolDateMatch) {
      documentDate = `${protocolDateMatch[3]}-${protocolDateMatch[2]}-${protocolDateMatch[1]}`;
    }

    // Телефоны
    const phones = extractPhones(text);

    // Адреса
    const addresses = extractAddress(text);

    // Параметры
    const parameters = extractParameters(text);

    // Статистика
    if (fileInfo.year) {
      stats.years[fileInfo.year] = (stats.years[fileInfo.year] || 0) + 1;
      stats.filenameDates.push({
        fileName: fileName,
        date: fileInfo.date,
        year: fileInfo.year
      });
    } else {
      stats.filesWithoutDate.push(fileName);
    }

    if (documentDate) {
      stats.documentDates.push({
        fileName: fileName,
        date: documentDate
      });
    }

    if (fileInfo.territory) {
      stats.territories[fileInfo.territory] = (stats.territories[fileInfo.territory] || 0) + 1;
    } else {
      stats.filesWithoutTerritory.push(fileName);
    }

    if (fileInfo.location) {
      stats.locations[fileInfo.location] = (stats.locations[fileInfo.location] || 0) + 1;
    }

    // Телефоны
    if (phones.length > 0) {
      stats.filesWithPhones++;
      if (phones.length > 2) {
        stats.filesWithMultiplePhones.push({ fileName, count: phones.length });
      }
    } else {
      stats.filesWithoutPhones++;
    }

    phones.forEach(phone => {
      stats.phones.push({ fileName: fileName, ...phone });
      stats.phoneFormats[phone.format] = (stats.phoneFormats[phone.format] || 0) + 1;
    });

    // Адреса
    const hasOnlyPhone = addresses.some(addr => addr.isOnlyPhone);
    const hasRealAddress = addresses.some(addr => !addr.isOnlyPhone && addr.value.length > 10);

    if (hasOnlyPhone && !hasRealAddress) {
      stats.filesWithOnlyPhone++;
    } else if (hasRealAddress) {
      stats.filesWithAddress++;
    }

    addresses.forEach(addr => {
      stats.addresses.push({ fileName: fileName, ...addr });
      stats.addressPatterns[addr.type] = (stats.addressPatterns[addr.type] || 0) + 1;
    });

    // Параметры
    parameters.forEach(param => {
      stats.uniqueParameters.add(param);
      stats.parameterCounts[param] = (stats.parameterCounts[param] || 0) + 1;
    });

    // Детальный пример для первых 10 файлов
    if (stats.detailedExamples.length < 10) {
      stats.detailedExamples.push({
        fileName: fileName,
        fileInfo: fileInfo,
        documentDate: documentDate,
        phones: phones,
        addresses: addresses,
        parameters: parameters,
        textSample: text.substring(0, 1000)
      });
    }

    stats.successfullyParsed++;
    return {
      success: true,
      phones: phones.length,
      addresses: addresses.length,
      parameters: parameters.length,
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
      console.log(`✅ ${result.year || 'N/A'} | ${result.territory || 'N/A'} | tel:${result.phones} addr:${result.addresses} par:${result.parameters}`);
    } else {
      console.log(`❌ ${result.error}`);
    }
  }

  // Вывод статистики
  console.log('\n' + '='.repeat(100));
  console.log('📈 РЕЗУЛЬТАТЫ АНАЛИЗА 200 ФАЙЛОВ');
  console.log('='.repeat(100));

  console.log(`\n📁 Файлы:`);
  console.log(`  Всего: ${stats.totalFiles}`);
  console.log(`  Успешно: ${stats.successfullyParsed}`);
  console.log(`  Ошибки: ${stats.failed}`);

  console.log(`\n📅 Годы (из имен файлов):`);
  Object.keys(stats.years).sort().forEach(year => {
    const percentage = ((stats.years[year] / stats.successfullyParsed) * 100).toFixed(1);
    console.log(`  ${year}: ${stats.years[year]} файлов (${percentage}%)`);
  });

  console.log(`\n🌍 Территории (ТОП-15):`);
  const sortedTerritories = Object.entries(stats.territories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  sortedTerritories.forEach(([territory, count]) => {
    const percentage = ((count / stats.successfullyParsed) * 100).toFixed(1);
    console.log(`  ${territory.padEnd(30)} ${count.toString().padStart(3)} (${percentage.padStart(5)}%)`);
  });

  console.log(`\n🏢 Локации (ТОП-15):`);
  const sortedLocations = Object.entries(stats.locations)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  sortedLocations.forEach(([location, count]) => {
    const percentage = ((count / stats.successfullyParsed) * 100).toFixed(1);
    console.log(`  ${location.padEnd(35)} ${count.toString().padStart(3)} (${percentage.padStart(5)}%)`);
  });

  console.log(`\n📱 Телефоны:`);
  console.log(`  Всего найдено: ${stats.phones.length}`);
  console.log(`  Файлов с телефонами: ${stats.filesWithPhones}`);
  console.log(`  Файлов без телефонов: ${stats.filesWithoutPhones}`);
  console.log(`  Среднее на файл: ${(stats.phones.length / stats.successfullyParsed).toFixed(2)}`);
  console.log(`\n  Форматы:`);
  Object.entries(stats.phoneFormats).forEach(([format, count]) => {
    const percentage = ((count / stats.phones.length) * 100).toFixed(1);
    console.log(`    ${format.padEnd(20)} ${count.toString().padStart(3)} (${percentage.padStart(5)}%)`);
  });

  console.log(`\n🏠 Адреса:`);
  console.log(`  Всего найдено: ${stats.addresses.length}`);
  console.log(`  Файлов с полным адресом: ${stats.filesWithAddress}`);
  console.log(`  Файлов с ТОЛЬКО телефоном вместо адреса: ${stats.filesWithOnlyPhone}`);
  const noAddressCount = stats.successfullyParsed - stats.filesWithAddress - stats.filesWithOnlyPhone;
  console.log(`  Файлов без адреса: ${noAddressCount}`);
  console.log(`\n  Типы:`);
  Object.entries(stats.addressPatterns).forEach(([type, count]) => {
    const percentage = ((count / stats.addresses.length) * 100).toFixed(1);
    console.log(`    ${type.padEnd(20)} ${count.toString().padStart(3)} (${percentage.padStart(5)}%)`);
  });

  console.log(`\n🔬 Параметры воды:`);
  console.log(`  Уникальных параметров: ${stats.uniqueParameters.size}`);
  console.log(`\n  Встречаемость (ТОП-17):`);
  const sortedParams = Object.entries(stats.parameterCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 17);
  sortedParams.forEach(([param, count]) => {
    const percentage = ((count / stats.successfullyParsed) * 100).toFixed(1);
    console.log(`    ${param.padEnd(35)} ${count.toString().padStart(3)} (${percentage.padStart(6)}%)`);
  });

  console.log(`\n⚠️ Проблемные случаи:`);
  console.log(`  Файлов без даты в имени: ${stats.filesWithoutDate.length}`);
  console.log(`  Файлов без территории в имени: ${stats.filesWithoutTerritory.length}`);
  console.log(`  Файлов с >2 телефонами: ${stats.filesWithMultiplePhones.length}`);

  if (stats.errors.length > 0) {
    console.log(`\n❌ Ошибки при обработке:`);
    stats.errors.forEach(err => {
      console.log(`  ${err.file}: ${err.error}`);
    });
  }

  console.log('\n' + '='.repeat(100));
  console.log('✅ Анализ завершен!');
  console.log('='.repeat(100) + '\n');

  // Сохранить статистику
  const statsFile = 'docs/deep-analysis-stats-200.json';
  fs.writeFileSync(statsFile, JSON.stringify({
    ...stats,
    uniqueParameters: Array.from(stats.uniqueParameters)
  }, null, 2));
  console.log(`📄 Статистика сохранена в: ${statsFile}\n`);

  // Создать краткий отчет
  createSummaryReport();
}

/**
 * Создание краткого отчета для сравнения
 */
function createSummaryReport() {
  let report = `# Анализ 200 случайных файлов\n\n`;
  report += `**Дата:** ${new Date().toISOString().split('T')[0]}\n\n`;
  report += `---\n\n`;

  report += `## Основные показатели\n\n`;
  report += `| Метрика | Значение |\n`;
  report += `|---------|----------|\n`;
  report += `| Всего файлов | ${stats.totalFiles} |\n`;
  report += `| Успешно обработано | ${stats.successfullyParsed} (${((stats.successfullyParsed/stats.totalFiles)*100).toFixed(1)}%) |\n`;
  report += `| Ошибки | ${stats.failed} |\n`;
  report += `| Файлов с телефонами | ${stats.filesWithPhones} (${((stats.filesWithPhones/stats.successfullyParsed)*100).toFixed(1)}%) |\n`;
  report += `| Файлов с полным адресом | ${stats.filesWithAddress} (${((stats.filesWithAddress/stats.successfullyParsed)*100).toFixed(1)}%) |\n`;
  report += `| Файлов с ТОЛЬКО телефоном | ${stats.filesWithOnlyPhone} (${((stats.filesWithOnlyPhone/stats.successfullyParsed)*100).toFixed(1)}%) |\n`;

  report += `\n## Годы\n\n`;
  report += `| Год | Количество | Процент |\n`;
  report += `|-----|------------|----------|\n`;
  Object.keys(stats.years).sort().forEach(year => {
    const percentage = ((stats.years[year] / stats.successfullyParsed) * 100).toFixed(1);
    report += `| ${year} | ${stats.years[year]} | ${percentage}% |\n`;
  });

  report += `\n## ТОП-10 территорий\n\n`;
  report += `| Территория | Количество | Процент |\n`;
  report += `|------------|------------|----------|\n`;
  const topTerr = Object.entries(stats.territories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  topTerr.forEach(([territory, count]) => {
    const percentage = ((count / stats.successfullyParsed) * 100).toFixed(1);
    report += `| ${territory} | ${count} | ${percentage}% |\n`;
  });

  const reportFile = 'docs/ANALYSIS_200_SUMMARY.md';
  fs.writeFileSync(reportFile, report);
  console.log(`📄 Краткий отчет создан: ${reportFile}\n`);
}

main().catch(console.error);
