import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { HealthResponseDto } from './dto/health-response.dto';

/**
 * Контроллер для проверки состояния системы
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Проверка работоспособности системы',
    description:
      'Возвращает статус работы приложения, подключений к базе данных и Redis',
  })
  @ApiResponse({
    status: 200,
    description: 'Система работает нормально',
    type: HealthResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Система недоступна или есть проблемы с зависимостями',
  })
  async check(): Promise<HealthResponseDto> {
    return this.healthService.check();
  }
}
