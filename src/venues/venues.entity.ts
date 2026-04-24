import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class VenueLocation {
  @Prop()
  lat?: number;

  @Prop()
  lng?: number;

  @Prop()
  placeId?: string;

  @Prop()
  mapUrl?: string;
}

@Schema({ _id: false })
export class VenueHall {
  @Prop({ required: true })
  name!: string;

  @Prop()
  capacity?: number;

  @Prop()
  priceRangeMin?: number;

  @Prop()
  priceRangeMax?: number;

  @Prop()
  description?: string;

  @Prop({ type: [String], default: [] })
  gallery!: string[];
}

@Schema({ _id: false })
export class VenueReview {
  @Prop({ required: true })
  userId!: string;

  @Prop({ required: true })
  rating!: number;

  @Prop()
  comment?: string;

  @Prop()
  reviewerName?: string;

  @Prop({ default: Date.now })
  createdAt!: Date;
}

@Schema({ timestamps: true })
export class Venue {
  @Prop({ required: true, index: true })
  ownerUserId!: string;

  @Prop({ required: true })
  venueName!: string;

  @Prop({ required: true })
  address!: string;

  @Prop({ required: true })
  city!: string;

  @Prop({ type: [String], default: [] })
  phoneNumbers!: string[];

  @Prop({ type: [String], default: [] })
  whatsappNumbers!: string[];

  @Prop()
  facebookUrl?: string;

  @Prop()
  capacity?: number;

  @Prop()
  priceRangeMin?: number;

  @Prop()
  priceRangeMax?: number;

  @Prop()
  description?: string;

  @Prop({ type: [String], default: [] })
  galleries!: string[];

  @Prop({ type: VenueLocation })
  location?: VenueLocation;

  @Prop({ type: [VenueHall], default: [] })
  halls!: VenueHall[];

  @Prop({ default: 'pending', index: true })
  status!: string;

  @Prop({ default: 0 })
  averageRating!: number;

  @Prop({ default: 0 })
  reviewsCount!: number;

  @Prop({ type: [VenueReview], default: [] })
  reviews!: VenueReview[];
}

export const VenueSchema = SchemaFactory.createForClass(Venue);
