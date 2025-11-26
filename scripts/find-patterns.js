/**
 * Поиск скрытых закономерностей в данных 200 файлов
 * Использование: node scripts/find-patterns.js
 */

const fs = require('fs');
const path = require('path');

// Загрузить статистику
const statsFile = path.join(__dirname, '..', 'docs', 'deep-analysis-stats-200.json');
const stats = JSON.parse(fs.readFileSync(statsFile, 'utf-8'));

console.log('\n🔍 ПОИСК СКРЫТЫХ ЗАКОНОМЕРНОСТЕЙ\n');
console.log('='.repeat(100));

// 1. АНАЛИЗ ПО НОМЕРАМ ПРОТОКОЛОВ
console.log('\n📊 1. АНАЛИЗ НОМЕРОВ ПРОТОКОЛОВ\n');

const protocolNumbers = stats.filenameDates
  .filter(f => f.year)
  .map(f => {
    const match = f.fileName.match(/^(\d+)/);
    return {
      number: parseInt(match ? match[1] : '0'),
      year: f.year,
      fileName: f.fileName
    };
  })
  .sort((a, b) => a.number - b.number);

const numbersByYear = {};
protocolNumbers.forEach(p => {
  if (!numbersByYear[p.year]) {
    numbersByYear[p.year] = [];
  }
  numbersByYear[p.year].push(p.number);
});

console.log('Диапазоны номеров протоколов по годам:');
Object.keys(numbersByYear).sort().forEach(year => {
  const nums = numbersByYear[year];
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const count = nums.length;
  console.log(`  ${year}: ${min.toString().padStart(5)} - ${max.toString().padStart(5)} (${count} файлов, диапазон: ${max - min})`);
});

// Средний прирост номера протокола
const avgIncrements = {};
Object.keys(numbersByYear).sort().forEach(year => {
  const nums = numbersByYear[year].sort((a, b) => a - b);
  if (nums.length > 1) {
    const increments = [];
    for (let i = 1; i < nums.length; i++) {
      increments.push(nums[i] - nums[i-1]);
    }
    const avg = increments.reduce((a, b) => a + b, 0) / increments.length;
    avgIncrements[year] = avg.toFixed(0);
  }
});

console.log('\nСредний интервал между протоколами:');
Object.keys(avgIncrements).forEach(year => {
  console.log(`  ${year}: ~${avgIncrements[year]} протоколов`);
});

// 2. ТЕРРИТОРИИ vs ПАРАМЕТРЫ
console.log('\n\n📊 2. СВЯЗЬ ТЕРРИТОРИИ И ПАРАМЕТРОВ\n');

const territoryParams = {};
stats.detailedExamples.forEach(ex => {
  const territory = ex.fileInfo.territory || 'Unknown';
  if (!territoryParams[territory]) {
    territoryParams[territory] = {
      count: 0,
      hasElectro: 0,
      hasFluorides: 0,
      paramCount: []
    };
  }
  territoryParams[territory].count++;
  territoryParams[territory].paramCount.push(ex.parameters.length);

  if (ex.parameters.includes('Электропровод')) {
    territoryParams[territory].hasElectro++;
  }
  if (ex.parameters.includes('Фториды')) {
    territoryParams[territory].hasFluorides++;
  }
});

console.log('Электропроводность по территориям (первые 10 примеров):');
Object.entries(territoryParams)
  .filter(([_, data]) => data.count >= 2)
  .sort((a, b) => (b[1].hasElectro / b[1].count) - (a[1].hasElectro / a[1].count))
  .slice(0, 10)
  .forEach(([territory, data]) => {
    const percent = ((data.hasElectro / data.count) * 100).toFixed(1);
    console.log(`  ${territory.padEnd(25)} ${data.hasElectro}/${data.count} (${percent}%)`);
  });

console.log('\nФториды по территориям (первые 10 примеров):');
Object.entries(territoryParams)
  .filter(([_, data]) => data.count >= 2)
  .sort((a, b) => (b[1].hasFluorides / b[1].count) - (a[1].hasFluorides / a[1].count))
  .slice(0, 10)
  .forEach(([territory, data]) => {
    const percent = ((data.hasFluorides / data.count) * 100).toFixed(1);
    console.log(`  ${territory.padEnd(25)} ${data.hasFluorides}/${data.count} (${percent}%)`);
  });

// 3. АНАЛИЗ ФАЙЛОВ БЕЗ ТЕЛЕФОНОВ
console.log('\n\n📊 3. ФАЙЛЫ БЕЗ ТЕЛЕФОНОВ - ПАТТЕРНЫ\n');

