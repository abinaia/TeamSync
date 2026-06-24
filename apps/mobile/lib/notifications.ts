import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useEffect } from 'react';

/**
 * Push Notifications Setup
 * 
 * ARCHITECTURE DECISION: Expo Notifications
 * 
 * This sets up the client-side registration flow:
 * 1. Request permission from user
 * 2. Get device push token when running in a standalone/dev-client build
 * 3. Send token to backend (backend would store in DB)
 * 
 * In Expo Go, remote notifications are limited and getExpoPushTokenAsync is skipped.
 */

export async function registerForPushNotifications(): Promise<string | null> {
  try {
    if (Constants.appOwnership === 'expo') {
      console.log(
        'Expo Go detected: remote push token registration is limited. Skipping getExpoPushTokenAsync.',
      );
    }

    const { canAskAgain, status } = await Notifications.getPermissionsAsync();
    let finalStatus = status;

    if (status === 'undetermined' && canAskAgain) {
      const permission = await Notifications.requestPermissionsAsync();
      finalStatus = permission.status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permissions not granted');
      return null;
    }

    if (Constants.appOwnership === 'expo') {
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync();
    console.log('Push token:', token.data);

    return token.data;
  } catch (error) {
    console.error('Failed to register for push notifications:', error);
    return null;
  }
}

/**
 * Hook to setup notification listeners
 */
export function useNotificationListener() {
  useEffect(() => {
    if (Constants.appOwnership === 'expo') {
      return;
    }

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Notification received:', notification);
    });

    return () => subscription.remove();
  }, []);
}
