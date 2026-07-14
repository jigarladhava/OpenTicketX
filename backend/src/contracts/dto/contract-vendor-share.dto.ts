import { IsString, IsNumber, IsBoolean, IsOptional, Min, Max } from 'class-validator';

export class ContractVendorShareDto {
  @IsString()
  vendorId: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  sharePercent: number;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
