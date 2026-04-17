import { IsString, IsOptional, IsEnum, IsDateString, IsArray, ValidateNested } from 'class-validator';
import { Priority, FailureType } from '@prisma/client';

export class CreateTicketDto {
  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsString()
  contractId: string;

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
  @IsArray()
  @IsString({ each: true })
  instrumentIds?: string[];
}
