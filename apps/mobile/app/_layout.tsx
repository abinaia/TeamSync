import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { enableScreens } from 'react-native-screens';
import { registerForPushNotifications, useNotificationListener } from '@/lib/notifications';

enableScreens();

export default function RootLayout() {
  useNotificationListener();

  useEffect(() => {
    void registerForPushNotifications();
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}
