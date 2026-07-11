import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BarberScheduleRecord } from './availability.schemas';

@Injectable()
export class AvailabilityRepository {
  constructor(
    @InjectModel(BarberScheduleRecord.name)
    private readonly schedules: Model<BarberScheduleRecord>,
  ) {}

  findSchedule(storeId: string, barberId: string) {
    return this.schedules
      .findOne({
        storeId: new Types.ObjectId(storeId),
        barberId: new Types.ObjectId(barberId),
        isActive: true,
      })
      .lean()
      .exec();
  }

  upsertDefaultSchedule(storeId: string, barberId: string, timeZone: string) {
    return this.schedules
      .findOneAndUpdate(
        {
          storeId: new Types.ObjectId(storeId),
          barberId: new Types.ObjectId(barberId),
        },
        {
          $setOnInsert: {
            storeId: new Types.ObjectId(storeId),
            barberId: new Types.ObjectId(barberId),
            timeZone,
            slotIntervalMinutes: 15,
            isActive: true,
            workingWindows: defaultWorkingWindows,
          },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      )
      .exec();
  }
}

const defaultWorkingWindows = Array.from({ length: 7 }, (_, dayOfWeek) => ({
  dayOfWeek,
  startTime: dayOfWeek === 0 || dayOfWeek === 6 ? '10:00' : '09:00',
  endTime: dayOfWeek === 0 || dayOfWeek === 6 ? '22:00' : '21:00',
}));
