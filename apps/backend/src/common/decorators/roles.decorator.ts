import { SetMetadata } from '@nestjs/common';

/**
 * ARCHITECTURE DECISION: @Roles() Decorator for RBAC
 * 
 * This decorator marks which roles are allowed to access an endpoint.
 * Combined with RolesGuard, it provides declarative role-based access control.
 * 
 * Usage:
 * @Roles('ADMIN', 'MANAGER')
 * @Post('projects')
 * create() { ... }
 */
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
