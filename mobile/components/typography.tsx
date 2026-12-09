import { createContext, forwardRef, isValidElement, useContext, type ReactNode } from "react";
import {
  StyleSheet, Text as NativeText, TextInput as NativeInput,
  type TextProps, type TextInputProps, type TextStyle, type StyleProp,
} from "react-native";
import { fonts, vietnameseFonts } from "../src/theme";

const InheritedFamily = createContext<string>(fonts.regular);
const fallback = new Map<string, string>([
  [fonts.regular, vietnameseFonts.regular],
  [fonts.medium, vietnameseFonts.medium],
  [fonts.semibold, vietnameseFonts.semibold],
  [fonts.bold, vietnameseFonts.bold],
]);

// Fredoka omits several Vietnamese letters and tone marks.
function needsVietnameseFont(children: ReactNode): boolean {
  if (typeof children === "string") return /[ĂăĐđƠơƯư\u1EA0-\u1EF9]/u.test(children.normalize("NFC"));
  if (Array.isArray(children)) return children.some(needsVietnameseFont);
  return isValidElement<{ children?: ReactNode }>(children) && needsVietnameseFont(children.props.children);
}

function familyFor(style: StyleProp<TextStyle>, inherited: string) {
  const { fontFamily, fontWeight } = StyleSheet.flatten(style) ?? {};
  if (fontFamily) return fontFamily;
  if (!fontWeight) return inherited;
  if (fontWeight === "bold" || Number(fontWeight) >= 700) return fonts.bold;
  if (Number(fontWeight) >= 600) return fonts.semibold;
  if (Number(fontWeight) >= 500) return fonts.medium;
  return fonts.regular;
}

export const Text = forwardRef<NativeText, TextProps>(function Text({ style, children, ...props }, ref) {
  const inherited = useContext(InheritedFamily);
  const family = familyFor(style, inherited);
  const fontFamily = (inherited.startsWith("Nunito_") || needsVietnameseFont(children))
    ? (fallback.get(family) ?? family)
    : family;
  return <InheritedFamily.Provider value={fontFamily}>
    <NativeText {...props} ref={ref} style={[style, { fontFamily, fontWeight: "normal" }]}>{children}</NativeText>
  </InheritedFamily.Provider>;
});

export const TextInput = forwardRef<NativeInput, TextInputProps>(function TextInput({ style, ...props }, ref) {
  const family = familyFor(style, vietnameseFonts.regular);
  const fontFamily = fallback.get(family) ?? family;
  return <NativeInput {...props} ref={ref} style={[style, { fontFamily, fontWeight: "normal" }]} />;
});
