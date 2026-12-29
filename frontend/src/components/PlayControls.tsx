import { t } from "../i18n";
import { useEffect, useRef } from "react";
import type { EngineSnapshot, MultitrackEngine } from "../audio/engine";
import { fmtTime } from "../util";

type Props = { engine: MultitrackEngine; snap: EngineSnapshot; running: boolean };

/** Play / skip buttons and the time readout, at the left end of the timeline row. */
export function PlayControls({ engine, snap, running }: Props) {
  const timeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (timeRef.current) timeRef.current.textContent = fmtTime(engine.position());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  return (
    <div className="play-controls">
      <button className="tbtn" title={t("先頭へ", "To the start")} onClick={() => engine.seek(0)}>⏮</button>
      <button className="tbtn" title={t("5秒戻る（←、Shift+←で1秒）", "Back 5 s (←, Shift+← for 1 s)")} onClick={() => engine.skip(-5)}>⏪</button>
      <button className="play" title={t("再生 / 一時停止（Space）", "Play / pause (Space)")} onClick={() => void engine.toggle()}>
        {snap.playing ? "⏸" : "▶"}
      </button>
      <button className="tbtn" title={t("5秒進む（→、Shift+→で1秒）", "Forward 5 s (→, Shift+→ for 1 s)")} onClick={() => engine.skip(5)}>⏩</button>
      <div className="time">
        <b ref={timeRef}>0:00</b>
        <span className="sub"> / {fmtTime(snap.available)}</span>
        {snap.buffering ? (
          <div className="buffering">{t("分離待ち…", "Waiting for separation…")}</div>
        ) : running ? (
          <div className="time-note sub">{t("まで再生可能", "playable")}</div>
        ) : null}
      </div>
    </div>
  );
}
