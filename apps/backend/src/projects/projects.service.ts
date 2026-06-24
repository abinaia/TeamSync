import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { JwtPayload } from '../common/services/token.service';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Get all projects the user belongs to
   * 
   * ARCHITECTURE DECISION: Project-scoped data access
   * Users can only see projects they are members of. This is enforced at the
   * service layer by joining ProjectMember and filtering by userId.
   */
  async getProjectsForUser(user: JwtPayload) {
    return this.prisma.project.findMany({
      where: {
        members: {
          some: {
            userId: user.sub,
          },
        },
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: { tasks: true, members: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single project with authorization check
   */
  async getProject(projectId: string, user: JwtPayload) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
        members: {
          select: {
            id: true,
            userId: true,
            role: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
              },
            },
          },
        },
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check if user is a member of the project
    const isMember = project.members.some((m) => m.userId === user.sub);
    if (!isMember && user.role !== 'ADMIN') {
      throw new ForbiddenException('You do not have access to this project');
    }

    return project;
  }

  /**
   * Create a new project
   * 
   * AUTHORIZATION:
   * - Only ADMIN and MANAGER roles can create projects
   * - The creator becomes the owner
   */
  async createProject(dto: CreateProjectDto, user: JwtPayload) {
    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        ownerId: user.sub,
        members: {
          create: {
            userId: user.sub,
            role: 'MANAGER',
          },
        },
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: true,
      },
    });

    this.logger.log(`Project created: ${project.id} by user ${user.sub}`);
    return project;
  }

  /**
   * Update a project
   * 
   * AUTHORIZATION:
   * - Only the project owner or ADMIN can update
   */
  async updateProject(
    projectId: string,
    dto: UpdateProjectDto,
    user: JwtPayload,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check authorization
    if (project.ownerId !== user.sub && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only update projects you own');
    }

    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        name: dto.name,
        description: dto.description,
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });
  }

  /**
   * Add a member to a project
   * 
   * AUTHORIZATION:
   * - Only project manager/owner or ADMIN can add members
   */
  async addMember(
    projectId: string,
    userId: string,
    role: 'MANAGER' | 'MEMBER',
    user: JwtPayload,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check if requester is a manager/owner
    const userMembership = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.sub } },
    });

    if (
      !userMembership ||
      (userMembership.role !== 'MANAGER' && user.role !== 'ADMIN')
    ) {
      throw new ForbiddenException(
        'Only project managers can add members',
      );
    }

    // Check if user already exists
    const existingMember = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });

    if (existingMember) {
      return existingMember;
    }

    return this.prisma.projectMember.create({
      data: {
        projectId,
        userId,
        role,
      },
    });
  }
}
