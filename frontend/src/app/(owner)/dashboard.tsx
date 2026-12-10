import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { HomeHeader } from '@/components/home/HomeHeader';
import { OverviewStats } from '@/components/home/OverviewStats';
import { PendingBookingCard } from '@/components/home/PendingBookingCard';
import { OwnerPage, OwnerText } from '@/components/ui/owner-ui';
import { useOpenChat } from '@/features/chat/useOpenChat';
import { useHomeViewModel } from '@/features/home/hooks/useHomeViewModel';
import { useOwnerVenueAccess } from '@/features/venue/useOwnerVenueAccess';

export default function DashboardPage() {
  const router = useRouter();
  const { venueName, occupancyLabel, pendingBookings, resolveBooking, loading, error } =
    useHomeViewModel();
  const { primaryVenue } = useOwnerVenueAccess();
  const openChat = useOpenChat();

  return (
    <OwnerPage>
      <HomeHeader venueName={venueName} onOpenNotifications={() => router.push('/(owner)/notifications')} />
      {loading ? (
        <View className="items-center py-8"><ActivityIndicator /></View>
      ) : error ? (
        <OwnerText tone="muted" className="text-caption">{error}</OwnerText>
      ) : (
        <>
          <OverviewStats pendingCount={pendingBookings.length} occupancyLabel={occupancyLabel} />
          <OwnerText className="font-familjen-semibold text-title">Đơn chờ duyệt</OwnerText>
          {pendingBookings.length === 0 ? (
            <View className="min-h-[240px] flex-1 items-center justify-center">
              <OwnerText tone="muted" className="text-center text-body">
                Không có đơn chờ duyệt.
              </OwnerText>
            </View>
          ) : null}
          {pendingBookings.map((booking) => (
            <PendingBookingCard
              key={booking.id}
              booking={booking}
              onApprove={() => void resolveBooking(booking.id, 'confirmed')}
              onReject={() => void resolveBooking(booking.id, 'cancelled')}
              onChat={
                primaryVenue
                  ? () =>
                      openChat({
                        venueId: primaryVenue.id,
                        venueName: venueName || primaryVenue.name,
                        playerId: booking.playerId ?? null,
                        playerName: booking.customerName,
                        playerPhone: booking.customerPhone ?? null,
                        booking: booking.code
                          ? {
                              id: Number(booking.id),
                              code: booking.code,
                              label: booking.time,
                              status: booking.bookingStatus ?? 'pending',
                            }
                          : null,
                      })
                  : undefined
              }
            />
          ))}
        </>
      )}
    </OwnerPage>
  );
}
