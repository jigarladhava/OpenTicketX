import { IsString, IsOptional, IsNumber, IsDateString } from 'class-validator';

export class UpdateInstrumentDto {
  @IsOptional()
  @IsString()
  instrumentName?: string;

  @IsOptional()
  @IsString()
  instrumentType?: string;

  @IsOptional()
  @IsString()
  manufacturer?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  serialNumber?: string;

  @IsOptional()
  @IsString()
  siteLocationId?: string;

  @IsOptional()
  @IsDateString()
  installationDate?: string;

  @IsOptional()
  @IsDateString()
  warrantyExpiry?: string;

  @IsOptional()
  @IsNumber()
  equipmentCost?: number;

  @IsOptional()
  @IsString()
  status?: string;
}
