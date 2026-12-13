import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { HomeHeader } from '@/components/home/HomeHeader';
import { OverviewStats } from '@/components/home/OverviewStats';
import { PendingBookingCard } from '@/components/home/PendingBookingCard';
import { enterUp } from '@/components/ui/brand';
import { OwnerPage, OwnerText, ownerIcons } from '@/components/ui/owner-ui';
import { colors } from '@/shared/theme';
import { useOpenChat } from '@/features/chat/useOpenChat';
import { useHomeViewModel } from '@/features/home/hooks/useHomeViewModel';
import { useNotificationsFeed } from '@/features/notifications/hooks/useNotificationsFeed';
import { useOwnerVenueAccess } from '@/features/venue/useOwnerVenueAccess';

export default function DashboardPage() {
  const router = useRouter();
  const { unreadCount } = useNotificationsFeed();
  const { venueName, occupancyLabel, pendingBookings, resolveBooking, loading, error } =
    useHomeViewModel();
  const { primaryVenue } = useOwnerVenueAccess();
  const openChat = useOpenChat();

  return (
    <OwnerPage spacious>
      <HomeHeader
        venueName={venueName}
        notificationCount={unreadCount}
        onOpenNotifications={() => router.push('/(owner)/notifications')}
      />
      {loading ? (
        <View className="items-center py-8"><ActivityIndicator color={colors.primary} /></View>
      ) : error ? (
        <OwnerText tone="muted" className="text-caption">{error}</OwnerText>
      ) : (
        <OverviewStats pendingCount={pendingBookings.length} occupancyLabel={occupancyLabel} />
      )}
      {!loading && !error ? (
        <View className="gap-3">
          <OwnerText className="font-familjen-semibold text-title">Đơn chờ duyệt</OwnerText>
          {pendingBookings.length === 0 ? (
            <View className="items-center gap-2 rounded-3xl border border-divider px-4 py-6">
              <SymbolView name={ownerIcons.check} size={24} tintColor={colors.onSurfaceVariant} />
              <OwnerText className="font-familjen-semibold text-title-sm">Không còn đơn chờ duyệt</OwnerText>
              <OwnerText tone="muted" className="text-center text-body">
                Đơn mới từ người chơi sẽ hiện ở đây.
              </OwnerText>
            </View>
          ) : null}
          {pendingBookings.map((booking, index) => (
            <Animated.View key={booking.id} entering={enterUp(index + 3)}>
              <PendingBookingCard
                booking={booking}
                onApprove={() => void resolveBooking(booking.id, 'confirmed')}
                onReject={() => void resolveBooking(booking.id, 'cancelled')}
                onChat={
                  primaryVenue
                    ? () =>
                        openChat({
                          venueId: primaryVenue.id,
                          playerId: booking.playerId ?? null,
                          bookingId: booking.code && Number(booking.id) > 0 ? Number(booking.id) : null,
                        })
                    : undefined
                }
              />
            </Animated.View>
          ))}
        </View>
      ) : null}
    </OwnerPage>
  );
}
