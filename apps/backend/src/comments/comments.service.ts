import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto } from './dto/comment.dto';
import { JwtPayload } from '../common/services/token.service';

@Injectable()
export class CommentsService {
  private readonly logger = new Logger(CommentsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Add a comment to a task
   * 
   * AUTHORIZATION:
   * - Only project members can comment
   */
  async addComment(
    taskId: string,
    dto: CreateCommentDto,
    user: JwtPayload,
  ) {
    // Verify task exists
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Verify user has access to the project
    const isMember = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: task.projectId,
          userId: user.sub,
        },
      },
    });

    if (!isMember && user.role !== 'ADMIN') {
      throw new ForbiddenException(
        'You do not have access to this task',
      );
    }

    // Create comment
    const comment = await this.prisma.comment.create({
      data: {
        taskId,
        authorId: user.sub,
        body: dto.body,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    this.logger.log(`Comment added to task ${taskId} by user ${user.sub}`);
    return comment;
  }

  /**
   * Delete a comment
   * 
   * AUTHORIZATION:
   * - Only the comment author or ADMIN can delete
   */
  async deleteComment(commentId: string, user: JwtPayload) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    // Check authorization
    if (comment.authorId !== user.sub && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.prisma.comment.delete({
      where: { id: commentId },
    });

    this.logger.log(`Comment deleted: ${commentId}`);
  }
}
