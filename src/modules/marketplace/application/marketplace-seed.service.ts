import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnvironment } from '../../../config/environment';
import {
  MarketplaceRepository,
  type SeedStore,
} from '../infrastructure/marketplace.repository';

const commonHours = ['Mon–Fri 09:00–21:00', 'Sat–Sun 10:00–22:00'];
const seeds: SeedStore[] = [
  makeSeed(
    'the-grooming-lab-bandra',
    'The Grooming Lab',
    'Bandra West',
    'Mumbai',
    72.8295,
    19.0596,
    4.8,
    749,
  ),
  makeSeed(
    'urban-cut-lounge-andheri',
    'Urban Cut Lounge',
    'Andheri West',
    'Mumbai',
    72.8362,
    19.1364,
    4.6,
    599,
  ),
  makeSeed(
    'blade-and-brush-powai',
    'Blade & Brush',
    'Powai',
    'Mumbai',
    72.9052,
    19.1176,
    4.7,
    699,
  ),
  makeSeed(
    'scissor-and-stone-koregaon',
    'Scissor & Stone',
    'Koregaon Park',
    'Pune',
    73.8937,
    18.5362,
    4.5,
    549,
  ),
];

@Injectable()
export class MarketplaceSeedService implements OnApplicationBootstrap {
  constructor(
    private readonly config: ConfigService<AppEnvironment, true>,
    private readonly repository: MarketplaceRepository,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) !== 'development') return;
    for (const seed of seeds) await this.repository.upsertSeed(seed);
  }
}

function makeSeed(
  slug: string,
  name: string,
  area: string,
  city: string,
  longitude: number,
  latitude: number,
  rating: number,
  startingPrice: number,
): SeedStore {
  return {
    slug,
    store: {
      slug,
      name,
      description: `Premium grooming in ${area}, with precision cuts and thoughtful service.`,
      categories: ['barbershop', 'hair', 'beard'],
      rating,
      reviewCount: Math.round(rating * 91),
      startingPrice,
      currency: 'INR',
      location: {
        addressLine: `12, ${area} Main Road`,
        area,
        city,
        state: 'Maharashtra',
        postalCode: city === 'Mumbai' ? '400050' : '411001',
        geo: { type: 'Point', coordinates: [longitude, latitude] },
      },
      amenities: ['Air conditioned', 'Card payments', 'Wi-Fi'],
      openingHours: commonHours,
      isActive: true,
      isOpen: true,
    },
    services: [
      {
        name: 'Premium Haircut',
        description: 'Consultation, wash and precision cut.',
        category: 'hair',
        durationMinutes: 45,
        price: startingPrice,
        currency: 'INR',
      },
      {
        name: 'Beard Styling',
        description: 'Shape, trim and finishing treatment.',
        category: 'beard',
        durationMinutes: 30,
        price: Math.round(startingPrice * 0.65),
        currency: 'INR',
      },
      {
        name: 'Hair & Beard',
        description: 'Complete haircut and beard styling.',
        category: 'combo',
        durationMinutes: 75,
        price: Math.round(startingPrice * 1.45),
        currency: 'INR',
      },
    ],
    barbers: [
      {
        displayName: 'Alex Morgan',
        title: 'Master Barber',
        bio: 'Specialist in modern fades and classic grooming.',
        specialties: ['Fades', 'Beard design'],
        rating,
        reviewCount: 126,
      },
      {
        displayName: 'Rohan Mehta',
        title: 'Senior Stylist',
        bio: 'Known for textured cuts and personal consultations.',
        specialties: ['Texture', 'Scissor cuts'],
        rating: Math.max(4.4, rating - 0.1),
        reviewCount: 94,
      },
    ],
  };
}
