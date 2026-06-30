import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import type { AppEnvironment } from '../config/environment';
import { DatabaseConnectionObserver } from './database-connection.observer';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppEnvironment, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        lazyConnection: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5_000,
        socketTimeoutMS: 2_000,
      }),
    }),
  ],
  providers: [DatabaseConnectionObserver],
})
export class DatabaseModule {}
