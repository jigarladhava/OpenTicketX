import { IsEmail, IsString, MinLength, IsOptional, IsArray } from 'class-validator';
import { UserRoleType } from '@prisma/client';

export class RegisterDto {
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
}
