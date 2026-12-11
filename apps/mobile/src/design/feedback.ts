import * as Haptics from 'expo-haptics';

// Devices without a vibration motor reject these calls, which is safe to ignore.
const quietly = (effect: Promise<void>) => void effect.catch(() => {});

/** Touch feedback. There is deliberately none for a wrong answer. */
export const haptic = {
  select: () => quietly(Haptics.selectionAsync()),
  success: () => quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
