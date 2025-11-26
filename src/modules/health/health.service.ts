import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { LoggerService } from '@/common/logger';
import { HealthResponseDto, ServiceStatus } from './dto/health-response.dto';

/**
 * Сервис для проверки состояния системы
 */
@Injectable()
export class HealthService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Проверяет состояние всех зависимостей системы
   */
  async check(): Promise<HealthResponseDto> {
    const startTime = Date.now();

    const database = await this.checkDatabase();
    // Redis будет добавлен позже
    // const redis = await this.checkRedis();

    const duration = Date.now() - startTime;
    const status = database.status === 'up' ? 'ok' : 'error';

    this.logger.log(
      `Health check completed in ${duration}ms with status: ${status}`,
      'HealthService',
    );

    return {
      status,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database,
        // redis,
      },
    };
  }

  /**
   * Проверяет подключение к PostgreSQL
   */
  private async checkDatabase(): Promise<ServiceStatus> {
    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'up',
        message: 'Database connection is healthy',
      };
    } catch (error) {
      this.logger.error(
        'Database health check failed',
        (error as Error).stack,
        'HealthService',
      );
      return {
        status: 'down',
        message: `Database connection failed: ${(error as Error).message}`,
      };
    }
  }

  /**
   * Проверяет подключение к Redis
   * TODO: Будет реализовано после добавления Redis модуля
   */
  // private async checkRedis(): Promise<ServiceStatus> {
  //   try {
  //     await this.redisClient.ping();
  //     return {
  //       status: 'up',
  //       message: 'Redis connection is healthy',
  //     };
  //   } catch (error) {
  //     this.logger.error(
  //       'Redis health check failed',
  //       (error as Error).stack,
  //       'HealthService',
  //     );
  //     return {
  //       status: 'down',
  //       message: `Redis connection failed: ${(error as Error).message}`,
  //     };
  //   }
  // }
}
