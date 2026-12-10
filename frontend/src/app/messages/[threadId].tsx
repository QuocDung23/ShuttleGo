import { Redirect, useLocalSearchParams } from 'expo-router';

import { ChatThreadScreen } from '@/components/chat/ChatThreadScreen';
import { useAuth } from '@/features/auth/AuthContext';

export default function ChatThreadPage() {
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  const { user } = useAuth();

  if (!user) return <Redirect href="/login" />;
  return <ChatThreadScreen threadId={String(threadId ?? '')} />;
}
