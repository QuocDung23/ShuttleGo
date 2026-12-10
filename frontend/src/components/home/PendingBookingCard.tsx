import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { OwnerButton, OwnerCard, OwnerText, ownerColors } from "@/components/ui/owner-ui";
import type { PendingBooking } from "@/models/booking";

export function PendingBookingCard({
  booking,
  onApprove,
  onReject,
  onChat,
}: {
  booking: PendingBooking;
  onApprove: () => void;
  onReject: () => void;
  onChat?: () => void;
}) {
  return (
    <OwnerCard>
      <View className="flex-row items-center justify-between">
        <OwnerText className="font-familjen-semibold">
          {booking.customerName}
        </OwnerText>
        <View className="rounded-[20px] bg-slot-pending-background px-3.5 py-[5px]">
          <OwnerText
            tone="pending"
            className="font-familjen-semibold text-caption"
          >
            Chờ duyệt
          </OwnerText>
        </View>
      </View>
      <View className="gap-2 pl-[22px]">
        <OwnerText tone="muted">{booking.time}</OwnerText>
        <OwnerText tone="muted">{booking.details}</OwnerText>
      </View>
      <View className="flex-row items-center justify-end gap-2">
        {onChat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Nhắn ${booking.customerName}`}
            onPress={onChat}
            className="mr-auto h-12 w-12 items-center justify-center rounded-full border border-outline active:bg-surface-container"
          >
            <SymbolView
              name={{ ios: "message", android: "chat_bubble_outline", web: "chat_bubble_outline" }}
              size={22}
              tintColor={ownerColors.ink}
            />
          </Pressable>
        ) : null}
        <OwnerButton
          title="Từ chối"
          outline
          className="min-h-12 min-w-[100px]"
          onPress={onReject}
        />
        <OwnerButton
          title="Duyệt"
          className="min-h-12 min-w-[100px]"
          onPress={onApprove}
        />
      </View>
    </OwnerCard>
  );
}
