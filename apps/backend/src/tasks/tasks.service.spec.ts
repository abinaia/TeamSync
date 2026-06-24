import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { TasksService } from '../tasks/tasks.service';
import { PrismaService } from '../prisma/prisma.service';
import { TaskFilterDto, TaskPriorityEnum, TaskStatusEnum } from '../tasks/dto/task.dto';
import { JwtPayload } from '../common/services/token.service';

describe('TasksService - Filtering & Pagination', () => {
  let service: TasksService;
  let prisma: PrismaService;

  const mockUser: JwtPayload = {
    sub: 'user-1',
    email: 'test@example.com',
    role: 'MEMBER',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        {
          provide: PrismaService,
          useValue: {
            projectMember: {
              findUnique: jest.fn(),
            },
            task: {
              findMany: jest.fn(),
              count: jest.fn(),
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('getProjectTasks', () => {
    it('should return paginated tasks', async () => {
      const mockTasks = [
        {
          id: 'task-1',
          projectId: 'project-1',
          title: 'Task 1',
          status: TaskStatusEnum.TODO,
          priority: TaskPriorityEnum.HIGH,
          assigneeId: null as string | null,
          dueDate: null as Date | null,
          description: null as string | null,
          createdAt: new Date(),
          updatedAt: new Date(),
          project: { id: 'project-1', name: 'Project 1' },
        },
      ];

      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue({
        id: 'member-1',
        projectId: 'project-1',
        userId: 'user-1',
        role: 'MEMBER',
        createdAt: new Date(),
      });

      jest.spyOn(prisma.task, 'findMany').mockResolvedValue(mockTasks);
      jest.spyOn(prisma.task, 'count').mockResolvedValue(1);

      const filters: TaskFilterDto = {
        page: 1,
        limit: 10,
      };

      const result = await service.getProjectTasks('project-1', filters, mockUser);

      expect(result.data).toHaveLength(1);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.total).toBe(1);
      expect(result.pagination.totalPages).toBe(1);
    });

    it('should filter tasks by status', async () => {
      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue({
        id: 'member-1',
        projectId: 'project-1',
        userId: 'user-1',
        role: 'MEMBER',
        createdAt: new Date(),
      });

      jest.spyOn(prisma.task, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.task, 'count').mockResolvedValue(0);

      const filters: TaskFilterDto = {
        status: TaskStatusEnum.IN_PROGRESS,
        page: 1,
        limit: 10,
      };

      await service.getProjectTasks('project-1', filters, mockUser);

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            projectId: 'project-1',
            status: TaskStatusEnum.IN_PROGRESS,
          }),
        }),
      );
    });

    it('should filter tasks by priority', async () => {
      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue({
        id: 'member-1',
        projectId: 'project-1',
        userId: 'user-1',
        role: 'MEMBER',
        createdAt: new Date(),
      });

      jest.spyOn(prisma.task, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.task, 'count').mockResolvedValue(0);

      const filters: TaskFilterDto = {
        priority: TaskPriorityEnum.HIGH,
        page: 1,
        limit: 10,
      };

      await service.getProjectTasks('project-1', filters, mockUser);

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            projectId: 'project-1',
            priority: TaskPriorityEnum.HIGH,
          }),
        }),
      );
    });

    it('should filter tasks by assignee', async () => {
      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue({
        id: 'member-1',
        projectId: 'project-1',
        userId: 'user-1',
        role: 'MEMBER',
        createdAt: new Date(),
      });

      jest.spyOn(prisma.task, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.task, 'count').mockResolvedValue(0);

      const filters: TaskFilterDto = {
        assigneeId: 'assignee-1',
        page: 1,
        limit: 10,
      };

      await service.getProjectTasks('project-1', filters, mockUser);

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            projectId: 'project-1',
            assigneeId: 'assignee-1',
          }),
        }),
      );
    });

    it('should sort tasks by dueDate', async () => {
      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue({
        id: 'member-1',
        projectId: 'project-1',
        userId: 'user-1',
        role: 'MEMBER',
        createdAt: new Date(),
      });

      jest.spyOn(prisma.task, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.task, 'count').mockResolvedValue(0);

      const filters: TaskFilterDto = {
        page: 1,
        limit: 10,
        sortBy: 'dueDate',
        sortOrder: 'asc',
      };

      await service.getProjectTasks('project-1', filters, mockUser);

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: expect.objectContaining({
            dueDate: 'asc',
          }),
        }),
      );
    });

    it('should deny access to unauthorized users', async () => {
      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue(null);

      const filters: TaskFilterDto = { page: 1, limit: 10 };

      await expect(
        service.getProjectTasks('project-1', filters, mockUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow ADMIN users to access any project', async () => {
      const adminUser: JwtPayload = { ...mockUser, role: 'ADMIN' };

      jest.spyOn(prisma.projectMember, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.task, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.task, 'count').mockResolvedValue(0);

      const filters: TaskFilterDto = { page: 1, limit: 10 };

      const result = await service.getProjectTasks('project-1', filters, adminUser);

      expect(result.data).toBeDefined();
    });
  });
});
