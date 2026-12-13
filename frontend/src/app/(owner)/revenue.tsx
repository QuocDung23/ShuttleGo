import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BookingHistoryCard } from '@/components/revenue/BookingHistoryCard';
import { RevenueChart } from '@/components/revenue/RevenueChart';
import { RevenueFilters } from '@/components/revenue/RevenueFilters';
import { enterUp } from '@/components/ui/brand';
import { OwnerPage, OwnerPageTitle, OwnerText, ownerIcons } from '@/components/ui/owner-ui';
import { colors } from '@/shared/theme';
import { useRevenueViewModel } from '@/features/revenue/hooks/useRevenueViewModel';

export default function RevenuePage() {
  const {
    bars,
    totalRevenue,
    bookingCount,
    hoursSold,
    filters,
    filter,
    setFilter,
    visibleBookings,
    loading,
    error,
  } = useRevenueViewModel();

  return (
    <OwnerPage spacious>
      <OwnerPageTitle title="Doanh thu" />
      {loading ? (
        <View className="items-center py-8"><ActivityIndicator color={colors.primary} /></View>
      ) : error ? (
        <OwnerText tone="muted" className="text-caption">{error}</OwnerText>
      ) : (
        <RevenueChart
          bars={bars}
          totalRevenue={totalRevenue}
          bookingCount={bookingCount}
          hoursSold={hoursSold}
        />
      )}
      {!loading && !error ? (
        <View className="gap-3">
          <OwnerText className="font-familjen-semibold text-title">Lịch sử đơn</OwnerText>
          <RevenueFilters filters={filters} value={filter} onChange={setFilter} />
          {visibleBookings.length === 0 ? (
            <View className="items-center gap-2 px-4 py-10">
              <SymbolView name={ownerIcons.receipt} size={24} tintColor={colors.onSurfaceVariant} />
              <OwnerText className="font-familjen-semibold text-title-sm">Không có đơn nào</OwnerText>
              <OwnerText tone="muted" className="text-body">Hãy chọn bộ lọc khác.</OwnerText>
            </View>
          ) : null}
          {visibleBookings.map((booking, index) => (
            <Animated.View key={booking.id} entering={enterUp(Math.min(index, 6) + 2)}>
              <BookingHistoryCard booking={booking} />
            </Animated.View>
          ))}
        </View>
      ) : null}
    </OwnerPage>
  );
}
