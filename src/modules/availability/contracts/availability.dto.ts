import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsMongoId } from 'class-validator';

export class AvailabilityQueryDto {
  @ApiProperty({ example: '665f25d5cf39f40cb839c112' })
  @IsMongoId()
  serviceId!: string;

  @ApiProperty({ example: '665f25d5cf39f40cb839c118' })
  @IsMongoId()
  barberId!: string;

  @ApiProperty({
    example: '2026-07-08',
    description: 'Salon-local calendar date.',
  })
  @IsDateString({ strict: true })
  date!: string;
}

export class AvailabilitySlotDto {
  @ApiProperty({ example: '2026-07-08T04:30:00.000Z' }) startAt!: string;
  @ApiProperty({ example: '2026-07-08T05:15:00.000Z' }) endAt!: string;
  @ApiProperty({ example: '10:00' }) localStartTime!: string;
  @ApiProperty({ example: '10:45' }) localEndTime!: string;
  @ApiProperty({ example: true }) available!: boolean;
}

export class AvailabilityDayDto {
  @ApiProperty() storeId!: string;
  @ApiProperty() serviceId!: string;
  @ApiProperty() barberId!: string;
  @ApiProperty({ example: '2026-07-08' }) date!: string;
  @ApiProperty({ example: 'Asia/Kolkata' }) timeZone!: string;
  @ApiProperty({ example: 45 }) serviceDurationMinutes!: number;
  @ApiProperty({ example: 180 }) minimumLeadTimeMinutes!: number;
  @ApiProperty({ type: [AvailabilitySlotDto] }) slots!: AvailabilitySlotDto[];
}
