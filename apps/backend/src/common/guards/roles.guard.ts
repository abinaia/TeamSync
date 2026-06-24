import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

/**
 * ARCHITECTURE DECISION: RolesGuard for RBAC
 * 
 * This guard checks if the authenticated user has one of the required roles
 * specified by the @Roles() decorator. If no @Roles() decorator is present,
 * the endpoint is accessible to all authenticated users.
 * 
 * This prevents the need for repetitive role checks scattered throughout controllers.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.get<string[]>(
      'roles',
      context.getHandler(),
    );

    // If no roles are specified, allow access
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const hasRole = requiredRoles.includes(user.role);

    if (user.role === 'ADMIN') {
      return true;
    }

    if (!hasRole) {
      this.logger.warn(
        `User ${user.sub} (${user.role}) tried to access endpoint requiring roles: ${requiredRoles.join(', ')}`,
      );
      throw new ForbiddenException(
        `This action requires one of the following roles: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
