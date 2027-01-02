export const chars = [
  ["あ", "a"],
  ["い", "i"],
  ["う", "u"],
  ["え", "e"],
  ["お", "o"],
  ["か", "ka"],
  ["き", "ki"],
  ["く", "ku"],
  ["け", "ke"],
  ["こ", "ko"],
  ["さ", "sa"],
  ["し", "shi"],
  ["す", "su"],
  ["せ", "se"],
  ["そ", "so"],
  ["た", "ta"],
  ["ち", "chi"],
  ["つ", "tsu"],
  ["て", "te"],
  ["と", "to"],
  ["な", "na"],
  ["に", "ni"],
  ["ぬ", "nu"],
  ["ね", "ne"],
  ["の", "no"],
  ["は", "ha"],
  ["ひ", "hi"],
  ["ふ", "fu"],
  ["へ", "he"],
  ["ほ", "ho"],
  ["ま", "ma"],
  ["み", "mi"],
  ["む", "mu"],
  ["め", "me"],
  ["も", "mo"],
  ["や", "ya"],
  ["ゆ", "yu"],
  ["よ", "yo"],
  ["ら", "ra"],
  ["り", "ri"],
  ["る", "ru"],
  ["れ", "re"],
  ["ろ", "ro"],
  ["わ", "wa"],
  ["を", "wo"],
  ["ん", "n"],
];

// Âm đục và âm bán đục.
export const voicedChars = [
  ["が", "ga"], ["ぎ", "gi"], ["ぐ", "gu"], ["げ", "ge"], ["ご", "go"],
  ["ざ", "za"], ["じ", "ji"], ["ず", "zu"], ["ぜ", "ze"], ["ぞ", "zo"],
  ["だ", "da"], ["ぢ", "ji"], ["づ", "zu"], ["で", "de"], ["ど", "do"],
  ["ば", "ba"], ["び", "bi"], ["ぶ", "bu"], ["べ", "be"], ["ぼ", "bo"],
  ["ぱ", "pa"], ["ぴ", "pi"], ["ぷ", "pu"], ["ぺ", "pe"], ["ぽ", "po"],
];

// Âm ghép: chữ hàng i đi với ゃ, ゅ, ょ nhỏ.
export const yoonChars = [
  ["き", "ky"], ["し", "sh"], ["ち", "ch"], ["に", "ny"], ["ひ", "hy"], ["み", "my"],
  ["り", "ry"], ["ぎ", "gy"], ["じ", "j"], ["び", "by"], ["ぴ", "py"],
].flatMap(([kana, roman]) => [
  [`${kana}ゃ`, `${roman}a`],
  [`${kana}ゅ`, `${roman}u`],
  [`${kana}ょ`, `${roman}o`],
]);

// Trong Unicode, mỗi chữ Katakana cách chữ Hiragana tương ứng đúng 0x60.
const toKatakana = (text) =>
  [...text]
    .map((character) => String.fromCharCode(character.charCodeAt(0) + 0x60))
    .join("");

const withKatakana = (pairs) =>
  pairs.map(([character, roman]) => [toKatakana(character), roman]);

const notesByHiragana = {
  を: "Phát âm là “o”, dùng làm trợ từ.",
  は: "Đọc là “wa” khi làm trợ từ.",
  へ: "Đọc là “e” khi làm trợ từ.",
  ぢ: "Phát âm giống じ.",
  づ: "Phát âm giống ず.",
};

const katakanaNotes = {
  ヲ: "Phát âm là “o”, rất ít dùng.",
  ヂ: "Phát âm giống ジ, rất ít dùng.",
  ヅ: "Phát âm giống ズ, rất ít dùng.",
};

export const scripts = {
  hiragana: {
    label: "Hiragana",
    chars,
    voiced: voicedChars,
    yoon: yoonChars,
    notes: notesByHiragana,
  },
  katakana: {
    label: "Katakana",
    chars: withKatakana(chars),
    voiced: withKatakana(voicedChars),
    yoon: withKatakana(yoonChars),
    notes: katakanaNotes,
  },
};

const romanByKana = new Map(
  Object.values(scripts).flatMap(({ chars, voiced, yoon }) => [
    ...chars,
    ...voiced,
    ...yoon,
  ]),
);
export const getRoman = (kana) => romanByKana.get(kana);

