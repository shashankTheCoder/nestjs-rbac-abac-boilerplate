import { IsString, IsNotEmpty, IsUUID, IsOptional, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsUUID() @IsOptional()
  department_id?: string;
}
