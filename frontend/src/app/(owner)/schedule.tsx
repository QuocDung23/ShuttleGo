import { ActivityIndicator, View } from "react-native";
import Animated from "react-native-reanimated";

import { BookingDetailSheet } from "@/components/schedule/BookingDetailSheet";
import { CourtScheduleGrid } from "@/components/schedule/CourtScheduleGrid";
import { DateSelector } from "@/components/schedule/DateSelector";
import { enterUp } from "@/components/ui/brand";
import { OwnerPage, OwnerText } from "@/components/ui/owner-ui";
import { useScheduleViewModel } from "@/features/schedule/hooks/useScheduleViewModel";
import { colors } from "@/shared/theme";

export default function SchedulePage() {
  const viewModel = useScheduleViewModel();

  return (
    <OwnerPage scroll={false}>
      <Animated.View entering={enterUp(0)} style={{ flexShrink: 0 }}>
        <View className="px-4 pb-6 pt-16">
          <OwnerText className="font-familjen-bold text-headline">
            Lịch sân
          </OwnerText>
        </View>
        <DateSelector
          dates={viewModel.dates}
          selectedIndex={viewModel.selectedDateIndex}
          onSelect={viewModel.selectDate}
        />
        <View className="px-4 pb-4">
          <OwnerText tone="muted" className="text-body">
            Chạm vào ô giờ đã đặt hoặc chờ duyệt để xem người đặt và chi tiết đơn.
          </OwnerText>
        </View>
      </Animated.View>

      <Animated.View entering={enterUp(1)} style={{ flex: 1, minHeight: 0 }}>
        {viewModel.loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : viewModel.error ? (
          <View className="mx-4 items-center rounded-2xl border border-divider px-4 py-6">
            <OwnerText tone="muted" className="text-center text-body">
              {viewModel.error}
            </OwnerText>
          </View>
        ) : viewModel.courts.length === 0 ? (
          <View className="mx-4 items-center rounded-2xl border border-divider px-4 py-6">
            <OwnerText tone="muted" className="text-center text-body">
              Chưa có sân nào đang hoạt động.
            </OwnerText>
          </View>
        ) : viewModel.isClosed ? (
          <View className="mx-4 items-center rounded-2xl border border-divider px-4 py-6">
            <OwnerText tone="muted" className="text-center text-body">
              Sân nghỉ vào ngày này theo giờ mở cửa đã cài đặt.
            </OwnerText>
          </View>
        ) : (
          <CourtScheduleGrid
            courts={viewModel.courts}
            onOpenBooking={viewModel.openBookingDetail}
          />
        )}
      </Animated.View>
      <BookingDetailSheet
        detail={viewModel.bookingDetail}
        visible={viewModel.isBookingDetailVisible}
        onClose={viewModel.closeBookingDetail}
      />
    </OwnerPage>
  );
}
