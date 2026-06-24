import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import apiClient from '@/lib/api-client';
import { offlineCache, CachedTask } from '@/lib/offline-cache';
import { useAuthStore } from '@/lib/auth-store';

interface TaskItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  project: { id: string; name: string };
  assignee: { id: string; name: string } | null;
}

const statusLabel: Record<string, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

function normalizeCachedTask(task: CachedTask): TaskItem {
  return {
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    project: {
      id: task.projectId,
      name: task.projectName,
    },
    assignee: task.assigneeId
      ? { id: task.assigneeId, name: task.assigneeName ?? 'Unknown' }
      : null,
  };
}

export default function TasksPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void offlineCache.initialize();
    void loadTasks();
  }, []);

  const loadTasks = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiClient.get('/tasks/my-tasks');
      const fetchedTasks = response.data.data as TaskItem[];

      await offlineCache.cacheTasks(
        fetchedTasks
          .filter((task) => task.project != null)
          .map((task) => ({
            id: task.id,
            projectId: task.project.id,
            projectName: task.project.name,
            title: task.title,
            description: null,
            status: task.status,
            priority: task.priority,
            assigneeId: task.assignee?.id ?? null,
            assigneeName: task.assignee?.name ?? null,
            dueDate: task.dueDate,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }))
      );

      setTasks(fetchedTasks);
      setIsOffline(false);
    } catch (fetchError: any) {
      setIsOffline(true);
      setError('Unable to fetch tasks from server. Showing cached data.');
      const cachedTasks = await offlineCache.getCachedTasks();
      setTasks(cachedTasks.map(normalizeCachedTask));
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadTasks();
    setIsRefreshing(false);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const renderTask = ({ item }: { item: TaskItem }) => (
    <TouchableOpacity
      style={styles.taskCard}
      onPress={() => router.push(`/tasks/${item.id}`)}
    >
      <View style={styles.taskHeader}>
        <Text style={styles.taskTitle}>{item.title}</Text>
        <Text style={styles.taskStatus}>{statusLabel[item.status] ?? item.status}</Text>
      </View>
      <Text style={styles.taskMeta} numberOfLines={1}>
        {item.project.name} • {item.assignee?.name ?? 'Unassigned'}
      </Text>
      {item.dueDate ? (
        <Text style={styles.taskDue}>Due {new Date(item.dueDate).toLocaleDateString()}</Text>
      ) : null}
    </TouchableOpacity>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tasks</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {isOffline ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>Showing cached data • Offline</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          renderItem={renderTask}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No tasks available.</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  header: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#e5e7eb',
  },
  logoutText: {
    color: '#111827',
    fontWeight: '600',
  },
  offlineBanner: {
    backgroundColor: '#fef3c7',
    padding: 12,
    alignItems: 'center',
  },
  offlineText: {
    color: '#92400e',
    fontWeight: '600',
  },
  errorBox: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    borderColor: '#fecaca',
    borderWidth: 1,
  },
  errorText: {
    color: '#991b1b',
  },
  listContainer: {
    padding: 20,
    paddingBottom: 30,
  },
  taskCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  taskStatus: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb',
  },
  taskMeta: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 6,
  },
  taskDue: {
    fontSize: 13,
    color: '#374151',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    marginTop: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 16,
  },
});
