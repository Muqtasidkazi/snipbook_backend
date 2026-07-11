import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AvailabilityService } from './application/availability.service';
import {
  AvailabilityDayDto,
  AvailabilityQueryDto,
} from './contracts/availability.dto';

@ApiTags('availability')
@Controller('availability/stores')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get(':storeIdOrSlug/slots')
  @ApiOperation({
    operationId: 'getStoreAvailability',
    summary: 'Get bookable slots for a salon service and barber',
  })
  @ApiOkResponse({ type: AvailabilityDayDto })
  @ApiBadRequestResponse({
    description: 'Invalid date, service, barber, or booking horizon.',
  })
  @ApiNotFoundResponse({
    description: 'Salon resources or barber schedule not found.',
  })
  slots(
    @Param('storeIdOrSlug') storeIdOrSlug: string,
    @Query() query: AvailabilityQueryDto,
  ) {
    return this.availability.day(
      storeIdOrSlug,
      query.serviceId,
      query.barberId,
      query.date,
    );
  }
}
