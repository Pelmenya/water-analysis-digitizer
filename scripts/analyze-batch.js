/**
 * Массовый анализ .docx файлов для понимания структуры данных
 * Использование: node scripts/analyze-batch.js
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
  parameterCounts: {},        // Сколько раз встречается каждый параметр
  uniqueParameters: new Set(), // Уникальные параметры
  protocolNumbers: [],
  years: {},
  waterSources: {},
  errors: []
};

async function analyzeFile(fileName) {
  const filePath = path.join('blanks', fileName);

  try {
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value;

    // Извлечь номер протокола
    const protocolMatch = text.match(/№\s*(\d+)/);
    if (protocolMatch) {
      stats.protocolNumbers.push(protocolMatch[1]);
    }

    // Извлечь год
    const yearMatch = fileName.match(/(\d{4})/);
    if (yearMatch) {
      const year = yearMatch[1];
      stats.years[year] = (stats.years[year] || 0) + 1;
    }

    // Источник воды
    if (text.includes('Центральный водопровод')) stats.waterSources['Центральный водопровод'] = (stats.waterSources['Центральный водопровод'] || 0) + 1;
    if (text.includes('Местный водопровод')) stats.waterSources['Местный водопровод'] = (stats.waterSources['Местный водопровод'] || 0) + 1;
    if (text.includes('Колодец')) stats.waterSources['Колодец'] = (stats.waterSources['Колодец'] || 0) + 1;
    if (text.match(/[Сс]кважина/)) stats.waterSources['Скважина'] = (stats.waterSources['Скважина'] || 0) + 1;

    // Найти все параметры (простой подход - ищем известные параметры)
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

    commonParams.forEach(param => {
      const regex = new RegExp(param, 'gi');
      if (regex.test(text)) {
        stats.uniqueParameters.add(param);
        stats.parameterCounts[param] = (stats.parameterCounts[param] || 0) + 1;
      }
    });

    // Подсчитать количество строк с "мг/л" (приблизительное количество параметров)
    const paramLines = (text.match(/мг\/л/g) || []).length;

    stats.successfullyParsed++;
    return { success: true, paramLines };

  } catch (error) {
    stats.failed++;
    stats.errors.push({ file: fileName, error: error.message });
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log(`\n📊 Начинаем анализ ${filesToAnalyze.length} файлов...\n`);

  stats.totalFiles = filesToAnalyze.length;

  for (let i = 0; i < filesToAnalyze.length; i++) {
    const fileName = filesToAnalyze[i];
    process.stdout.write(`[${i + 1}/${filesToAnalyze.length}] ${fileName.substring(0, 50)}... `);

    const result = await analyzeFile(fileName);

    if (result.success) {
      console.log(`✅ (${result.paramLines} параметров)`);
    } else {
      console.log(`❌ ${result.error}`);
    }
  }

  // Вывод статистики
  console.log('\n' + '='.repeat(80));
  console.log('📈 СТАТИСТИКА АНАЛИЗА');
  console.log('='.repeat(80));

  console.log(`\n📁 Файлы:`);
  console.log(`  Всего: ${stats.totalFiles}`);
  console.log(`  Успешно: ${stats.successfullyParsed}`);
  console.log(`  Ошибки: ${stats.failed}`);

  console.log(`\n📅 Распределение по годам:`);
  Object.keys(stats.years).sort().forEach(year => {
    console.log(`  ${year}: ${stats.years[year]} файлов`);
  });

  console.log(`\n💧 Источники воды:`);
  Object.keys(stats.waterSources).forEach(source => {
    console.log(`  ${source}: ${stats.waterSources[source]}`);
  });

  console.log(`\n🔬 Параметры воды (встречаемость):`);
  const sortedParams = Object.entries(stats.parameterCounts)
    .sort((a, b) => b[1] - a[1]);

  sortedParams.forEach(([param, count]) => {
    const percentage = ((count / stats.successfullyParsed) * 100).toFixed(1);
    console.log(`  ${param.padEnd(30)} ${count}/${stats.successfullyParsed} (${percentage}%)`);
  });

  console.log(`\n📋 Всего уникальных параметров: ${stats.uniqueParameters.size}`);

  if (stats.errors.length > 0) {
    console.log(`\n❌ Ошибки при обработке:`);
    stats.errors.forEach(err => {
      console.log(`  ${err.file}: ${err.error}`);
    });
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ Анализ завершен!');
  console.log('='.repeat(80) + '\n');

  // Сохранить детальную статистику в JSON
  const statsFile = 'docs/batch-analysis-stats.json';
  fs.writeFileSync(statsFile, JSON.stringify({
    ...stats,
    uniqueParameters: Array.from(stats.uniqueParameters)
  }, null, 2));
  console.log(`📄 Детальная статистика сохранена в: ${statsFile}\n`);
}

main().catch(console.error);
