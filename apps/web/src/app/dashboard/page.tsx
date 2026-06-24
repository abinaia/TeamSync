'use client';

import { useMutation, useQuery, useQueryClient } from 'react-query';
import { useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/hooks/use-auth';
import { MainLayout } from '@/components/MainLayout';
import apiClient from '@/lib/api-client';
import { Loader, AlertCircle, Plus } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  _count: {
    tasks: number;
    members: number;
  };
}

interface ProjectMember {
  id: string;
  userId: string;
  role: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface AssignableUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  assigneeId: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Dashboard Page
 * 
 * ARCHITECTURE:
 * - Left sidebar: Project list
 * - Main area: Task board/list for selected project
 * - Filtering by status, priority, assignee
 * - Pagination support
 */
export default function DashboardPage() {
  useRequireAuth(); // Protect this page
  const queryClient = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [createProjectError, setCreateProjectError] = useState<string | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('MEDIUM');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [createTaskError, setCreateTaskError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    status: '' as string,
    priority: '' as string,
    page: 1,
    limit: 10,
  });

  const createProjectMutation = useMutation(
    (newProject: { name: string; description?: string }) =>
      apiClient.post('/projects', newProject),
    {
      onSuccess: (response) => {
        queryClient.invalidateQueries('projects');
        const projectId = response.data.id;
        setSelectedProjectId(projectId);
        setShowCreateProject(false);
        setNewProjectName('');
        setNewProjectDescription('');
        setCreateProjectError(null);
      },
      onError: (error: any) => {
        setCreateProjectError(
          error?.response?.data?.message ||
            error?.message ||
            'Unable to create project',
        );
      },
    },
  );

