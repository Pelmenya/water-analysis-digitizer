import { Injectable, Inject, LoggerService as NestLoggerService } from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
  ) {}

  /**
   * Логирование обычных сообщений
   */
  log(message: string, context?: string): void {
    this.logger.info(message, { context });
  }

  /**
   * Логирование ошибок
   */
  error(message: string, trace?: string, context?: string): void {
    this.logger.error(message, { trace, context });
  }

  /**
   * Логирование предупреждений
   */
  warn(message: string, context?: string): void {
    this.logger.warn(message, { context });
  }

  /**
   * Логирование отладочной информации
   */
  debug(message: string, context?: string): void {
    this.logger.debug(message, { context });
  }

  /**
   * Логирование подробной информации
   */
  verbose(message: string, context?: string): void {
    this.logger.verbose(message, { context });
  }

  /**
   * Логирование HTTP запросов
   */
  http(message: string, meta?: Record<string, unknown>): void {
    this.logger.http(message, meta);
  }

  /**
   * Логирование с произвольными метаданными
   */
  logWithMeta(level: string, message: string, meta: Record<string, unknown>): void {
    this.logger.log(level, message, meta);
  }

  /**
   * Логирование начала операции
   */
  logOperationStart(operation: string, context: string, params?: Record<string, unknown>): void {
    this.logger.info(`[START] ${operation}`, {
      context,
      params,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Логирование успешного завершения операции
   */
  logOperationSuccess(
    operation: string,
    context: string,
    result?: Record<string, unknown>,
    duration?: number,
  ): void {
    this.logger.info(`[SUCCESS] ${operation}`, {
      context,
      result,
      duration: duration ? `${duration}ms` : undefined,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Логирование ошибки операции
   */
  logOperationError(
    operation: string,
    context: string,
    error: Error,
    params?: Record<string, unknown>,
  ): void {
    this.logger.error(`[ERROR] ${operation}`, {
      context,
      params,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Логирование запроса API
   */
  logApiRequest(
    method: string,
    url: string,
    ip: string,
    userAgent?: string,
  ): void {
    this.http('API Request', {
      method,
      url,
      ip,
      userAgent,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Логирование ответа API
   */
  logApiResponse(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
  ): void {
    this.http('API Response', {
      method,
      url,
      statusCode,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Логирование работы с базой данных
   */
  logDatabaseQuery(
    operation: string,
    entity: string,
    duration?: number,
  ): void {
    this.debug('Database Query', {
      operation,
      entity,
      duration: duration ? `${duration}ms` : undefined,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Логирование работы с файлами
   */
  logFileOperation(
    operation: 'upload' | 'parse' | 'delete' | 'read',
    filename: string,
    size?: number,
    success?: boolean,
  ): void {
    const level = success === false ? 'warn' : 'info';
    this.logger.log(level, `File ${operation}`, {
      context: 'FileSystem',
      filename,
      size: size ? `${size} bytes` : undefined,
      success,
      timestamp: new Date().toISOString(),
    });
  }
}
