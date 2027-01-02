import React, { useCallback, useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import Button from "./Button";
import { createQuiz, quizPools } from "./quizLogic";
import { canSpeak, speak } from "./speech";
import { getRoman } from "./study";
import styles from "./styles";

const kinds = [
  { value: "read", label: "Nhìn chữ" },
  { value: "listen", label: "Nghe" },
];

export default function QuizView({ script, active, voice, onMiss }) {
  const [kind, setKind] = useState("read");
  const [pool, setPool] = useState("all");
  const [questions, setQuestions] = useState(() => createQuiz(script, "all"));
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [missed, setMissed] = useState([]);

  const speakable = canSpeak(voice);
  const listening = kind === "listen" && speakable;
  const question = questions[index];

  const start = (nextKind, nextPool) => {
    const quiz = createQuiz(script, nextPool);
    setKind(nextKind);
    setPool(nextPool);
    setQuestions(quiz);
    setIndex(0);
    setChosen(null);
    setMissed([]);
    if (nextKind === "listen") speak(quiz[0].kana);
  };

  const choose = useCallback(
    (option) => {
      if (!question || chosen !== null) return;
      setChosen(option);
      if (option !== question.kana) {
        setMissed((value) => [...value, question.kana]);
        onMiss(question.kana);
      }
      if (!listening && speakable) speak(question.kana);
    },
    [chosen, listening, onMiss, question, speakable],
  );

  const advance = useCallback(() => {
    if (chosen === null) return;
    const next = questions[index + 1];
    setIndex(index + 1);
    setChosen(null);
    if (listening && next) speak(next.kana);
  }, [chosen, index, listening, questions]);

  useEffect(() => {
    if (Platform.OS !== "web" || !active) return;
    const onKeyDown = (event) => {
      if (
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      const option = question?.options[Number(event.key) - 1];
      if (option) choose(option);
      else if (event.key === "ArrowRight") advance();
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  }, [active, advance, choose, question]);

  return (
    <View>
      <View style={styles.actions}>
        {kinds.map(({ value, label }) => (
          <Button
            key={value}
            tone={kind === value ? "primary" : "secondary"}
            selected={kind === value}
            disabled={value === "listen" && !speakable}
            onPress={() => start(value, pool)}
          >
            {label}
          </Button>
        ))}
      </View>
      <View style={styles.quizOptions}>
        {quizPools.map(({ value, label }) => (
          <Button
            key={value}
            tone={pool === value ? "primary" : "secondary"}
            selected={pool === value}
            style={{ flexBasis: "20%", paddingHorizontal: 4 }}
            textStyle={{ fontSize: 14 }}
            onPress={() => start(kind, value)}
          >
            {label}
          </Button>
        ))}
      </View>
      {speakable ? null : (
        <Text style={styles.tip}>
          Chưa nghe được vì thiết bị chưa có giọng đọc tiếng Nhật.
        </Text>
      )}

      {question ? (
        <>
          <Text style={styles.tip}>
            Câu {index + 1}/{questions.length} · Sai {missed.length}
          </Text>
          <View style={styles.quizPrompt}>
            {listening && chosen === null ? (
              <Text style={styles.cardCaption}>Nghe rồi chọn chữ đúng</Text>
            ) : (
              <Text lang="ja" style={styles.quizKana}>
                {question.kana}
              </Text>
            )}
            {listening ? (
              <Button
                style={{ flex: 0 }}
                disabled={!speakable}
                onPress={() => speak(question.kana)}
              >
                🔊 Nghe lại
              </Button>
            ) : null}
          </View>
          <View style={styles.quizOptions}>
            {question.options.map((option) => (
              <Button
                key={option}
                lang={listening ? "ja" : undefined}
                textStyle={listening ? styles.quizKanaOptionText : undefined}
                tone={
                  chosen === null
                    ? "secondary"
                    : option === question.kana
                      ? "good"
                      : option === chosen
                        ? "bad"
                        : "secondary"
                }
                disabled={chosen !== null}
                // Giữ màu rõ khi hiện đáp án.
                style={[styles.quizOption, chosen !== null && { opacity: 1 }]}
                onPress={() => choose(option)}
              >
                {listening ? option : getRoman(option)}
              </Button>
            ))}
          </View>
          {chosen !== null ? (
            <>
              <Text accessibilityRole="alert" style={styles.tip}>
                {chosen === question.kana
                  ? "✓ Đúng rồi!"
                  : `✗ Chưa đúng. ${question.kana} đọc là ${getRoman(question.kana)}.`}
              </Text>
              <View style={styles.actions}>
                <Button tone="primary" onPress={advance}>
                  {index + 1 === questions.length
                    ? "Xem kết quả"
                    : "Câu tiếp →"}
                </Button>
              </View>
            </>
          ) : null}
          {Platform.OS === "web" ? (
            <Text style={styles.keyboard}>
              Phím tắt: 1–4 = chọn đáp án · → = câu tiếp
            </Text>
          ) : null}
        </>
      ) : (
        <View style={[styles.complete, { marginTop: 14 }]}>
          <Text accessibilityRole="header" style={styles.completeTitle}>
            Đúng {questions.length - missed.length}/{questions.length} câu
          </Text>
          <Text style={styles.result}>
            {missed.length
              ? `Cần ôn: ${missed.map((kana) => `${kana} (${getRoman(kana)})`).join(", ")}. Các chữ này đã được thêm vào chế độ “Ôn chữ sai”.`
              : "Bạn trả lời đúng hết!"}
          </Text>
          <View style={styles.actions}>
            <Button tone="primary" onPress={() => start(kind, pool)}>
              Làm lượt mới
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}
