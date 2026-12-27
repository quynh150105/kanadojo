import { restoreSession } from "./study.js";

export const PROGRESS_KEY = "@learn-japanese/progress:v1";
export const KATAKANA_PROGRESS_KEY = "@learn-japanese/progress:katakana:v1";

// Hiragana giữ khóa cũ để không mất tiến độ đã lưu.
const progressKeys = {
  hiragana: PROGRESS_KEY,
  katakana: KATAKANA_PROGRESS_KEY,
};

export function createProgressStorage(storage, script = "hiragana") {
  const key = progressKeys[script];
  let pending = Promise.resolve();
  return {
    async load() {
      const raw = await storage.getItem(key);
      return raw === null ? null : restoreSession(raw, script);
    },
    async save(session) {
      const snapshot = JSON.stringify(session);
      const write = pending.catch(() => {}).then(() => storage.setItem(key, snapshot));
      pending = write;
      return write;
    },
  };
}
