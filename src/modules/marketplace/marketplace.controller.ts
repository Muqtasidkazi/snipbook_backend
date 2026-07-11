import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { MarketplaceService } from './application/marketplace.service';
import {
  BarberDto,
  DiscoverStoresQueryDto,
  StoreDetailDto,
  StorePageDto,
} from './contracts/marketplace.dto';

@ApiTags('marketplace')
@Controller('marketplace/stores')
export class MarketplaceController {
  constructor(private readonly marketplace: MarketplaceService) {}

  @Get()
  @ApiOperation({
    operationId: 'discoverStores',
    summary: 'Discover active salons',
  })
  @ApiOkResponse({ type: StorePageDto })
  @ApiBadRequestResponse({
    description: 'Invalid or incomplete location filters.',
  })
  discover(@Query() query: DiscoverStoresQueryDto) {
    return this.marketplace.discover(query);
  }

  @Get(':idOrSlug')
  @ApiOperation({
    operationId: 'getStoreDetail',
    summary: 'Get salon services and barbers',
  })
  @ApiOkResponse({ type: StoreDetailDto })
  @ApiNotFoundResponse({ description: 'Salon does not exist or is inactive.' })
  detail(@Param('idOrSlug') idOrSlug: string) {
    return this.marketplace.detail(idOrSlug);
  }

  @Get(':idOrSlug/barbers/:barberId')
  @ApiOperation({
    operationId: 'getBarberDetail',
    summary: 'Get an active barber profile for a salon',
  })
  @ApiOkResponse({ type: BarberDto })
  @ApiNotFoundResponse({
    description: 'Salon or barber profile does not exist or is inactive.',
  })
  barberDetail(
    @Param('idOrSlug') idOrSlug: string,
    @Param('barberId') barberId: string,
  ) {
    return this.marketplace.barberDetail(idOrSlug, barberId);
  }
}
