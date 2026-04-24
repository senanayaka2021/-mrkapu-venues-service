import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class S3Service {
  private readonly bucket: string;
  private readonly region: string;
  private readonly publicBaseUrl?: string;
  private readonly client: S3Client;

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get<string>('AWS_S3_BUCKET') || '';
    this.region = this.configService.get<string>('AWS_REGION') || 'ap-south-1';
    this.publicBaseUrl =
      this.configService.get<string>('AWS_S3_PUBLIC_URL') || undefined;

    const accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey =
      this.configService.get<string>('AWS_SECRET_ACCESS_KEY');
    const credentials =
      accessKeyId && secretAccessKey
        ? { accessKeyId, secretAccessKey }
        : undefined;

    this.client = new S3Client({
      region: this.region,
      credentials,
    });
  }

  private getBucket(): string {
    if (!this.bucket) {
      throw new Error('AWS_S3_BUCKET is not configured');
    }
    return this.bucket;
  }

  private getPublicUrl(key: string): string {
    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl.replace(/\/$/, '')}/${key}`;
    }

    return `https://${this.getBucket()}.s3.${this.region}.amazonaws.com/${key}`;
  }

  async createPresignedUpload(
    key: string,
    contentType: string,
    expiresInSeconds = 900,
  ) {
    const command = new PutObjectCommand({
      Bucket: this.getBucket(),
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });

    return {
      uploadUrl,
      key,
      fileUrl: this.getPublicUrl(key),
      expiresIn: expiresInSeconds,
    };
  }
}
