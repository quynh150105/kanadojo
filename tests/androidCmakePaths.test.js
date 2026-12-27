import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import withAndroidCmakePaths from "../plugins/withAndroidCmakePaths.cjs";
import appConfig from "../app.config.js";

const key = "expo.android.cmakeObjectPathMax";
const projectRoot = fileURLToPath(new URL("../", import.meta.url));

async function apply(properties) {
  const config = withAndroidCmakePaths({});
  const result = await config.mods.android.gradleProperties({
    modResults: properties,
    modRequest: { platform: "android", projectRoot },
  });
  return result.modResults;
}

test("CMake path limit preserves unrelated properties and remains unique on repeated prebuilds", async () => {
  const unrelated = [
    { type: "comment", value: "Keep existing Gradle settings" },
    { type: "property", key: "hermesEnabled", value: "true" },
  ];
  for (const properties of [unrelated, [
    { type: "property", key, value: "1024" },
    ...unrelated,
    { type: "property", key, value: "2048" },
  ]]) {
    const result = await apply(structuredClone(properties));
    assert.deepEqual(result.filter((item) => item.type === "property" && item.key === key), [
      { type: "property", key, value: "240" },
    ]);
    assert.deepEqual(result.filter((item) => item.type !== "property" || item.key !== key), unrelated);
    assert.deepEqual(await apply(structuredClone(result)), result);
  }
});

test("Expo config registers the Android CMake path fix", () => {
  assert.ok(appConfig.plugins?.includes("./plugins/withAndroidCmakePaths.cjs"));
});
