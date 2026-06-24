import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesGuard,
        {
          provide: Reflector,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<RolesGuard>(RolesGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  describe('canActivate', () => {
    it('should allow access when no roles are required', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(undefined);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { sub: '1', role: 'MEMBER' } }),
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should allow access when user has required role', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['ADMIN', 'MANAGER']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { sub: '1', role: 'MANAGER' } }),
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should deny access when user lacks required role', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { sub: '1', role: 'MEMBER' } }),
        }),
      } as ExecutionContext;

      expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
    });

    it('should throw when user is not authenticated', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({}),
        }),
      } as ExecutionContext;

      expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
    });

    it('should allow ADMIN access to any protected endpoint', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['MANAGER']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { sub: '1', role: 'ADMIN' } }),
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);
      expect(result).toBe(true);
    });
  });
});
