import {
  IsString, IsNotEmpty, IsObject, IsOptional,
  IsBoolean, IsEnum, IsNumber, Min,
} from 'class-validator';

export class CreatePolicyDto {
  @IsString() @IsNotEmpty()
  name: string;

  @IsString() @IsNotEmpty()
  resource: string;

  @IsString() @IsNotEmpty()
  action: string;

  @IsObject() @IsOptional()
  conditions?: Record<string, any>;

  @IsEnum(['allow', 'deny']) @IsOptional()
  effect?: 'allow' | 'deny';

  @IsBoolean() @IsOptional()
  branchScoped?: boolean;

  @IsBoolean() @IsOptional()
  departmentScoped?: boolean;

  @IsNumber() @Min(0) @IsOptional()
  priority?: number;

  @IsBoolean() @IsOptional()
  isActive?: boolean;
}
