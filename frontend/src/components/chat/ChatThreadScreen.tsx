import { useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import Animated, { Keyframe, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EMPHASIZED, layoutAnimationsEnabled } from '@/components/ui/brand';

import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { OwnerText } from '@/components/ui/owner-ui';
import { chatStore } from '@/features/chat/chatStore';
import {
  CHAT_QUICK_REPLIES,
  chatClock,
  chatDayLabel,
  isSameChatDay,
  useChatThread,
} from '@/features/chat/useChat';
import type { ChatBookingRef, ChatMessage, ChatParticipantRole } from '@/models/chat';
import { colors } from '@/shared/theme';

type Row =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'message'; key: string; message: ChatMessage; mine: boolean; meta: string };

function buildRows(messages: ChatMessage[], role: ChatParticipantRole): Row[] {
  const lastMineIndex = messages.map((m) => m.sender).lastIndexOf(role);
  const rows: Row[] = [];
  messages.forEach((message, index) => {
    if (index === 0 || !isSameChatDay(messages[index - 1].createdAt, message.createdAt)) {
      rows.push({ kind: 'day', key: `day-${message.id}`, label: chatDayLabel(message.createdAt) });
    }
    const mine = message.sender === role;
    let meta = chatClock(message.createdAt);
    if (message.status === 'sending') {
      meta += ' · Đang gửi';
    } else if (message.status === 'failed') {
      meta = 'Không gửi được · Chạm để thử lại';
    } else if (index === lastMineIndex) {
      const seen = !!message.readAt || index < messages.length - 1;
      meta += seen ? ' · Đã xem' : ' · Đã gửi';
    }
    rows.push({ kind: 'message', key: message.id, message, mine, meta });
  });
  // The list is inverted so the newest message sits at the bottom.
  return rows.reverse();
}

