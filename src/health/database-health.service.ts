import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import {
  HealthIndicatorService,
  type HealthIndicatorResult,
} from '@nestjs/terminus';
import { ConnectionStates, type Connection } from 'mongoose';

@Injectable()
export class DatabaseHealthService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly indicator: HealthIndicatorService,
  ) {}

  async check(): Promise<HealthIndicatorResult<'mongodb'>> {
    const check = this.indicator.check('mongodb');

    if (
      this.connection.readyState !== ConnectionStates.connected ||
      !this.connection.db
    ) {
      return check.down('MongoDB is not connected.');
    }

    try {
      await this.connection.db.admin().command({ ping: 1 });
      return check.up();
    } catch {
      return check.down('MongoDB did not respond to a ping.');
    }
  }
}
