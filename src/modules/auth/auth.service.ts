import {
  Injectable, UnauthorizedException, ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../../database/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto): Promise<AuthTokens & { user: Partial<User> }> {
    const user = await this.userRepo.findOne({
      where: { email: dto.email, is_active: true },
      select: [
        'id', 'name', 'email', 'password_hash',
        'branch_id', 'department_id',
        'is_super_admin', 'is_branch_admin', 'is_active',
      ],
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordValid) throw new UnauthorizedException('Invalid credentials');

    const tokens = await this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refresh_token);

    const { password_hash, ...safeUser } = user;
    return { ...tokens, user: safeUser };
  }

  async refresh(user: User): Promise<AuthTokens> {
    const tokens = await this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refresh_token);
    return tokens;
  }

  async logout(userId: string): Promise<void> {
    await this.userRepo.update(userId, { refresh_token_hash: null });
  }

  private async generateTokens(user: User): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      branch_id: user.branch_id,
      department_id: user.department_id,
      is_super_admin: user.is_super_admin,
      is_branch_admin: user.is_branch_admin,
    };

    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: this.config.get<string>('jwt.accessExpiresIn'),
      }),
      this.jwtService.signAsync({ sub: user.id }, {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: this.config.get<string>('jwt.refreshExpiresIn'),
      }),
    ]);

    return { access_token, refresh_token };
  }

  private async storeRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const rounds = parseInt(this.config.get('BCRYPT_ROUNDS', '12'), 10);
    const hash = await bcrypt.hash(refreshToken, rounds);
    await this.userRepo.update(userId, { refresh_token_hash: hash });
  }
}
