import { t } from "../i18n";
import { qualityLabel } from "./SettingsPanel";
import { useCallback, useState } from "react";
import { MarkerBar, useMarkerKeys, useMarkers } from "./Markers";
import { api } from "../api/client";
import { hasFiles, type Job, type Model, type Stem } from "../api/types";
import { useEngine, useEngineSnapshot } from "../hooks";
import { fmtDuration, fmtTime, SILENT_DB } from "../util";
import { TrackList } from "./TrackList";
import { Transport } from "./Transport";

const phaseLabel = (p: string) => ({
  waiting: t("順番待ち", "Waiting"), downloading: t("AIモデルをダウンロード中（初回のみ）", "Downloading the AI model (first time only)"),
  loading_model: t("モデルを読み込み中", "Loading the model"), decoding: t("音声を読み込み中", "Reading the audio"),
  separating: t("分離中", "Separating"), writing: t("書き出し中", "Writing files"), finished: t("完了", "Done"),
})[p] ?? p;
const gb = (b: number) => (b / 2 ** 30).toFixed(2);

type Props = {
  job: Job; models: Model[]; stems: Stem[]; toast: (msg: string) => void;
  onCancel: () => void; onResume: () => void; onDiscard: () => void;
};

export function JobView({ job, models, stems, onCancel, onResume, onDiscard, toast }: Props) {
  // Stems the server reports as (almost) silent start muted (and are not downloaded).
  const engine = useEngine(job, SILENT_DB);
  const snap = useEngineSnapshot(engine);
  const [markers, saveMarkers] = useMarkers(job.output_dir);
  const [flashed, setFlashed] = useState<string | null>(null);
  const flash = useCallback((slot: string) => {
    setFlashed(slot);
    window.setTimeout(() => setFlashed((s) => (s === slot ? null : s)), 400);
  }, []);
  useMarkerKeys(engine, markers, saveMarkers, flash);
  const [exporting, setExporting] = useState(false);
  const model = models.find((m) => m.id === job.model);
  const sr = job.sample_rate || 44100;
  const total = job.total_samples / sr;
  const done = job.done_samples / sr;
  const running = job.status === "running" || job.status === "queued";
  const dl = job.phase === "downloading" && job.download_total > 0 ? job.download_done / job.download_total : null;
  const speed = done > 0 ? job.elapsed_sec / done : model?.speed ?? 0;
  const eta = running && total ? (total - done) * speed : 0;

  const exportMix = async () => {
    if (!engine) return;
    const name = window.prompt(t("書き出すファイル名（.wav）", "File name to export (.wav)"), `remix_${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "")}`);
    if (!name) return;
    setExporting(true);
    try {
      const r = await api.exportMix(job.id, name, engine.exportGains());
      toast(`${t("書き出しました", "Exported")}: ${r.path}`);
    } catch (e) {
      toast(`${t("書き出しに失敗しました", "Export failed")}: ${(e as Error).message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="jobhead">
        <h1 title={job.source_path ?? job.filename}>{job.filename}</h1>
        <span className="sub">
          {model?.label ?? (job.model === "external" ? t("外部の分離済みフォルダ", "Folder of separated stems") : job.model)}
          {job.quality ? ` · ${qualityLabel(job.quality)}` : ""} · {t(`${job.stems.length}パート`, `${job.stems.length} parts`)}
        </span>
        <div className="spacer" />
        {running && <button className="ghost" onClick={onCancel}>{t("中止", "Stop")}</button>}
        {job.status === "stopped" && (
          <>
            <button className="ghost" onClick={onDiscard} title={t("途中までの分離結果を削除", "Delete the partial result")}>{t("破棄", "Discard")}</button>
            <button className="primary-btn" onClick={onResume}>{t("▶ 続きから再開", "▶ Resume")}</button>
          </>
        )}
      </div>

      {job.status === "error" ? (
        <div className="error">{t("エラー", "Error")}: {job.error}</div>
      ) : job.status === "cancelled" ? (
        <div className="error">{t("中止しました", "Stopped")}</div>
      ) : job.status === "stopped" ? (
        <>
          <div className="progress stopped"><div style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
          <div className="sub">
            {t(`途中で停止中 · ${fmtTime(done)} / ${fmtTime(total)} まで分離済み（ここまでは再生・書き出しできます）`,
               `Stopped · separated up to ${fmtTime(done)} / ${fmtTime(total)} (you can play and export that part)`)}
            {job.error && <span className="error"> · {t("再開に失敗", "Resume failed")}: {job.error}</span>}
          </div>
        </>
      ) : (
        <>
          <div className="progress"><div style={{ width: `${(dl ?? (total ? done / total : 0)) * 100}%` }} /></div>
          <div className="sub">
            {job.status === "queued" ? (
              <>{t(`順番待ち（${(job.queue_position ?? 0) + 1}番目）`, `Waiting (#${(job.queue_position ?? 0) + 1} in the queue)`)}</>
            ) : dl !== null ? (
              <>{phaseLabel(job.phase)} · {gb(job.download_done)} / {gb(job.download_total)} GB</>
            ) : job.status === "running" && job.phase !== "separating" ? (
              <>{phaseLabel(job.phase)}…</>
            ) : running ? (
              <>{t(`${fmtTime(done)} / ${fmtTime(total)} 分離済み · ${speed.toFixed(1)}× 実時間 · 残り約${fmtDuration(eta)}`,
                   `${fmtTime(done)} / ${fmtTime(total)} separated · ${speed.toFixed(1)}× real time · about ${fmtDuration(eta)} left`)}</>
            ) : job.elapsed_sec > 0 ? (
              <>{t(`完了 · 曲長 ${fmtTime(total)} · 処理 ${fmtDuration(job.elapsed_sec)}（${(job.elapsed_sec / (total || 1)).toFixed(1)}× 実時間）`,
                   `Done · ${fmtTime(total)} song · took ${fmtDuration(job.elapsed_sec)} (${(job.elapsed_sec / (total || 1)).toFixed(1)}× real time)`)}</>
            ) : (
              <>{t(`曲長 ${fmtTime(total)}`, `Length ${fmtTime(total)}`)}</>
            )}
          </div>
        </>
      )}

      {engine && snap && job.total_samples > 0 && (
        <>
          <Transport engine={engine} snap={snap} hasOriginal={job.has_original} />
          <MarkerBar engine={engine} markers={markers} save={saveMarkers} active={flashed} />
          <TrackList job={job} engine={engine} snap={snap} stems={stems} running={running}
                     markers={markers} activeMarker={flashed} />
          <div className="export">
            <span className="sub path" title={job.output_dir}>{t("書き出し先", "Output")}: {job.output_dir}</span>
            <button className="small" title={t("書き出し先をエクスプローラーで開く", "Open the output folder")}
                    onClick={() => api.reveal(job.output_dir).catch((e) => toast(`${t("開けませんでした", "Could not open")}: ${(e as Error).message}`))}>
              📂 {t("開く", "Open")}
            </button>
            <button disabled={!hasFiles(job) || exporting} onClick={exportMix}
                    title={!hasFiles(job) ? t("分離の完了後に使えます", "Available after the separation finishes")
                                          : t("今の音量・ミュート・ソロ・クロスフェードで書き出します", "Exports with the current volumes, mutes, solos and crossfade")}>
              🎚️ {exporting ? t("書き出し中…", "Exporting…") : t("今のミックスを書き出し", "Export the current mix")}
            </button>
            {hasFiles(job) ? (
              <a className="button" href={api.zipUrl(job.id)} download>📦 {t("全パートをzip", "All parts as zip")}</a>
            ) : (
              <button disabled>📦 {t("全パートをzip（完了後）", "All parts as zip (when done)")}</button>
            )}
          </div>
        </>
      )}
    </>
  );
}
