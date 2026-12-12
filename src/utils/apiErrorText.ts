/** Gateway pages (nginx 502 HTML) must not be shown as the toast body. */
export function apiErrorText(message: string | undefined, fallback: string): string {
  const text = typeof message === 'string' ? message.trim() : '';
  if (!text) return fallback;
  if (/<\s*\/?\s*(html|head|body|title|center)\b/i.test(text) || /bad gateway/i.test(text)) {
    return 'The server is unavailable. Please try again.';
  }
  return text.length > 240 ? fallback : text;
}
