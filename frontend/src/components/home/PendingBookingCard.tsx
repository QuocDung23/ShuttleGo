import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { OwnerButton, OwnerCard, OwnerText, ownerColors } from '@/components/ui/owner-ui';
import type { ApiBooking } from '@/models/booking';
import { formatBookingDate, formatMoney, formatTimeRange } from '@/shared/format';

export function PendingBookingCard({ booking, onOpenDetails, onResolve, onChat }: {
  booking: ApiBooking;
  onOpenDetails: () => void;
  onResolve: (status: 'confirmed' | 'cancelled') => Promise<void>;
  onChat?: () => void;
}) {
  const [saving, setSaving] = useState<'confirmed' | 'cancelled' | null>(null);
  const [error, setError] = useState('');
  const courtName = booking.court?.name ?? 'Sân';
  const date = formatBookingDate(booking.bookingDate);
  const time = formatTimeRange(booking.startTime, booking.endTime).replace('–', '-');
  const paymentLabel = {
    unpaid: booking.paymentMethod === 'cash' ? 'Trả tại sân' : 'Chưa thanh toán',
    pending_verification: 'Chờ đối chiếu',
    paid: 'Đã thanh toán',
    refunded: 'Đã hoàn tiền',
  }[booking.paymentStatus];

  const resolve = async (status: 'confirmed' | 'cancelled') => {
    if (saving) return;
    setSaving(status);
    setError('');
    try {
      await onResolve(status);
    } catch {
      setError('Không thể cập nhật đơn. Vui lòng thử lại.');
    } finally {
      setSaving(null);
    }
  };

  return (
    <OwnerCard>
      <View className="flex-row items-start justify-between gap-3">
        <OwnerText className="flex-1 pt-0.5 font-familjen-semibold text-title-sm">
          {booking.contactName}
        </OwnerText>
        <View className="min-w-[106px] items-center rounded-full bg-slot-pending-background px-3 py-1">
          <OwnerText tone="pending" className="font-familjen-semibold text-body">Chờ duyệt</OwnerText>
        </View>
      </View>
      <View className="gap-2 pl-[22px]">
        <OwnerText tone="muted" className="text-body">{date} · {time}</OwnerText>
        <OwnerText tone="muted" className="text-body">
          {courtName} · {formatMoney(booking.totalAmount)} · {paymentLabel}
        </OwnerText>
      </View>
      <View className="flex-row flex-wrap items-center gap-2">
        <View className="mr-auto flex-row items-center gap-2">
          {onChat ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Nhắn ${booking.contactName}`}
              onPress={onChat}
              className="h-11 w-11 items-center justify-center rounded-full border border-outline active:bg-surface-container"
            >
              <SymbolView
                name={{ ios: 'message', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
                size={22}
                tintColor={ownerColors.ink}
              />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saving !== null }}
            disabled={saving !== null}
            onPress={onOpenDetails}
            className="min-h-12 justify-center active:opacity-70"
          >
            <OwnerText tone="primary" className="font-familjen-semibold text-body">
              Xem chi tiết
            </OwnerText>
          </Pressable>
        </View>
        <View className="ml-auto flex-row gap-2">
          <OwnerButton
            title={saving === 'cancelled' ? 'Đang hủy...' : 'Từ chối'}
            outline
            className="min-w-[104px] px-3"
            disabled={saving !== null}
            onPress={() => void resolve('cancelled')}
          />
          <OwnerButton
            title={saving === 'confirmed' ? 'Đang duyệt...' : 'Duyệt'}
            className="min-w-[120px] px-3"
            leading={saving === null ? (
              <Image
                source={require('../../../assets/icons/booking-approve-check.svg')}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            ) : null}
            disabled={saving !== null}
            onPress={() => void resolve('confirmed')}
          />
        </View>
      </View>
      {error ? (
        <OwnerText accessibilityLiveRegion="polite" className="text-body-sm text-error">{error}</OwnerText>
      ) : null}
    </OwnerCard>
  );
}
