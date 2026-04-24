import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AddVenueReviewDto } from './dto/add-review.dto';
import { CreateVenuePresignDto } from './dto/create-presign.dto';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueStatusDto } from './dto/update-venue-status.dto';
import { VenuesService } from './venues.service';

@Controller('venues')
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @Post('presign')
  async presign(@Body() dto: CreateVenuePresignDto) {
    return this.venuesService.createPresignedUpload(dto);
  }

  @Post()
  async createVenue(@Body() dto: CreateVenueDto) {
    return this.venuesService.createVenue(dto);
  }

  @Get()
  async list(@Query('status') status?: string) {
    return this.venuesService.listVenues(status || 'approved');
  }

  @Get('owner/:ownerUserId')
  async listByOwner(@Param('ownerUserId') ownerUserId: string) {
    return this.venuesService.listVenuesByOwner(ownerUserId);
  }

  @Get(':id')
  async getVenue(@Param('id') id: string) {
    return this.venuesService.getVenue(id);
  }

  @Post(':id/reviews')
  async addReview(@Param('id') id: string, @Body() dto: AddVenueReviewDto) {
    return this.venuesService.addReview(id, dto);
  }

  @Post(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateVenueStatusDto,
  ) {
    return this.venuesService.updateStatus(id, dto);
  }

  @Post('seed')
  async seed() {
    return this.venuesService.seedVenues();
  }
}
