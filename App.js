import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createSession,
  getCounts,
  getRoman,
  markMissed,
  modes,
  moveSession,
  rateSession,
  scripts,
} from "./src/study";
import { createProgressStorage } from "./src/progressStorage";
import { canSpeak, speak, useJapaneseVoice } from "./src/speech";
import Button from "./src/Button";
import QuizView from "./src/QuizView";
import styles, { colors } from "./src/styles";

const progressStorages = {
  hiragana: createProgressStorage(AsyncStorage, "hiragana"),
  katakana: createProgressStorage(AsyncStorage, "katakana"),
};

function Flashcard({
  scriptLabel,
  kana,
  roman,
  note,
  rating,
  flipped,
  onFlip,
  onPrevious,
  onNext,
  narrow,
  fontScale,
}) {
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.timing(rotation, {
      toValue: flipped ? 1 : 0,
      duration: 480,
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start();
    return () => animation.stop();
  }, [flipped, rotation]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          gesture.numberActiveTouches === 1 &&
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_, gesture) => {
          if (
            Math.abs(gesture.dx) >= 50 &&
            Math.abs(gesture.dx) > Math.abs(gesture.dy)
          ) {
            if (gesture.dx < 0) onPrevious();
            else onNext();
          }
        },
        onPanResponderTerminationRequest: () => true,
      }),
    [onPrevious, onNext],
  );

  const status =
    rating === undefined ? "Chưa đánh dấu" : rating ? "Đã nhớ" : "Chưa nhớ";
  return (
    <View
      {...panResponder.panHandlers}
      style={
        Platform.OS === "web"
          ? { touchAction: "pan-y pinch-zoom", userSelect: "none" }
          : undefined
      }
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          flipped
            ? `${kana}, cách đọc ${roman}. Chạm để lật thẻ.`
            : `${kana}, ${status}. Chạm để xem cách đọc.`
        }
        accessibilityState={{ expanded: flipped }}
        onPress={onFlip}
        style={[styles.card, { height: (narrow ? 240 : 335) * fontScale }]}
      >
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden={flipped}
          importantForAccessibility={flipped ? "no-hide-descendants" : "auto"}
          style={[
            styles.cardFace,
            {
              opacity: rotation.interpolate({
                inputRange: [0, 0.49, 0.5, 1],
                outputRange: [1, 1, 0, 0],
              }),
              transform: [
                { perspective: 1200 },
                {
                  rotateY: rotation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "180deg"],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.cardCaption}>
            {scriptLabel.toUpperCase()} · {status}
          </Text>
          <Text
            lang="ja"
            style={[styles.kana, narrow && { fontSize: 104, lineHeight: 140 }]}
          >
            {kana}
          </Text>
          <Text style={styles.cardCaption}>
            Chạm để xem · Vuốt trái: lùi · phải: tiến
          </Text>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden={!flipped}
          importantForAccessibility={flipped ? "auto" : "no-hide-descendants"}
          style={[
            styles.cardFace,
            styles.cardBack,
            {
              opacity: rotation.interpolate({
                inputRange: [0, 0.49, 0.5, 1],
                outputRange: [0, 0, 1, 1],
              }),
              transform: [
                { perspective: 1200 },
                {
                  rotateY: rotation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["180deg", "360deg"],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.cardCaption}>ROMAJI</Text>
          <Text lang="ja" style={styles.backKana}>
            {kana}
          </Text>
          <Text style={styles.roman}>{roman}</Text>
          {note ? <Text style={styles.cardNote}>{note}</Text> : null}
        </Animated.View>
      </Pressable>
    </View>
  );
}

function StudyApp({ script, active, voice }) {
  const { label: scriptLabel, notes } = scripts[script];
  const [view, setView] = useState("cards");
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetError, setResetError] = useState(false);
  const progressStorage = progressStorages[script];
  const { width, fontScale } = useWindowDimensions();
  const narrow = width <= 480;
  const [session, setSession] = useState(null);
  const currentSession = useRef(null);
  const [flipped, setFlipped] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveVersion = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const persist = useCallback(
    (next) => {
      const version = ++saveVersion.current;
      setSaving(true);
      progressStorage.save(next).then(
        () => {
          if (mounted.current && version === saveVersion.current) {
            setSaving(false);
            setSaveError(false);
          }
        },
        () => {
          if (mounted.current && version === saveVersion.current) {
            setSaving(false);
            setSaveError(true);
          }
        },
      );
    },
    [progressStorage],
  );

  useEffect(() => {
    let current = true;
    setLoadError(false);
    progressStorage
      .load()
      .then((saved) => {
        if (!current) return;
        const next = saved ?? createSession("all", {}, script);
        currentSession.current = next;
        setSession(next);
        if (!saved) persist(next);
      })
      .catch(() => {
        if (current) setLoadError(true);
      });
    return () => {
      current = false;
    };
  }, [loadAttempt, persist, progressStorage, script]);

  const resetProgress = () => {
    const fresh = createSession("all", {}, script);
    setResetError(false);
    progressStorage.reset(fresh).then(
      () => {
        if (!mounted.current) return;
        currentSession.current = fresh;
        setConfirmReset(false);
        setLoadError(false);
        setSession(fresh);
      },
      () => {
        if (mounted.current) setResetError(true);
      },
    );
  };

  const update = useCallback(
    (change) => {
      const previous = currentSession.current;
      if (!previous) return;
      const next = change(previous);
      if (next === previous) return;
      currentSession.current = next;
      setFlipped(false);
      setSession(next);
      persist(next);
    },
    [persist],
  );
  const previous = useCallback(
    () => update((value) => moveSession(value, -1)),
    [update],
  );
  const next = useCallback(
    () => update((value) => moveSession(value, 1)),
    [update],
  );
  const answer = useCallback(
    (remembered) => update((value) => rateSession(value, remembered)),
    [update],
  );
  const quizMiss = useCallback(
    (key) => update((value) => markMissed(value, key)),
    [update],
  );
  const flip = useCallback(() => {
    const value = currentSession.current;
    if (value && value.position < value.deck.length)
      setFlipped((value) => !value);
  }, []);
  const restart = useCallback(
    (mode) => {
      setModeOpen(false);
      update((value) => {
        const restarted = createSession(
          mode ?? value.mode,
          value.ratings,
          script,
        );
        setNotice(
          mode === "missed" && restarted.mode !== "missed"
            ? "Chưa có chữ sai để ôn. Hãy luyện một lượt trước!"
            : "",
        );
        return restarted;
      });
    },
    [script, update],
  );

  useEffect(() => {
    if (Platform.OS !== "web" || !active || view !== "cards") return;
    const onKeyDown = (event) => {
      if (!currentSession.current || modeOpen || event.isComposing) return;
      const target = event.target;
      if (
        ["SELECT", "INPUT", "TEXTAREA"].includes(target?.tagName) ||
        target?.isContentEditable
      )
        return;
      if (event.code === "Space") {
        if (target?.closest?.('button, [role="button"]')) return;
        event.preventDefault();
        flip();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        answer(false);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        answer(true);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        next();
      }
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  }, [active, answer, flip, modeOpen, next, view]);

  if (!session) {
    return (
      <View style={styles.loading}>
        {loadError ? (
          <>
            <Text accessibilityRole="alert" style={styles.errorText}>
              Không đọc được tiến độ đã lưu. Hãy thử lại.
            </Text>
            <Button
              style={{ flex: 0 }}
              onPress={() => setLoadAttempt((value) => value + 1)}
            >
              Thử lại
            </Button>
            {confirmReset ? (
              <>
                <Text style={styles.tip}>
                  Bắt đầu lại {scriptLabel} từ đầu? Dữ liệu cũ được cất riêng
                  trên thiết bị, bảng chữ kia không bị ảnh hưởng.
                </Text>
                <Button style={{ flex: 0 }} tone="bad" onPress={resetProgress}>
                  Đồng ý, bắt đầu lại
                </Button>
                <Button
                  style={{ flex: 0 }}
                  onPress={() => setConfirmReset(false)}
                >
                  Hủy
                </Button>
              </>
            ) : (
              <Button style={{ flex: 0 }} onPress={() => setConfirmReset(true)}>
                Đặt lại tiến độ
              </Button>
            )}
            {resetError ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                Chưa đặt lại được. Dữ liệu cũ vẫn còn nguyên.
              </Text>
            ) : null}
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.tip}>Đang tải tiến độ…</Text>
          </>
        )}
      </View>
    );
  }

  const { good, bad, unmarked } = getCounts(session);
  const complete = session.position === session.deck.length;
  const kana = session.deck[session.position];
  const roman = getRoman(kana);
  const hasMissed = Object.values(session.ratings).includes(false);
  const ordered = session.mode === "forward" || session.mode === "reverse";
  const modeLabel = modes.find((value) => value.value === session.mode).label;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContent,
        narrow && { paddingTop: 16, paddingHorizontal: 14, paddingBottom: 28 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headingGroup}>
          <Text
            accessibilityRole="header"
            style={[styles.title, narrow && { fontSize: 25 }]}
          >
            🌸 {scriptLabel}
          </Text>
          <Text style={styles.subtitle}>
            Nhìn chữ Nhật → nhớ Romaji, không cần mở bảng chữ cái
          </Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>104 chữ</Text>
        </View>
      </View>

      <View style={styles.actions}>
        {[
          ["cards", "Thẻ ghi nhớ"],
          ["quiz", "Trắc nghiệm"],
        ].map(([value, label]) => (
          <Button
            key={value}
            tone={view === value ? "primary" : "secondary"}
            selected={view === value}
            onPress={() => setView(value)}
          >
            {label}
          </Button>
        ))}
      </View>

      {view === "quiz" ? (
        <QuizView
          script={script}
          active={active}
          voice={voice}
          onMiss={quizMiss}
        />
      ) : (
        <>
          <View style={styles.toolbar}>
            <View style={styles.modeField}>
              <Text style={styles.modeLabel}>Chế độ</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Chế độ: ${modeLabel}`}
                onPress={() => setModeOpen(true)}
                style={styles.modeButton}
              >
                <Text style={styles.modeButtonText}>{modeLabel} ▾</Text>
              </Pressable>
            </View>
            <Button onPress={() => restart()} style={styles.restartButton}>
              {ordered ? "↻ Bắt đầu lại" : "🔀 Xáo trộn lại"}
            </Button>
          </View>
          {notice ? (
            <Text accessibilityRole="alert" style={styles.tip}>
              {notice}
            </Text>
          ) : null}
          {saveError ? (
            <View style={styles.errorBanner}>
              <Text accessibilityRole="alert" style={styles.errorText}>
                Không lưu được tiến độ. Giữ app mở và thử lưu lại.
              </Text>
              <Button
                style={{ flex: 0, marginTop: 10 }}
                onPress={() => persist(currentSession.current)}
              >
                Thử lưu lại
              </Button>
            </View>
          ) : null}

          {complete ? (
            <View style={styles.complete}>
              <Text accessibilityRole="header" style={styles.completeTitle}>
                🎉 Hoàn thành một lượt!
              </Text>
              <Text style={styles.result}>
                Trong bộ này: Đã nhớ {good}/{session.deck.length} · Cần ôn {bad}{" "}
                chữ · Chưa đánh dấu {unmarked} chữ.{" "}
                {good === session.deck.length
                  ? "Xuất sắc, bạn đã đánh dấu nhớ toàn bộ chữ trong bộ này!"
                  : "Làm lại hoặc ôn những chữ sai để luyện thêm."}
              </Text>
              <View style={styles.actions}>
                <Button
                  tone="bad"
                  disabled={!hasMissed}
                  onPress={() => restart("missed")}
                >
                  Ôn những chữ sai
                </Button>
                <Button tone="primary" onPress={() => restart()}>
                  Làm lại bộ này
                </Button>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.stats}>
                {[
                  ["Tiến độ", `${session.position + 1}/${session.deck.length}`],
                  ["Đã nhớ", good],
                  ["Chưa nhớ", bad],
                ].map(([label, value]) => (
                  <View key={label} style={styles.stat}>
                    <Text style={styles.statValue}>{value}</Text>
                    <Text
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      numberOfLines={1}
                      style={styles.statLabel}
                    >
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: session.deck.length,
                  now: session.position,
                }}
                style={styles.progressTrack}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${(session.position / session.deck.length) * 100}%`,
                    },
                  ]}
                />
              </View>
              <Flashcard
                scriptLabel={scriptLabel}
                key={`${session.mode}:${session.position}:${kana}`}
                kana={kana}
                roman={roman}
                note={notes[kana]}
                rating={session.ratings[kana]}
                flipped={flipped}
                onFlip={flip}
                onPrevious={previous}
                onNext={next}
                narrow={narrow}
                fontScale={fontScale}
              />
              <Text style={styles.tip}>
                {flipped
                  ? "Đọc đúng ngay không cần nhẩm? Chọn “Đã nhớ”."
                  : "Thử đọc thành tiếng trước khi lật thẻ."}
              </Text>
              <View style={styles.actions}>
                <Button tone="bad" onPress={() => answer(false)}>
                  ✗ Chưa nhớ
                </Button>
                <Button tone="good" onPress={() => answer(true)}>
                  ✓ Đã nhớ
                </Button>
              </View>
              <View style={styles.actions}>
                <Button disabled={session.position === 0} onPress={previous}>
                  ← Trước
                </Button>
                <Button disabled={!canSpeak(voice)} onPress={() => speak(kana)}>
                  🔊 Nghe
                </Button>
                <Button onPress={next}>Tiếp →</Button>
              </View>
              {canSpeak(voice) ? null : (
                <Text style={styles.tip}>
                  Thiết bị chưa có giọng đọc tiếng Nhật. Hãy cài giọng tiếng
                  Nhật trong cài đặt ngôn ngữ rồi mở lại trang.
                </Text>
              )}
              {Platform.OS === "web" ? (
                <Text style={styles.keyboard}>
                  Phím tắt: Space = lật · ← = chưa nhớ · → = đã nhớ · ↓ = từ
                  tiếp theo
                </Text>
              ) : null}
            </>
          )}
        </>
      )}

      <Modal
        visible={modeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModeOpen(false)}
      >
        <View style={styles.overlay}>
          <View accessibilityViewIsModal style={styles.modal}>
            <Text accessibilityRole="header" style={styles.modalTitle}>
              Chế độ
            </Text>
            <ScrollView>
              {modes.map((mode) => (
                <Pressable
                  key={mode.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: mode.value === session.mode }}
                  onPress={() => restart(mode.value)}
                  style={[
                    styles.modeOption,
                    mode.value === session.mode && styles.modeOptionSelected,
                  ]}
                >
                  <Text style={styles.modeOptionText}>{mode.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Button
              style={{ flex: 0, marginTop: 10 }}
              onPress={() => setModeOpen(false)}
            >
              Đóng
            </Button>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function ScriptTabs() {
  const { width } = useWindowDimensions();
  const [activeScript, setActiveScript] = useState("hiragana");
  const voice = useJapaneseVoice();
  return (
    <>
      <View
        style={[styles.scriptTabs, width <= 480 && styles.scriptTabsNarrow]}
      >
        {Object.entries(scripts).map(([script, { label }]) => (
          <Button
            key={script}
            tone={script === activeScript ? "primary" : "secondary"}
            selected={script === activeScript}
            onPress={() => setActiveScript(script)}
          >
            {label}
          </Button>
        ))}
      </View>
      {/* Giữ cả hai màn hình để không mất vị trí học khi chuyển bảng chữ. */}
      {Object.keys(scripts).map((script) => (
        <View
          key={script}
          style={[
            styles.scriptPanel,
            script !== activeScript && styles.scriptPanelHidden,
          ]}
        >
          <StudyApp
            script={script}
            active={script === activeScript}
            voice={voice}
          />
        </View>
      ))}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.screen}>
        <ScriptTabs />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
