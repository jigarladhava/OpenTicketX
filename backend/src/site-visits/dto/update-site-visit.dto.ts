import { IsString, IsOptional, IsNumber, IsDateString } from 'class-validator';

export class UpdateSiteVisitDto {
  @IsOptional()
  @IsDateString()
  checkOutTime?: string;

  @IsOptional()
  @IsNumber()
  checkOutLat?: number;

  @IsOptional()
  @IsNumber()
  checkOutLng?: number;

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
