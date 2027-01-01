import { useCallback, useEffect, useState } from "react";
import type { ChatLanguage } from "../types/gallery";
import {
  downloadTinyAsrPack,
  getTinyAsrCachedMap,
  removeTinyAsrPack,
} from "../services/tinyAsrRuntime";

export function useTinyAsr() {
  const [cachedMap, setCachedMap] = useState<Record<ChatLanguage, boolean>>({
    en: false,
    ta: false,
  });
  const [downloadingLang, setDownloadingLang] = useState<ChatLanguage | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadText, setDownloadText] = useState("");
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const refreshCache = useCallback(async () => {
    const map = await getTinyAsrCachedMap();
    setCachedMap(map);
    return map;
  }, []);

  useEffect(() => {
    void refreshCache();
  }, [refreshCache]);

  const downloadPack = useCallback(
    async (lang: ChatLanguage) => {
      setDownloadingLang(lang);
      setDownloadProgress(0);
      setDownloadText("");
      setDownloadError(null);
      try {
        await downloadTinyAsrPack(lang, (progress, text) => {
          setDownloadProgress(progress);
          setDownloadText(text);
        });
        await refreshCache();
        return true;
      } catch (err) {
        setDownloadError(
          err instanceof Error ? err.message : "Failed to download TinyASR pack.",
        );
        return false;
      } finally {
        setDownloadingLang(null);
      }
    },
    [refreshCache],
  );

  const removePack = useCallback(
    async (lang: ChatLanguage) => {
      await removeTinyAsrPack(lang);
      await refreshCache();
    },
    [refreshCache],
  );

  return {
    cachedMap,
    downloadingLang,
    downloadProgress,
    downloadText,
    downloadError,
    setDownloadError,
    downloadPack,
    removePack,
    refreshCache,
  };
}
