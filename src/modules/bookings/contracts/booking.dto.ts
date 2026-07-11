import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export enum BookingStatus {
  PendingSalonApproval = 'pending_salon_approval',
  Confirmed = 'confirmed',
  Rejected = 'rejected',
  Cancelled = 'cancelled',
}
export enum PaymentPreference {
  PayAtSalon = 'pay_at_salon',
  Deposit = 'deposit',
  FullPayment = 'full_payment',
}

export class CreateBookingDto {
  @ApiProperty() @IsString() storeIdOrSlug!: string;
  @ApiProperty() @IsMongoId() serviceId!: string;
  @ApiProperty() @IsMongoId() barberId!: string;
  @ApiProperty() @IsDateString() startsAt!: string;
  @ApiProperty() @IsDateString() endsAt!: string;
  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
  @ApiProperty({ enum: PaymentPreference })
  @IsEnum(PaymentPreference)
  paymentPreference!: PaymentPreference;
}

export class RejectBookingDto {
  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class CancelBookingDto {
  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class BookingDto {
  @ApiProperty() id!: string;
  @ApiProperty() customerId!: string;
  @ApiProperty() storeId!: string;
  @ApiPropertyOptional() storeName?: string;
  @ApiProperty() serviceId!: string;
  @ApiPropertyOptional() serviceName?: string;
  @ApiProperty() barberId!: string;
  @ApiPropertyOptional() barberName?: string;
  @ApiProperty() startsAt!: string;
  @ApiProperty() endsAt!: string;
  @ApiProperty({ enum: BookingStatus }) status!: BookingStatus;
  @ApiProperty({ enum: PaymentPreference })
  paymentPreference!: PaymentPreference;
  @ApiPropertyOptional() notes?: string;
  @ApiPropertyOptional() rejectedReason?: string;
  @ApiPropertyOptional() cancelledReason?: string;
  @ApiPropertyOptional({
    description:
      'Current placeholder refund policy until payments are implemented.',
  })
  refundPolicy?: string;
  @ApiProperty() amount!: number;
  @ApiProperty() currency!: string;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
  @ApiPropertyOptional() approvedAt?: string;
  @ApiPropertyOptional() rejectedAt?: string;
  @ApiPropertyOptional() cancelledAt?: string;
}
