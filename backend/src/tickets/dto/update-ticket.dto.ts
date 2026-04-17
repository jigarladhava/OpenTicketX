import { IsString, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { Priority, FailureType } from '@prisma/client';

export class UpdateTicketDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsString()
  vendorId?: string;

  @IsOptional()
  @IsString()
  siteLocationId?: string;

  @IsOptional()
  @IsString()
  assignedFieldEngineerId?: string;

  @IsOptional()
  @IsEnum(FailureType)
  failureType?: FailureType;

  @IsOptional()
  @IsDateString()
  failureTimestamp?: string;

  @IsOptional()
  @IsString()
  slaProfileId?: string;

  @IsOptional()
  @IsString()
  rootCause?: string;

  @IsOptional()
  @IsString()
  correctiveAction?: string;

  @IsOptional()
  @IsString()
  instrumentIds?: string[];
}