export function ChatThreadScreen({ threadId }: { threadId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    thread,
    missing,
    messages,
    loaded,
    loadingOlder,
    hasMore,
    error,
    side: role,
  } = useChatThread(threadId);
  const [draft, setDraft] = useState('');

  // Mark read when the thread opens and whenever a new message arrives while it is open.
  const openThreadId = thread?.id;
  const unreadCount = thread?.unreadCount ?? 0;
  const lastMessageId = messages.length ? messages[messages.length - 1].id : '';
  useEffect(() => {
    if (openThreadId && loaded) chatStore.markRead(openThreadId);
  }, [openThreadId, loaded, lastMessageId, unreadCount]);

  const rows = useMemo(() => (role ? buildRows(messages, role) : []), [messages, role]);
  // Messages present when the thread first loads appear instantly; anything
  // that arrives afterwards pops in like in the design.
  const [seen, setSeen] = useState<Set<string> | null>(null);
  if (loaded && seen === null) setSeen(new Set(rows.map((row) => row.key)));

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/messages');
  };

  const isOwner = role === 'owner';
  const name = thread ? (isOwner ? thread.playerName : thread.venueName) : '';
  const sub = thread
    ? isOwner
      ? `Người chơi · ${thread.venueName}`
      : 'Chủ sân · thường trả lời trong 15 phút'
    : '';
  const phone = thread ? (isOwner ? thread.playerPhone : thread.venuePhone) : null;

  const send = (text: string) => {
    if (!thread || !text.trim()) return;
    chatStore.send(thread.id, text);
    setDraft('');
  };

  const onFailedMessage = (message: ChatMessage) => {
    if (!thread) return;
    Alert.alert('Tin nhắn chưa được gửi', message.text, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => chatStore.discard(thread.id, message.id) },
      { text: 'Gửi lại', onPress: () => chatStore.retry(thread.id, message.id) },
    ]);
  };

  const openBooking = (booking: ChatBookingRef) => {
    if (isOwner) router.navigate('/dashboard');
    else
      router.push({
        pathname: '/(guest)/booking/success',
        params: { bookingId: String(booking.id) },
      });
  };

  return (
    <View className="flex-1 bg-transparent">
      <View style={{ paddingTop: insets.top, backgroundColor: colors.headerTint }}>
        <View className="min-h-16 flex-row items-center gap-1 px-1 pb-2">
          <IconButton
            label="Quay lại"
            icon={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }}
            onPress={goBack}
          />
          {thread ? (
            <>
              <ChatAvatar name={name} inverted />
              <View className="min-w-0 flex-1 pl-2">
                <OwnerText numberOfLines={1} className="font-familjen-semibold text-title-sm">
                  {name}
                </OwnerText>
                <OwnerText numberOfLines={1} tone="muted" className="text-caption">
                  {sub}
                </OwnerText>
              </View>
              {phone ? (
                <IconButton
                  label="Gọi điện"
                  icon={{ ios: 'phone', android: 'call', web: 'call' }}
                  onPress={() => void Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`)}
                />
              ) : null}
            </>
          ) : null}
        </View>
      </View>

      {missing ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <OwnerText className="font-familjen-semibold text-title-sm">
            Không tìm thấy cuộc trò chuyện
          </OwnerText>
          <OwnerText tone="muted" className="text-center text-body">
            Cuộc trò chuyện có thể đã bị xóa hoặc không thuộc tài khoản của bạn.
          </OwnerText>
        </View>
      ) : !thread || !role || !loaded ? (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          {error ? (
            <>
              <OwnerText tone="muted" className="text-center text-body">
                {error}
              </OwnerText>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void chatStore.ensureThread(threadId);
                  void chatStore.loadLatest(threadId);
                }}
                className="h-11 justify-center rounded-full border border-outline px-5 active:bg-surface-container"
              >
                <OwnerText className="font-familjen-semibold text-label">Thử lại</OwnerText>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          {rows.length === 0 ? (
            <View className="flex-1 p-4">
              {thread.booking ? (
                <BookingCard booking={thread.booking} onPress={() => openBooking(thread.booking!)} />
              ) : null}
              <View className="flex-1 items-center justify-center px-6">
                <OwnerText tone="muted" className="text-center text-body">
                  {isOwner
                    ? `Gửi tin nhắn đầu tiên cho ${thread.playerName}.`
                    : `Hỏi ${thread.venueName} về giờ trống, giá thuê hoặc tiện ích.`}
                </OwnerText>
              </View>
            </View>
          ) : (
            <FlatList
              inverted
              data={rows}
              keyExtractor={(row) => row.key}
              className="flex-1"
              contentContainerClassName="gap-2 p-4"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              // Inverted: the end of the list is the top, i.e. older messages.
              onEndReached={() => {
                if (hasMore) void chatStore.loadOlder(thread.id);
              }}
              onEndReachedThreshold={0.3}
              ListFooterComponent={
                <>
                  {loadingOlder ? <ActivityIndicator color={colors.primary} className="py-2" /> : null}
                  {thread.booking && !hasMore ? (
                    <BookingCard booking={thread.booking} onPress={() => openBooking(thread.booking!)} />
                  ) : null}
                </>
              }
              renderItem={({ item }) =>
                item.kind === 'day' ? (
                  <OwnerText tone="muted" className="self-center py-2 text-caption">
                    {item.label}
                  </OwnerText>
                ) : (
                  <MessageBubble
                    animate={seen !== null && !seen.has(item.key)}
                    text={item.message.text}
                    meta={item.meta}
                    mine={item.mine}
                    pending={item.message.status === 'sending'}
                    onPress={
                      item.message.status === 'failed' ? () => onFailedMessage(item.message) : undefined
                    }
                  />
                )
              }
            />
          )}

          <View
            className="gap-2 border-t border-divider bg-surface pt-2"
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
          >
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2 px-4"
            >
              {CHAT_QUICK_REPLIES[role].map((reply) => (
                <Pressable
                  key={reply}
                  accessibilityRole="button"
                  accessibilityLabel={`Gửi nhanh: ${reply}`}
                  onPress={() => send(reply)}
                  className="h-10 justify-center rounded-lg border border-outline px-4 active:bg-surface-container"
                >
                  <OwnerText className="font-familjen-semibold text-label">{reply}</OwnerText>
                </Pressable>
              ))}
            </ScrollView>
            <View className="flex-row items-center gap-2 px-4">
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={() => send(draft)}
                submitBehavior="submit"
                returnKeyType="send"
                placeholder="Nhắn tin"
                placeholderTextColor={colors.onSurfaceVariant}
                accessibilityLabel="Nội dung tin nhắn"
                maxLength={1000}
                className="h-12 min-w-0 flex-1 rounded-full bg-surface-container-high px-5 font-familjen text-body-lg text-on-surface"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gửi"
                accessibilityState={{ disabled: !draft.trim() }}
                disabled={!draft.trim()}
                onPress={() => send(draft)}
                className={`h-12 w-12 items-center justify-center rounded-full bg-primary ${draft.trim() ? '' : 'opacity-50'}`}
              >
                <SymbolView
                  name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }}
                  size={22}
                  tintColor={colors.onPrimary}
                />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function IconButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: SymbolViewProps['name'];
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-12 w-12 items-center justify-center rounded-full active:bg-surface/40"
    >
      <SymbolView name={icon} size={24} tintColor={colors.onSurface} />
    </Pressable>
  );
}

function MessageBubble({
  text,
  meta,
  mine,
  pending = false,
  animate = false,
  onPress,
}: {
  text: string;
  meta: string;
  mine: boolean;
  pending?: boolean;
  animate?: boolean;
  onPress?: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={animate && !reduced && layoutAnimationsEnabled ? (mine ? bubbleInMine : bubbleInTheirs) : undefined}
      style={{
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        transformOrigin: mine ? 'right bottom' : 'left bottom',
      }}
    >
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      className={`gap-0.5 ${mine ? 'items-end' : 'items-start'} ${pending ? 'opacity-60' : ''}`}
    >
      <View
        className={`rounded-[20px] px-3.5 py-2.5 ${mine ? 'rounded-br bg-primary' : 'rounded-bl border border-divider bg-surface'}`}
      >
        <OwnerText tone={mine ? 'onPrimary' : 'default'} className="text-body-lg">
          {text}
        </OwnerText>
      </View>
      <OwnerText tone="muted" className={`text-caption ${mine ? 'pr-1' : 'pl-1'}`}>
        {meta}
      </OwnerText>
    </Pressable>
    </Animated.View>
  );
}

function bubbleKeyframe() {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.92 }] },
    100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: EMPHASIZED },
  }).duration(420);
}
const bubbleInMine = bubbleKeyframe();
const bubbleInTheirs = bubbleKeyframe();

const STATUS_CHIP: Record<ChatBookingRef['status'], { label: string; className: string; text: string }> = {
  pending: { label: 'Chờ duyệt', className: 'bg-slot-pending-background', text: 'text-slot-pending-foreground' },
  confirmed: { label: 'Đã xác nhận', className: 'bg-slot-available-background', text: 'text-slot-available-foreground' },
  completed: { label: 'Hoàn thành', className: 'bg-slot-booked-background', text: 'text-on-surface-variant' },
  cancelled: { label: 'Đã hủy', className: 'bg-error-container', text: 'text-on-error-container' },
};

function BookingCard({ booking, onPress }: { booking: ChatBookingRef; onPress: () => void }) {
  const chip = STATUS_CHIP[booking.status];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Đơn ${booking.code}, ${chip.label}`}
      onPress={onPress}
      className="mb-2 flex-row items-center gap-3 rounded-2xl border border-divider bg-surface px-4 py-3 active:bg-surface-container-low"
    >
      <SymbolView
        name={{ ios: 'doc.text', android: 'receipt_long', web: 'receipt_long' }}
        size={24}
        tintColor={colors.primary}
      />
      <View className="min-w-0 flex-1">
        <OwnerText className="font-familjen-semibold text-label">Đơn {booking.code}</OwnerText>
        <OwnerText tone="muted" numberOfLines={1} className="text-body-sm">
          {booking.label}
        </OwnerText>
      </View>
      <View className={`rounded-full px-2.5 py-1 ${chip.className}`}>
        <OwnerText className={`font-familjen-semibold text-caption ${chip.text}`}>{chip.label}</OwnerText>
      </View>
    </Pressable>
  );
}
