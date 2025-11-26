import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';
import { LoggerService } from '../logger/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] || 'unknown';
    const startTime = Date.now();

    // Логируем входящий запрос
    this.logger.logApiRequest(method, url, ip, userAgent);

    return next.handle().pipe(
      tap({
        next: (): void => {
          const { statusCode } = response;
          const duration = Date.now() - startTime;

          // Логируем успешный ответ
          this.logger.logApiResponse(method, url, statusCode, duration);
        },
        error: (error: Error): void => {
          const duration = Date.now() - startTime;

          // Логируем ошибку
          this.logger.logOperationError(
            `${method} ${url}`,
            'HTTP',
            error,
            {
              ip,
              userAgent,
              duration: `${duration}ms`,
            },
          );
        },
      }),
    );
  }
}
