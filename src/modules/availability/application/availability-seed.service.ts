import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnvironment } from '../../../config/environment';
import { MarketplaceService } from '../../marketplace/application/marketplace.service';
import { AvailabilityRepository } from '../infrastructure/availability.repository';

@Injectable()
export class AvailabilitySeedService implements OnApplicationBootstrap {
  constructor(
    private readonly config: ConfigService<AppEnvironment, true>,
    private readonly marketplace: MarketplaceService,
    private readonly repository: AvailabilityRepository,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) !== 'development') return;
    const resources = await this.marketplace.schedulingSeedResources();
    await Promise.all(
      resources.map((resource) =>
        this.repository.upsertDefaultSchedule(
          resource.storeId,
          resource.barberId,
          'Asia/Kolkata',
        ),
      ),
    );
  }
}
