import { ScrollView, View } from "react-native";

import { ScheduleLegend } from "@/components/schedule/ScheduleLegend";
import { SlotCell } from "@/components/schedule/SlotCell";
import { OwnerText } from "@/components/ui/owner-ui";
import type { ScheduleCourt } from "@/models/schedule";

const STATUS = {
  "Còn trống": "available",
  "Chờ duyệt": "pending",
  "Đã đặt": "booked",
} as const;

export function CourtScheduleGrid({
  courts,
  onOpenBooking,
}: {
  courts: ScheduleCourt[];
  onOpenBooking: (bookingId: number) => void;
}) {
  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-4 pb-6">
      <View className="flex-row">
        {/* Court names stay put while the hours scroll sideways. */}
        <View className="gap-2">
          {courts.map((court) => (
            <View key={court.id} className="h-14 w-[72px] justify-center pl-4">
              <OwnerText numberOfLines={2} className="font-familjen-semibold text-label">
                {court.name}
              </OwnerText>
            </View>
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="pr-4 pl-2">
          <View className="gap-2">
            {courts.map((court) => (
              <View key={court.id} className="flex-row gap-2">
                {court.slots.map((slot) => (
                  <SlotCell
                    key={slot.hour}
                    testID={slot.bookingId === undefined ? undefined : `owner-booking-${slot.bookingId}`}
                    time={slot.hour}
                    sub={slot.status}
                    status={STATUS[slot.status]}
                    disabled={slot.bookingId === undefined}
                    onPress={() => slot.bookingId !== undefined && onOpenBooking(slot.bookingId)}
                    style={{ width: 72 }}
                  />
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
      <ScheduleLegend />
    </ScrollView>
  );
}
