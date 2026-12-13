import "../shared/theme/global.css";

import { Stack, usePathname } from 'expo-router';
import { isRunningInExpoGo } from 'expo';
import { isDevice } from 'expo-device';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import AppTabs from '@/navigation/AppTabs';
import AdminTabs from '@/navigation/AdminTabs';
import { AppProviders } from '@/shared/providers';
import { AppBackdrop } from '@/components/ui/brand';

const mainPaths = ['/dashboard', '/schedule', '/revenue', '/account'];

export default function RootLayout() {
  const pathname = usePathname();

  useEffect(() => {
    if (!__DEV__ || Platform.OS !== 'ios' || isDevice || isRunningInExpoGo()) return;

    let disposed = false;
    let clearHandler: (() => void) | undefined;
    void import('expo-notifications')
      .then(async (notifications) => {
        if (disposed) return;
        notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
          }),
        });
        clearHandler = () => notifications.setNotificationHandler(null);
        await notifications.requestPermissionsAsync();
      })
      .catch((error: unknown) => console.warn('Could not request notification permission', error));
    return () => {
      disposed = true;
      clearHandler?.();
    };
  }, []);

  return (
    <AppProviders>
      <View className="flex-1 bg-background">
        <AppBackdrop />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="onboarding-ready" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(guest)" />
          <Stack.Screen name="(owner)" />
          <Stack.Screen name="admin" />
          <Stack.Screen name="messages" />
        </Stack>
        {mainPaths.includes(pathname) && <AppTabs />}
        {['/admin/courts', '/admin/approvals'].includes(pathname) && <AdminTabs />}
      </View>
    </AppProviders>
  );
}
