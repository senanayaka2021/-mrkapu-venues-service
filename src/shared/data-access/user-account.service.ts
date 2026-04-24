import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  createDomainEvent,
  DOMAIN_EVENT_TYPES,
} from '../contracts/domain-events';
import { EventPublisherService } from '../events/event-publisher.service';
import { User } from './user.entity';

@Injectable()
export class UserAccountService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly eventPublisher: EventPublisherService,
  ) {}

  async setRole(id: string, role: string) {
    const updated = await this.userModel
      .findByIdAndUpdate(id, { role }, { new: true })
      .exec();

    if (updated) {
      await this.eventPublisher.publish(
        createDomainEvent(DOMAIN_EVENT_TYPES.userProfileUpdated, {
          userId: updated._id.toString(),
        }),
      );
    }

    return updated;
  }
}
