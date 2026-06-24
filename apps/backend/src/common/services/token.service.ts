import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  /**
   * Generate both access and refresh tokens
   */
  async generateTokenPair(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get('JWT_EXPIRATION') || '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION') || '7d',
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.getExpirationSeconds(this.configService.get('JWT_EXPIRATION')),
    };
  }

  /**
   * Verify and decode JWT
   */
  verifyToken(token: string): JwtPayload {
    try {
      return this.jwtService.verify(token);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Invalid token: ${message}`);
      throw error;
    }
  }

  /**
   * Convert time string to seconds (e.g., "15m" -> 900)
   */
  private getExpirationSeconds(expiresIn?: string): number {
    if (!expiresIn) return 15 * 60;

    const matches = expiresIn.match(/^(\d+)([smhd])$/);
    if (!matches) return 15 * 60;

    const [, value, unit] = matches;
    const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };

    return parseInt(value) * multipliers[unit as keyof typeof multipliers];
  }
}
