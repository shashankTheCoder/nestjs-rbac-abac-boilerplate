import { IsString, IsNotEmpty, IsUUID, MaxLength } from 'class-validator';

export class CreatePipelineDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsUUID()
  branch_id: string;
}
