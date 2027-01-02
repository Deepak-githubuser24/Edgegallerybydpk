import {
  AlarmClock,
  BellOff,
  Bluetooth,
  Calendar,
  Flashlight,
  Loader2,
  MessageSquare,
  Moon,
  Plane,
  RotateCcw,
  Send,
  StickyNote,
  Sun,
  Wifi,
} from "lucide-react";
import { useState } from "react";
import { INITIAL_MOBILE_STATE, MOBILE_QUICK_COMMANDS } from "../data/catalog";
import type {
  InferenceMetrics,
  MobileActionDispatch,
  MobileDeviceState,
} from "../types/gallery";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";
import { applyMobileActions, formatDurationMs } from "../utils/galleryLogic";

interface MobileActionsViewProps {
  showMetrics: boolean;
}

interface ActionHistoryItem {
  id: string;
  command: string;
  message: string;
  actions: MobileActionDispatch[];
  metrics?: InferenceMetrics;
  error?: string;
}

export function MobileActionsView({ showMetrics }: MobileActionsViewProps) {
  const [device, setDevice] = useState<MobileDeviceState>(INITIAL_MOBILE_STATE);
  const [command, setCommand] = useState("");
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState<ActionHistoryItem[]>([]);

  const runCommand = async (override?: string) => {
    const cmd = (override ?? command).trim();
    if (!cmd || loading) return;
    setLoading(true);
    setCommand("");

    const id = `act-${Date.now()}`;
    if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setLog((prev) => [
        {
          id,
          command: cmd,
          message: "",
          actions: [],
          error:
            "Natural language Mobile Actions require the online server and aren't available offline inside the APK. You can still toggle the preview switches directly.",
        },
        ...prev,
      ]);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/mobile-actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          command: cmd,
          currentState: {
            wifi: device.wifi,
            bluetooth: device.bluetooth,
            airplaneMode: device.airplaneMode,
            flashlight: device.flashlight,
            darkTheme: device.darkTheme,
            doNotDisturb: device.doNotDisturb,
            brightness: device.brightness,
          },
        }),
      });
      const data = await safeParseJsonResponse<{
        actions?: MobileActionDispatch[];
        message?: string;
        metrics?: InferenceMetrics;
        error?: string;
      }>(res, "Online Mobile Actions server is unavailable right now.");
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      const actions = data.actions ?? [];
      setDevice((prev) => applyMobileActions(prev, actions));
      setLog((prev) => [
        {
          id,
          command: cmd,
          message: data.message ?? "",
          actions,
          metrics: data.metrics,
        },
        ...prev,
      ]);
    } catch (err) {
      setLog((prev) => [
        {
          id,
          command: cmd,
          message: "",
          actions: [],
          error: err instanceof Error ? err.message : "Action dispatch failed.",
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickToggles: Array<{
    key: "wifi" | "bluetooth" | "airplaneMode" | "flashlight" | "doNotDisturb" | "darkTheme";
    label: string;
    icon: typeof Wifi;
  }> = [
    { key: "wifi", label: "Wi-Fi", icon: Wifi },
    { key: "bluetooth", label: "Bluetooth", icon: Bluetooth },
    { key: "airplaneMode", label: "Airplane", icon: Plane },
    { key: "flashlight", label: "Flashlight", icon: Flashlight },
    { key: "doNotDisturb", label: "DND", icon: BellOff },
    { key: "darkTheme", label: "Dark UI", icon: Moon },
  ];

  const isPhoneDark = device.darkTheme;

  return (
    <div className="mx-auto max-w-[1220px] space-y-6 px-5 py-7 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Mobile Actions
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
            Natural language function calling that dispatches structured tool invocations to a live
            device state preview.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDevice(INITIAL_MOBILE_STATE);
            setLog([]);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset device</span>
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Command Input & Function Call Log */}
        <div className="space-y-4 lg:col-span-7">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCommand();
            }}
            className="space-y-3 rounded-xl border border-[#E4E7EC] bg-white p-5 dark:border-[#242B37] dark:bg-[#141922]"
          >
            <label
              htmlFor="mobile-cmd"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]"
            >
              Give a device command
            </label>
            <div className="flex gap-2">
              <input
                id="mobile-cmd"
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="e.g. Set an alarm for 07:30 labeled Standup and turn on Wi-Fi"
                className="flex-1 rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#1A73E8] focus:bg-white focus:outline-none dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
              />
              <button
                type="submit"
                disabled={loading || !command.trim()}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1557B0] disabled:opacity-45"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Run</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {MOBILE_QUICK_COMMANDS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void runCommand(preset)}
                  className="rounded-md bg-[#F2F4F7] px-2.5 py-1.5 text-left text-xs text-[#344054] transition-colors hover:bg-[#E4E7EC] dark:bg-[#1C2330] dark:text-[#C9D1D9] dark:hover:bg-[#252E3F]"
                >
                  {preset}
                </button>
              ))}
            </div>
          </form>

          <div className="space-y-3">
            {log.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D0D5DD] px-5 py-10 text-center text-sm text-[#6B7280] dark:border-[#2C3442] dark:text-[#8B949E]">
                Structured JSON tool dispatches will appear here after you send a command.
              </div>
            ) : (
              log.map((item) => (
                <div
                  key={item.id}
                  className="space-y-2.5 rounded-xl border border-[#E4E7EC] bg-white p-4 dark:border-[#242B37] dark:bg-[#141922]"
                >
                  <div className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                    "{item.command}"
                  </div>
                  {item.error ? (
                    <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                      {item.error}
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-[#4B5563] dark:text-[#9AA5B4]">{item.message}</p>
                      {item.actions.length > 0 && (
                        <div className="space-y-1.5 rounded-lg bg-[#F8FAFC] p-3 font-mono text-xs text-[#1E293B] dark:bg-[#0D1117] dark:text-[#DDE4EE]">
                          {item.actions.map((act) => (
                            <div key={act.id} className="break-all">
                              <span className="font-semibold text-[#1A73E8] dark:text-[#7BB4FF]">
                                {act.name}
                              </span>
                              ({JSON.stringify(act.arguments)})
                            </div>
                          ))}
                        </div>
                      )}
                      {showMetrics && item.metrics && (
                        <div className="text-xs text-[#6B7280] tabular-nums dark:text-[#8B949E]">
                          Latency {formatDurationMs(item.metrics.totalMs)} ·{" "}
                          {item.metrics.actionCount ?? 0} actions · {item.metrics.model}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Simulated Phone State Preview */}
        <div className="flex justify-center lg:col-span-5">
          <div
            data-testid="mobile-device-preview"
            className={`w-full max-w-[360px] rounded-[28px] border-[6px] border-[#1F2937] p-4 shadow-lg transition-colors dark:border-[#2F394A] ${
              isPhoneDark
                ? "bg-[#0F141C] text-[#F1F5F9]"
                : "bg-[#F8FAFC] text-[#111827]"
            }`}
          >
            <div className="mb-4 flex items-center justify-between px-1 text-[11px] font-medium tabular-nums opacity-75">
              <span>09:41</span>
              <span>
                {device.airplaneMode ? "Airplane" : device.wifi ? "Wi-Fi" : "Offline"} ·{" "}
                {device.brightness}%
              </span>
            </div>

            {/* Quick settings grid */}
            <div className="grid grid-cols-3 gap-2">
              {quickToggles.map(({ key, label, icon: Icon }) => {
                const active = device[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setDevice((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }))
                    }
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-[#1A73E8] text-white"
                        : isPhoneDark
                          ? "bg-[#1B222E] text-[#9AA5B4]"
                          : "bg-white text-[#4B5563] shadow-xs"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Brightness */}
            <div
              className={`mt-3 flex items-center gap-2.5 rounded-xl px-3 py-2.5 ${
                isPhoneDark ? "bg-[#1B222E]" : "bg-white shadow-xs"
              }`}
            >
              <Sun className="h-4 w-4 shrink-0 text-[#E37400]" />
              <input
                type="range"
                min={10}
                max={100}
                value={device.brightness}
                onChange={(e) =>
                  setDevice((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                }
                aria-label="Simulated screen brightness"
                className="flex-1 accent-[#1A73E8]"
              />
              <span className="w-8 text-right font-mono text-[11px] tabular-nums">
                {device.brightness}%
              </span>
            </div>

            {/* Alarms */}
            <div
              className={`mt-3 rounded-xl p-3 ${
                isPhoneDark ? "bg-[#1B222E]" : "bg-white shadow-xs"
              }`}
            >
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
                <AlarmClock className="h-3.5 w-3.5" />
                <span>Alarms ({device.alarms.length})</span>
              </div>
              <div className="space-y-1.5">
                {device.alarms.slice(0, 3).map((al) => (
                  <div key={al.id} className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold tabular-nums">{al.time}</span>
                    <span className="truncate pl-2 opacity-75">{al.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Calendar */}
            <div
              className={`mt-2.5 rounded-xl p-3 ${
                isPhoneDark ? "bg-[#1B222E]" : "bg-white shadow-xs"
              }`}
            >
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
                <Calendar className="h-3.5 w-3.5" />
                <span>Calendar ({device.events.length})</span>
              </div>
              <div className="space-y-1.5">
                {device.events.slice(0, 3).map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium">{ev.title}</span>
                    <span className="shrink-0 font-mono text-[11px] opacity-70 tabular-nums">
                      {ev.date} {ev.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div
              className={`mt-2.5 rounded-xl p-3 ${
                isPhoneDark ? "bg-[#1B222E]" : "bg-white shadow-xs"
              }`}
            >
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
                <StickyNote className="h-3.5 w-3.5" />
                <span>Notes ({device.notes.length})</span>
              </div>
              <div className="space-y-1.5">
                {device.notes.slice(0, 2).map((nt) => (
                  <div key={nt.id} className="text-xs">
                    <div className="font-medium">{nt.title}</div>
                    <div className="truncate opacity-70">{nt.body}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Messages */}
            {device.messages.length > 0 && (
              <div
                className={`mt-2.5 rounded-xl p-3 ${
                  isPhoneDark ? "bg-[#1B222E]" : "bg-white shadow-xs"
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Sent messages ({device.messages.length})</span>
                </div>
                <div className="space-y-1">
                  {device.messages.slice(0, 2).map((ms) => (
                    <div key={ms.id} className="text-xs">
                      <span className="font-medium">{ms.recipient}: </span>
                      <span className="opacity-75">{ms.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
