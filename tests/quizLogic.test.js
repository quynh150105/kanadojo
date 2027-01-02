import assert from "node:assert/strict";
import test from "node:test";
import { QUIZ_LENGTH, createQuestion, createQuiz, quizPools } from "../src/quizLogic.js";
import { getRoman, poolsByScript } from "../src/study.js";

test("every question has four distinct readings including the answer", () => {
  for (const script of ["hiragana", "katakana"]) {
    for (const { value } of quizPools) {
      const pool = poolsByScript[script][value];
      for (const kana of pool) {
        const { options } = createQuestion(kana, pool);
        assert.equal(options.length, 4);
        assert.ok(options.includes(kana));
        assert.equal(new Set(options.map(getRoman)).size, 4);
        assert.ok(options.every((key) => pool.includes(key)));
      }
      const quiz = createQuiz(script, value);
      assert.equal(new Set(quiz.map(({ kana }) => kana)).size, QUIZ_LENGTH);
    }
  }
});

test("characters that sound the same never compete in one question", () => {
  const pool = poolsByScript.hiragana.everything;
  for (let i = 0; i < 300; i++) {
    assert.ok(!createQuestion("お", pool).options.includes("を"));
    assert.ok(!createQuestion("じ", pool).options.includes("ぢ"));
  }
});
