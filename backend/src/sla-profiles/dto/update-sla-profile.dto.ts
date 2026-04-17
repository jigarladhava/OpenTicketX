import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateSLAProfileDto {
  @IsOptional()
  @IsString()
  profileName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
