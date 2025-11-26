import { ApiProperty } from '@nestjs/swagger';

/**
 * Статус отдельного сервиса
 */
export class ServiceStatus {
  @ApiProperty({
    description: 'Статус сервиса',
    enum: ['up', 'down'],
    example: 'up',
  })
  status: 'up' | 'down';

  @ApiProperty({
    description: 'Сообщение о состоянии сервиса',
    example: 'Database connection is healthy',
  })
  message: string;
}

/**
 * DTO для ответа health check
 */
export class HealthResponseDto {
  @ApiProperty({
    description: 'Общий статус системы',
    enum: ['ok', 'error'],
    example: 'ok',
  })
  status: 'ok' | 'error';

  @ApiProperty({
    description: 'Время проверки в ISO формате',
    example: '2024-11-26T10:30:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Время работы приложения в секундах',
    example: 3600.5,
  })
  uptime: number;

  @ApiProperty({
    description: 'Статусы всех зависимых сервисов',
    type: 'object',
    example: {
      database: {
        status: 'up',
        message: 'Database connection is healthy',
      },
      redis: {
        status: 'up',
        message: 'Redis connection is healthy',
      },
    },
  })
  services: {
    database: ServiceStatus;
    redis?: ServiceStatus;
  };
}
