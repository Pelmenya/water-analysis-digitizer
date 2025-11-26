/**
 * Простой скрипт для чтения .docx файлов с помощью mammoth
 * Использование: node scripts/read-docx.js "путь/к/файлу.docx"
 */

const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

async function readDocx(filePath) {
  try {
    console.log('\n' + '='.repeat(80));
    console.log(`Файл: ${path.basename(filePath)}`);
    console.log('='.repeat(80) + '\n');

    // Извлечь текст
    const result = await mammoth.extractRawText({ path: filePath });

    console.log('СОДЕРЖИМОЕ ДОКУМЕНТА:');
    console.log('-'.repeat(80));
    console.log(result.value);
    console.log('-'.repeat(80));
    console.log(`\nДлина текста: ${result.value.length} символов\n`);

    // Также попробуем HTML для понимания структуры таблиц
    const htmlResult = await mammoth.convertToHtml({ path: filePath });

    // Сохраним HTML в файл для детального изучения
    const htmlPath = filePath.replace('.docx', '_parsed.html');
    fs.writeFileSync(htmlPath, htmlResult.value, 'utf-8');
    console.log(`HTML версия сохранена: ${path.basename(htmlPath)}\n`);

  } catch (error) {
    console.error('Ошибка при чтении файла:', error.message);
  }
}

// Получить путь к файлу из аргументов
const filePath = process.argv[2];

if (!filePath) {
  console.error('Использование: node scripts/read-docx.js "путь/к/файлу.docx"');
  process.exit(1);
}

if (!fs.existsSync(filePath)) {
  console.error(`Файл не найден: ${filePath}`);
  process.exit(1);
}

readDocx(filePath);
