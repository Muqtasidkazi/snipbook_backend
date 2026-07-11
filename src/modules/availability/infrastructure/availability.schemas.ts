import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ _id: false })
export class WorkingWindowRecord {
  @Prop({ required: true, min: 0, max: 6 }) dayOfWeek!: number;
  @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
  startTime!: string;
  @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
  endTime!: string;
}
const WorkingWindowSchema = SchemaFactory.createForClass(WorkingWindowRecord);

@Schema({ collection: 'barber_schedules', timestamps: true, versionKey: false })
export class BarberScheduleRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, index: true })
  storeId!: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, required: true, index: true })
  barberId!: Types.ObjectId;
  @Prop({ required: true, default: 'Asia/Kolkata' }) timeZone!: string;
  @Prop({ required: true, min: 5, max: 60, default: 15 })
  slotIntervalMinutes!: number;
  @Prop({ type: [WorkingWindowSchema], default: [] })
  workingWindows!: WorkingWindowRecord[];
  @Prop({ default: true }) isActive!: boolean;
}

export type BarberScheduleDocument = HydratedDocument<BarberScheduleRecord>;
export const BarberScheduleSchema =
  SchemaFactory.createForClass(BarberScheduleRecord);
BarberScheduleSchema.index({ storeId: 1, barberId: 1 }, { unique: true });