  const createTaskMutation = useMutation(
    (newTask: {
      title: string;
      description?: string;
      priority: string;
      assigneeId?: string;
      dueDate?: string;
    }) => apiClient.post(`/tasks/project/${activeProjectId}`, {
      title: newTask.title,
      description: newTask.description,
      priority: newTask.priority,
      assigneeId: newTask.assigneeId || undefined,
      dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : undefined,
    }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['tasks', activeProjectId, filters]);
        setShowCreateTask(false);
        setNewTaskTitle('');
        setNewTaskDescription('');
        setNewTaskPriority('MEDIUM');
        setNewTaskAssigneeId('');
        setNewTaskDueDate('');
        setCreateTaskError(null);
      },
      onError: (error: any) => {
        setCreateTaskError(
          error?.response?.data?.message ||
            error?.message ||
            'Unable to create task',
        );
      },
    },
  );

  // Fetch projects
  const { data: projectsData, isLoading: projectsLoading, error: projectsError } = useQuery(
    'projects',
    () => apiClient.get('/projects'),
    { staleTime: 1000 * 60 * 5 }
  );

  const projects = projectsData?.data || [];

  // Set first project as selected if not already set
  const activeProjectId = selectedProjectId || projects[0]?.id;

  const todayDate = new Date().toISOString().split('T')[0];

  const { data: projectData, isLoading: projectLoading, error: projectError } = useQuery(
    ['project', activeProjectId],
    async () => {
      const response = await apiClient.get(`/projects/${activeProjectId}`);
      return response.data;
    },
    {
      enabled: !!activeProjectId,
      staleTime: 1000 * 60 * 2,
    },
  );

  const { data: assignableUsers } = useQuery<AssignableUser[]>(
    'assignableUsers',
    async () => {
      const response = await apiClient.get('/users/assignable');
      return response.data;
    },
    {
      enabled: !!activeProjectId,
      staleTime: 1000 * 60 * 5,
    },
  );

  const assignableMembers = assignableUsers || [];

  // Fetch tasks for selected project
  const { data: tasksData, isLoading: tasksLoading, error: tasksError } = useQuery(
    ['tasks', activeProjectId, filters],
    () => {
      const params: Record<string, any> = {
        page: filters.page,
        limit: filters.limit,
      };

      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;

      return apiClient.get(`/tasks/project/${activeProjectId}`, {
        params,
      });
    },
    { enabled: !!activeProjectId, staleTime: 1000 * 60 * 2 }
  );

  const tasks = tasksData?.data?.data || [];
  const pagination = tasksData?.data?.pagination;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-danger/10 text-danger';
      case 'MEDIUM':
        return 'bg-warning/10 text-warning';
      case 'LOW':
        return 'bg-neutral-200 text-neutral-700';
      default:
        return 'bg-neutral-100 text-neutral-600';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'TODO':
        return 'bg-neutral-100 text-neutral-700';
      case 'IN_PROGRESS':
        return 'bg-primary/10 text-primary';
      case 'DONE':
        return 'bg-success/10 text-success';
      default:
        return 'bg-neutral-100 text-neutral-600';
    }
  };

  return (
    <MainLayout title="Dashboard">
      <div className="grid grid-cols-1 gap-6 tablet:grid-cols-4">
        {/* Projects Sidebar */}
        <aside className="card-panel tablet:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-h2 font-semibold">Projects</h2>
            <button
              type="button"
              onClick={() => setShowCreateProject(true)}
              className="rounded-button bg-primary p-2 text-white hover:bg-primary-dark"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {showCreateProject && (
            <div className="mb-4 rounded-card bg-neutral-50 p-4 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">New Project</h3>
                  <p className="text-xs text-neutral-500">Create a project and start adding tasks.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateProject(false);
                    setCreateProjectError(null);
                  }}
                  className="text-sm text-neutral-500 hover:text-neutral-700"
                >
                  Cancel
                </button>
              </div>
              <div className="space-y-3">
                <input
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Project name"
                  className="form-input text-sm"
                />
                <textarea
                  value={newProjectDescription}
                  onChange={(e) => setNewProjectDescription(e.target.value)}
                  placeholder="Project description (optional)"
                  rows={3}
                  className="form-input text-sm"
                />
                {createProjectError && (
                  <div className="rounded-card bg-danger/10 px-3 py-2 text-sm text-danger">
                    {createProjectError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCreateProjectError(null);
                    if (!newProjectName.trim()) {
                      setCreateProjectError('Project name is required');
                      return;
                    }
                    createProjectMutation.mutate({
                      name: newProjectName.trim(),
                      description: newProjectDescription.trim() || undefined,
                    });
                  }}
                  disabled={createProjectMutation.isLoading}
                  className="form-button w-full"
                >
                  {createProjectMutation.isLoading ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </div>
          )}

          {projectsLoading && <div className="text-center py-4"><Loader className="h-5 w-5 animate-spin mx-auto" /></div>}
          {projectsError && (
            <div className="flex items-center gap-2 text-danger text-sm">
              <AlertCircle className="h-4 w-4" />
              Failed to load projects
            </div>
          )}

          <ul className="space-y-2">
            {projects.map((project: Project) => (
              <li key={project.id}>
                <button
                  onClick={() => setSelectedProjectId(project.id)}
                  className={`w-full rounded-button px-3 py-3 text-left text-sm font-medium transition-colors ${
                    activeProjectId === project.id
                      ? 'bg-primary/10 text-primary'
                      : 'hover:bg-neutral-100 text-neutral-700'
                  }`}
                >
                  <div className="font-medium">{project.name}</div>
                  <div className="text-caption text-neutral-500">
                    {project._count.tasks} tasks
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Tasks Main Area */}
        <main className="card-panel tablet:col-span-3 p-5">
          {/* Filters */}
          <div className="mb-6 flex flex-col gap-4 tablet:flex-row tablet:items-center tablet:justify-between">
            <div className="flex flex-col gap-4 tablet:flex-row tablet:items-center">
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="form-input text-sm"
              >
                <option value="">All Statuses</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>

              <select
                value={filters.priority}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                className="form-input text-sm"
              >
                <option value="">All Priorities</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateTask(true)}
              disabled={!activeProjectId}
              className="rounded-button bg-primary px-3 py-2 text-white hover:bg-primary-dark disabled:opacity-50"
            >
              Create Task
            </button>
          </div>

          {showCreateTask && (
            <div className="mb-6 rounded-card bg-neutral-50 p-4 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">New Task</h3>
                  <p className="text-xs text-neutral-500">Create a task for the selected project.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateTask(false);
                    setCreateTaskError(null);
                  }}
                  className="text-sm text-neutral-500 hover:text-neutral-700"
                >
                  Cancel
                </button>
              </div>
              <div className="grid gap-3">
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Task title"
                  className="form-input text-sm"
                />
                <textarea
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                  placeholder="Task description (optional)"
                  rows={3}
                  className="form-input text-sm"
                />
                <div className="grid gap-3 tablet:grid-cols-2">
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value)}
                    className="form-input text-sm"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                  <input
                    type="date"
                    value={newTaskDueDate}
                    min={todayDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="form-input text-sm"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-neutral-700">Assign to</label>
                  <select
                    value={newTaskAssigneeId}
                    onChange={(e) => setNewTaskAssigneeId(e.target.value)}
                    className="form-input text-sm"
                  >
                    <option value="">Unassigned</option>
                    {assignableMembers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                    {assignableMembers.length === 0 && (
                      <option value="" disabled>
                        No project members available
                      </option>
                    )}
                  </select>
                  {projectLoading && (
                    <p className="mt-2 text-xs text-neutral-500">Loading members...</p>
                  )}
                  {projectError && (
                    <p className="mt-2 text-xs text-danger">Unable to load members.</p>
                  )}
                </div>
                {createTaskError && (
                  <div className="rounded-card bg-danger/10 px-3 py-2 text-sm text-danger">
                    {createTaskError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCreateTaskError(null);
                    if (!newTaskTitle.trim()) {
                      setCreateTaskError('Task title is required');
                      return;
                    }
                    if (!activeProjectId) {
                      setCreateTaskError('Please select a project first');
                      return;
                    }
                    if (newTaskDueDate && newTaskDueDate < todayDate) {
                      setCreateTaskError('Due date cannot be before today');
                      return;
                    }
                    createTaskMutation.mutate({
                      title: newTaskTitle.trim(),
                      description: newTaskDescription.trim() || undefined,
                      priority: newTaskPriority,
                      assigneeId: newTaskAssigneeId || undefined,
                      dueDate: newTaskDueDate || undefined,
                    });
                  }}
                  disabled={createTaskMutation.isLoading}
                  className="form-button w-full"
                >
                  {createTaskMutation.isLoading ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </div>
          )}

          {/* Tasks List */}
          {tasksLoading && <div className="text-center py-8"><Loader className="h-6 w-6 animate-spin mx-auto" /></div>}
          {tasksError && (
            <div className="flex items-center gap-2 rounded-card bg-danger/10 p-4 text-danger">
              <AlertCircle className="h-5 w-5" />
              Failed to load tasks
            </div>
          )}

          {tasks.length === 0 && !tasksLoading && (
            <div className="text-center py-12">
              <p className="text-neutral-600">No tasks found. Create one to get started!</p>
            </div>
          )}

          <div className="space-y-3">
            {tasks.map((task: Task) => (
              <Link
                key={task.id}
                href={`/dashboard/tasks/${task.id}`}
                className="block rounded-card border border-neutral-200 bg-white p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-neutral-900 truncate">
                      {task.title}
                    </h3>
                    <p className="text-sm text-neutral-600 line-clamp-2">
                      {task.description}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span
                      className={`rounded-button px-2 py-1 text-caption whitespace-nowrap ${getStatusColor(task.status)}`}
                    >
                      {task.status.replace('_', ' ')}
                    </span>
                    <span
                      className={`rounded-button px-2 py-1 text-caption whitespace-nowrap ${getPriorityColor(task.priority)}`}
                    >
                      {task.priority}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <button
                disabled={filters.page === 1}
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                className="rounded-button bg-neutral-200 px-4 py-2 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-neutral-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={filters.page === pagination.totalPages}
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                className="rounded-button bg-neutral-200 px-4 py-2 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </main>
      </div>
    </MainLayout>
  );
}
