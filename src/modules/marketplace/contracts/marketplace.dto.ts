import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DiscoverStoresQueryDto {
  @ApiPropertyOptional({ example: 'Mumbai' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'Bandra' })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiPropertyOptional({ example: 'fade' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'barbershop' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  minRating?: number;

  @ApiPropertyOptional({ example: 19.0596 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({ example: 72.8295 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  longitude?: number;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  radiusKm?: number;

  @ApiPropertyOptional({ enum: ['recommended', 'rating', 'distance'] })
  @IsOptional()
  @IsIn(['recommended', 'rating', 'distance'])
  sort?: 'recommended' | 'rating' | 'distance';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  limit?: number;
}

export class StoreLocationDto {
  @ApiProperty() addressLine!: string;
  @ApiProperty() area!: string;
  @ApiProperty() city!: string;
  @ApiProperty() state!: string;
  @ApiProperty() postalCode!: string;
  @ApiProperty() latitude!: number;
  @ApiProperty() longitude!: number;
}

export class StoreSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ type: [String] }) categories!: string[];
  @ApiProperty() rating!: number;
  @ApiProperty() reviewCount!: number;
  @ApiProperty() startingPrice!: number;
  @ApiProperty() currency!: string;
  @ApiProperty({ type: StoreLocationDto }) location!: StoreLocationDto;
  @ApiPropertyOptional() distanceKm?: number;
  @ApiPropertyOptional() heroImageUrl?: string;
  @ApiProperty() isOpen!: boolean;
}

export class ServiceDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty() category!: string;
  @ApiProperty() durationMinutes!: number;
  @ApiProperty() price!: number;
  @ApiProperty() currency!: string;
}

export class BarberDto {
  @ApiProperty() id!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty() title!: string;
  @ApiProperty() bio!: string;
  @ApiProperty({ type: [String] }) specialties!: string[];
  @ApiProperty() rating!: number;
  @ApiProperty() reviewCount!: number;
  @ApiPropertyOptional() avatarUrl?: string;
}

export class StoreDetailDto extends StoreSummaryDto {
  @ApiProperty({ type: [String] }) amenities!: string[];
  @ApiProperty({ type: [String] }) openingHours!: string[];
  @ApiProperty({ type: [ServiceDto] }) services!: ServiceDto[];
  @ApiProperty({ type: [BarberDto] }) barbers!: BarberDto[];
}

export class StorePageDto {
  @ApiProperty({ type: [StoreSummaryDto] }) items!: StoreSummaryDto[];
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNextPage!: boolean;
}
