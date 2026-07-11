import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ _id: false })
export class StoreLocationRecord {
  @Prop({ required: true }) addressLine!: string;
  @Prop({ required: true, index: true }) area!: string;
  @Prop({ required: true, index: true }) city!: string;
  @Prop({ required: true }) state!: string;
  @Prop({ required: true }) postalCode!: string;
  @Prop({
    type: { type: String, enum: ['Point'], required: true },
    coordinates: [Number],
  })
  geo!: { type: 'Point'; coordinates: [number, number] };
}
const StoreLocationSchema = SchemaFactory.createForClass(StoreLocationRecord);

@Schema({ collection: 'stores', timestamps: true, versionKey: false })
export class StoreRecord {
  @Prop({ required: true, unique: true }) slug!: string;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true }) description!: string;
  @Prop({ type: [String], default: [] }) categories!: string[];
  @Prop({ required: true, min: 0, max: 5 }) rating!: number;
  @Prop({ required: true, min: 0 }) reviewCount!: number;
  @Prop({ required: true, min: 0 }) startingPrice!: number;
  @Prop({ required: true, default: 'INR' }) currency!: string;
  @Prop({ type: StoreLocationSchema, required: true })
  location!: StoreLocationRecord;
  @Prop() heroImageUrl?: string;
  @Prop({ type: [String], default: [] }) amenities!: string[];
  @Prop({ type: [String], default: [] }) openingHours!: string[];
  @Prop({ default: true }) isActive!: boolean;
  @Prop({ default: true }) isOpen!: boolean;
}
export type StoreDocument = HydratedDocument<StoreRecord>;
export const StoreSchema = SchemaFactory.createForClass(StoreRecord);
StoreSchema.index({ 'location.geo': '2dsphere' });
StoreSchema.index({ 'location.city': 1, 'location.area': 1, isActive: 1 });
StoreSchema.index({ categories: 1, rating: -1, isActive: 1 });
StoreSchema.index({ name: 'text', description: 'text', categories: 'text' });

@Schema({ collection: 'services', timestamps: true, versionKey: false })
export class ServiceRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: StoreRecord.name })
  storeId!: Types.ObjectId;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true }) description!: string;
  @Prop({ required: true }) category!: string;
  @Prop({ required: true, min: 5 }) durationMinutes!: number;
  @Prop({ required: true, min: 0 }) price!: number;
  @Prop({ default: 'INR' }) currency!: string;
  @Prop({ default: true }) isActive!: boolean;
}
export const ServiceSchema = SchemaFactory.createForClass(ServiceRecord);
ServiceSchema.index({ storeId: 1, isActive: 1, category: 1 });

@Schema({ collection: 'barber_profiles', timestamps: true, versionKey: false })
export class BarberProfileRecord {
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: StoreRecord.name })
  storeId!: Types.ObjectId;
  @Prop({ required: true }) displayName!: string;
  @Prop({ required: true }) title!: string;
  @Prop({ required: true }) bio!: string;
  @Prop({ type: [String], default: [] }) specialties!: string[];
  @Prop({ required: true, min: 0, max: 5 }) rating!: number;
  @Prop({ required: true, min: 0 }) reviewCount!: number;
  @Prop() avatarUrl?: string;
  @Prop({ default: true }) isActive!: boolean;
}
export const BarberProfileSchema =
  SchemaFactory.createForClass(BarberProfileRecord);
BarberProfileSchema.index({ storeId: 1, isActive: 1, rating: -1 });
