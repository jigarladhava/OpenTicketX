import { IsString, IsOptional, IsNumber, IsDateString } from 'class-validator';

export class CreateInstrumentDto {
  @IsString()
  instrumentCode: string;

  @IsString()
  instrumentName: string;

  @IsString()
  instrumentType: string;

  @IsOptional()
  @IsString()
  manufacturer?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  serialNumber?: string;

  @IsString()
  siteLocationId: string;

  @IsOptional()
  @IsDateString()
  installationDate?: string;

  @IsOptional()
  @IsDateString()
  warrantyExpiry?: string;

  @IsOptional()
  @IsNumber()
  equipmentCost?: number;
}
