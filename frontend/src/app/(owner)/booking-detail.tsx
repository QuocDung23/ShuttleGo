import { Image } from 'expo-image';
import { useLocalSearchParams, useNavigation, useRouter, type NativeStackNavigationProp } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OwnerButton, OwnerText } from '@/components/ui/owner-ui';
import { bookingRepository } from '@/data/repositories/bookingRepository';
import type { ApiBooking } from '@/models/booking';
import { formatBookingDate, formatMoney, formatTimeRange } from '@/shared/format';

export default function BookingDetailPage() {
  const router = useRouter();
  const navigation = useNavigation<NativeStackNavigationProp<{ 'booking-detail': { bookingId?: string } }>>();
  const { bookingId: bookingParam } = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = Number(bookingParam);
  const validId = Number.isSafeInteger(bookingId) && bookingId > 0;
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const canScroll = sheetExpanded || (Platform.OS !== 'ios' && Platform.OS !== 'android');
  const [booking, setBooking] = useState<ApiBooking | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [imageError, setImageError] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [imageAttempt, setImageAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => navigation.addListener('sheetDetentChange', ({ data }) => {
    setSheetExpanded(data.stable && data.index === 1);
  }), [navigation]);

  useEffect(() => {
    if (!validId) return;
    let active = true;
    bookingRepository.get(bookingId)
      .then((data) => { if (active) setBooking(data); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [bookingId, retry, validId]);

  const receiptSource = useMemo(() => booking?.hasPaymentProof
    ? bookingRepository.paymentProofSource(bookingId) : null, [booking?.hasPaymentProof, bookingId]);
  const onClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(owner)/dashboard');
  };

  const transfer = booking?.paymentStatus === 'pending_verification';
  const resolve = async (status: 'confirmed' | 'cancelled') => {
    if (!booking || saving) return;
    setSaving(true);
    setActionError('');
    try {
      await bookingRepository.updateStatus(booking.id, status, status === 'confirmed' && transfer);
      if (navigation.isFocused()) onClose();
    } catch {
      setActionError('Không thể cập nhật đơn. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const rows = booking ? [
    ['Người đặt', booking.contactName],
    ['Số điện thoại', booking.contactPhone],
    ['Thời gian', formatTimeRange(booking.startTime, booking.endTime)],
    ['Tiền sân', formatMoney(booking.totalAmount)],
    ['Mã đặt sân', booking.code],
    ['Thanh toán', transfer ? 'Chờ đối chiếu' : booking.paymentStatus === 'paid' ? 'Đã thanh toán' : booking.paymentMethod === 'cash' ? 'Trả tại sân' : 'Chưa thanh toán'],
  ] : [];

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-surface-container-low">
      <ScrollView
        nestedScrollEnabled
        scrollEnabled={canScroll}
        style={{ flex: 1, minHeight: 0 }}
        contentContainerClassName="gap-4 px-4 pb-5 pt-5"
      >
        <View className="flex-row items-center gap-3">
          <OwnerText accessibilityRole="header" className="flex-1 font-familjen-semibold text-title">
            {expanded ? 'Ảnh biên lai chuyển khoản' : 'Chi tiết đơn'}
          </OwnerText>
          <Pressable accessibilityRole="button" onPress={onClose} disabled={saving}
            className="min-h-11 justify-center px-2 active:opacity-70">
            <OwnerText tone="primary" className="font-familjen-semibold">Đóng</OwnerText>
          </Pressable>
        </View>
        {!validId ? (
          <OwnerText tone="muted">Không tìm thấy đơn đặt sân.</OwnerText>
        ) : loadError ? (
          <View className="gap-2">
            <OwnerText tone="muted">Không tải được chi tiết đơn.</OwnerText>
            <OwnerButton title="Thử lại" outline onPress={() => { setLoadError(false); setRetry(retry + 1); }} />
          </View>
        ) : !booking ? (
          <OwnerText accessibilityLiveRegion="polite" tone="muted">Đang tải chi tiết đơn...</OwnerText>
        ) : (
          <>
            {!expanded ? (
              <>
                <OwnerText tone="muted">{booking.court?.name ?? 'Sân'} · {formatBookingDate(booking.bookingDate)}</OwnerText>
                {rows.map(([label, value]) => (
                  <View key={label} className="flex-row justify-between gap-4">
                    <OwnerText tone="muted">{label}</OwnerText>
                    <OwnerText className="flex-1 text-right font-familjen-semibold">{value}</OwnerText>
                  </View>
                ))}
              </>
            ) : null}
            {receiptSource ? (
              <View className="gap-2 rounded-2xl border border-divider bg-surface p-3">
                {!expanded ? <OwnerText className="font-familjen-semibold">Biên lai chuyển khoản</OwnerText> : null}
                {imageError ? (
                  <>
                    <OwnerText className="text-error">Không tải được ảnh biên lai.</OwnerText>
                    <OwnerButton title="Tải lại ảnh" outline onPress={() => {
                      setImageError(false);
                      setImageReady(false);
                      setImageAttempt(imageAttempt + 1);
                    }} />
                  </>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel={expanded ? 'Thu nhỏ ảnh' : 'Phóng to ảnh biên lai'}
                    accessibilityState={{ disabled: !imageReady }} disabled={!imageReady}
                    onPress={() => setExpanded(!expanded)}>
                    <ScrollView horizontal={expanded} scrollEnabled={expanded && canScroll} style={{ width: '100%' }}>
                      <Image
                        key={imageAttempt}
                        source={receiptSource}
                        cachePolicy="none"
                        contentFit="contain"
                        accessibilityLabel="Ảnh biên lai chuyển khoản"
                        onLoad={() => setImageReady(true)}
                        onError={() => setImageError(true)}
                        style={{ width: expanded ? 680 : '100%', height: expanded ? 980 : 160 }}
                      />
                    </ScrollView>
                    <OwnerText accessibilityLiveRegion="polite" tone="muted" className="mt-2 text-center text-caption">
                      {!imageReady ? 'Đang tải ảnh...' : expanded ? 'Cuộn để xem ảnh' : 'Chạm để phóng to'}
                    </OwnerText>
                  </Pressable>
                )}
                {transfer && !expanded ? (
                  <OwnerText tone="muted" className="text-caption">Đối chiếu số tiền và mã đặt sân với giao dịch thực nhận.</OwnerText>
                ) : null}
              </View>
            ) : transfer || booking.paymentMethod === 'bank_transfer' ? (
              <OwnerText tone="muted">Đơn này chưa có ảnh biên lai.</OwnerText>
            ) : null}
          </>
        )}
      </ScrollView>
      {expanded || booking?.status === 'pending' ? (
        <View className="gap-2 border-t border-divider px-4 pb-2 pt-3">
          {actionError && !expanded ? (
            <OwnerText accessibilityLiveRegion="polite" className="text-error">{actionError}</OwnerText>
          ) : null}
          {expanded ? (
            <OwnerButton title="Về chi tiết đơn" outline onPress={() => setExpanded(false)} />
          ) : (
            <View className="flex-row gap-2">
              <OwnerButton title="Từ chối" outline disabled={saving} className="flex-1 px-2"
                onPress={() => void resolve('cancelled')} />
              <OwnerButton title={transfer ? 'Xác nhận đã nhận tiền' : 'Duyệt'} disabled={saving}
                className="flex-[2] px-2" onPress={() => void resolve('confirmed')} />
            </View>
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
