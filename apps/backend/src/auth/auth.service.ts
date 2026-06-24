import {
  Injectable,
  UnauthorizedException,
  Logger,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { TokenService } from '../common/services/token.service';
import { RegisterDto, LoginDto, RefreshTokenDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private tokenService: TokenService,
  ) {}

  /**
   * Register a new user
   * 
   * SECURITY:
   * - Password is hashed with bcrypt (10 rounds)
   * - Email uniqueness is enforced at database level
   * - Credentials are never returned in response
   */
  async register(dto: RegisterDto) {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      this.logger.warn(`Registration attempt with existing email: ${dto.email}`);
      throw new ConflictException('Email already in use');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        role: 'MEMBER', // Default role
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    // Generate tokens
    const tokens = await this.tokenService.generateTokenPair(user.id);

    return {
      ...tokens,
      user,
    };
  }

  /**
   * Login with email and password
   * 
   * SECURITY:
   * - Password is compared with hash using bcrypt.compare()
   * - Invalid credentials return generic error to prevent user enumeration
   */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      this.logger.warn(`Failed login attempt for: ${dto.email}`);
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate tokens
    const tokens = await this.tokenService.generateTokenPair(user.id);

    // Remove passwordHash from response
    const { passwordHash, ...userWithoutPassword } = user;

    return {
      ...tokens,
      user: userWithoutPassword,
    };
  }

  /**
   * Refresh access token using refresh token
   * 
   * ARCHITECTURE DECISION: Refresh Token Rotation
   * When a refresh token is used to generate a new access token, we could
   * optionally issue a new refresh token as well. For now, we keep the
   * same refresh token valid for its full duration (7 days), but we log
   * the refresh to detect suspicious patterns.
   */
  async refresh(dto: RefreshTokenDto) {
    try {
      const payload = this.tokenService.verifyToken(dto.refreshToken);

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new access token (but keep the same refresh token)
      const tokens = await this.tokenService.generateTokenPair(user.id);

      return {
        accessToken: tokens.accessToken,
        expiresIn: tokens.expiresIn,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Token refresh failed: ${message}`);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
