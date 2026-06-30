import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

@Injectable()
export class DatabaseConnectionObserver implements OnModuleInit {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  onModuleInit(): void {
    // Lazy connections emit errors while MongoDB is unavailable. Readiness owns
    // reporting this state, so the process must remain alive to answer probes.
    this.connection.on('error', () => undefined);
  }
}
