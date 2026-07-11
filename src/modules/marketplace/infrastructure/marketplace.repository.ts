import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DiscoverStoresQueryDto } from '../contracts/marketplace.dto';
import {
  BarberProfileRecord,
  ServiceRecord,
  StoreRecord,
} from './marketplace.schemas';

@Injectable()
export class MarketplaceRepository {
  constructor(
    @InjectModel(StoreRecord.name) private readonly stores: Model<StoreRecord>,
    @InjectModel(ServiceRecord.name)
    private readonly services: Model<ServiceRecord>,
    @InjectModel(BarberProfileRecord.name)
    private readonly barbers: Model<BarberProfileRecord>,
  ) {}

  async discover(query: DiscoverStoresQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const filter: Record<string, unknown> = { isActive: true };
    if (query.city)
      filter['location.city'] = new RegExp(`^${escapeRegex(query.city)}$`, 'i');
    if (query.area)
      filter['location.area'] = new RegExp(escapeRegex(query.area), 'i');
    if (query.category)
      filter.categories = new RegExp(`^${escapeRegex(query.category)}$`, 'i');
    if (query.minRating !== undefined)
      filter.rating = { $gte: query.minRating };
    if (query.search) filter.$text = { $search: query.search };

    const hasLocation =
      query.latitude !== undefined && query.longitude !== undefined;
    if (hasLocation) {
      const pipeline = [
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: [query.longitude!, query.latitude!],
            },
            distanceField: 'distanceMeters',
            maxDistance: (query.radiusKm ?? 10) * 1000,
            spherical: true,
            query: filter,
          },
        },
        {
          $sort:
            query.sort === 'rating'
              ? { rating: -1 as const }
              : { distanceMeters: 1 as const },
        },
        {
          $facet: {
            items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
            count: [{ $count: 'total' }],
          },
        },
      ];
      const [result] = await this.stores.aggregate<DiscoveryFacet>(
        pipeline as never[],
      );
      return {
        items: result?.items ?? [],
        total: result?.count?.[0]?.total ?? 0,
        page,
        limit,
      };
    }

    const sort: Record<string, 1 | -1> =
      query.sort === 'rating' ? { rating: -1 } : { isOpen: -1, rating: -1 };
    const [items, total] = await Promise.all([
      this.stores
        .find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.stores.countDocuments(filter).exec(),
    ]);
    return { items, total, page, limit };
  }

  findStore(idOrSlug: string) {
    const filter = Types.ObjectId.isValid(idOrSlug)
      ? { _id: new Types.ObjectId(idOrSlug), isActive: true }
      : { slug: idOrSlug, isActive: true };
    return this.stores.findOne(filter).lean().exec();
  }

  async storeChildren(storeId: Types.ObjectId) {
    const [services, barbers] = await Promise.all([
      this.services
        .find({ storeId, isActive: true })
        .sort({ category: 1, price: 1 })
        .lean()
        .exec(),
      this.barbers
        .find({ storeId, isActive: true })
        .sort({ rating: -1 })
        .lean()
        .exec(),
    ]);
    return { services, barbers };
  }

  findBarber(storeId: Types.ObjectId, barberId: string) {
    if (!Types.ObjectId.isValid(barberId)) return null;
    return this.barbers
      .findOne({ _id: new Types.ObjectId(barberId), storeId, isActive: true })
      .lean()
      .exec();
  }

  findService(storeId: Types.ObjectId, serviceId: string) {
    if (!Types.ObjectId.isValid(serviceId)) return null;
    return this.services
      .findOne({ _id: new Types.ObjectId(serviceId), storeId, isActive: true })
      .lean()
      .exec();
  }

  async schedulingSeedResources() {
    const stores = await this.stores
      .find({ isActive: true })
      .select({ _id: 1 })
      .lean()
      .exec();
    const storeIds = stores.map((store) => store._id);
    const barbers = await this.barbers
      .find({ storeId: { $in: storeIds }, isActive: true })
      .select({ _id: 1, storeId: 1 })
      .lean()
      .exec();
    return barbers.map((barber) => ({
      storeId: barber.storeId.toString(),
      barberId: barber._id.toString(),
    }));
  }

  async upsertSeed(seed: SeedStore) {
    const store = await this.stores.findOneAndUpdate(
      { slug: seed.slug },
      { $set: seed.store },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    await Promise.all([
      ...seed.services.map((service) =>
        this.services.findOneAndUpdate(
          { storeId: store._id, name: service.name },
          { $set: { ...service, storeId: store._id, isActive: true } },
          { upsert: true },
        ),
      ),
      ...seed.barbers.map((barber) =>
        this.barbers.findOneAndUpdate(
          { storeId: store._id, displayName: barber.displayName },
          { $set: { ...barber, storeId: store._id, isActive: true } },
          { upsert: true },
        ),
      ),
    ]);
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export type SeedStore = {
  slug: string;
  store: Omit<StoreRecord, 'slug'> & { slug: string };
  services: Array<Omit<ServiceRecord, 'storeId' | 'isActive'>>;
  barbers: Array<Omit<BarberProfileRecord, 'storeId' | 'isActive'>>;
};

type DiscoveryFacet = {
  items: Array<Record<string, unknown>>;
  count: Array<{ total: number }>;
};
