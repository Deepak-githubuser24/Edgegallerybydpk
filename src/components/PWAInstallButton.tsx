import { Download, Smartphone, X } from "lucide-react";
import { useState } from "react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install app"
        className={
          compact
            ? "inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E8F0FE] px-3 text-xs font-medium text-[#1A73E8] whitespace-nowrap transition-colors hover:bg-[#D2E3FC] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF] dark:hover:bg-[#1A73E8]/30"
            : "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1557B0]"
        }
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className={compact ? "hidden sm:inline" : ""}>
          {isInstallable ? "Install App" : "Add to Phone"}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install AI Edge Gallery on your device"
        >
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close install dialog"
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E4E7EC] bg-white p-6 shadow-2xl dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    Install AI Edge Gallery
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#8B949E]">
                    Runs full-screen like a native app
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#374151] dark:text-[#C9D1D9]">
              {isIOS ? (
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>
                    Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong>Add</strong> to launch Edge Gallery in standalone mode.
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>
                    Open this app URL in <strong>Chrome</strong> or <strong>Edge</strong> on your
                    Android phone.
                  </li>
                  <li>
                    Tap the browser menu (<strong>⋮</strong>) and choose{" "}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </li>
                  <li>
                    It launches full-screen from your app drawer with offline shell caching.
                  </li>
                </ol>
              )}

              <p className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#4B5563] dark:border-[#242B37] dark:bg-[#0D1117] dark:text-[#9AA5B4]">
                A compiled Android <code className="font-mono">.apk</code> file cannot be generated
                inside this web workspace. Installing the app as a Progressive Web App gives you the
                same standalone launcher icon and full-screen mobile experience directly on Android
                or iOS.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#1A73E8] py-2.5 text-sm font-medium text-white hover:bg-[#1557B0]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
