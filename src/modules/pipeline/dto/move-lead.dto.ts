import { IsUUID } from 'class-validator';

export class MoveLeadDto {
  @IsUUID()
  lead_id: string;

  @IsUUID()
  stage_id: string;
}
