import { SymbolView } from 'expo-symbols';
import { Pressable, View } from 'react-native';

import { UnreadNotificationBadge } from '@/components/notifications/UnreadNotificationBadge';
import { OwnerText, ownerColors } from '@/components/ui/owner-ui';

export function HomeHeader({
  venueName,
  notificationCount,
  onOpenNotifications,
}: {
  venueName: string;
  notificationCount: number;
  onOpenNotifications: () => void;
}) {
  return (
    <View className="min-h-16 flex-row items-center gap-4">
      <View className="flex-1 gap-1">
        <OwnerText accessibilityRole="header" className="font-familjen-bold text-headline-lg">
          Tổng quan
        </OwnerText>
        {venueName ? <OwnerText tone="muted" className="text-body">{venueName}</OwnerText> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={notificationCount ? `Thông báo, ${notificationCount} chưa đọc` : 'Thông báo'}
        onPress={onOpenNotifications}
        className="relative h-12 w-12 items-center justify-center rounded-full border border-divider bg-surface active:bg-surface-container"
      >
        <SymbolView
          name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
          size={22}
          tintColor={ownerColors.ink}
        />
        <UnreadNotificationBadge count={notificationCount} />
      </Pressable>
    </View>
  );
}
