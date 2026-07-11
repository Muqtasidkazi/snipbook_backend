import { ApiHttpException } from '../../../common/http/api-http.exception';
import { MarketplaceService } from '../../marketplace/application/marketplace.service';
import { AvailabilityRepository } from '../infrastructure/availability.repository';
import { AvailabilityService } from './availability.service';

describe('AvailabilityService', () => {
  const resources = {
    storeId: '665f25d5cf39f40cb839c110',
    serviceId: '665f25d5cf39f40cb839c112',
    barberId: '665f25d5cf39f40cb839c118',
    serviceDurationMinutes: 45,
    price: 749,
    currency: 'INR',
  };
  const schedule = {
    timeZone: 'Asia/Kolkata',
    slotIntervalMinutes: 15,
    workingWindows: [{ dayOfWeek: 1, startTime: '09:00', endTime: '21:00' }],
  };
  const repository = { findSchedule: jest.fn() };
  const marketplace = { schedulingResources: jest.fn() };
  const service = new AvailabilityService(
    repository as unknown as AvailabilityRepository,
    marketplace as unknown as MarketplaceService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    marketplace.schedulingResources.mockResolvedValue(resources);
    repository.findSchedule.mockResolvedValue(schedule);
  });

  it('generates salon-local slots with the service duration', async () => {
    const result = await service.day(
      'the-grooming-lab-bandra',
      resources.serviceId,
      resources.barberId,
      '2026-07-06',
      '2026-07-05T00:00:00.000Z',
    );

    expect(result.timeZone).toBe('Asia/Kolkata');
    expect(result.minimumLeadTimeMinutes).toBe(180);
    expect(result.slots[0]).toMatchObject({
      localStartTime: '09:00',
      localEndTime: '09:45',
      startAt: '2026-07-06T03:30:00.000Z',
    });
    expect(result.slots.at(-1)?.localEndTime).toBe('21:00');
  });

  it('removes slots inside the three-hour lead time', async () => {
    const result = await service.day(
      'the-grooming-lab-bandra',
      resources.serviceId,
      resources.barberId,
      '2026-07-06',
      '2026-07-06T04:00:00.000Z',
    );

    expect(result.slots[0]?.localStartTime).toBe('12:30');
  });

  it('rejects dates beyond the booking horizon', async () => {
    await expect(
      service.day(
        'the-grooming-lab-bandra',
        resources.serviceId,
        resources.barberId,
        '2026-09-01',
        '2026-07-06T04:00:00.000Z',
      ),
    ).rejects.toMatchObject({
      response: { code: 'AVAILABILITY_DATE_TOO_FAR' },
    });
  });

  it('returns a stable error when no schedule is configured', async () => {
    repository.findSchedule.mockResolvedValue(null);
    await expect(
      service.day(
        'the-grooming-lab-bandra',
        resources.serviceId,
        resources.barberId,
        '2026-07-06',
        '2026-07-05T00:00:00.000Z',
      ),
    ).rejects.toBeInstanceOf(ApiHttpException);
  });
});
