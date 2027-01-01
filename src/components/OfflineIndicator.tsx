import { WifiOff } from "lucide-react";
import { useOfflineModels } from "../hooks/useOfflineModels";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { cachedCount } = useOfflineModels();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="flex shrink-0 items-center justify-center gap-2 bg-[#B06000] px-4 py-1.5 text-xs font-medium text-white"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">
        {cachedCount > 0
          ? `Offline — ${cachedCount} local model${cachedCount === 1 ? "" : "s"} ready`
          : "Offline — download a model in Model Manager for local AI"}
      </span>
    </div>
  );
}
