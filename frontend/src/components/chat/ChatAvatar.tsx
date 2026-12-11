import { View } from 'react-native';

import { OwnerText } from '@/components/ui/owner-ui';
import { chatInitials } from '@/features/chat/useChat';

/** Circle with the initials of a person or venue. `inverted` = white circle for tinted headers. */
export function ChatAvatar({ name, size = 40, inverted = false }: { name: string; size?: number; inverted?: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`items-center justify-center rounded-full ${inverted ? 'bg-surface' : 'bg-primary-container'}`}
      style={{ width: size, height: size }}
    >
      <OwnerText
        tone={inverted ? 'primary' : 'onPrimaryContainer'}
        className="font-familjen-semibold text-label"
      >
        {chatInitials(name)}
      </OwnerText>
    </View>
  );
}
