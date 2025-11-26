import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from './common/logger';
import { typeOrmConfig } from './config/typeorm.config';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Logger (Global)
    LoggerModule,

    // Database
    TypeOrmModule.forRootAsync({
      useFactory: typeOrmConfig,
    }),

    // Redis/Cache будет добавлен позже

    // Feature Modules
    HealthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