export const modes = [
  { value: "all", label: "46 chữ cơ bản" },
  { value: "forward", label: "A → N" },
  { value: "reverse", label: "N → A" },
  { value: "vowels", label: "A → T" },
  { value: "middle", label: "N → Y" },
  { value: "last", label: "R → N" },
  { value: "voiced", label: "Âm đục và bán đục (25 chữ)" },
  { value: "yoon", label: "Âm ghép (33 chữ)" },
  { value: "everything", label: "Toàn bộ 104 chữ" },
  { value: "missed", label: "Ôn chữ sai" },
];

// Giữ nguyên các bộ cũ: tiến độ đã lưu phải khớp đúng bộ chữ mới đọc lại được.
function createPools({ chars, voiced, yoon }) {
  const keys = (pairs) => pairs.map(([character]) => character);
  const kana = keys(chars);
  return {
    voiced: keys(voiced),
    yoon: keys(yoon),
    everything: keys([...chars, ...voiced, ...yoon]),
    all: kana,
    forward: kana,
    reverse: [...kana].reverse(),
    vowels: kana.slice(0, 20),
    middle: kana.slice(20, 38),
    last: kana.slice(38),
  };
}

export const poolsByScript = {
  hiragana: createPools(scripts.hiragana),
  katakana: createPools(scripts.katakana),
};

export function createSession(
  mode = "all",
  ratings = {},
  script = "hiragana",
) {
  const pools = poolsByScript[script];
  if (!modes.some((item) => item.value === mode)) {
    throw new Error("Chế độ học không hợp lệ.");
  }
  let pool =
    mode === "missed"
      ? pools.everything.filter((key) => ratings[key] === false)
      : pools[mode];
  if (!pool.length) {
    mode = "all";
    pool = pools.all;
  }
  const deck = [...pool];
  if (mode !== "forward" && mode !== "reverse") {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
  return { version: 1, mode, deck, position: 0, ratings: { ...ratings } };
}

export function moveSession(session, delta) {
  if (session.position >= session.deck.length) return session;
  const position = Math.max(
    0,
    Math.min(session.deck.length, session.position + delta),
  );
  return position === session.position ? session : { ...session, position };
}

export function rateSession(session, remembered) {
  if (session.position >= session.deck.length) return session;
  const key = session.deck[session.position];
  return {
    ...session,
    position: session.position + 1,
    ratings: { ...session.ratings, [key]: remembered },
  };
}

// Ghi chữ trả lời sai khi trắc nghiệm mà không đổi vị trí đang học.
export function markMissed(session, key) {
  if (session.ratings[key] === false) return session;
  return { ...session, ratings: { ...session.ratings, [key]: false } };
}

export function getCounts(session) {
  const good = session.deck.filter(
    (key) => session.ratings[key] === true,
  ).length;
  const bad = session.deck.filter(
    (key) => session.ratings[key] === false,
  ).length;
  return { good, bad, unmarked: session.deck.length - good - bad };
}

export function restoreSession(raw, script = "hiragana") {
  const pools = poolsByScript[script];
  const kana = pools.everything;
  const session = JSON.parse(raw);
  if (
    !session ||
    session.version !== 1 ||
    !modes.some((item) => item.value === session.mode) ||
    !session.ratings ||
    typeof session.ratings !== "object" ||
    Array.isArray(session.ratings) ||
    Object.entries(session.ratings).some(
      ([key, value]) => !kana.includes(key) || typeof value !== "boolean",
    ) ||
    !Array.isArray(session.deck) ||
    session.deck.length === 0 ||
    new Set(session.deck).size !== session.deck.length ||
    !Number.isInteger(session.position) ||
    session.position < 0 ||
    session.position > session.deck.length
  ) {
    throw new Error("Tiến độ đã lưu không hợp lệ.");
  }
  const expected = session.mode === "missed" ? kana : pools[session.mode];
  if (
    session.deck.some((key) => !expected.includes(key)) ||
    (session.mode !== "missed" && session.deck.length !== expected.length) ||
    ((session.mode === "forward" || session.mode === "reverse") &&
      session.deck.some((key, index) => key !== expected[index])) ||
    (session.mode === "missed" &&
      session.deck.some((key) => typeof session.ratings[key] !== "boolean"))
  ) {
    throw new Error("Bộ từ đã lưu không hợp lệ.");
  }
  return {
    version: 1,
    mode: session.mode,
    deck: [...session.deck],
    position: session.position,
    ratings: { ...session.ratings },
  };
}
