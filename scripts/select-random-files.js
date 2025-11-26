/**
 * Выбор случайных .docx файлов для анализа
 * Использование: node scripts/select-random-files.js <количество>
 */

const fs = require('fs');
const path = require('path');

// Количество файлов для выбора (по умолчанию 200)
const count = parseInt(process.argv[2]) || 200;

console.log(`\n📁 Выбор ${count} случайных файлов из папки blanks...\n`);

// Получить все .docx файлы
const blanksDir = path.join(__dirname, '..', 'blanks');
const allFiles = fs.readdirSync(blanksDir)
  .filter(file => file.toLowerCase().endsWith('.docx'));

console.log(`Всего файлов: ${allFiles.length}`);

if (count > allFiles.length) {
  console.error(`❌ Ошибка: запрошено ${count} файлов, но доступно только ${allFiles.length}`);
  process.exit(1);
}

// Функция для случайного выбора без повторений
function getRandomSample(array, size) {
  const shuffled = array.slice(); // Копия массива

  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, size);
}

// Выбрать случайные файлы
const selectedFiles = getRandomSample(allFiles, count);

// Отсортировать по номеру протокола
selectedFiles.sort((a, b) => {
  const numA = parseInt(a.match(/^\d+/)?.[0] || '0');
  const numB = parseInt(b.match(/^\d+/)?.[0] || '0');
  return numA - numB;
});

// Сохранить в файл
const outputFile = path.join(__dirname, `random_files_${count}.txt`);
fs.writeFileSync(outputFile, selectedFiles.join('\n') + '\n');

console.log(`\n✅ Выбрано ${selectedFiles.length} файлов`);
console.log(`📄 Сохранено в: ${outputFile}`);

// Статистика по годам из имен файлов
const yearStats = {};
selectedFiles.forEach(file => {
  const dateMatch = file.match(/от\s+(\d{2})\.(\d{2})\.(\d{4})/);
  if (dateMatch) {
    const year = dateMatch[3];
    yearStats[year] = (yearStats[year] || 0) + 1;
  }
});

console.log(`\n📊 Распределение по годам (из имен файлов):`);
Object.keys(yearStats).sort().forEach(year => {
  const percentage = ((yearStats[year] / selectedFiles.length) * 100).toFixed(1);
  console.log(`  ${year}: ${yearStats[year]} файлов (${percentage}%)`);
});

// Статистика по территориям
const territoryStats = {};
selectedFiles.forEach(file => {
  const match = file.match(/^\d+\s+(\S+)/);
  if (match) {
    const territory = match[1];
    territoryStats[territory] = (territoryStats[territory] || 0) + 1;
  }
});

console.log(`\n🌍 ТОП-10 территорий:`);
const topTerritories = Object.entries(territoryStats)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10);

topTerritories.forEach(([territory, count]) => {
  const percentage = ((count / selectedFiles.length) * 100).toFixed(1);
  console.log(`  ${territory.padEnd(25)} ${count} (${percentage}%)`);
});

console.log(`\n✨ Готово!\n`);
