import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect } from 'expo-router';
import { tokenStorage } from '@/lib/token-storage';
import { useAuthStore } from '@/lib/auth-store';

export default function Home() {
  const setUser = useAuthStore((state) => state.setUser);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function restoreAuthState() {
      const [accessToken, refreshToken, storedUser] = await Promise.all([
        tokenStorage.getAccessToken(),
        tokenStorage.getRefreshToken(),
        tokenStorage.getStoredUser(),
      ]);

      if (accessToken && refreshToken && storedUser) {
        setUser(storedUser);
      }
      setIsLoading(false);
    }

    void restoreAuthState();
  }, [setUser]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  return <Redirect href={useAuthStore.getState().user ? '/tasks' : '/login'} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
