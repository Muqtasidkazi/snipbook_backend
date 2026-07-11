import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  BookingStatus,
  type CancelBookingDto,
  CreateBookingDto,
  type RejectBookingDto,
} from '../contracts/booking.dto';
import { BookingRecord, BookingSlotClaimRecord } from './booking.schemas';

@Injectable()
export class BookingRepository {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(BookingRecord.name)
    private readonly bookings: Model<BookingRecord>,
    @InjectModel(BookingSlotClaimRecord.name)
    private readonly claims: Model<BookingSlotClaimRecord>,
  ) {}

  findIdempotent(customerId: string, idempotencyKey: string) {
    return this.bookings
      .findOne({ customerId: new Types.ObjectId(customerId), idempotencyKey })
      .lean()
      .exec();
  }

  findForCustomer(customerId: string) {
    return this.bookings
      .find({ customerId: new Types.ObjectId(customerId) })
      .sort({ startsAt: -1 })
      .limit(50)
      .lean()
      .exec();
  }

  findById(bookingId: string) {
    return Types.ObjectId.isValid(bookingId)
      ? this.bookings.findById(bookingId).lean().exec()
      : Promise.resolve(null);
  }

  async createAtomic(
    customerId: string,
    input: CreateBookingDto,
    resources: {
      storeId: string;
      storeName: string;
      serviceName: string;
      barberName: string;
      price: number;
      currency: string;
    },
    idempotencyKey: string,
  ) {
    const session = await this.connection.startSession();
    try {
      let created: (BookingRecord & { _id: Types.ObjectId }) | undefined;
      await session.withTransaction(async () => {
        const booking = new this.bookings({
          customerId: new Types.ObjectId(customerId),
          storeId: new Types.ObjectId(resources.storeId),
          storeName: resources.storeName,
          serviceId: new Types.ObjectId(input.serviceId),
          serviceName: resources.serviceName,
          barberId: new Types.ObjectId(input.barberId),
          barberName: resources.barberName,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
          status: BookingStatus.PendingSalonApproval,
          paymentPreference: input.paymentPreference,
          notes: input.notes?.trim() || undefined,
          amount: resources.price,
          currency: resources.currency,
          idempotencyKey,
        });
        await booking.save({ session });
        created = booking.toObject();
        const claims = claimStarts(
          new Date(input.startsAt),
          new Date(input.endsAt),
        ).map((slotStart) => ({
          bookingId: booking._id,
          barberId: new Types.ObjectId(input.barberId),
          slotStart,
        }));
        await this.claims.insertMany(claims, { session, ordered: true });
      });
      return created!;
    } finally {
      await session.endSession();
    }
  }

  async approvePending(bookingId: string, actorUserId: string) {
    if (!Types.ObjectId.isValid(bookingId)) return null;
    return this.bookings
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          status: BookingStatus.PendingSalonApproval,
        },
        {
          $set: {
            status: BookingStatus.Confirmed,
            approvedAt: new Date(),
            approvedBy: new Types.ObjectId(actorUserId),
          },
        },
        { returnDocument: 'after' },
      )
      .lean()
      .exec();
  }

  async rejectPending(
    bookingId: string,
    actorUserId: string,
    input: RejectBookingDto,
  ) {
    if (!Types.ObjectId.isValid(bookingId)) return null;
    const session = await this.connection.startSession();
    try {
      let updated: (BookingRecord & { _id: Types.ObjectId }) | null = null;
      await session.withTransaction(async () => {
        updated = await this.bookings
          .findOneAndUpdate(
            {
              _id: new Types.ObjectId(bookingId),
              status: BookingStatus.PendingSalonApproval,
            },
            {
              $set: {
                status: BookingStatus.Rejected,
                rejectedAt: new Date(),
                rejectedBy: new Types.ObjectId(actorUserId),
                ...(input.reason?.trim()
                  ? { rejectedReason: input.reason.trim() }
                  : {}),
              },
            },
            { returnDocument: 'after', session },
          )
          .lean()
          .exec();
        if (updated) {
          await this.claims
            .deleteMany({ bookingId: new Types.ObjectId(bookingId) })
            .session(session)
            .exec();
        }
      });
      return updated;
    } finally {
      await session.endSession();
    }
  }

  async cancelForCustomer(
    bookingId: string,
    customerId: string,
    input: CancelBookingDto,
  ) {
    if (!Types.ObjectId.isValid(bookingId)) return null;
    const session = await this.connection.startSession();
    try {
      let updated: (BookingRecord & { _id: Types.ObjectId }) | null = null;
      await session.withTransaction(async () => {
        updated = await this.bookings
          .findOneAndUpdate(
            {
              _id: new Types.ObjectId(bookingId),
              customerId: new Types.ObjectId(customerId),
              status: {
                $in: [
                  BookingStatus.PendingSalonApproval,
                  BookingStatus.Confirmed,
                ],
              },
            },
            {
              $set: {
                status: BookingStatus.Cancelled,
                cancelledAt: new Date(),
                cancelledBy: new Types.ObjectId(customerId),
                refundPolicy: 'full_refund',
                ...(input.reason?.trim()
                  ? { cancelledReason: input.reason.trim() }
                  : {}),
              },
            },
            { returnDocument: 'after', session },
          )
          .lean()
          .exec();
        if (updated) {
          await this.claims
            .deleteMany({ bookingId: new Types.ObjectId(bookingId) })
            .session(session)
            .exec();
        }
      });
      return updated;
    } finally {
      await session.endSession();
    }
  }
}

function claimStarts(start: Date, end: Date): Date[] {
  const values: Date[] = [];
  for (let time = start.getTime(); time < end.getTime(); time += 15 * 60_000)
    values.push(new Date(time));
  return values;
}
