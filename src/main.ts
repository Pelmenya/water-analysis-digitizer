import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { LoggerService } from './common/logger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const logger = app.get(LoggerService);
  app.useLogger(logger);

  const configService = app.get(ConfigService);

  // Global prefix для API
  const apiPrefix = configService.get<string>('API_PREFIX', 'api');
  const apiVersion = configService.get<string>('API_VERSION', 'v1');
  app.setGlobalPrefix(`${apiPrefix}/${apiVersion}`);

  // Validation Pipe с строгой типизацией
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Удаляет поля не описанные в DTO
      forbidNonWhitelisted: true, // Выбрасывает ошибку при лишних полях
      transform: true, // Автоматически преобразует типы
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // CORS настройки
  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN', '*'),
    credentials: true,
  });

  // Swagger документация
  const swaggerEnabled = configService.get<boolean>('SWAGGER_ENABLED', true);
  if (swaggerEnabled) {
    const swaggerPath = configService.get<string>('SWAGGER_PATH', 'api/docs');

    const config = new DocumentBuilder()
      .setTitle('Water Analysis Digitizer API')
      .setDescription(
        'REST API для системы отцифровки данных анализов воды из документов .docx.\n\n' +
        '## Основные возможности\n' +
        '- Загрузка .docx файлов с бланками анализов\n' +
        '- Автоматический парсинг и извлечение параметров\n' +
        '- Сохранение и управление результатами анализов\n' +
        '- Экспорт данных в различных форматах',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(swaggerPath, app, document, {
      customSiteTitle: 'Water Analysis API Docs',
      customCss: '.swagger-ui .topbar { display: none }',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showRequestHeaders: true,
      },
    });

    logger.log(`Swagger documentation available at /${swaggerPath}`, 'Bootstrap');
  }

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);

  logger.log(`Application is running on: ${await app.getUrl()}`, 'Bootstrap');
  logger.log(`Environment: ${configService.get<string>('NODE_ENV')}`, 'Bootstrap');

  if (swaggerEnabled) {
    logger.log(
      `Swagger: ${await app.getUrl()}/${configService.get<string>('SWAGGER_PATH')}`,
      'Bootstrap',
    );
  }
}

bootstrap().catch((error: Error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
