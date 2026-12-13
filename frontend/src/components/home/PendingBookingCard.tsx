import { View } from "react-native";

import {
  IconLine,
  OwnerButton,
  OwnerCard,
  OwnerIconButton,
  OwnerText,
  StatusChip,
  ownerColors,
  ownerIcons,
} from "@/components/ui/owner-ui";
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
    <OwnerCard className="gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <OwnerText numberOfLines={1} className="flex-1 font-familjen-semibold text-title-sm">
          {booking.customerName}
        </OwnerText>
        <StatusChip status="pending" />
      </View>
      <IconLine icon={ownerIcons.calendar}>{booking.time}</IconLine>
      <IconLine icon={ownerIcons.receipt}>{booking.details}</IconLine>
      <View className="flex-row items-center justify-end gap-2 pt-1">
        {onChat ? (
          <View className="mr-auto">
            <OwnerIconButton
              outlined
              label={`Nhắn ${booking.customerName}`}
              icon={ownerIcons.chat}
              tint={ownerColors.ink}
              onPress={onChat}
            />
          </View>
        ) : null}
        <OwnerButton title="Từ chối" outline className="min-w-[100px]" onPress={onReject} />
        <OwnerButton title="Duyệt" icon={ownerIcons.check} className="min-w-[100px]" onPress={onApprove} />
      </View>
    </OwnerCard>
  );
}
