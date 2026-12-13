import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Belirtilen aralıkla güncellenen "şimdi".
 * Pil tasarrufu: ekran odakta değilse veya uygulama arka plandaysa durur,
 * tekrar öne gelince hemen güncellenir. Saniye sınırına hizalanır.
 */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!focused || !active) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    // Ekrana dönüldüğünde bekletmeden güncelle
    const immediate = setTimeout(() => setNow(new Date()), 0);
    const align = setTimeout(
      () => {
        setNow(new Date());
        interval = setInterval(() => setNow(new Date()), intervalMs);
      },
      intervalMs - (Date.now() % intervalMs),
    );
    return () => {
      clearTimeout(immediate);
      clearTimeout(align);
      if (interval) clearInterval(interval);
    };
  }, [focused, active, intervalMs]);

  return now;
}
