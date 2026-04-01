import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../../database/entities/user.entity';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('jwt.refreshSecret'),
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: { sub: string }) {
    const refreshToken = req.headers.authorization?.split(' ')[1];
    if (!refreshToken) throw new UnauthorizedException();

    const user = await this.userRepo.findOne({
      where: { id: payload.sub, is_active: true },
      select: ['id', 'email', 'branch_id', 'department_id', 'is_super_admin', 'is_branch_admin', 'refresh_token_hash'],
    });

    if (!user || !user.refresh_token_hash) throw new UnauthorizedException();

    const matches = await bcrypt.compare(refreshToken, user.refresh_token_hash);
    if (!matches) throw new UnauthorizedException('Refresh token invalid');

    return user;
  }
}
