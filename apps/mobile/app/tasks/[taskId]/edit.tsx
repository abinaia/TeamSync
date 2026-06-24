import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import apiClient from '@/lib/api-client';
import { useAuthStore } from '@/lib/auth-store';

interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
  project: { id: string; name: string };
}

const statusLabel: Record<string, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

const priorityLabel: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

const statusOptions = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
const priorityOptions = ['LOW', 'MEDIUM', 'HIGH'] as const;

export default function EditTaskPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ taskId: string }>();
  const taskId = params?.taskId;
  const user = useAuthStore((state) => state.user);

  const [task, setTask] = useState<TaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');

  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canEditAll = isAdmin || isManager;

  useEffect(() => {
    if (!taskId) {
      return;
    }
    void loadTask();
  }, [taskId]);

  const loadTask = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get(`/tasks/${taskId}`);
      const data: TaskDetail = response.data;
      setTask(data);
      setTitle(data.title);
      setDescription(data.description ?? '');
      setStatus(data.status);
      setPriority(data.priority);
      setAssigneeId(data.assignee?.id ?? '');
      setDueDate(data.dueDate ? new Date(data.dueDate).toISOString().split('T')[0] : '');
    } catch (err: any) {
      setError('Unable to load task.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!taskId) return;

    const updateData: any = {};

    if (canEditAll) {
      if (title.trim()) updateData.title = title.trim();
      if (description.trim()) updateData.description = description.trim();
      updateData.status = status;
      updateData.priority = priority;
      updateData.assigneeId = assigneeId.trim() || null;
      updateData.dueDate = dueDate || null;
    } else {
      updateData.status = status;
    }

    setIsSaving(true);
    try {
      await apiClient.patch(`/tasks/${taskId}`, updateData);
      Alert.alert('Success', 'Task updated.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to update task.';
      Alert.alert('Error', message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!taskId) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorText}>No task selected.</Text>
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  if (error || !task) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorText}>{error ?? 'Unable to load task.'}</Text>
      </SafeAreaView>
    );
  }

  const isStatusOnly = !canEditAll;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Edit task</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={styles.saveButton}
          disabled={isSaving}
        >
          <Text style={styles.saveText}>{isSaving ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content}>
          {isStatusOnly && (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>
                You can only change the status of this task.
              </Text>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.chipRow}>
              {statusOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.chip,
                    status === option && styles.chipActive,
                  ]}
                  onPress={() => setStatus(option)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      status === option && styles.chipTextActive,
                    ]}
                  >
                    {statusLabel[option]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {canEditAll && (
            <>
              <View style={styles.section}>
                <Text style={styles.label}>Title</Text>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Task title"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Task description"
                  placeholderTextColor="#9ca3af"
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Priority</Text>
                <View style={styles.chipRow}>
                  {priorityOptions.map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.chip,
                        priority === option && styles.chipActive,
                      ]}
                      onPress={() => setPriority(option)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          priority === option && styles.chipTextActive,
                        ]}
                      >
                        {priorityLabel[option]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Assignee ID</Text>
                <TextInput
                  style={styles.input}
                  value={assigneeId}
                  onChangeText={setAssigneeId}
                  placeholder="User ID"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Due date</Text>
                <TextInput
                  style={styles.input}
                  value={dueDate}
                  onChangeText={setDueDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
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
  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  saveText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  noticeBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fcd34d',
    marginBottom: 20,
  },
  noticeText: {
    color: '#92400e',
    fontWeight: '600',
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    color: '#111827',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingVertical: 14,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  chipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  chipText: {
    color: '#374151',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 16,
  },
});
