import { useEffect } from 'react';
import { useNavigation, useRouter } from 'expo-router';
import { View } from 'react-native';

import { HomeHeader } from '@/components/home/HomeHeader';
import { OverviewStats } from '@/components/home/OverviewStats';
import { PendingBookingCard } from '@/components/home/PendingBookingCard';
import { OwnerButton, OwnerPage, OwnerText } from '@/components/ui/owner-ui';
import { useOpenChat } from '@/features/chat/useOpenChat';
import { useHomeViewModel } from '@/features/home/hooks/useHomeViewModel';
import { useNotificationsFeed } from '@/features/notifications/hooks/useNotificationsFeed';
import { useOwnerVenueAccess } from '@/features/venue/useOwnerVenueAccess';

export default function DashboardPage() {
  const router = useRouter();
  const navigation = useNavigation();
  const { unreadCount } = useNotificationsFeed();
  const { venueName, bookedHours, pendingBookings, reload, loading, error, resolveBooking } =
    useHomeViewModel();
  const { primaryVenue } = useOwnerVenueAccess();
  const openChat = useOpenChat();

  useEffect(() => navigation.addListener('focus', reload), [navigation, reload]);

  return (
    <OwnerPage>
      <HomeHeader
        venueName={venueName}
        notificationCount={unreadCount}
        onOpenNotifications={() => router.push('/(owner)/notifications')}
      />
      {loading ? (
        <View accessible accessibilityLabel="Đang tải tổng quan" className="gap-3">
          <View className="h-[76px] rounded-2xl bg-surface-container" />
          <View className="mt-3 h-5 w-36 rounded bg-surface-container" />
          <View className="h-40 rounded-2xl bg-surface-container" />
        </View>
      ) : error ? (
        <View className="items-start gap-3 rounded-2xl border border-divider bg-surface p-4">
          <OwnerText accessibilityLiveRegion="polite" className="text-body text-error">{error}</OwnerText>
          <OwnerButton title="Thử lại" outline onPress={reload} />
        </View>
      ) : (
        <>
          <OverviewStats bookedHours={bookedHours} onOpenSchedule={() => router.navigate('/(owner)/schedule')} />
          <View className="mt-3 gap-3">
            <View className="flex-row items-baseline gap-2.5">
              <OwnerText accessibilityRole="header" className="font-familjen-bold text-title">
                Đơn chờ duyệt
              </OwnerText>
              {pendingBookings.length > 0 ? (
                <OwnerText
                  tone="muted"
                  accessibilityLabel={`${pendingBookings.length} đơn`}
                  className="rounded-lg bg-surface-container px-2 py-0.5 text-body-sm font-familjen-semibold"
                >
                  {pendingBookings.length}
                </OwnerText>
              ) : null}
            </View>
            {pendingBookings.length === 0 ? (
              <View className="rounded-2xl border border-dashed border-divider px-4 py-5">
                <OwnerText tone="muted" className="text-body">Hiện không có đơn chờ duyệt.</OwnerText>
              </View>
            ) : pendingBookings.map((booking) => (
              <PendingBookingCard
                key={booking.id}
                booking={booking}
                onOpenDetails={() => router.push({
                  pathname: '/(owner)/booking-detail',
                  params: { bookingId: String(booking.id) },
                })}
                onResolve={(status) => resolveBooking(booking, status)}
                onChat={
                  primaryVenue
                    ? () =>
                        openChat({
                          venueId: primaryVenue.id,
                          playerId: booking.playerId ?? null,
                          bookingId: booking.id > 0 ? booking.id : null,
                        })
                    : undefined
                }
              />
            ))}
          </View>
        </>
      )}
    </OwnerPage>
  );
}
