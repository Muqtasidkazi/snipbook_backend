import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MarketplaceModule } from '../marketplace/marketplace.module';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './application/availability.service';
import { AvailabilitySeedService } from './application/availability-seed.service';
import { AvailabilityRepository } from './infrastructure/availability.repository';
import {
  BarberScheduleRecord,
  BarberScheduleSchema,
} from './infrastructure/availability.schemas';

@Module({
  imports: [
    MarketplaceModule,
    MongooseModule.forFeature([
      { name: BarberScheduleRecord.name, schema: BarberScheduleSchema },
    ]),
  ],
  controllers: [AvailabilityController],
  providers: [
    AvailabilityRepository,
    AvailabilityService,
    AvailabilitySeedService,
  ],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
