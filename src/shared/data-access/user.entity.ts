import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop()
  role?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
