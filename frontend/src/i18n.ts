/** Two UI languages. Strings are written inline as t("日本語", "English"). */
export type Lang = "ja" | "en";

const KEY = "stem-fission-player.lang";

function initial(): Lang {
  const saved = localStorage.getItem(KEY);
  if (saved === "ja" || saved === "en") return saved;
  return (navigator.languages?.[0] ?? navigator.language ?? "en").toLowerCase().startsWith("ja") ? "ja" : "en";
}

export let lang: Lang = initial();
document.documentElement.lang = lang;

/** Changes the language; the caller re-renders the app (App keeps it in state). */
export function setLang(l: Lang) {
  lang = l;
  localStorage.setItem(KEY, l);
  document.documentElement.lang = l;
}

export const t = (ja: string, en: string) => (lang === "ja" ? ja : en);

const STEM_NAMES: Record<string, [string, string]> = {
  vocals: ["ボーカル", "Vocals"], drums: ["ドラム", "Drums"], bass: ["ベース", "Bass"], other: ["その他", "Other"],
  mix: ["原曲", "Original"], piano: ["ピアノ", "Piano"], keys: ["キーボード/シンセ", "Keys / synth"],
  e_guitar: ["エレキギター", "Electric guitar"], ac_guitar: ["アコースティックギター", "Acoustic guitar"],
  guitar: ["ギター", "Guitar"], wind: ["管楽器", "Winds"], strings: ["弦楽器", "Strings"],
  pitched_perc: ["音程打楽器", "Pitched percussion"], sitar: ["シタール", "Sitar"], sfx: ["効果音", "Sound effects"],
  instrumental: ["インスト", "Instrumental"], accompaniment: ["伴奏", "Accompaniment"], synth: ["シンセ", "Synth"],
  vocal: ["ボーカル", "Vocals"], drum: ["ドラム", "Drums"], reverb: ["残響", "Reverb"],
};

/** Display name of a stem id; unknown ids (e.g. from other separators) fall back to `fallback` or the id. */
export function stemName(id: string, fallback?: string): string {
  const n = STEM_NAMES[id];
  return n ? t(n[0], n[1]) : fallback ?? id;
}
