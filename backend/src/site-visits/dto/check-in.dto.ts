import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CheckInDto {
  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsOptional()
  @IsString()
  overrideReason?: string;
}
