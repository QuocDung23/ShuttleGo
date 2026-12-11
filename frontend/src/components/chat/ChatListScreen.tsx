import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { GuestTabBar } from '@/components/guest/GuestTabBar';
import { OwnerButton, OwnerText } from '@/components/ui/owner-ui';
import { chatStore, viewerSide } from '@/features/chat/chatStore';
import { chatListTime, useChatThreads } from '@/features/chat/useChat';
import { useAuth } from '@/features/auth/AuthContext';
import type { ChatThread } from '@/models/chat';
import AppTabs from '@/navigation/AppTabs';
import { colors } from '@/shared/theme';

type ThreadFilter = 'all' | 'unread' | 'read';

const filters: { key: ThreadFilter; title: string }[] = [
  { key: 'all', title: 'Tất cả' },
  { key: 'unread', title: 'Chưa đọc' },
  { key: 'read', title: 'Đã đọc' },
];

function searchKey(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

export function ChatListScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const { threads, role, userId, loading, error, refresh } = useChatThreads();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ThreadFilter>('all');
  const signedIn = status === 'signedIn';
  const isOwner = role === 'owner';
  const visibleThreads = threads.filter((thread) => {
    if (filter === 'unread' && thread.unreadCount === 0) return false;
    if (filter === 'read' && thread.unreadCount > 0) return false;
    if (!search.trim()) return true;
    const name = viewerSide(thread, userId) === 'owner' ? thread.playerName : thread.venueName;
    return searchKey(`${name} ${thread.lastMessage?.text ?? ''}`).includes(searchKey(search.trim()));
  });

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
  ) : (search.trim() || filter !== 'all') && threads.length > 0 ? (
    <View className="items-center px-4 py-10">
      <OwnerText className="font-familjen-semibold text-title-sm">Không tìm thấy cuộc trò chuyện</OwnerText>
      <OwnerText tone="muted" className="mt-1 text-center text-body">
        Thử từ khóa khác hoặc chuyển bộ lọc.
      </OwnerText>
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
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <FlatList
        data={visibleThreads}
        keyExtractor={(thread) => thread.id}
        className="flex-1"
        contentContainerClassName="w-full max-w-[560px] self-center gap-2 px-4 pb-6"
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        refreshControl={
          signedIn ? (
            <RefreshControl refreshing={false} onRefresh={() => void refresh()} tintColor={colors.primary} />
          ) : undefined
        }
        ListHeaderComponent={
          <View className="gap-3 pb-2 pt-9">
            <OwnerText className="font-familjen-bold text-headline-lg">Tin nhắn</OwnerText>
            <View className="h-12 flex-row items-center gap-2 rounded-2xl border border-outline bg-surface px-3">
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                size={20}
                tintColor={colors.onSurfaceVariant}
              />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Tìm tên hoặc tin nhắn"
                placeholderTextColor={colors.onSurfaceVariant}
                accessibilityLabel="Tìm cuộc trò chuyện"
                returnKeyType="search"
                className="min-w-0 flex-1 font-familjen text-body text-on-surface"
              />
              {search ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Xóa nội dung tìm kiếm"
                  onPress={() => setSearch('')}
                  className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-container"
                >
                  <SymbolView
                    name={{ ios: 'xmark', android: 'close', web: 'close' }}
                    size={16}
                    tintColor={colors.onSurfaceVariant}
                  />
                </Pressable>
              ) : null}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {filters.map((item) => {
                const selected = filter === item.key;
                return (
                  <Pressable
                    key={item.key}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setFilter(item.key)}
                    className={`min-h-10 justify-center rounded-full border px-4 ${selected ? 'border-primary bg-primary-container' : 'border-outline bg-surface'}`}
                  >
                    <OwnerText
                      tone={selected ? 'primary' : 'muted'}
                      className={`text-label ${selected ? 'font-familjen-semibold' : ''}`}
                    >
                      {item.title}
                    </OwnerText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <ThreadRow
            thread={item}
            viewerIsOwner={viewerSide(item, userId) === 'owner'}
            unread={item.unreadCount}
            muted={item.muted}
            onPress={() =>
              router.push({ pathname: '/messages/[threadId]', params: { threadId: item.id } })
            }
          />
        )}
      />
      {isOwner ? <AppTabs /> : <GuestTabBar active="messages" />}
    </SafeAreaView>
  );
}

function ThreadRow({
  thread,
  viewerIsOwner,
  unread,
  muted,
  onPress,
}: {
  thread: ChatThread;
  viewerIsOwner: boolean;
  unread: number;
  muted: boolean;
  onPress: () => void;
}) {
  const last = thread.lastMessage!;
  const mine = last.sender === (viewerIsOwner ? 'owner' : 'player');
  const name = viewerIsOwner ? thread.playerName : thread.venueName;
  const sub = viewerIsOwner ? 'Người chơi' : 'Chủ sân';

  const updateSettings = async (settings: { muted: boolean; hidden: boolean }) => {
    try {
      await chatStore.updateSettings(thread.id, settings);
    } catch {
      Alert.alert('Không thể cập nhật cuộc trò chuyện', 'Vui lòng thử lại.');
    }
  };

  return (
    <ReanimatedSwipeable
      friction={2}
      overshootRight={false}
      rightThreshold={44}
      renderRightActions={() => (
        <View className="flex-row overflow-hidden rounded-3xl">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={muted ? 'Bật thông báo cuộc trò chuyện' : 'Tắt thông báo cuộc trò chuyện'}
            onPress={() => void updateSettings({ muted: !muted, hidden: false })}
            className="w-[72px] items-center justify-center gap-1 bg-surface-container-high"
          >
            <SymbolView
              name={muted
                ? { ios: 'bell.badge', android: 'notifications_active', web: 'notifications_active' }
                : { ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }}
              size={21}
              tintColor={colors.onSurface}
            />
            <OwnerText numberOfLines={1} className="text-center text-[10px]">
              {muted ? 'Bật báo' : 'Tắt báo'}
            </OwnerText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ẩn cuộc trò chuyện"
            onPress={() => void updateSettings({ muted, hidden: true })}
            className="w-[72px] items-center justify-center gap-1 bg-error-container"
          >
            <SymbolView
              name={{ ios: 'archivebox', android: 'archive', web: 'archive' }}
              size={21}
              tintColor={colors.error}
            />
            <OwnerText className="text-center text-[10px] text-on-error-container">Ẩn</OwnerText>
          </Pressable>
        </View>
      )}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}${unread ? `, ${unread} tin chưa đọc` : ''}${muted ? ', đã tắt thông báo' : ''}`}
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
            {muted ? (
              <SymbolView
                name={{ ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }}
                size={16}
                tintColor={colors.onSurfaceVariant}
              />
            ) : null}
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
    </ReanimatedSwipeable>
  );
}
