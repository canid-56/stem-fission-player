import type { FsEntry, Model, Qualities, Quality, Stem } from "../api/types";
import { stemName, t } from "../i18n";
import { fmtDuration, fmtTime } from "../util";

export type RunOptions = { model: string; stems: string[]; quality: Quality };

type Props = {
  file: FsEntry | null;
  models: Model[];
  stems: Stem[];
  qualities: Qualities | null;
  opts: RunOptions;
  setOpts: (o: RunOptions) => void;
  onStart: () => void;
  busy: boolean;
};

export const qualityLabel = (q: string) =>
  ({ medium: t("速い", "Fast"), high: t("標準", "Balanced"), highest: t("最高", "Best") })[q] ?? q;

/** Rough processing time / song length for these options. */
export function estimateSpeed(model: Model, q: Quality, stems: string[], qualities: Qualities | null): number {
  const cost = qualities?.cost[model.id];
  const rel = cost ? cost[q] / cost[model.default_quality] : 1;
  // v1-Large runs one network per stem ("other" is what is left, so it needs all three).
  const share = model.id === "v1-Large" && !stems.includes("other") ? Math.max(1, stems.length) / 3 : 1;
  return model.speed * rel * share;
}

export function SettingsPanel({ file, models, stems, qualities, opts, setOpts, onStart, busy }: Props) {
  const model = models.find((m) => m.id === opts.model);
  const all = opts.stems.length === stems.length;
  const toggleStem = (id: string) => {
    const set = new Set(opts.stems);
    if (set.has(id)) set.delete(id); else set.add(id);
    setOpts({ ...opts, stems: stems.map((s) => s.id).filter((s) => set.has(s)) });
  };
  const chooseModel = (id: string) => {
    const m = models.find((x) => x.id === id);
    setOpts({ ...opts, model: id, quality: m?.default_quality ?? opts.quality });
  };
  const speed = model ? estimateSpeed(model, opts.quality, opts.stems, qualities) : null;
  const est = file?.duration && speed ? file.duration * speed : null;

  return (
    <div className="settings">
      <h2>{t("分離する曲", "Song to separate")}</h2>
      <div className="selected">
        {file ? (
          <>
            <div className="file" title={file.path}>🎵 {file.name}</div>
            <div className="meta">
              {file.duration ? fmtTime(file.duration) : t("長さ不明", "unknown length")}{file.format ? ` · ${file.format}` : ""}
            </div>
          </>
        ) : (
          <div className="meta">{t("下のフォルダから曲を選ぶか、ウィンドウにドロップしてください",
                                   "Pick a song in the folder below, or drop one onto the window")}</div>
        )}
      </div>

      <h2>{t("モデル", "Model")}</h2>
      <select value={opts.model} onChange={(e) => chooseModel(e.target.value)}>
        {models.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}{m.recommended ? t("（このPCにおすすめ）", " (best for this PC)") : ""}
          </option>
        ))}
      </select>
      {model && (
        <div className="modelmeta">
          {model.params} · {t(`約${model.speed}×実時間`, `about ${model.speed}× real time`)}
          {!model.available && t(` · 初回に自動でダウンロード（${model.size_gb}GB）`,
                                 ` · downloads automatically the first time (${model.size_gb} GB)`)}
        </div>
      )}

      <h2>{t("品質", "Quality")} <span className="h2note">{t("（高いほど時間がかかります）", "(higher takes longer)")}</span></h2>
      <div className="seg">
        {(qualities?.ids ?? (["medium", "high", "highest"] as Quality[])).map((q) => (
          <button key={q} className={opts.quality === q ? "on" : ""} onClick={() => setOpts({ ...opts, quality: q })}>
            {qualityLabel(q)}
          </button>
        ))}
      </div>

      <h2>
        {t("出力するパート", "Parts to output")}
        <button className="link" onClick={() => setOpts({ ...opts, stems: all ? [] : stems.map((s) => s.id) })}>
          {all ? t("全て外す", "Clear all") : t("全て選ぶ", "Select all")}
        </button>
      </h2>
      <div className="stems">
        {stems.map((s) => (
          <button key={s.id} className={opts.stems.includes(s.id) ? "on" : ""} onClick={() => toggleStem(s.id)}>
            {stemName(s.id)}
          </button>
        ))}
      </div>
      {est !== null && (
        <div className="modelmeta">{t(`この曲で約${fmtDuration(est)}`, `about ${fmtDuration(est)} for this song`)}</div>
      )}

      <button className="primary" disabled={!file || !opts.stems.length || busy} onClick={onStart}>
        {t("分離を開始（キューに追加）", "Start separating (add to queue)")}
      </button>
    </div>
  );
}
