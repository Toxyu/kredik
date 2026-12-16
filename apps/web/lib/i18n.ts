export type Language = "en" | "sw";

export function readLanguageCookie(): Language {
  if (typeof document === "undefined") return "en";
  return document.cookie.split("; ").find((row) => row.startsWith("kredik_language="))?.split("=")[1] === "sw"
    ? "sw"
    : "en";
}

export function writeLanguageCookie(language: Language): void {
  document.cookie = `kredik_language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