const filesWithoutPhones = stats.detailedExamples.filter(ex => ex.phones.length === 0);
const filesWithPhones = stats.detailedExamples.filter(ex => ex.phones.length > 0);

console.log(`Файлов без телефонов в примерах: ${filesWithoutPhones.length}`);
console.log(`Файлов с телефонами в примерах: ${filesWithPhones.length}`);

if (filesWithoutPhones.length > 0) {
  console.log('\nТерритории файлов БЕЗ телефонов:');
  const noPhoneTerritories = {};
  filesWithoutPhones.forEach(ex => {
    const territory = ex.fileInfo.territory || 'Unknown';
    noPhoneTerritories[territory] = (noPhoneTerritories[territory] || 0) + 1;
  });
  Object.entries(noPhoneTerritories)
    .sort((a, b) => b[1] - a[1])
    .forEach(([territory, count]) => {
      console.log(`  ${territory}: ${count} файлов`);
    });
}

// 4. АНАЛИЗ АДРЕСОВ
console.log('\n\n📊 4. ПАТТЕРНЫ АДРЕСОВ\n');

const addressStats = {
  onlyPhone: [],
  withLocation: [],
  fullAddress: [],
  noAddress: []
};

stats.detailedExamples.forEach(ex => {
  if (ex.addresses.length === 0) {
    addressStats.noAddress.push(ex);
  } else {
    ex.addresses.forEach(addr => {
      if (addr.isOnlyPhone) {
        addressStats.onlyPhone.push({ ...ex, address: addr });
      } else if (addr.value.length < 30) {
        addressStats.withLocation.push({ ...ex, address: addr });
      } else {
        addressStats.fullAddress.push({ ...ex, address: addr });
      }
    });
  }
});

console.log('Распределение типов адресов (в примерах):');
console.log(`  Только телефон: ${addressStats.onlyPhone.length}`);
console.log(`  С локацией (краткий): ${addressStats.withLocation.length}`);
console.log(`  Полный адрес: ${addressStats.fullAddress.length}`);
console.log(`  Без адреса: ${addressStats.noAddress.length}`);

// Примеры кратких адресов
if (addressStats.withLocation.length > 0) {
  console.log('\nПримеры КРАТКИХ адресов (возможно территория):');
  addressStats.withLocation.slice(0, 5).forEach(item => {
    console.log(`  "${item.address.value}" → ${item.fileInfo.fullLocation || 'N/A'}`);
  });
}

// 5. ВРЕМЕННЫЕ ПАТТЕРНЫ
console.log('\n\n📊 5. ВРЕМЕННЫЕ ЗАКОНОМЕРНОСТИ\n');

const monthlyDistribution = {};
stats.filenameDates.forEach(f => {
  if (f.date) {
    const month = f.date.substring(0, 7); // YYYY-MM
    monthlyDistribution[month] = (monthlyDistribution[month] || 0) + 1;
  }
});

console.log('Распределение по месяцам (первые 10):');
Object.entries(monthlyDistribution)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10)
  .forEach(([month, count]) => {
    console.log(`  ${month}: ${count} файлов`);
  });

// Сезонность
const seasons = {
  'Зима': 0,
  'Весна': 0,
  'Лето': 0,
  'Осень': 0
};

stats.filenameDates.forEach(f => {
  if (f.date) {
    const month = parseInt(f.date.substring(5, 7));
    if (month >= 12 || month <= 2) seasons['Зима']++;
    else if (month >= 3 && month <= 5) seasons['Весна']++;
    else if (month >= 6 && month <= 8) seasons['Лето']++;
    else seasons['Осень']++;
  }
});

console.log('\nСезонное распределение:');
Object.entries(seasons).forEach(([season, count]) => {
  const percent = ((count / stats.successfullyParsed) * 100).toFixed(1);
  console.log(`  ${season}: ${count} файлов (${percent}%)`);
});

// 6. АНОМАЛИИ И ОСОБЫЕ СЛУЧАИ
console.log('\n\n📊 6. АНОМАЛИИ И ОСОБЫЕ СЛУЧАИ\n');

// Файл из 2025
const future = stats.filenameDates.filter(f => f.year === '2025');
if (future.length > 0) {
  console.log('⚠️ Файлы из БУДУЩЕГО (2025):');
  future.forEach(f => {
    console.log(`  ${f.fileName}`);
  });
}

