import { View } from "react-native";

import { OwnerCard, OwnerText } from "@/components/ui/owner-ui";
import type { RevenueBar } from "@/models/revenue";
import { formatMoney } from "@/shared/format";

export function RevenueChart({
  bars,
  totalRevenue = 0,
  bookingCount = 0,
  hoursSold = 0,
}: {
  bars: RevenueBar[];
  totalRevenue?: number;
  bookingCount?: number;
  hoursSold?: number;
}) {
  return (
    <OwnerCard className="gap-3 p-4">
      <View className="gap-0.5">
      <OwnerText tone="muted" className="text-caption">
        Doanh thu 7 ngày qua
      </OwnerText>
      <OwnerText className="font-familjen-bold text-headline-lg">
        {formatMoney(totalRevenue)}
      </OwnerText>
      <OwnerText tone="muted" className="text-caption">
        {bookingCount} đơn · {hoursSold} giờ đã bán qua ShuttleGo
      </OwnerText>
      </View>
      <View className="h-[148px] flex-row items-end justify-between gap-2 pt-2">
        {bars.map(([day, height, amount]) => (
          <View key={day} className="min-w-0 flex-1 items-center justify-end gap-1">
            <OwnerText tone="muted" numberOfLines={1} className="text-caption">
              {amount}
            </OwnerText>
            <View
              className={`w-full max-w-8 ${day === "H.nay" ? "bg-primary" : "bg-primary-container"}`}
              style={{
                height: Math.max(4, height),
                borderTopLeftRadius: 8,
                borderTopRightRadius: 8,
                borderBottomLeftRadius: 4,
                borderBottomRightRadius: 4,
              }}
            />
            <OwnerText className="text-caption">{day}</OwnerText>
          </View>
        ))}
      </View>
    </OwnerCard>
  );
}
