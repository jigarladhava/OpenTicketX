import { IsString, IsOptional } from 'class-validator';

export class UpdateWorkingHoursProfileDto {
  @IsOptional()
  @IsString()
  profileName?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
