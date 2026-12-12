import { isRunningInExpoGo } from 'expo';
import { useEffect, useRef, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { io, type Socket } from 'socket.io-client';

import { getAuthToken } from '@/data/api/client';
import { useAuth } from '@/features/auth/AuthContext';
import type { ChatMessageCreatedEvent, ChatThreadReadEvent } from '@/models/chat';

type EventData = {
  'notification.created': {
    id: number;
    type: string;
    title: string;
    body: string;
    bookingId: number | null;
    isRead: boolean;
    createdAt: string;
  };
  'venue.application_submitted': { venueId: number; status: 'pending' };
  'venue.review_changed': { venueId: number; status: 'approved' | 'rejected' | 'suspended' };
  'owner.venue_approved': { venueId: number; status: 'approved' };
  'owner.venue_reviewed': { venueId: number; status: 'rejected' | 'suspended' };
  'slot.hold_changed': {
    venueId: number;
    courtId: number;
    bookingDate: string;
    startTime: string;
    endTime: string;
    action: 'held' | 'moved' | 'released' | 'expired';
    expiresAt?: string;
  };
  'booking.checkout_created': {
    bookingId: number;
    venueId: number;
    courtId: number;
    bookingDate: string;
    startTime: string;
    endTime: string;
  };
  'booking.payment_reported': {
    bookingId: number;
    venueId: number;
    bookingDate: string;
    status: 'pending';
    paymentStatus: 'pending_verification';
  };
  'booking.status_changed': {
    bookingId: number;
    venueId: number;
    courtId: number;
    bookingDate: string;
    startTime: string;
    endTime: string;
    status: 'confirmed' | 'cancelled';
  };
  'schedule.changed': {
    venueId: number;
    courtId: number;
    bookingDate: string;
    startTime: string;
    endTime: string;
    reason: 'checkout_created' | 'booking_cancelled' | 'hold_expired';
  };
  'chat.message_created': ChatMessageCreatedEvent;
  'chat.thread_read': ChatThreadReadEvent;
};

export type RealtimeEventName = keyof EventData;
export type RealtimeEnvelope<K extends RealtimeEventName = RealtimeEventName> = {
  eventId: string;
  event: K;
  schemaVersion: 1;
  occurredAt: string;
  data: EventData[K];
};

type ServerEvents = {
  [K in RealtimeEventName]: (envelope: RealtimeEnvelope<K>) => void;
};
type Subscription = { venueId: number; date: string };
type SubscriptionAck = (result: { ok: boolean; message?: string }) => void;
type ClientEvents = {
  'schedule.subscribe': (input: Subscription, ack?: SubscriptionAck) => void;
  'schedule.unsubscribe': (input: Subscription, ack?: SubscriptionAck) => void;
};

let socket: Socket<ServerEvents, ClientEvents> | null = null;
let socketToken: string | null = null;

function realtimeUrl() {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!apiUrl) throw new Error('Chưa cấu hình EXPO_PUBLIC_API_URL.');
  return `${apiUrl.replace(/\/+$/, '').replace(/\/api$/, '')}/realtime`;
}

function getSocket() {
  socket ??= io(realtimeUrl(), { autoConnect: false });
  return socket;
}

function connect(token: string) {
  const current = getSocket();
  if (socketToken !== token) {
    socketToken = token;
    current.auth = { token };
    if (current.connected) current.disconnect();
  }
  if (!current.connected) current.connect();
}

function disconnect() {
  socketToken = null;
  if (socket) {
    socket.auth = {};
    socket.disconnect();
  }
}

