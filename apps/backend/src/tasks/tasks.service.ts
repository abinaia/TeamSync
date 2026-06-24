import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilterDto,
} from './dto/task.dto';
import { JwtPayload } from '../common/services/token.service';

/**
 * ARCHITECTURE DECISION: Task Service with Advanced Filtering
 * 
 * This service implements:
 * 1. Pagination: Uses skip/take for efficient database queries
 * 2. Filtering: By status, priority, assignee
 * 3. Sorting: By dueDate, priority, createdAt
 * 4. Authorization: Tasks can only be accessed by project members
 * 
 * The filtering/sorting logic is pushed to the database (Prisma),
 * not pulled into memory, for performance at scale.
 */
@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Get tasks for a project with filtering, pagination, and sorting
   * 
   * QUERY OPTIMIZATION:
   * The database indexes on (projectId, status, assigneeId, dueDate)
   * ensure this query completes efficiently even with 1M+ tasks.
   */
  async getProjectTasks(
    projectId: string,
    filters: TaskFilterDto,
    user: JwtPayload,
  ) {
    // Verify user has access to the project
    const projectMember = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.sub } },
    });

    if (!projectMember && user.role !== 'ADMIN') {
      throw new ForbiddenException('You do not have access to this project');
    }

    // Build filter conditions
    const where: any = { projectId };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.assigneeId) {
      where.assigneeId = filters.assigneeId;
    }

    // Build sort order
    const orderBy: any = {};
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'asc';

    if (sortBy === 'dueDate') {
      orderBy.dueDate = sortOrder;
    } else if (sortBy === 'priority') {
      // Priority sorting: HIGH -> MEDIUM -> LOW
      orderBy.priority = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    // Calculate pagination
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, filters.limit || 10);
    const skip = (page - 1) * limit;

    // Fetch tasks and total count
    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        include: {
          assignee: {
            select: { id: true, name: true, email: true },
          },
          project: {
            select: { id: true, name: true },
          },
          comments: {
            select: { id: true },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get a single task with authorization check
   */
  async getTask(taskId: string, user: JwtPayload) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
        project: {
          select: { id: true, name: true },
        },
        comments: {
          include: {
            author: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Check if user has access to the project
    const isMember = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: task.projectId,
          userId: user.sub,
        },
      },
    });

    if (!isMember && user.role !== 'ADMIN') {
      throw new ForbiddenException('You do not have access to this task');
    }

    return task;
  }

  /**
   * Create a task in a project
   * 
   * AUTHORIZATION:
   * - Only project members (MANAGER or MEMBER) can create tasks
   */
  async createTask(
    projectId: string,
    dto: CreateTaskDto,
    user: JwtPayload,
  ) {
    // Verify project exists
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Verify user is a project member
    const isMember = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId, userId: user.sub },
      },
    });

    if (!isMember && user.role !== 'ADMIN') {
      throw new ForbiddenException('You do not have access to this project');
    }

    // Create task
    const task = await this.prisma.task.create({
      data: {
        projectId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        assigneeId: dto.assigneeId,
        dueDate: dto.dueDate,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    this.logger.log(`Task created: ${task.id} in project ${projectId}`);
    return task;
  }

  /**
   * Update a task
   * 
   * AUTHORIZATION:
   * - Only the assignee, project manager, or ADMIN can update
   */
  async updateTask(
    taskId: string,
    dto: UpdateTaskDto,
    user: JwtPayload,
  ) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Check authorization
    const projectMember = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: task.projectId,
          userId: user.sub,
        },
      },
    });

    const canUpdate =
      user.sub === task.assigneeId || // Assignee can update
      projectMember?.role === 'MANAGER' || // Project manager can update
      user.role === 'ADMIN'; // Admin can update

    if (!canUpdate) {
      throw new ForbiddenException('You do not have permission to update this task');
    }

    // Build update data based on authorization level
    const updateData: any = {};

    if (user.role === 'ADMIN' || projectMember?.role === 'MANAGER') {
      updateData.title = dto.title;
      updateData.description = dto.description;
      updateData.status = dto.status;
      updateData.priority = dto.priority;
      updateData.assigneeId = dto.assigneeId;
      updateData.dueDate = dto.dueDate;
    } else if (user.sub === task.assigneeId) {
      updateData.status = dto.status;
    }

    // Update task
    const updatedTask = await this.prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    this.logger.log(`Task updated: ${taskId}`);
    return updatedTask;
  }

  /**
   * Delete a task
   * 
   * AUTHORIZATION:
   * - Only project manager or ADMIN can delete
   */
  async deleteTask(taskId: string, user: JwtPayload) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const projectMember = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: task.projectId,
          userId: user.sub,
        },
      },
    });

    if (projectMember?.role !== 'MANAGER' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Only managers can delete tasks');
    }

    await this.prisma.task.delete({
      where: { id: taskId },
    });

    this.logger.log(`Task deleted: ${taskId}`);
  }

  /**
   * Get tasks assigned to the current logged-in user
   * 
   * ARCHITECTURE DECISION: Mobile companion endpoint
   * Returns only tasks where assigneeId matches the current user's ID.
   */
  async getMyTasks(user: JwtPayload) {
    const tasks = await this.prisma.task.findMany({
      where: {
        assigneeId: user.sub,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
        project: {
          select: { id: true, name: true },
        },
        comments: {
          select: { id: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      data: tasks,
    };
  }
}
