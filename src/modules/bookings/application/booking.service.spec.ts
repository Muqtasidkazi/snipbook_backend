import { HttpStatus } from '@nestjs/common';
import { PaymentPreference, BookingStatus } from '../contracts/booking.dto';
import { BookingService } from './booking.service';

describe('BookingService cancellation', () => {
  const bookingId = '507f1f77bcf86cd799439011';
  const customerId = '507f1f77bcf86cd799439012';
  const startsAt = new Date('2026-07-15T10:00:00.000Z');

  function makeBooking(overrides: Record<string, unknown> = {}) {
    return {
      _id: bookingId,
      customerId,
      storeId: '507f1f77bcf86cd799439013',
      serviceId: '507f1f77bcf86cd799439014',
      barberId: '507f1f77bcf86cd799439015',
      startsAt,
      endsAt: new Date('2026-07-15T10:30:00.000Z'),
      status: BookingStatus.PendingSalonApproval,
      paymentPreference: PaymentPreference.PayAtSalon,
      amount: 500,
      currency: 'INR',
      createdAt: new Date('2026-07-10T10:00:00.000Z'),
      updatedAt: new Date('2026-07-10T10:00:00.000Z'),
      ...overrides,
    };
  }

  function makeService(repository: Record<string, jest.Mock>) {
    return new BookingService(repository as never, {} as never);
  }

  it('cancels own pending booking before the 10-minute cutoff', async () => {
    const cancelled = makeBooking({
      status: BookingStatus.Cancelled,
      cancelledAt: new Date('2026-07-15T09:00:00.000Z'),
      cancelledReason: 'Plans changed',
      refundPolicy: 'full_refund',
    });
    const repository = {
      findById: jest.fn().mockResolvedValue(makeBooking()),
      cancelForCustomer: jest.fn().mockResolvedValue(cancelled),
    };

    const result = await makeService(repository).cancel(
      bookingId,
      customerId,
      { reason: 'Plans changed' },
      new Date('2026-07-15T09:00:00.000Z'),
    );

    expect(repository.cancelForCustomer).toHaveBeenCalledWith(
      bookingId,
      customerId,
      { reason: 'Plans changed' },
    );
    expect(result.status).toBe(BookingStatus.Cancelled);
    expect(result.refundPolicy).toBe('full_refund');
  });

  it('rejects cancellation inside the 10-minute cutoff', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue(makeBooking()),
      cancelForCustomer: jest.fn(),
    };

    await expect(
      makeService(repository).cancel(
        bookingId,
        customerId,
        {},
        new Date('2026-07-15T09:55:01.000Z'),
      ),
    ).rejects.toHaveProperty('status', HttpStatus.CONFLICT);
    expect(repository.cancelForCustomer).not.toHaveBeenCalled();
  });

  it('does not expose another customer booking', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue(makeBooking()),
      cancelForCustomer: jest.fn(),
    };

    await expect(
      makeService(repository).cancel(
        bookingId,
        '507f1f77bcf86cd799439099',
        {},
        new Date('2026-07-15T09:00:00.000Z'),
      ),
    ).rejects.toHaveProperty('status', HttpStatus.NOT_FOUND);
    expect(repository.cancelForCustomer).not.toHaveBeenCalled();
  });
});
