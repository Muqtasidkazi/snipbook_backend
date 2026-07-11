import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { AvailabilityModule } from '../availability/availability.module';
import { IdentityModule } from '../identity/identity.module';
import { BookingService } from './application/booking.service';
import { BookingController } from './booking.controller';
import { BookingRepository } from './infrastructure/booking.repository';
import {
  BookingRecord,
  BookingSchema,
  BookingSlotClaimRecord,
  BookingSlotClaimSchema,
} from './infrastructure/booking.schemas';

@Module({
  imports: [
    JwtModule.register({}),
    IdentityModule,
    AvailabilityModule,
    MongooseModule.forFeature([
      { name: BookingRecord.name, schema: BookingSchema },
      { name: BookingSlotClaimRecord.name, schema: BookingSlotClaimSchema },
    ]),
  ],
  controllers: [BookingController],
  providers: [BookingRepository, BookingService],
  exports: [BookingService],
})
export class BookingModule {}
