import { IsString, IsNotEmpty, IsUUID, MaxLength } from 'class-validator';

export class CreateDepartmentDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsUUID()
  branch_id: string;
}
