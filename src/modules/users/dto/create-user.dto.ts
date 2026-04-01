import {
  IsEmail, IsNotEmpty, IsString, MinLength, IsOptional,
  IsBoolean, IsUUID,
} from 'class-validator';

export class CreateUserDto {
  @IsString() @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString() @MinLength(8)
  password: string;

  @IsUUID() @IsOptional()
  branch_id?: string;

  @IsUUID() @IsOptional()
  department_id?: string;

  @IsBoolean() @IsOptional()
  is_branch_admin?: boolean;
}
