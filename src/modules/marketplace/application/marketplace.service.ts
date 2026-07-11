import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiHttpException } from '../../../common/http/api-http.exception';
import {
  type BarberDto,
  DiscoverStoresQueryDto,
  type ServiceDto,
  type StoreDetailDto,
  type StoreLocationDto,
  type StorePageDto,
  type StoreSummaryDto,
} from '../contracts/marketplace.dto';
import { MarketplaceRepository } from '../infrastructure/marketplace.repository';

@Injectable()
export class MarketplaceService {
  constructor(private readonly repository: MarketplaceRepository) {}

  async discover(query: DiscoverStoresQueryDto): Promise<StorePageDto> {
    if ((query.latitude === undefined) !== (query.longitude === undefined)) {
      throw new ApiHttpException(
        HttpStatus.BAD_REQUEST,
        'LOCATION_COORDINATES_INCOMPLETE',
        'Latitude and longitude must be supplied together.',
      );
    }
    if (query.sort === 'distance' && query.latitude === undefined) {
      throw new ApiHttpException(
        HttpStatus.BAD_REQUEST,
        'LOCATION_REQUIRED',
        'Distance sorting requires latitude and longitude.',
      );
    }
    const result = await this.repository.discover(query);
    return {
      items: result.items.map((store) =>
        this.toSummary(store as unknown as Record<string, unknown>),
      ),
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasNextPage: result.page * result.limit < result.total,
    };
  }

  async detail(idOrSlug: string): Promise<StoreDetailDto> {
    const store = await this.repository.findStore(idOrSlug);
    if (!store) {
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'STORE_NOT_FOUND',
        'Salon not found.',
      );
    }
    const children = await this.repository.storeChildren(store._id);
    return {
      ...this.toSummary(store as unknown as Record<string, unknown>),
      amenities: store.amenities,
      openingHours: store.openingHours,
      services: children.services.map((service): ServiceDto => ({
        id: service._id.toString(),
        name: service.name,
        description: service.description,
        category: service.category,
        durationMinutes: service.durationMinutes,
        price: service.price,
        currency: service.currency,
      })),
      barbers: children.barbers.map((barber): BarberDto => ({
        id: barber._id.toString(),
        displayName: barber.displayName,
        title: barber.title,
        bio: barber.bio,
        specialties: barber.specialties,
        rating: barber.rating,
        reviewCount: barber.reviewCount,
        ...(barber.avatarUrl ? { avatarUrl: barber.avatarUrl } : {}),
      })),
    };
  }

  async barberDetail(idOrSlug: string, barberId: string): Promise<BarberDto> {
    const store = await this.repository.findStore(idOrSlug);
    if (!store) {
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'STORE_NOT_FOUND',
        'Salon not found.',
      );
    }
    const barber = await this.repository.findBarber(store._id, barberId);
    if (!barber) {
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BARBER_NOT_FOUND',
        'Barber profile not found.',
      );
    }
    return {
      id: barber._id.toString(),
      displayName: barber.displayName,
      title: barber.title,
      bio: barber.bio,
      specialties: barber.specialties,
      rating: barber.rating,
      reviewCount: barber.reviewCount,
      ...(barber.avatarUrl ? { avatarUrl: barber.avatarUrl } : {}),
    };
  }

  async schedulingResources(
    idOrSlug: string,
    serviceId: string,
    barberId: string,
  ) {
    const store = await this.repository.findStore(idOrSlug);
    if (!store)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'STORE_NOT_FOUND',
        'Salon not found.',
      );
    const [service, barber] = await Promise.all([
      this.repository.findService(store._id, serviceId),
      this.repository.findBarber(store._id, barberId),
    ]);
    if (!service)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'SERVICE_NOT_FOUND',
        'Service not found for this salon.',
      );
    if (!barber)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BARBER_NOT_FOUND',
        'Barber not found for this salon.',
      );
    return {
      storeId: store._id.toString(),
      storeName: store.name,
      serviceId: service._id.toString(),
      serviceName: service.name,
      barberId: barber._id.toString(),
      barberName: barber.displayName,
      serviceDurationMinutes: service.durationMinutes,
      price: service.price,
      currency: service.currency,
    };
  }

  schedulingSeedResources() {
    return this.repository.schedulingSeedResources();
  }

  private toSummary(store: Record<string, unknown>): StoreSummaryDto {
    const location = store.location as {
      addressLine: string;
      area: string;
      city: string;
      state: string;
      postalCode: string;
      geo: { coordinates: [number, number] };
    };
    const distanceMeters = store.distanceMeters as number | undefined;
    return {
      id: String(store._id),
      slug: String(store.slug),
      name: String(store.name),
      description: String(store.description),
      categories: store.categories as string[],
      rating: Number(store.rating),
      reviewCount: Number(store.reviewCount),
      startingPrice: Number(store.startingPrice),
      currency: String(store.currency),
      location: {
        addressLine: location.addressLine,
        area: location.area,
        city: location.city,
        state: location.state,
        postalCode: location.postalCode,
        longitude: location.geo.coordinates[0],
        latitude: location.geo.coordinates[1],
      } satisfies StoreLocationDto,
      ...(distanceMeters === undefined
        ? {}
        : { distanceKm: Math.round(distanceMeters / 10) / 100 }),
      ...(typeof store.heroImageUrl === 'string'
        ? { heroImageUrl: store.heroImageUrl }
        : {}),
      isOpen: Boolean(store.isOpen),
    };
  }
}
