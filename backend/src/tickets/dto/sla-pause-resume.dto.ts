import { IsString, IsOptional } from 'class-validator';

export class SlaPauseDto {
  @IsString()
  pauseReason: string;
}

export class SlaResumeDto {
  @IsOptional()
  @IsString()
  resumeReason?: string;
}
