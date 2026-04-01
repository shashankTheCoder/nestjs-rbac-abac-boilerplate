import { IsString, IsNotEmpty, MaxLength, IsOptional, IsBoolean } from 'class-validator';

export class CreateBranchDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsBoolean() @IsOptional()
  is_active?: boolean;
}
