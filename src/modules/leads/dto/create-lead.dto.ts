import {
  IsString, IsNotEmpty, IsEmail, IsOptional,
  IsUUID, IsEnum, MaxLength,
} from 'class-validator';
import { LeadStatus } from '../../../database/entities/lead.entity';

export class CreateLeadDto {
  @IsString() @IsNotEmpty() @MaxLength(300)
  name: string;

  @IsEmail() @IsOptional()
  email?: string;

  @IsString() @IsOptional() @MaxLength(50)
  phone?: string;

  @IsUUID() @IsOptional()
  branch_id?: string;

  @IsUUID() @IsOptional()
  department_id?: string;

  @IsUUID() @IsOptional()
  assigned_to?: string;

  @IsEnum(LeadStatus) @IsOptional()
  status?: LeadStatus;

  @IsString() @IsOptional()
  notes?: string;
}