// Файлы с 17 параметрами (новый стандарт?)
const with17params = stats.detailedExamples.filter(ex => ex.parameters.length === 17);
if (with17params.length > 0) {
  console.log(`\n✨ Файлы с 17 параметрами (новый стандарт?): ${with17params.length}`);
  with17params.slice(0, 3).forEach(ex => {
    console.log(`  ${ex.fileName} (${ex.fileInfo.year})`);
  });
}

// Файлы с множественными адресами
const multiAddr = stats.detailedExamples.filter(ex => ex.addresses.length > 1);
if (multiAddr.length > 0) {
  console.log(`\n🔗 Файлы с несколькими адресами: ${multiAddr.length}`);
  multiAddr.forEach(ex => {
    console.log(`  ${ex.fileName}: ${ex.addresses.length} адресов`);
  });
}

// Проблемные имена файлов
console.log('\n⚠️ Проблемные форматы имен файлов:');
const problematic = stats.filesWithoutDate.concat(stats.filesWithoutTerritory);
if (problematic.length > 0) {
  problematic.forEach(fileName => {
    console.log(`  ${fileName}`);
  });
} else {
  console.log('  Не найдено');
}

// 7. КОРРЕЛЯЦИИ
console.log('\n\n📊 7. КОРРЕЛЯЦИИ И СВЯЗИ\n');

// ИП vs обычные клиенты
const ipFiles = stats.detailedExamples.filter(ex => ex.fileInfo.territory === 'ИП');
const regularFiles = stats.detailedExamples.filter(ex => ex.fileInfo.territory !== 'ИП');

const ipWithPhone = ipFiles.filter(ex => ex.phones.length > 0).length;
const regularWithPhone = regularFiles.filter(ex => ex.phones.length > 0).length;

console.log('ИП vs Обычные клиенты (в примерах):');
console.log(`  ИП с телефонами: ${ipWithPhone}/${ipFiles.length} (${((ipWithPhone/ipFiles.length)*100).toFixed(1)}%)`);
console.log(`  Обычные с телефонами: ${regularWithPhone}/${regularFiles.length} (${((regularWithPhone/regularFiles.length)*100).toFixed(1)}%)`);

const ipWithFullAddr = ipFiles.filter(ex =>
  ex.addresses.some(a => !a.isOnlyPhone && a.value.length > 20)
).length;
const regularWithFullAddr = regularFiles.filter(ex =>
  ex.addresses.some(a => !a.isOnlyPhone && a.value.length > 20)
).length;

console.log(`  ИП с полными адресами: ${ipWithFullAddr}/${ipFiles.length} (${((ipWithFullAddr/ipFiles.length)*100).toFixed(1)}%)`);
console.log(`  Обычные с полными адресами: ${regularWithFullAddr}/${regularFiles.length} (${((regularWithFullAddr/regularFiles.length)*100).toFixed(1)}%)`);

// 8. УНИКАЛЬНЫЕ ЛОКАЦИИ
console.log('\n\n📊 8. НЕОБЫЧНЫЕ И РЕДКИЕ ЛОКАЦИИ\n');

const locationCounts = Object.entries(stats.locations)
  .sort((a, b) => a[1] - b[1]);

console.log('Локации с 1 файлом (редкие):');
locationCounts
  .filter(([_, count]) => count === 1)
  .slice(0, 10)
  .forEach(([location, count]) => {
    console.log(`  ${location}`);
  });

console.log('\n='.repeat(100));
console.log('\n✅ Анализ закономерностей завершен!\n');

// Сохранить результаты
const report = {
  protocolNumberRanges: numbersByYear,
  avgIncrementsByYear: avgIncrements,
  territoryParams: territoryParams,
  addressDistribution: {
    onlyPhone: addressStats.onlyPhone.length,
    withLocation: addressStats.withLocation.length,
    fullAddress: addressStats.fullAddress.length,
    noAddress: addressStats.noAddress.length
  },
  seasonalDistribution: seasons,
  anomalies: {
    futureFiles: future.length,
    files17params: with17params.length,
    multipleAddresses: multiAddr.length
  },
  ipVsRegular: {
    ipWithPhone: ipWithPhone,
    ipTotal: ipFiles.length,
    regularWithPhone: regularWithPhone,
    regularTotal: regularFiles.length
  }
};

const reportFile = path.join(__dirname, '..', 'docs', 'patterns-analysis.json');
fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
console.log(`📄 Детальный отчет сохранен: ${reportFile}\n`);
