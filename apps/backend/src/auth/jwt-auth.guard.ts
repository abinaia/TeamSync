import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * ARCHITECTURE DECISION: JWT Guard
 * 
 * Protects endpoints that require authentication. Must be used in conjunction
 * with @UseGuards(JwtAuthGuard). The JWT is extracted from the Authorization
 * header as a Bearer token and validated using the JwtStrategy.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
