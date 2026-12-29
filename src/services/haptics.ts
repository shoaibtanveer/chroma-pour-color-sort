import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export async function triggerSelectHaptic(enabled: boolean): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore unsupported hardware
  }
}

export async function triggerPourHaptic(enabled: boolean): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore unsupported hardware
  }
}

export async function triggerCompleteTubeHaptic(enabled: boolean): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Ignore unsupported hardware
  }
}

export async function triggerErrorHaptic(enabled: boolean): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Ignore unsupported hardware
  }
}

export async function triggerWinHaptic(enabled: boolean): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore unsupported hardware
  }
}
