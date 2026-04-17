import { IsString, IsOptional, IsNumber, IsDateString } from 'class-validator';

export class CreateSiteVisitDto {
  @IsString()
  ticketId: string;

  @IsOptional()
  @IsString()
  engineerId?: string;

  @IsOptional()
  @IsDateString()
  checkInTime?: string;

  @IsOptional()
  @IsNumber()
  checkInLat?: number;

  @IsOptional()
  @IsNumber()
  checkInLng?: number;

  @IsOptional()
  @IsString()
  geoOverrideReason?: string;

  @IsOptional()
  @IsString()
  workPerformed?: string;

  @IsOptional()
  @IsString()
  partsUsed?: string;

  @IsOptional()
  @IsString()
  nextAction?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
