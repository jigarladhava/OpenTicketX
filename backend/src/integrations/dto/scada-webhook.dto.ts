import { IsString, IsOptional, IsEnum, IsArray } from 'class-validator';
import { Priority, FailureType } from '@prisma/client';

export class ScadaWebhookDto {
  @IsString()
  siteCode: string;

  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsEnum(FailureType)
  failureType?: FailureType;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  instrumentCodes?: string[];

  @IsOptional()
  @IsString()
  contractId?: string;

  @IsOptional()
  @IsString()
  vendorId?: string;
}
