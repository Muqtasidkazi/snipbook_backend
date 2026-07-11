import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiHttpException } from '../../../common/http/api-http.exception';
import { AvailabilityService } from '../../availability/application/availability.service';
import {
  BookingDto,
  BookingStatus,
  CancelBookingDto,
  CreateBookingDto,
  PaymentPreference,
  RejectBookingDto,
} from '../contracts/booking.dto';
import { BookingRepository } from '../infrastructure/booking.repository';

@Injectable()
export class BookingService {
  constructor(
    private readonly repository: BookingRepository,
    private readonly availability: AvailabilityService,
  ) {}

  async create(
    customerId: string,
    input: CreateBookingDto,
    idempotencyKey: string,
  ): Promise<BookingDto> {
    if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey))
      throw new ApiHttpException(
        HttpStatus.BAD_REQUEST,
        'IDEMPOTENCY_KEY_INVALID',
        'A valid Idempotency-Key header is required.',
      );
    const existing = await this.repository.findIdempotent(
      customerId,
      idempotencyKey,
    );
    if (existing) return this.toDto(existing);
    const resources = await this.availability.validateSlot(
      input.storeIdOrSlug,
      input.serviceId,
      input.barberId,
      input.startsAt,
      input.endsAt,
    );
    try {
      const booking = await this.repository.createAtomic(
        customerId,
        input,
        resources,
        idempotencyKey,
      );
      return this.toDto(booking);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        const replay = await this.repository.findIdempotent(
          customerId,
          idempotencyKey,
        );
        if (replay) return this.toDto(replay);
        throw new ApiHttpException(
          HttpStatus.CONFLICT,
          'SLOT_UNAVAILABLE',
          'The selected appointment time was just taken.',
        );
      }
      throw error;
    }
  }

  async listMine(customerId: string): Promise<BookingDto[]> {
    const bookings = await this.repository.findForCustomer(customerId);
    return bookings.map((booking) => this.toDto(booking));
  }

  async approve(bookingId: string, actorUserId: string): Promise<BookingDto> {
    await this.assertPendingExists(bookingId);
    const booking = await this.repository.approvePending(
      bookingId,
      actorUserId,
    );
    if (!booking) this.statusConflict();
    return this.toDto(booking);
  }

  async reject(
    bookingId: string,
    actorUserId: string,
    input: RejectBookingDto,
  ): Promise<BookingDto> {
    await this.assertPendingExists(bookingId);
    const booking = await this.repository.rejectPending(
      bookingId,
      actorUserId,
      input,
    );
    if (!booking) this.statusConflict();
    return this.toDto(booking);
  }

  async cancel(
    bookingId: string,
    customerId: string,
    input: CancelBookingDto,
    now = new Date(),
  ): Promise<BookingDto> {
    const booking = await this.assertCustomerCancelable(
      bookingId,
      customerId,
      now,
    );
    const updated = await this.repository.cancelForCustomer(
      String(booking._id),
      customerId,
      input,
    );
    if (!updated) this.cancellationConflict();
    return this.toDto(updated);
  }

  private toDto(value: BookingView): BookingDto {
    return {
      id: String(value._id),
      customerId: String(value.customerId),
      storeId: String(value.storeId),
      ...(value.storeName ? { storeName: String(value.storeName) } : {}),
      serviceId: String(value.serviceId),
      ...(value.serviceName ? { serviceName: String(value.serviceName) } : {}),
      barberId: String(value.barberId),
      ...(value.barberName ? { barberName: String(value.barberName) } : {}),
      startsAt: new Date(value.startsAt).toISOString(),
      endsAt: new Date(value.endsAt).toISOString(),
      status: value.status,
      paymentPreference: value.paymentPreference,
      ...(value.notes ? { notes: String(value.notes) } : {}),
      ...(value.rejectedReason
        ? { rejectedReason: String(value.rejectedReason) }
        : {}),
      ...(value.cancelledReason
        ? { cancelledReason: String(value.cancelledReason) }
        : {}),
      ...(value.refundPolicy
        ? { refundPolicy: String(value.refundPolicy) }
        : {}),
      amount: Number(value.amount),
      currency: String(value.currency),
      createdAt: new Date(value.createdAt ?? value.startsAt).toISOString(),
      updatedAt: new Date(value.updatedAt ?? value.startsAt).toISOString(),
      ...(value.approvedAt
        ? { approvedAt: new Date(value.approvedAt).toISOString() }
        : {}),
      ...(value.rejectedAt
        ? { rejectedAt: new Date(value.rejectedAt).toISOString() }
        : {}),
      ...(value.cancelledAt
        ? { cancelledAt: new Date(value.cancelledAt).toISOString() }
        : {}),
    };
  }

  private async assertPendingExists(bookingId: string): Promise<void> {
    const booking = await this.repository.findById(bookingId);
    if (!booking)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BOOKING_NOT_FOUND',
        'Booking not found.',
      );
    if (booking.status !== BookingStatus.PendingSalonApproval)
      this.statusConflict();
  }

  private statusConflict(): never {
    throw new ApiHttpException(
      HttpStatus.CONFLICT,
      'BOOKING_STATUS_CONFLICT',
      'Only pending salon approval bookings can be changed by this action.',
    );
  }

  private async assertCustomerCancelable(
    bookingId: string,
    customerId: string,
    now: Date,
  ): Promise<BookingView> {
    const booking = await this.repository.findById(bookingId);
    if (!booking)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BOOKING_NOT_FOUND',
        'Booking not found.',
      );
    if (String(booking.customerId) !== customerId)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BOOKING_NOT_FOUND',
        'Booking not found.',
      );
    if (
      ![BookingStatus.PendingSalonApproval, BookingStatus.Confirmed].includes(
        booking.status,
      )
    )
      this.cancellationConflict();
    const cutoff = new Date(booking.startsAt).getTime() - 10 * 60_000;
    if (now.getTime() > cutoff)
      throw new ApiHttpException(
        HttpStatus.CONFLICT,
        'BOOKING_CANCELLATION_WINDOW_CLOSED',
        'Bookings can be cancelled until 10 minutes before the appointment.',
      );
    return booking;
  }

  private cancellationConflict(): never {
    throw new ApiHttpException(
      HttpStatus.CONFLICT,
      'BOOKING_CANCELLATION_CONFLICT',
      'Only pending or confirmed bookings can be cancelled.',
    );
  }
}

type BookingView = {
  _id: unknown;
  customerId: unknown;
  storeId: unknown;
  storeName?: string;
  serviceId: unknown;
  serviceName?: string;
  barberId: unknown;
  barberName?: string;
  startsAt: Date;
  endsAt: Date;
  status: BookingStatus;
  paymentPreference: PaymentPreference;
  notes?: string;
  rejectedReason?: string;
  cancelledReason?: string;
  refundPolicy?: string;
  amount: number;
  currency: string;
  createdAt?: Date;
  updatedAt?: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  cancelledAt?: Date;
};
