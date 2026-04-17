import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateTenderTypeDto {
  @IsOptional()
  @IsString()
  tenderName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
