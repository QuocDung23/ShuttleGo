import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";

import { enterUp } from "@/components/ui/brand";
import { OwnerText } from "@/components/ui/owner-ui";
import type { AppNotification } from "@/models/notification";
import { colors } from "@/shared/theme";

export function NotificationList({
  notifications,
  unreadIds,
  onMarkRead,
}: {
  notifications: AppNotification[];
  unreadIds: Set<string>;
  onMarkRead: (id: string) => void;
}) {
  return (
    <ScrollView contentContainerClassName="pb-6">
      {notifications.map((notification, index) => {
        const unread = unreadIds.has(notification.id);
        return (
          <Animated.View key={notification.id} entering={enterUp(Math.min(index, 8))}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onMarkRead(notification.id)}
              className={`flex-row items-start gap-3 border-b border-divider px-4 py-3 active:bg-surface-container ${unread ? "bg-surface" : "bg-transparent"}`}
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-container">
                <SymbolView
                  name={
                    notification.isCancellation
                      ? { ios: "xmark", android: "close", web: "close" }
                      : { ios: "doc.text", android: "receipt_long", web: "receipt_long" }
                  }
                  size={20}
                  tintColor={colors.onPrimaryContainer}
                />
              </View>
              <View className="min-w-0 flex-1 gap-0.5">
                <OwnerText className="font-familjen-semibold text-title-sm">
                  {notification.title}
                </OwnerText>
                <OwnerText tone="muted" className="text-body">
                  {notification.description}
                </OwnerText>
                <OwnerText tone="muted" className="text-caption">
                  {notification.ago}
                </OwnerText>
              </View>
              <View
                className="mt-1.5 h-2 w-2 rounded-full"
                style={{ backgroundColor: unread ? colors.primary : "transparent" }}
              />
            </Pressable>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}
