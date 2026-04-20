import { IsEmail, IsString, MinLength, IsOptional, IsArray, IsBoolean, IsEnum, IsUUID } from 'class-validator';
import { UserRoleType, UserType } from '@prisma/client';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsArray()
  roles: UserRoleType[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsEnum(UserType)
  userType?: UserType;

  @IsOptional()
  @IsUUID()
  vendorId?: string;
}
