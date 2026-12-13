import { View } from "react-native";

import { OwnerCard, OwnerText, StatusChip, type OwnerStatus } from "@/components/ui/owner-ui";
import type { BookingHistoryItem } from "@/models/booking";

const STATUS: Record<BookingHistoryItem["status"], OwnerStatus> = {
  "Chờ duyệt": "pending",
  "Đã xác nhận": "confirmed",
  "Hoàn tất": "done",
  "Đã hủy": "cancelled",
  "Hết hạn giữ chỗ": "expired",
};

export function BookingHistoryCard({
  booking,
}: {
  booking: BookingHistoryItem;
}) {
  return (
    <OwnerCard className="gap-1.5">
      <View className="flex-row items-center justify-between gap-2">
        <OwnerText numberOfLines={1} className="flex-1 font-familjen-semibold text-title-sm">
          {booking.customerName}
        </OwnerText>
        <StatusChip status={STATUS[booking.status]} label={booking.status} />
      </View>
      <OwnerText tone="muted" className="text-body">{booking.time}</OwnerText>
      <OwnerText tone="muted" className="text-body">{booking.details}</OwnerText>
    </OwnerCard>
  );
}
