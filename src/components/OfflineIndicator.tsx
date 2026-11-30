import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] border border-[#E0A82E]/50 dark:border-[#061229]/20 px-3.5 py-2 text-xs font-medium text-white dark:text-[#061229] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — viewing cached advisory services</span>
    </div>
  );
}
