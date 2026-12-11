import { useRouter } from "expo-router";

import { PillTabBar } from "@/components/navigation/PillTabBar";
import { useChatUnreadCount } from "@/features/chat/useChat";

export type GuestTab = "explore" | "bookings" | "messages" | "profile";

export function GuestTabBar({ active }: { active: GuestTab }) {
  const router = useRouter();
  const unread = useChatUnreadCount();

  return (
    <PillTabBar
      activeKey={active}
      tabs={[
        {
          key: "explore",
          label: "Khám phá",
          icon: { ios: "safari", android: "explore", web: "explore" },
          activeIcon: { ios: "safari.fill", android: "explore", web: "explore" },
          onPress: () => router.replace("/explore"),
        },
        {
          key: "bookings",
          label: "Lịch đặt",
          icon: { ios: "calendar", android: "calendar_month", web: "calendar_month" },
          onPress: () => router.replace("/my-bookings"),
        },
        {
          key: "messages",
          label: "Tin nhắn",
          icon: { ios: "message", android: "chat_bubble_outline", web: "chat_bubble_outline" },
          activeIcon: { ios: "message.fill", android: "chat_bubble", web: "chat_bubble" },
          badge: unread,
          onPress: () => router.replace("/messages"),
        },
        {
          key: "profile",
          label: "Tài khoản",
          testID: "guest-profile-tab",
          icon: { ios: "person", android: "person_outline", web: "person_outline" },
          activeIcon: { ios: "person.fill", android: "person", web: "person" },
          onPress: () => router.replace("/profile"),
        },
      ]}
    />
  );
}
