import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SharedEventsModule } from '../events/shared-events.module';
import { User, UserSchema } from './user.entity';
import { UserAccountService } from './user-account.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    SharedEventsModule,
  ],
  providers: [UserAccountService],
  exports: [UserAccountService],
})
export class SharedUserAccountModule {}
