/**
 * The site theme is now set once by Ustadhji for everybody, so visitors no longer get a personal light/dark
 * switch. Kept as an empty component so existing headers keep compiling; remove its usages whenever convenient.
 */
export function ThemeToggle(_props: { className?: string }) {
  void _props;
  return null;
}
