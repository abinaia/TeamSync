import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('projects')
@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all projects for the current user' })
  getProjects(@Request() req: any) {
    return this.projectsService.getProjectsForUser(req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single project by ID' })
  getProject(@Param('id') id: string, @Request() req: any) {
    return this.projectsService.getProject(id, req.user);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new project' })
  createProject(@Body() dto: CreateProjectDto, @Request() req: any) {
    return this.projectsService.createProject(dto, req.user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a project' })
  updateProject(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @Request() req: any,
  ) {
    return this.projectsService.updateProject(id, dto, req.user);
  }

  @Post(':id/members')
  @Roles('ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a member to a project' })
  addMember(
    @Param('id') projectId: string,
    @Body() dto: { userId: string; role: 'MANAGER' | 'MEMBER' },
    @Request() req: any,
  ) {
    return this.projectsService.addMember(projectId, dto.userId, dto.role, req.user);
  }
}
