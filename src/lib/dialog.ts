/**
 * Uygulama temasıyla uyumlu diyaloglar. Android'in varsayılan uyarı penceresi yerine
 * kök düzendeki <DialogHost /> tarafından gösterilir; sırayla, birer birer açılır.
 */

export type DialogTone = 'info' | 'success' | 'warning' | 'error';

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface DialogRequest {
  id: number;
  title: string;
  message?: string;
  tone: DialogTone;
  buttons: DialogButton[];
}

type Listener = (queue: DialogRequest[]) => void;

let queue: DialogRequest[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l(queue));
}

export function subscribeDialogs(l: Listener): () => void {
  listeners.add(l);
  l(queue);
  return () => {
    listeners.delete(l);
  };
}

/** Açık diyaloğu kapatır ve seçilen düğmenin işlevini çalıştırır. */
export function closeDialog(id: number, button?: DialogButton): void {
  queue = queue.filter((d) => d.id !== id);
  emit();
  button?.onPress?.();
}

function push(d: Omit<DialogRequest, 'id'>) {
  queue = [...queue, { ...d, id: nextId++ }];
  emit();
}

const ERROR_WORDS = /başarısız|gönderilemedi|kurulamadı|açılamadı|alınamadı|sıfırlanamadı|verilmedi|uyarı/i;

/** Bilgi mesajı. Ton verilmezse başlığa göre tahmin edilir. */
export function showAlert(title: string, message?: string, tone?: DialogTone): void {
  push({
    title,
    message,
    tone: tone ?? (ERROR_WORDS.test(title) ? 'warning' : 'info'),
    buttons: [{ text: 'Tamam' }],
  });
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

/** Onay diyaloğu. */
export function confirmAction({
  title,
  message,
  confirmText,
  cancelText = 'Vazgeç',
  destructive,
  onConfirm,
}: ConfirmOptions): void {
  push({
    title,
    message,
    tone: destructive ? 'error' : 'info',
    buttons: [
      { text: cancelText, style: 'cancel' },
      { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
    ],
  });
}
