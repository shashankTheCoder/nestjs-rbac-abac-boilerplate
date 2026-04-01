import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';

export class CreatePermissionDto {
  // Format: resource:action  e.g. "lead:create"
  @IsString() @IsNotEmpty() @MaxLength(200)
  key: string;

  @IsString() @IsOptional() @MaxLength(500)
  description?: string;
}
