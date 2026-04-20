import { IsString } from 'class-validator';

export class AssignUserToContractDto {
  @IsString()
  userId: string;
}
