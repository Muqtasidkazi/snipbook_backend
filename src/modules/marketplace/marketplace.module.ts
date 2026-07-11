import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MarketplaceSeedService } from './application/marketplace-seed.service';
import { MarketplaceService } from './application/marketplace.service';
import { MarketplaceRepository } from './infrastructure/marketplace.repository';
import {
  BarberProfileRecord,
  BarberProfileSchema,
  ServiceRecord,
  ServiceSchema,
  StoreRecord,
  StoreSchema,
} from './infrastructure/marketplace.schemas';
import { MarketplaceController } from './marketplace.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StoreRecord.name, schema: StoreSchema },
      { name: ServiceRecord.name, schema: ServiceSchema },
      { name: BarberProfileRecord.name, schema: BarberProfileSchema },
    ]),
  ],
  controllers: [MarketplaceController],
  providers: [
    MarketplaceRepository,
    MarketplaceService,
    MarketplaceSeedService,
  ],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
