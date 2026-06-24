import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';
import apiClient from '@/lib/api-client';
import { useAuthStore } from '@/lib/auth-store';

interface Comment {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
  };
}

interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
  project: { id: string; name: string };
  comments: Comment[];
}

const statusLabel: Record<string, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

export default function TaskDetailPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ taskId: string }>();
  const taskId = params?.taskId;
  const user = useAuthStore((state) => state.user);
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [optimisticComments, setOptimisticComments] = useState<Comment[]>([]);

  const canEdit =
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGER' ||
    task?.assignee?.id === user?.id;

  useEffect(() => {
    if (!taskId) {
      return;
    }

    void loadTask();
  }, [taskId]);

  const loadTask = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get(`/tasks/${taskId}`);
      setTask(response.data);
      setOptimisticComments([]);
    } catch (error: any) {
      Alert.alert('Error', 'Unable to load task.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) {
      setCommentError('Comment cannot be empty.');
      return;
    }

    if (!task) {
      return;
    }

    setCommentError(null);
    setIsSubmitting(true);

    const optimisticComment: Comment = {
      id: `temp-${Date.now()}`,
      body: comment.trim(),
      createdAt: new Date().toISOString(),
      author: {
        id: 'me',
        name: 'You',
      },
    };

    setOptimisticComments((prev) => [optimisticComment, ...prev]);
    setComment('');

    try {
      await apiClient.post(`/comments/tasks/${taskId}`, { body: optimisticComment.body });
      await loadTask();
    } catch (error: any) {
      setOptimisticComments((prev) => prev.filter((item) => item.id !== optimisticComment.id));
      setCommentError('Failed to add comment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const comments = useMemo(() => {
    if (!task) return optimisticComments;
    return [...optimisticComments, ...task.comments];
  }, [task, optimisticComments]);

  if (!taskId) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorText}>No task selected.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Task details</Text>
        {canEdit ? (
          <TouchableOpacity
            onPress={() => router.push(`/tasks/${taskId}/edit`)}
            style={styles.editButton}
          >
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.editButton} />
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : task ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.taskHeader}>
            <Text style={styles.taskTitle}>{task.title}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{statusLabel[task.status] ?? task.status}</Text>
            </View>
          </View>

          <Text style={styles.metaText}>Project: {task.project.name}</Text>
          <Text style={styles.metaText}>
            Assigned to: {task.assignee?.name ?? 'Unassigned'}
          </Text>
          <Text style={styles.metaText}>
            Priority: {task.priority}
          </Text>
          <Text style={styles.metaText}>
            Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'None'}
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.sectionText}>
              {task.description ?? 'No description provided.'}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Comments</Text>
            <View style={styles.commentForm}>
              <TextInput
                style={styles.commentInput}
                placeholder="Add a comment..."
                placeholderTextColor="#9ca3af"
                value={comment}
                onChangeText={setComment}
                multiline
              />
              <TouchableOpacity
                style={styles.commentButton}
                onPress={handleAddComment}
                disabled={isSubmitting}
              >
                <Text style={styles.commentButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
            {commentError ? <Text style={styles.errorText}>{commentError}</Text> : null}

            {comments.length === 0 ? (
              <Text style={styles.commentEmpty}>No comments yet.</Text>
            ) : (
              comments.map((item) => (
                <View key={item.id} style={styles.commentCard}>
                  <Text style={styles.commentAuthor}>{item.author?.name ?? 'Unknown'}</Text>
                  <Text style={styles.commentText}>{item.body}</Text>
                  <Text style={styles.commentDate}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.centered}>
          <Text style={styles.errorText}>Unable to load task details.</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backText: {
    color: '#2563EB',
    fontWeight: '600',
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  taskHeader: {
    marginBottom: 18,
  },
  taskTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e0f2fe',
  },
  badgeText: {
    color: '#0c4a6e',
    fontWeight: '700',
    fontSize: 12,
  },
  metaText: {
    marginTop: 4,
    color: '#4b5563',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  sectionText: {
    color: '#374151',
    lineHeight: 22,
  },
  commentForm: {
    marginBottom: 16,
  },
  commentInput: {
    minHeight: 80,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    color: '#111827',
    marginBottom: 10,
    textAlignVertical: 'top',
  },
  commentButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  commentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  commentAuthor: {
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  commentText: {
    color: '#374151',
    marginBottom: 8,
    lineHeight: 20,
  },
  commentDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  commentEmpty: {
    color: '#6b7280',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  editText: {
    color: '#2563EB',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 16,
  },
});
