import { View } from "react-native";

import { FilterChip, OwnerCard, OwnerInput, OwnerText } from "@/components/ui/owner-ui";
import type { OpeningHoursDay } from "@/models/venue";

export function OpeningHoursForm({
  days,
  onChange,
}: {
  days: OpeningHoursDay[];
  onChange: (dayOfWeek: number, patch: Partial<OpeningHoursDay>) => void;
}) {
  return (
    <>
      <OwnerText tone="muted" className="text-body-lg">
        Ngày nghỉ sẽ không nhận đơn mới. Đơn đã xác nhận vẫn được giữ.
      </OwnerText>
      {days.map((day) => (
        <OwnerCard key={day.dayOfWeek} className="gap-2">
          <View className="flex-row items-center justify-between">
            <OwnerText className="font-familjen-semibold text-title-sm">{day.label}</OwnerText>
            <FilterChip
              label={day.isOpen ? "Mở cửa" : "Nghỉ"}
              selected={day.isOpen}
              onPress={() => onChange(day.dayOfWeek, { isOpen: !day.isOpen })}
            />
          </View>
          {day.isOpen ? (
            <View className="flex-row gap-3">
              <View className="flex-1">
                <OwnerInput
                  label="Mở cửa"
                  value={day.openTime}
                  onChangeText={(text) => onChange(day.dayOfWeek, { openTime: text })}
                  placeholder="06:00"
                  keyboardType="numbers-and-punctuation"
                  autoCorrect={false}
                />
              </View>
              <View className="flex-1">
                <OwnerInput
                  label="Đóng cửa"
                  value={day.closeTime}
                  onChangeText={(text) => onChange(day.dayOfWeek, { closeTime: text })}
                  placeholder="22:00"
                  keyboardType="numbers-and-punctuation"
                  autoCorrect={false}
                />
              </View>
            </View>
          ) : null}
        </OwnerCard>
      ))}
    </>
  );
}
