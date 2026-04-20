import { IsString, IsUUID, IsOptional } from 'class-validator';

export class SwitchContractorDto {
  @IsUUID()
  newVendorId: string;

  @IsOptional()
  @IsUUID()
  reassignTicketsToUserId?: string;
}