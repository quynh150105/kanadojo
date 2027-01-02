import React from "react";
import { Platform, Pressable, Text } from "react-native";
import styles from "./styles";

export default function Button({
  children,
  onPress,
  tone = "secondary",
  disabled = false,
  selected,
  style,
  textStyle,
  lang,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={(event) => {
        // Bấm chuột xong thì bỏ focus, để Space lật thẻ chứ không bấm lại nút này.
        // Người dùng Tab rồi nhấn phím (detail = 0) vẫn giữ focus.
        if (Platform.OS === "web" && event?.nativeEvent?.detail > 0)
          globalThis.document?.activeElement?.blur?.();
        onPress?.(event);
      }}
      style={({ pressed }) => [
        styles.button,
        styles[`${tone}Button`],
        disabled && styles.disabledButton,
        style,
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text
        {...(lang ? { lang } : null)}
        style={[styles.buttonText, styles[`${tone}ButtonText`], textStyle]}
      >
        {children}
      </Text>
    </Pressable>
  );
}
