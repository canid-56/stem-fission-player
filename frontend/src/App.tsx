import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client";
import type { FsEntry, Job, Model, Qualities, Settings, Stem, SystemInfo } from "./api/types";
import { isActive } from "./api/types";
import { FileBrowser } from "./components/FileBrowser";
import { JobView } from "./components/JobView";
import { SettingsPanel, type RunOptions } from "./components/SettingsPanel";
import { HelpDialog } from "./components/HelpDialog";
import { StopDialog } from "./components/StopDialog";
import { useInterval, useJob } from "./hooks";
import { lang, setLang, t, type Lang } from "./i18n";

export default function App() {
  const [system, setSystem] = useState<SystemInfo | null>(null);
  const [stems, setStems] = useState<Stem[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [qualities, setQualities] = useState<Qualities | null>(null);
  const [, setUiLang] = useState<Lang>(lang);
  const switchLang = (l: Lang) => { setLang(l); setUiLang(l); };
  const [settings, setSettings] = useState<Settings | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [opts, setOpts] = useState<RunOptions>({ model: "", stems: [], quality: "medium" });
  const [file, setFile] = useState<FsEntry | null>(null);
  const [current, setCurrent] = useState<Job | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [dragging, setDragging] = useState(false);
  const job = useJob(current?.id ?? null, current);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  useEffect(() => {
    Promise.all([api.system(), api.stems(), api.models(), api.settings(), api.jobs(), api.qualities()])
      .then(([sys, st, ms, se, js, qs]) => {
        setSystem(sys);
        setStems(st);
        setModels(ms);
        setQualities(qs);
        setSettings(se);
        setJobs(js);
        const rec = ms.find((m) => m.recommended) ?? ms[0];
        setOpts((o) => ({ ...o, model: rec?.id ?? "", quality: rec?.default_quality ?? o.quality, stems: st.map((s) => s.id) }));
        const running = js.find(isActive);
        if (running) setCurrent(running);
      })
      .catch((e) => setBootError((e as Error).message));
  }, []);

  const anyActive = jobs.some(isActive);
  useInterval(() => { api.jobs().then(setJobs).catch(() => {}); }, anyActive ? 1500 : 5000);

  const openJob = (j: Job) => setCurrent(j);

  const selectFile = (e: FsEntry) => {
    setFile(e);
    if (e.job) api.job(e.job.id).then(openJob).catch(() => {});
  };

  const openResult = (path: string) => {
    api.openResult(path).then(openJob).catch((e) => toast(`${t("結果を開けませんでした", "Could not open the result")}: ${(e as Error).message}`));
  };

  const start = async () => {
    if (!file) return;
    try {
      const j = await api.createJob({ path: file.path, ...opts });
      openJob(j);
      setJobs((js) => [j, ...js]);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      toast(`${t("開始できませんでした", "Could not start")}: ${(e as Error).message}`);
    }
  };

  const [stopAsk, setStopAsk] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && (el as HTMLInputElement).type !== "range")) return;
      if (e.key === "?") {
        e.preventDefault();
        setHelp((h) => !h);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const stop = async (keep: boolean) => {
    setStopAsk(false);
    if (!job) return;
    try {
      await api.cancelJob(job.id, keep);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      toast(`${t("中止できませんでした", "Could not stop")}: ${(e as Error).message}`);
    }
  };

  const resume = async () => {
    if (!job) return;
    try {
      openJob(await api.resumeJob(job.id)); // new object -> SSE reconnects
      setRefreshKey((k) => k + 1);
    } catch (e) {
      toast(`${t("再開できませんでした", "Could not resume")}: ${(e as Error).message}`);
    }
  };

  const discardStopped = async () => {
    if (!job || !window.confirm(t("途中までの分離結果を削除しますか？（書き出したミックスは残ります）", "Delete the partial result? (Exported mixes are kept.)"))) return;
    await stop(false);
  };

  // Drag & drop anywhere: upload and queue with the current options.
  const onDrop = async (ev: React.DragEvent) => {
    ev.preventDefault();
    setDragging(false);
    const f = ev.dataTransfer.files[0];
    if (!f) return;
    try {
      const j = await api.uploadJob(f, opts);
      openJob(j);
      setJobs((js) => [j, ...js]);
      toast(t(`${f.name} をキューに追加しました`, `Added ${f.name} to the queue`));
    } catch (e) {
      toast(`${t("アップロードできませんでした", "Could not upload")}: ${(e as Error).message}`);
    }
  };

  if (bootError)
    return (
      <div className="boot">
        <h1>{t("アプリ本体に接続できません", "Cannot connect to the app")}</h1>
        <p>{bootError}</p>
        <p className="sub">{t("Stem Fission Player のウィンドウ（黒い画面）が開いているか確認してください。",
                              "Check that the Stem Fission Player window (the black console) is still open.")}</p>
      </div>
    );
  if (!settings) return <div className="boot sub">{t("読み込み中…", "Loading…")}</div>;

  const running = jobs.filter((j) => j.status === "running").length;
  const queued = jobs.filter((j) => j.status === "queued").length;

  return (
    <div
      className="app"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return; // e.g. reordering tracks
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDrop}
    >
      <div className="topbar">
        <a className="logo" href="https://github.com/canid-56/stem-fission-player" target="_blank" rel="noreferrer"
           title="Stem Fission Player by canid-56 — github.com/canid-56/stem-fission-player (CC BY 4.0)">
          Stem <span>Fission</span> Player
        </a>
        {system && <span className="chip">{system.kind === "cpu" ? t("CPU（分離はゆっくり）", "CPU (slow separation)") : `GPU: ${system.device}${system.vram_gb ? ` · ${system.vram_gb}GB` : ""}`}</span>}
        <span className="chip">{t(`キュー: 実行中 ${running} / 待ち ${queued}`, `Queue: ${running} running / ${queued} waiting`)}</span>
        <div className="spacer" />
        <div className="seg lang-switch" role="group" aria-label="Language">
          <button className={lang === "ja" ? "on" : ""} onClick={() => switchLang("ja")}>日本語</button>
          <button className={lang === "en" ? "on" : ""} onClick={() => switchLang("en")}>English</button>
        </div>
        <button className="help-btn" onClick={() => setHelp(true)} title={t("使い方とキー操作（?キー）", "How to use & keys (? key)")}>
          {t("？ ヘルプ", "? Help")}
        </button>
        <a className="chip credit" href="https://game-icons.net" target="_blank" rel="noreferrer"
           title={t("楽器アイコン: game-icons.net（Lorc, Delapouite ほか / CC BY 3.0）、Material Design Icons（Apache 2.0）",
                    "Instrument icons: game-icons.net (Lorc, Delapouite et al. / CC BY 3.0), Material Design Icons (Apache 2.0)")}>
          {t("アイコン", "Icons")}: game-icons.net (CC BY 3.0)
        </a>
        <span className="chip" title={t("Stem Fission のモデルとコードのライセンス", "License of the Stem Fission model and code")}>
          Stem Fission: MIT
        </span>
      </div>

      <div className="layout">
        <aside>
          <SettingsPanel file={file} models={models} stems={stems} qualities={qualities} opts={opts} setOpts={setOpts}
                         onStart={start} busy={false} />
          <FileBrowser settings={settings} setSettings={setSettings} selected={file?.path ?? null}
                       onSelectFile={selectFile} onOpenResult={openResult}
                       activeResult={job?.output_dir ?? null} refreshKey={refreshKey}
                       polling={anyActive} toast={toast} />
        </aside>
        <main>
          {job ? (
            <JobView key={job.id} job={job} models={models} stems={stems} toast={toast}
                     onCancel={() => setStopAsk(true)} onResume={resume} onDiscard={discardStopped} />
          ) : (
            <div className="welcome">
              <h1>{t("曲を選んで分離しましょう", "Pick a song and separate it")}</h1>
              <ol>
                <li>{t("左下の「読み込み元」から曲を選ぶ（またはこの画面にドロップ）", "Pick a song under “Songs” at the bottom left (or drop one here)")}</li>
                <li>{t("出力するパートを選んで「分離を開始」", "Choose the parts and press “Start separating”")}</li>
                <li>{t("分離が進んだ所から、パートごとに聴けます", "Listen part by part as soon as each stretch is separated")}</li>
              </ol>
              {!models.some((m) => m.available) && (
                <p className="sub">{t("初めての分離では、AIモデル（1.8〜4.1GB）を自動でダウンロードします。",
                                      "The first separation downloads the AI model (1.8–4.1 GB) automatically.")}</p>
              )}
              <p className="sub">{t("使い方とキー操作は、右上の「？ ヘルプ」（または ? キー）で見られます。",
                                    "See “? Help” at the top right (or press ?) for how to use it and the keys.")}</p>
            </div>
          )}
        </main>
      </div>

      {dragging && <div className="dropzone">{t("ドロップしてキューに追加", "Drop to add to the queue")}</div>}
      {help && <HelpDialog onClose={() => setHelp(false)} />}
      {stopAsk && job && isActive(job) && (
        <StopDialog job={job} onKeep={() => stop(true)} onDiscard={() => stop(false)} onClose={() => setStopAsk(false)} />
      )}
      <div className="toasts">
        {toasts.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}
      </div>
    </div>
  );
}
