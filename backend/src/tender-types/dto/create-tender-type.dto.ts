import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateTenderTypeDto {
  @IsString()
  tenderCode: string;

  @IsString()
  tenderName: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
