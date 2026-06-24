import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import {
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilterDto,
} from './dto/task.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@ApiTags('tasks')
@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Get('project/:projectId')
  @ApiOperation({ summary: 'Get tasks for a project with filtering and pagination' })
  getProjectTasks(
    @Param('projectId') projectId: string,
    @Query() filters: TaskFilterDto,
    @Request() req: any,
  ) {
    return this.tasksService.getProjectTasks(projectId, filters, req.user);
  }

  @Get('my-tasks')
  @ApiOperation({ summary: 'Get tasks assigned to the current user' })
  getMyTasks(@Request() req: any) {
    return this.tasksService.getMyTasks(req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single task with comments' })
  getTask(@Param('id') id: string, @Request() req: any) {
    return this.tasksService.getTask(id, req.user);
  }

  @Post('project/:projectId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a task in a project' })
  createTask(
    @Param('projectId') projectId: string,
    @Body() dto: CreateTaskDto,
    @Request() req: any,
  ) {
    return this.tasksService.createTask(projectId, dto, req.user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  updateTask(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @Request() req: any,
  ) {
    return this.tasksService.updateTask(id, dto, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  deleteTask(@Param('id') id: string, @Request() req: any) {
    return this.tasksService.deleteTask(id, req.user);
  }
}
