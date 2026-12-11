import { usePathname, useRouter } from 'expo-router';

import { PillTabBar } from '@/components/navigation/PillTabBar';
import { useChatUnreadCount } from '@/features/chat/useChat';
import { usePendingBookingCount } from '@/features/home/PendingBookingCountContext';

/** Owner bottom navigation. */
export default function AppTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const { count: pendingCount } = usePendingBookingCount();
  const unread = useChatUnreadCount();

  return (
    <PillTabBar
      activeKey={pathname}
      tabs={[
        {
          key: '/dashboard',
          label: 'Tổng quan',
          icon: { ios: 'square.grid.2x2', android: 'grid_view', web: 'grid_view' },
          activeIcon: { ios: 'square.grid.2x2.fill', android: 'grid_view', web: 'grid_view' },
          badge: pendingCount,
          onPress: () => router.replace('/dashboard'),
        },
        {
          key: '/schedule',
          label: 'Lịch sân',
          testID: 'owner-schedule-tab',
          icon: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
          onPress: () => router.replace('/schedule'),
        },
        {
          key: '/revenue',
          label: 'Doanh thu',
          icon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
          activeIcon: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
          onPress: () => router.replace('/revenue'),
        },
        {
          key: '/messages',
          label: 'Tin nhắn',
          icon: { ios: 'message', android: 'chat_bubble_outline', web: 'chat_bubble_outline' },
          activeIcon: { ios: 'message.fill', android: 'chat_bubble', web: 'chat_bubble' },
          badge: unread,
          onPress: () => router.replace('/messages'),
        },
        {
          key: '/account',
          label: 'Tài khoản',
          icon: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
          activeIcon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
          onPress: () => router.replace('/account'),
        },
      ]}
    />
  );
}