export function RealtimeProvider({ children }: PropsWithChildren) {
  const { refreshMe, status, user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    const token = getAuthToken();
    if (status !== 'signedIn' || !userId || !token) {
      disconnect();
      return;
    }
    connect(token);
    const current = getSocket();
    const handleAuthError = (error: Error) => {
      if (error.message === 'unauthorized') void refreshMe().catch(() => undefined);
    };
    current.on('connect_error', handleAuthError);
    const appState = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !current.connected) current.connect();
    });
    return () => {
      appState.remove();
      current.off('connect_error', handleAuthError);
      disconnect();
    };
  }, [refreshMe, status, userId]);

  useEffect(() => {
    if (status !== 'signedIn' || !userId || Platform.OS !== 'ios' ||
        !isRunningInExpoGo()) return;

    const current = getSocket();
    let disposed = false;
    const notificationsReady = import('expo-notifications').then(async (notifications) => {
      if (disposed) return null;

      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });

      const permission = await notifications.getPermissionsAsync();
      if (!disposed && !permission.granted && permission.canAskAgain) {
        await notifications.requestPermissionsAsync();
      }
      return notifications;
    }).catch((error: unknown) => {
      console.warn('Could not enable notification banners', error);
      return null;
    });

    const scheduleBanner = (title: string, body: string) => {
      if (AppState.currentState !== 'active') return;
      void notificationsReady.then(async (notifications) => {
        if (!notifications || disposed) return;
        const permission = await notifications.getPermissionsAsync();
        if (!permission.granted || disposed || AppState.currentState !== 'active') return;
        await notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: null,
        });
      }).catch((error: unknown) => console.warn('Could not show notification banner', error));
    };
    const showBanner = ({ data }: RealtimeEnvelope<'notification.created'>) => {
      scheduleBanner(data.title, data.body);
    };
    const showChatBanner = ({ data }: RealtimeEnvelope<'chat.message_created'>) => {
      if (!user || data.message.sender === user.role) return;
      const title = data.message.sender === 'owner' ? 'Chủ sân gửi tin nhắn' : 'Người chơi gửi tin nhắn';
      scheduleBanner(title, data.message.text);
    };
    current.on('notification.created', showBanner);
    current.on('chat.message_created', showChatBanner);

    return () => {
      disposed = true;
      current.off('notification.created', showBanner);
      current.off('chat.message_created', showChatBanner);
    };
  }, [status, user, userId]);

  return children;
}

export function useRealtimeRefresh(
  events: readonly RealtimeEventName[],
  refresh: () => void,
  enabled = true,
  foreground = true,
) {
  const refreshRef = useRef(refresh);
  const eventKey = events.join('|');

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;
    const current = getSocket();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => refreshRef.current(), 150);
    };
    const selectedEvents = eventKey.split('|').filter(Boolean) as RealtimeEventName[];
    for (const event of selectedEvents) current.on(event, scheduleRefresh);
    current.on('connect', scheduleRefresh);
    const appStateSubscription = foreground
      ? AppState.addEventListener('change', (nextState) => {
          if (nextState !== 'active') return;
          if (!current.connected && socketToken) current.connect();
          scheduleRefresh();
        })
      : null;
    return () => {
      clearTimeout(timer);
      for (const event of selectedEvents) current.off(event, scheduleRefresh);
      current.off('connect', scheduleRefresh);
      appStateSubscription?.remove();
    };
  }, [enabled, eventKey, foreground]);
}

/** Calls `handler` with every `event` envelope while `enabled`. */
export function useRealtimeEvent<K extends RealtimeEventName>(
  event: K,
  handler: (envelope: RealtimeEnvelope<K>) => void,
  enabled = true,
) {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;
    // The socket's typed map does not narrow on a generic K; the payload type is still checked above.
    const current = getSocket() as unknown as Socket;
    const name: string = event;
    const listener = (envelope: RealtimeEnvelope<K>) => handlerRef.current(envelope);
    current.on(name, listener);
    return () => {
      current.off(name, listener);
    };
  }, [enabled, event]);
}

const scheduleEvents: RealtimeEventName[] = [
  'slot.hold_changed',
  'booking.checkout_created',
  'booking.status_changed',
  'schedule.changed',
];

export function useScheduleSubscription(
  venueId: number | undefined,
  date: string,
  refresh: () => void,
  enabled = true,
) {
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled || !venueId || !date) return;
    const current = getSocket();
    const subscription = { venueId, date };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = (envelope?: RealtimeEnvelope) => {
      if (
        envelope &&
        ('venueId' in envelope.data && envelope.data.venueId !== venueId ||
          'bookingDate' in envelope.data && envelope.data.bookingDate !== date)
      ) return;
      clearTimeout(timer);
      timer = setTimeout(() => refreshRef.current(), 150);
    };
    const subscribe = () => {
      current.emit('schedule.subscribe', subscription);
      scheduleRefresh();
    };
    for (const event of scheduleEvents) current.on(event, scheduleRefresh);
    current.on('connect', subscribe);
    if (current.connected) subscribe();
    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') return;
      if (current.connected) subscribe();
      else if (socketToken) current.connect();
      scheduleRefresh();
    });
    return () => {
      clearTimeout(timer);
      if (current.connected) current.emit('schedule.unsubscribe', subscription);
      for (const event of scheduleEvents) current.off(event, scheduleRefresh);
      current.off('connect', subscribe);
      appStateSubscription.remove();
    };
  }, [date, enabled, venueId]);
}
