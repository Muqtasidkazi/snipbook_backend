import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { BookingStatus, PaymentPreference } from '../contracts/booking.dto';

@Schema({ collection: 'bookings', timestamps: true, versionKey: false })
export class BookingRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  customerId!: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  storeId!: Types.ObjectId;
  @Prop() storeName?: string;
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  serviceId!: Types.ObjectId;
  @Prop() serviceName?: string;
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  barberId!: Types.ObjectId;
  @Prop() barberName?: string;
  @Prop({ required: true }) startsAt!: Date;
  @Prop({ required: true }) endsAt!: Date;
  @Prop({ type: String, enum: BookingStatus, required: true })
  status!: BookingStatus;
  @Prop({ type: String, enum: PaymentPreference, required: true })
  paymentPreference!: PaymentPreference;
  @Prop({ maxlength: 500 }) notes?: string;
  @Prop({ maxlength: 300 }) rejectedReason?: string;
  @Prop({ maxlength: 300 }) cancelledReason?: string;
  @Prop() refundPolicy?: string;
  @Prop({ required: true }) amount!: number;
  @Prop({ required: true }) currency!: string;
  @Prop({ required: true }) idempotencyKey!: string;
  @Prop() approvedAt?: Date;
  @Prop() approvedBy?: Types.ObjectId;
  @Prop() rejectedAt?: Date;
  @Prop() rejectedBy?: Types.ObjectId;
  @Prop() cancelledAt?: Date;
  @Prop() cancelledBy?: Types.ObjectId;
}
export const BookingSchema = SchemaFactory.createForClass(BookingRecord);
BookingSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true });
BookingSchema.index({ customerId: 1, startsAt: -1 });
BookingSchema.index({ storeId: 1, status: 1, startsAt: 1 });

@Schema({
  collection: 'booking_slot_claims',
  timestamps: true,
  versionKey: false,
})
export class BookingSlotClaimRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  bookingId!: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  barberId!: Types.ObjectId;
  @Prop({ required: true }) slotStart!: Date;
}
export const BookingSlotClaimSchema = SchemaFactory.createForClass(
  BookingSlotClaimRecord,
);
BookingSlotClaimSchema.index({ barberId: 1, slotStart: 1 }, { unique: true });
