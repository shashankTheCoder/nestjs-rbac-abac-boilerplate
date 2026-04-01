import { IsString, IsNotEmpty, IsUUID, IsNumber, Min, MaxLength } from 'class-validator';

export class CreatePipelineStageDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsNumber() @Min(0)
  order: number;
}
