import { useCallback, useEffect, useState } from "react";
import {
  downloadPiperTamilVoice,
  getPiperCacheStatus,
  removePiperTamilVoice,
} from "../services/piperTtsRuntime";
import type { PiperTamilVoiceId } from "../utils/piperTts";

export function usePiperTts() {
  const [cachedVoices, setCachedVoices] = useState<Record<PiperTamilVoiceId, boolean>>({
    valluvar: false,
    hemalatha: false,
  });
  const [runtimeReady, setRuntimeReady] = useState(false);
  const [downloadingVoiceId, setDownloadingVoiceId] = useState<PiperTamilVoiceId | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadText, setDownloadText] = useState("");
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const refreshCache = useCallback(async () => {
    const status = await getPiperCacheStatus();
    setCachedVoices(status.voices);
    setRuntimeReady(status.runtimeReady);
    return status;
  }, []);

  useEffect(() => {
    void refreshCache();
  }, [refreshCache]);

  const downloadVoice = useCallback(
    async (voiceId: PiperTamilVoiceId) => {
      setDownloadingVoiceId(voiceId);
      setDownloadProgress(0);
      setDownloadText("");
      setDownloadError(null);
      try {
        await downloadPiperTamilVoice(voiceId, (progress, text) => {
          setDownloadProgress(progress);
          setDownloadText(text);
        });
        await refreshCache();
        return true;
      } catch (err) {
        setDownloadError(
          err instanceof Error ? err.message : "Failed to download offline Tamil voice.",
        );
        return false;
      } finally {
        setDownloadingVoiceId(null);
      }
    },
    [refreshCache],
  );

  const removeVoice = useCallback(
    async (voiceId: PiperTamilVoiceId) => {
      await removePiperTamilVoice(voiceId);
      await refreshCache();
    },
    [refreshCache],
  );

  return {
    cachedVoices,
    runtimeReady,
    downloadingVoiceId,
    downloadProgress,
    downloadText,
    downloadError,
    setDownloadError,
    downloadVoice,
    removeVoice,
    refreshCache,
  };
}
