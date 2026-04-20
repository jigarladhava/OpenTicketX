import { IsString, IsBoolean, IsOptional } from 'class-validator';

export class AssignUserToContractorDto {
  @IsString()
  userId: string;

  @IsOptional()
  @IsBoolean()
  isManager?: boolean;
}
