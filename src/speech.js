import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Speech from "expo-speech";

// "unknown": chưa biết, vẫn cho thử; "no": chắc chắn không có giọng tiếng Nhật.
export const canSpeak = (voice) => voice !== "no";

export function useJapaneseVoice() {
  const [voice, setVoice] = useState("unknown");
  useEffect(() => {
    let current = true;
    // Trên web, danh sách giọng có thể không bao giờ trả về nếu máy không có giọng nào.
    const timer =
      Platform.OS === "web"
        ? setTimeout(() => current && setVoice("no"), 3000)
        : undefined;
    Speech.getAvailableVoicesAsync().then(
      (voices) => {
        clearTimeout(timer);
        if (!current) return;
        if (
          voices.some(({ language }) =>
            /^(ja|jpn)\b/i.test(language?.replace("_", "-")),
          )
        )
          setVoice("yes");
        else if (voices.length || Platform.OS === "web") setVoice("no");
      },
      () => {
        clearTimeout(timer);
        if (current && Platform.OS === "web") setVoice("no");
      },
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, []);
  return voice;
}

export function speak(text) {
  // Lỗi phát âm không được làm gián đoạn việc học.
  Promise.resolve(Speech.stop()).catch(() => {});
  try {
    Speech.speak(text, { language: "ja-JP", rate: 0.8 });
  } catch {}
}
