'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { ArrowLeft, MessageSquare, Tag, Loader, AlertCircle, Send } from 'lucide-react';
import { useRequireAuth } from '@/hooks/use-auth';
import { MainLayout } from '@/components/MainLayout';
import apiClient from '@/lib/api-client';

interface TaskComment {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
  };
}

interface AssignableUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: {
    id: string;
    name: string;
    email: string;
  } | null;
  project: {
    id: string;
    name: string;
  };
  comments: TaskComment[];
}

const statusLabel = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

const priorityLabel = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

const getStatusClasses = (status: string) => {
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

const getPriorityClasses = (priority: string) => {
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

const formatDate = (date?: string | null) => {
  if (!date) return 'No date';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Invalid date';
  return parsedDate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function TaskDetailPage() {
  useRequireAuth();
  const queryClient = useQueryClient();
  const params = useParams();
  const taskId = params?.taskId as string | undefined;
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentSuccess, setCommentSuccess] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<TaskDetail>(
    ['task', taskId],
    async () => {
      const response = await apiClient.get(`/tasks/${taskId}`);
      return response.data;
    },
    {
      enabled: Boolean(taskId),
      retry: false,
    },
  );

  const { data: projectData, isLoading: projectLoading, error: projectError } = useQuery(
    ['project', data?.project.id],
    async () => {
      if (!data?.project?.id) return null;
      const response = await apiClient.get(`/projects/${data.project.id}`);
      return response.data;
    },
    {
      enabled: Boolean(data?.project?.id),
      retry: false,
    },
  );

  const { data: assignableUsers } = useQuery<AssignableUser[]>(
    'assignableUsers',
    async () => {
      const response = await apiClient.get('/users/assignable');
      return response.data;
    },
    {
      staleTime: 1000 * 60 * 5,
    },
  );

  const assignableMembers = assignableUsers || [];

  useEffect(() => {
    if (data) {
      setSelectedAssigneeId(data.assignee?.id || '');
    }
  }, [data]);

  const updateTaskMutation = useMutation(
    async (assigneeId: string | null) => {
      return apiClient.patch(`/tasks/${taskId}`, {
        assigneeId: assigneeId || undefined,
      });
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['task', taskId]);
        setUpdateSuccess('Assignee updated successfully.');
        setUpdateError(null);
      },
      onError: (error: any) => {
        setUpdateError(
          error?.response?.data?.message ||
            error?.message ||
            'Unable to update assignee.',
        );
        setUpdateSuccess(null);
      },
    },
  );

  const handleAssign = () => {
    if (!taskId) return;
    setUpdateError(null);
    updateTaskMutation.mutate(selectedAssigneeId || null);
  };

  const addCommentMutation = useMutation(
    async (content: string) => {
      return apiClient.post(`/comments/tasks/${taskId}`, { body: content });
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['task', taskId]);
        setNewComment('');
        setCommentSuccess('Comment added successfully.');
        setCommentError(null);
      },
      onError: (error: any) => {
        setCommentError(
          error?.response?.data?.message ||
            error?.message ||
            'Unable to add comment.',
        );
        setCommentSuccess(null);
      },
    },
  );

  const handleAddComment = () => {
    if (!taskId || !newComment.trim()) {
      setCommentError('Comment cannot be empty.');
      setCommentSuccess(null);
      return;
    }

    setCommentError(null);
    addCommentMutation.mutate(newComment.trim());
  };

  return (
    <MainLayout title="Task details">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 tablet:flex-row tablet:items-center tablet:justify-between">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </Link>
            <h2 className="mt-4 text-h3 font-semibold">Task details</h2>
          </div>
          {data && (
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-caption font-medium ${getStatusClasses(data.status)}`}>
                {statusLabel[data.status]}
              </span>
              <span className={`rounded-full px-3 py-1 text-caption font-medium ${getPriorityClasses(data.priority)}`}>
                {priorityLabel[data.priority]}
              </span>
            </div>
          )}
        </div>

        {isLoading && (
          <div className="rounded-card border border-neutral-200 bg-white p-10 text-center">
            <Loader className="mx-auto h-6 w-6 animate-spin text-primary" />
          </div>
        )}

        {error && (
          <div className="rounded-card border border-danger/20 bg-danger/10 p-6 text-danger">
            <div className="flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4" />
              {taskId ? 'Unable to load task details.' : 'Invalid task identifier.'}
            </div>
          </div>
        )}

        {!isLoading && !error && !data && (
          <div className="rounded-card border border-neutral-200 bg-white p-6 text-center text-neutral-600">
            Task not found.
          </div>
        )}

        {data && (
          <div className="grid gap-6 lg:grid-cols-[1.5fr_0.8fr]">
            <section className="rounded-card border border-neutral-200 bg-white p-6">
              <div className="mb-6">
                <div className="flex items-center gap-2 text-sm text-neutral-500">
                  <Tag className="h-4 w-4" />
                  <span>{data.project.name}</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold text-neutral-900">{data.title}</h3>
                <p className="mt-3 text-sm leading-6 text-neutral-600">
                  {data.description || 'No description provided.'}
                </p>
              </div>

              <div className="grid gap-4 tablet:grid-cols-2">
                <div className="rounded-card border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-caption text-neutral-500">Assignee</p>
                  <select
                    value={selectedAssigneeId}
                    onChange={(e) => setSelectedAssigneeId(e.target.value)}
                    className="mt-2 w-full rounded-input border border-neutral-300 bg-white px-3 py-2 text-sm"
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
                  <button
                    type="button"
                    onClick={handleAssign}
                    disabled={updateTaskMutation.isLoading}
                    className="mt-3 rounded-button bg-primary px-3 py-2 text-white hover:bg-primary-dark disabled:opacity-50"
                  >
                    {updateTaskMutation.isLoading ? 'Updating...' : 'Update Assignee'}
                  </button>
                  {updateError && (
                    <p className="mt-2 text-xs text-danger">{updateError}</p>
                  )}
                  {updateSuccess && (
                    <p className="mt-2 text-xs text-success">{updateSuccess}</p>
                  )}
                </div>
                <div className="rounded-card border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-caption text-neutral-500">Due date</p>
                  <p className="mt-2 font-medium text-neutral-900">{formatDate(data.dueDate)}</p>
                </div>
                <div className="rounded-card border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-caption text-neutral-500">Created</p>
                  <p className="mt-2 font-medium text-neutral-900">{formatDate(data.createdAt)}</p>
                </div>
                <div className="rounded-card border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-caption text-neutral-500">Last updated</p>
                  <p className="mt-2 font-medium text-neutral-900">{formatDate(data.updatedAt)}</p>
                </div>
              </div>
            </section>

            <section className="rounded-card border border-neutral-200 bg-white p-6 flex flex-col">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-neutral-900">
                <MessageSquare className="h-4 w-4" />
                Comments ({data.comments.length})
              </div>
              <div className="flex-1 flex flex-col space-y-4">
                <div className="rounded-card border border-neutral-200 bg-neutral-50/70 p-4">
                  <label htmlFor="newComment" className="text-sm font-medium text-neutral-900">
                    Add a comment
                  </label>
                  <textarea
                    id="newComment"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                    className="mt-2 w-full rounded-input border border-neutral-300 bg-white px-3 py-2 text-sm leading-6 resize-none"
                    placeholder="Write your comment here..."
                  />
                  <div className="mt-3 flex flex-col gap-2 tablet:flex-row tablet:items-center tablet:justify-between">
                    <div className="space-y-1">
                      {commentError && (
                        <p className="text-xs text-danger">{commentError}</p>
                      )}
                      {commentSuccess && (
                        <p className="text-xs text-success">{commentSuccess}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddComment}
                      disabled={addCommentMutation.isLoading || !newComment.trim()}
                      className="inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-50"
                    >
                      {addCommentMutation.isLoading ? (
                        'Adding comment...'
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          Add comment
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-1 max-h-[400px] overflow-y-auto pr-1 -mr-1 space-y-3">
                  {data.comments.length === 0 ? (
                    <div className="rounded-card border border-dashed border-neutral-200 bg-neutral-50/50 p-6 text-center text-neutral-600">
                      No comments yet.
                    </div>
                  ) : (
                    <>
                      {data.comments.map((comment) => (
                        <div key={comment.id} className="comment-bubble">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs">
                                {comment.author.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium text-neutral-900">{comment.author.name}</span>
                            </div>
                            <span className="text-xs text-neutral-500">{formatDate(comment.createdAt)}</span>
                          </div>
                          <p className="mt-2 text-sm leading-6 text-neutral-700 pl-9">
                            {comment.body}
                          </p>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </MainLayout>
  );
}