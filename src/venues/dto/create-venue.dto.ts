type VenueLocationInput = {
  lat?: number;
  lng?: number;
  placeId?: string;
  mapUrl?: string;
};

type VenueHallInput = {
  name: string;
  capacity?: number;
  priceRangeMin?: number;
  priceRangeMax?: number;
  description?: string;
  gallery?: string[];
};

export class CreateVenueDto {
  ownerUserId!: string;
  venueName!: string;
  address!: string;
  city!: string;
  phoneNumbers?: string[];
  whatsappNumbers?: string[];
  facebookUrl?: string;
  capacity?: number;
  priceRangeMin?: number;
  priceRangeMax?: number;
  description?: string;
  galleries?: string[];
  location?: VenueLocationInput;
  halls?: VenueHallInput[];
}
