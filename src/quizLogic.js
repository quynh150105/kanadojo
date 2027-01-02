import { getRoman, poolsByScript } from "./study.js";

export const QUIZ_LENGTH = 10;

export const quizPools = [
  { value: "all", label: "Cơ bản" },
  { value: "voiced", label: "Âm đục" },
  { value: "yoon", label: "Âm ghép" },
  { value: "everything", label: "Toàn bộ" },
];

// Các nhóm chữ nhìn dễ lẫn, được ưu tiên làm đáp án nhiễu.
const lookalikes = [
  "シツソンノ", "クタケワ", "ウワフラ", "ナメヌス", "コユヨロ", "チテ", "ルレ", "マムア",
  "ぬめのあ", "はほまけ", "きさちら", "われね", "るろ", "いりこ", "しつも", "おあ",
];

// を đọc như お, ぢ như じ: không để hai đáp án cùng đúng trong một câu.
const soundOf = (kana) => (kana === "を" || kana === "ヲ" ? "o" : getRoman(kana));

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createQuestion(kana, pool) {
  const similar = lookalikes.find((group) => group.includes(kana)) ?? "";
  const others = shuffle(pool);
  const candidates = [
    ...others.filter((key) => similar.includes(key)).slice(0, 2),
    ...others,
  ];
  const sounds = new Set([soundOf(kana)]);
  const options = [kana];
  for (const key of candidates) {
    if (options.length === 4) break;
    if (sounds.has(soundOf(key))) continue;
    sounds.add(soundOf(key));
    options.push(key);
  }
  return { kana, options: shuffle(options) };
}

export function createQuiz(script, poolName) {
  const pool = poolsByScript[script][poolName];
  return shuffle(pool)
    .slice(0, QUIZ_LENGTH)
    .map((kana) => createQuestion(kana, pool));
}
