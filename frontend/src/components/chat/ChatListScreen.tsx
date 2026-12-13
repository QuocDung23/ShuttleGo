import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenFlight } from '@/components/ui/brand';

import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { GuestTabBar } from '@/components/guest/GuestTabBar';
import { OwnerButton, OwnerText } from '@/components/ui/owner-ui';
import { viewerSide } from '@/features/chat/chatStore';
import { chatListTime, useChatThreads } from '@/features/chat/useChat';
import { useAuth } from '@/features/auth/AuthContext';
import type { ChatThread } from '@/models/chat';
import AppTabs from '@/navigation/AppTabs';
import { colors } from '@/shared/theme';

export function ChatListScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const { threads, role, userId, loading, error, refresh } = useChatThreads();
  const signedIn = status === 'signedIn';
  const isOwner = role === 'owner';

  const empty = signedIn && loading ? (
    <View className="items-center py-10">
      <ActivityIndicator color={colors.primary} />
    </View>
  ) : signedIn && error ? (
    <View className="items-center gap-2 px-4 py-10">
      <OwnerText className="font-familjen-semibold text-title-sm">Không tải được tin nhắn</OwnerText>
      <OwnerText tone="muted" className="max-w-[300px] text-center text-body">
        {error}
      </OwnerText>
      <OwnerButton title="Thử lại" className="mt-2" onPress={() => void refresh()} />
    </View>
  ) : (
    <View className="items-center gap-2 px-4 py-10">
      <SymbolView
        name={{ ios: 'message', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
        size={28}
        tintColor={colors.onSurfaceVariant}
      />
      <OwnerText className="font-familjen-semibold text-title-sm">
        {status === 'signedIn' ? 'Chưa có tin nhắn' : 'Đăng nhập để nhắn tin'}
      </OwnerText>
      <OwnerText tone="muted" className="max-w-[300px] text-center text-body">
        {status !== 'signedIn'
          ? 'Đăng nhập để hỏi chủ sân về giờ trống, giá thuê hoặc đơn đặt của bạn.'
          : isOwner
            ? 'Tin nhắn từ người chơi sẽ hiện ở đây. Bạn cũng có thể nhắn người chơi từ đơn chờ duyệt.'
            : 'Bạn có thể nhắn chủ sân từ trang chi tiết sân hoặc chi tiết đơn.'}
      </OwnerText>
      {status !== 'signedIn' ? (
        <OwnerButton title="Đăng nhập" className="mt-2" onPress={() => router.push('/login')} />
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-transparent">
      <FlatList
        data={threads}
        keyExtractor={(thread) => thread.id}
        className="flex-1"
        contentContainerClassName="w-full max-w-[560px] self-center gap-2 px-4 pb-6"
        showsVerticalScrollIndicator={false}
        refreshControl={
          signedIn ? (
            <RefreshControl refreshing={false} onRefresh={() => void refresh()} tintColor={colors.primary} />
          ) : undefined
        }
        ListHeaderComponent={
          <OwnerText className="pb-4 pt-9 font-familjen-bold text-headline-lg">Tin nhắn</OwnerText>
        }
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <ThreadRow
            thread={item}
            viewerIsOwner={viewerSide(item, userId) === 'owner'}
            unread={item.unreadCount}
            onPress={() =>
              router.push({ pathname: '/messages/[threadId]', params: { threadId: item.id } })
            }
          />
        )}
      />
      {isOwner ? <AppTabs /> : <GuestTabBar active="messages" />}
      <ScreenFlight />
    </SafeAreaView>
  );
}

function ThreadRow({
  thread,
  viewerIsOwner,
  unread,
  onPress,
}: {
  thread: ChatThread;
  viewerIsOwner: boolean;
  unread: number;
  onPress: () => void;
}) {
  const last = thread.lastMessage!;
  const mine = last.sender === (viewerIsOwner ? 'owner' : 'player');
  const name = viewerIsOwner ? thread.playerName : thread.venueName;
  const sub = viewerIsOwner ? 'Người chơi' : 'Chủ sân';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}${unread ? `, ${unread} tin chưa đọc` : ''}`}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-3xl border border-divider bg-surface px-4 py-3 active:bg-surface-container-low"
    >
      <ChatAvatar name={name} size={48} />
      <View className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <OwnerText numberOfLines={1} className="flex-1 font-familjen-semibold text-title-sm">
            {name}
          </OwnerText>
          <OwnerText tone="muted" className="text-caption">
            {chatListTime(last.createdAt)}
          </OwnerText>
        </View>
        <OwnerText tone="muted" className="text-caption">
          {sub}
        </OwnerText>
        <View className="flex-row items-center gap-2">
          <OwnerText
            numberOfLines={1}
            tone={unread ? 'default' : 'muted'}
            className={`flex-1 text-body ${unread ? 'font-familjen-semibold' : ''}`}
          >
            {mine ? 'Bạn: ' : ''}
            {last.text}
          </OwnerText>
          {unread ? (
            <View className="h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5">
              <OwnerText tone="onPrimary" className="text-caption">
                {unread > 99 ? '99+' : unread}
              </OwnerText>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
