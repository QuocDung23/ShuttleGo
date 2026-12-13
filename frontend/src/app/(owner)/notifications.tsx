import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, View } from 'react-native';

import { NotificationList } from '@/components/notifications/NotificationList';
import { OwnerHeader, OwnerIconButton, OwnerPage, OwnerText } from '@/components/ui/owner-ui';
import { colors } from '@/shared/theme';
import { useNotificationsViewModel } from '@/features/notifications/hooks/useNotificationsViewModel';

export default function NotificationsPage() {
  const router = useRouter();
  const viewModel = useNotificationsViewModel();

  return (
    <OwnerPage scroll={false}>
      <OwnerHeader
        title="Thông báo"
        back
        onBack={() => router.back()}
        right={
          <OwnerIconButton
            label="Đánh dấu tất cả đã đọc"
            icon={{ ios: 'checkmark.circle', android: 'done_all', web: 'done_all' }}
            onPress={viewModel.markAllRead}
          />
        }
      />
      {viewModel.loading ? (
        <View className="items-center py-8"><ActivityIndicator /></View>
      ) : viewModel.error ? (
        <OwnerText tone="muted" className="px-4 text-caption">{viewModel.error}</OwnerText>
      ) : viewModel.notifications.length === 0 ? (
        <View className="items-center gap-2 px-4 py-10">
          <SymbolView
            name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
            size={24}
            tintColor={colors.onSurfaceVariant}
          />
          <OwnerText className="font-familjen-semibold text-title-sm">Chưa có thông báo</OwnerText>
          <OwnerText tone="muted" className="text-center text-body">
            Thông báo về đơn đặt sân sẽ hiện ở đây.
          </OwnerText>
        </View>
      ) : (
        <NotificationList
          notifications={viewModel.notifications}
          unreadIds={viewModel.unreadIds}
          onMarkRead={viewModel.markRead}
        />
      )}
    </OwnerPage>
  );
}
