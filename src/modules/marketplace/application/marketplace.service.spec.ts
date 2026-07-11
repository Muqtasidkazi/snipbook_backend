import { HttpStatus } from '@nestjs/common';
import { ApiHttpException } from '../../../common/http/api-http.exception';
import { MarketplaceRepository } from '../infrastructure/marketplace.repository';
import { MarketplaceService } from './marketplace.service';

describe('MarketplaceService', () => {
  const repository = {
    discover: jest.fn(),
    findStore: jest.fn(),
    storeChildren: jest.fn(),
    findBarber: jest.fn(),
  } as unknown as MarketplaceRepository;
  const service = new MarketplaceService(repository);

  beforeEach(() => jest.clearAllMocks());

  it('requires complete coordinates', async () => {
    await expectStatus(
      service.discover({ latitude: 19.06 }),
      HttpStatus.BAD_REQUEST,
    );
  });

  it('maps pagination metadata', async () => {
    jest
      .spyOn(repository, 'discover')
      .mockResolvedValue({ items: [], total: 12, page: 1, limit: 10 });
    await expect(service.discover({})).resolves.toEqual({
      items: [],
      total: 12,
      page: 1,
      limit: 10,
      hasNextPage: true,
    });
  });

  it('returns a stable missing-store error', async () => {
    jest.spyOn(repository, 'findStore').mockResolvedValue(null);
    await expectStatus(service.detail('missing'), HttpStatus.NOT_FOUND);
  });

  it('returns a stable missing-barber error within an existing store', async () => {
    jest
      .spyOn(repository, 'findStore')
      .mockResolvedValue({ _id: '507f1f77bcf86cd799439011' } as never);
    jest.spyOn(repository, 'findBarber').mockResolvedValue(null);
    await expectStatus(
      service.barberDetail('store', '507f1f77bcf86cd799439012'),
      HttpStatus.NOT_FOUND,
    );
  });
});

async function expectStatus(
  request: Promise<unknown>,
  status: HttpStatus,
): Promise<void> {
  try {
    await request;
    throw new Error('Expected request to reject.');
  } catch (error) {
    expect(error).toBeInstanceOf(ApiHttpException);
    expect((error as ApiHttpException).getStatus()).toBe(status);
  }
}
