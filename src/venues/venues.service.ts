import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { S3Service } from '../common/s3.service';
import {
  createDomainEvent,
  DOMAIN_EVENT_TYPES,
} from '../shared/contracts/domain-events';
import { UserAccountService } from '../shared/data-access/user-account.service';
import { EventPublisherService } from '../shared/events/event-publisher.service';
import { AddVenueReviewDto } from './dto/add-review.dto';
import { CreateVenuePresignDto } from './dto/create-presign.dto';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueStatusDto } from './dto/update-venue-status.dto';
import { Venue } from './venues.entity';

@Injectable()
export class VenuesService {
  constructor(
    @InjectModel(Venue.name)
    private readonly venueModel: Model<Venue>,
    private readonly s3Service: S3Service,
    private readonly userAccountService: UserAccountService,
    private readonly eventPublisher: EventPublisherService,
  ) {}

  async createPresignedUpload(dto: CreateVenuePresignDto) {
    const keyPrefix = dto.ownerUserId ? `venues/${dto.ownerUserId}` : 'venues';
    const sanitizedName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${keyPrefix}/${Date.now()}-${sanitizedName}`;

    return this.s3Service.createPresignedUpload(key, dto.contentType);
  }

  async createVenue(dto: CreateVenueDto) {
    if (!dto.ownerUserId || !dto.venueName || !dto.address || !dto.city) {
      throw new BadRequestException(
        'ownerUserId, venueName, address, and city are required',
      );
    }

    const venue = new this.venueModel({
      ...dto,
      phoneNumbers: dto.phoneNumbers || [],
      whatsappNumbers: dto.whatsappNumbers || [],
      galleries: dto.galleries || [],
      halls: dto.halls || [],
      status: 'pending',
      averageRating: 0,
      reviewsCount: 0,
      reviews: [],
    });

    const saved = await venue.save();
    await this.userAccountService.setRole(dto.ownerUserId, 'vendor');
    await this.eventPublisher.publish(
      createDomainEvent(DOMAIN_EVENT_TYPES.venueUpdated, {
        venueId: saved._id.toString(),
      }),
    );

    return saved;
  }

  async listVenues(status = 'approved') {
    return this.venueModel.find({ status }).sort({ createdAt: -1 }).lean().exec();
  }

  async listVenuesByOwner(ownerUserId: string) {
    return this.venueModel
      .find({ ownerUserId })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async getVenue(id: string) {
    const venue = await this.venueModel.findById(id).lean().exec();
    if (!venue) {
      throw new NotFoundException('Venue not found');
    }
    return venue;
  }

  async addReview(venueId: string, dto: AddVenueReviewDto) {
    if (!dto.userId) {
      throw new BadRequestException('userId is required');
    }
    if (dto.rating < 1 || dto.rating > 5) {
      throw new BadRequestException('rating must be between 1 and 5');
    }

    const venue = await this.venueModel.findById(venueId).exec();
    if (!venue) {
      throw new NotFoundException('Venue not found');
    }

    const existing = (venue.reviews || []).find(
      (review) => review.userId === dto.userId,
    );

    if (existing) {
      existing.rating = dto.rating;
      existing.comment = dto.comment;
      existing.reviewerName = dto.reviewerName;
      existing.createdAt = new Date();
    } else {
      venue.reviews = venue.reviews || [];
      venue.reviews.push({
        userId: dto.userId,
        rating: dto.rating,
        comment: dto.comment,
        reviewerName: dto.reviewerName,
        createdAt: new Date(),
      });
    }

    const total = venue.reviews.reduce(
      (sum, review) => sum + (review.rating || 0),
      0,
    );
    venue.reviewsCount = venue.reviews.length;
    venue.averageRating = venue.reviews.length ? total / venue.reviews.length : 0;

    await venue.save();
    await this.eventPublisher.publish(
      createDomainEvent(DOMAIN_EVENT_TYPES.venueUpdated, {
        venueId: venue._id.toString(),
      }),
    );

    return venue.toObject();
  }

  async updateStatus(venueId: string, dto: UpdateVenueStatusDto) {
    const venue = await this.venueModel
      .findByIdAndUpdate(venueId, { status: dto.status }, { new: true })
      .exec();

    if (!venue) {
      throw new NotFoundException('Venue not found');
    }

    await this.eventPublisher.publish(
      createDomainEvent(DOMAIN_EVENT_TYPES.venueUpdated, {
        venueId: venue._id.toString(),
      }),
    );

    return venue;
  }

  async seedVenues(count = 6) {
    const existing = await this.venueModel.countDocuments({}).exec();
    if (existing > 0) {
      return { created: 0, skipped: true };
    }

    const sampleImages = [
      'https://images.pexels.com/photos/62683/pexels-photo-62683.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/169198/pexels-photo-169198.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/262048/pexels-photo-262048.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/261395/pexels-photo-261395.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/210474/pexels-photo-210474.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ];

    const hallTemplates = [
      {
        name: 'Grand Ballroom',
        capacity: 400,
        priceRangeMin: 600000,
        priceRangeMax: 1200000,
      },
      {
        name: 'Garden Pavilion',
        capacity: 250,
        priceRangeMin: 350000,
        priceRangeMax: 750000,
      },
      {
        name: 'Rooftop Terrace',
        capacity: 180,
        priceRangeMin: 250000,
        priceRangeMax: 600000,
      },
    ];

    const venues = Array.from({ length: count }).map((_, index) => {
      const cover = sampleImages[index % sampleImages.length];
      const gallery = [
        cover,
        sampleImages[(index + 1) % sampleImages.length],
        sampleImages[(index + 2) % sampleImages.length],
        sampleImages[(index + 3) % sampleImages.length],
      ];

      return {
        ownerUserId: `seed-owner-${index + 1}`,
        venueName: `Regal Wedding Hotel ${index + 1}`,
        address: `${120 + index} Ocean View Road`,
        city: 'Colombo',
        phoneNumbers: ['+94 77 123 45 67'],
        whatsappNumbers: ['+94 77 123 45 67'],
        facebookUrl: 'https://facebook.com',
        capacity: 500,
        priceRangeMin: 300000,
        priceRangeMax: 1200000,
        description:
          'A luxury wedding destination with curated halls, scenic backdrops, and premium service.',
        galleries: gallery,
        location: {
          lat: 6.9271,
          lng: 79.8612,
          mapUrl:
            'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d31686.093801231007!2d79.855!3d6.927!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ae2593c7aa1a3f9%3A0x400b2b0b1f1c0b0!2sColombo!5e0!3m2!1sen!2slk!4v1710000000000',
        },
        halls: hallTemplates.map((hall, hallIndex) => ({
          ...hall,
          description:
            'Ideal for receptions and ceremonies with modern amenities.',
          gallery: [
            sampleImages[(index + hallIndex + 2) % sampleImages.length],
            sampleImages[(index + hallIndex + 3) % sampleImages.length],
          ],
        })),
        status: 'approved',
        averageRating: 4.7,
        reviewsCount: 18,
        reviews: [
          {
            userId: `seed-user-${index + 1}`,
            rating: 5,
            comment: 'Amazing venue and very helpful staff!',
            reviewerName: 'Kasun',
            createdAt: new Date(),
          },
        ],
      };
    });

    const created = await this.venueModel.insertMany(venues);
    return { created: created.length, skipped: false };
  }
}
