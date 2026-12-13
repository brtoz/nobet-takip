import { Alert, Platform } from 'react-native';

/** Bilgi mesajı. Web'de Alert.alert desteklenmediği için tarayıcı penceresine düşer. */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

/** Onay diyaloğu (Android/iOS yerel diyalog, web'de confirm). */
export function confirmAction({
  title,
  message,
  confirmText,
  cancelText = 'Vazgeç',
  destructive,
  onConfirm,
}: ConfirmOptions): void {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
