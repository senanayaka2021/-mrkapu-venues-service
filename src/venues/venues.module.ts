import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { S3Service } from '../common/s3.service';
import { SharedUserAccountModule } from '../shared/data-access/shared-user-account.module';
import { SharedEventsModule } from '../shared/events/shared-events.module';
import { Venue, VenueSchema } from './venues.entity';
import { VenuesController } from './venues.controller';
import { VenuesService } from './venues.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Venue.name, schema: VenueSchema }]),
    SharedUserAccountModule,
    SharedEventsModule,
  ],
  controllers: [VenuesController],
  providers: [VenuesService, S3Service],
})
export class VenuesModule {}
