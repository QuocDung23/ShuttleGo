import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { UnreadNotificationBadge } from "@/components/notifications/UnreadNotificationBadge";
import { OwnerText, ownerColors, ownerIcons } from "@/components/ui/owner-ui";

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
    <View className="flex-row items-center justify-between">
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-1">
          <SymbolView name={ownerIcons.stadium} size={14} tintColor={ownerColors.muted} />
          <OwnerText tone="muted" numberOfLines={1} className="flex-1 text-caption">
            {venueName}
          </OwnerText>
        </View>
        <OwnerText className="font-familjen-bold text-headline-lg">Tổng quan</OwnerText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={notificationCount ? `Thông báo, ${notificationCount} chưa đọc` : "Thông báo"}
        onPress={onOpenNotifications}
        className="relative h-12 w-12 items-center justify-center rounded-full active:bg-surface-container"
      >
        <SymbolView
          name={{ ios: "bell", android: "notifications", web: "notifications" }}
          size={24}
          tintColor={ownerColors.ink}
        />
        <UnreadNotificationBadge count={notificationCount} />
      </Pressable>
    </View>
  );
}
