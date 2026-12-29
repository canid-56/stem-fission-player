import { t } from "../i18n";
import { useEffect } from "react";

const K = ({ children }: { children: React.ReactNode }) => <kbd>{children}</kbd>;

/** Feature overview and keyboard shortcuts. Opened from the top bar or with "?". */
export function HelpDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal help" role="dialog" aria-modal="true" aria-label={t("ヘルプ", "Help")} onMouseDown={(e) => e.stopPropagation()}>
        <div className="help-head">
          <h2>{t("ヘルプ", "Help")}</h2>
          <button className="ghost" onClick={onClose} title={t("閉じる（Esc）", "Close (Esc)")}>✕</button>
        </div>

        <section>
          <h3>{t("基本の流れ", "Getting started")}</h3>
          <ol>
            <li>{t("左下の「読み込み元」から曲を選ぶ（またはウィンドウにファイルをドロップ）", "Pick a song under “Songs” at the bottom left (or drop a file onto the window)")}</li>
            <li>{t("品質と出力するパートを選んで「分離を開始」（初回はAIモデルを自動でダウンロードします）", "Choose the quality and parts, then “Start separating” (the first time downloads the AI model)")}</li>
            <li>{t("分離が終わった所から順に、パートごとに聴けます（最後まで待つ必要はありません）", "Listen part by part as each stretch finishes (no need to wait for the whole song)")}</li>
          </ol>
        </section>

        <section>
          <h3>{t("再生", "Playback")}</h3>
          <table>
            <tbody>
              <tr><td><K>Space</K></td><td>{t("再生 / 一時停止", "Play / pause")}</td></tr>
              <tr><td><K>←</K> <K>→</K></td><td>{t("5秒戻る / 進む", "Back / forward 5 s")}</td></tr>
              <tr><td><K>Shift</K>+<K>←</K> <K>→</K></td><td>{t("1秒戻る / 進む", "Back / forward 1 s")}</td></tr>
              <tr><td>{t("タイムライン・波形をクリック", "Click the timeline or a waveform")}</td><td>{t("その位置へ移動", "Jump there")}</td></tr>
            </tbody>
          </table>
        </section>

        <section>
          <h3>📍 {t("マーカー（耳コピ用）", "Markers (for learning by ear)")}</h3>
          <p className="sub">{t("聴き直したい場所に印を付けて、キー1つで何度でもそこから再生できます。", "Mark the spots you want to hear again and replay them with a single key.")}</p>
          <table>
            <tbody>
              <tr><td><K>1</K>〜<K>9</K> <K>0</K></td><td>{t("空きなら今の位置を登録、登録済みならそこから再生", "Empty: set to the current position. Set: play from it")}</td></tr>
              <tr><td><K>Shift</K>+{t("数字", "number")}</td><td>{t("今の位置で登録し直し", "Set it again to the current position")}</td></tr>
              <tr><td>{t("マーカー欄のスロット", "Marker slots")}</td><td>{t("クリックで同じ操作。✕ で削除（曲ごとに保存されます）", "Click does the same. ✕ deletes (saved per song)")}</td></tr>
            </tbody>
          </table>
        </section>

        <section>
          <h3>{t("ミキサー", "Mixer")}</h3>
          <table>
            <tbody>
              <tr><td><b className="tag solo">S</b> {t("ソロ", "Solo")}</td><td>{t("そのパートだけ聴く（他は自動でミュート、複数可）", "Hear only that part (the others are muted; several allowed)")}</td></tr>
              <tr><td><b className="tag mute">M</b> {t("ミュート", "Mute")}</td><td>{t("消音。ミュート中のパートは読み込まないのでメモリも節約", "Silence it. Muted parts are not loaded, which saves memory")}</td></tr>
              <tr><td>{t("音量フェーダー", "Volume fader")}</td><td>{t("ダブルクリックで100%に戻す", "Double-click to reset to 100%")}</td></tr>
              <tr><td>{t("⋮⋮ をドラッグ", "Drag ⋮⋮")}</td><td>{t("パートの並べ替え（順番は記憶されます）", "Reorder the parts (the order is remembered)")}</td></tr>
              <tr><td>{t("原曲 ⇄ リミックス", "Original ⇄ remix")}</td><td>{t("クロスフェーダーで原曲と聴き比べ（両端の文字クリックで切り替え）", "Compare with the original on the crossfader (click either end to switch)")}</td></tr>
            </tbody>
          </table>
          <p className="sub small-note">{t("ほとんど音の入っていないパートは自動でミュートされ、途中から鳴り始めたら自動で解除されます。", "Parts that are almost silent start muted, and unmute themselves when they begin to play.")}</p>
        </section>

        <section>
          <h3>{t("表示", "View")}</h3>
          <table>
            <tbody>
              <tr><td>{t("🔍 − / スライダー / 🔍 +", "🔍 − / slider / 🔍 +")}</td><td>{t("横方向の拡大・縮小（スライダーはダブルクリックで全体）", "Zoom in and out (double-click the slider: whole song)")}</td></tr>
              <tr><td>{t("ホイールボタンを押したままドラッグ", "Drag with the wheel button held")}</td><td>{t("横スクロール（タイムライン下のバーでも可）", "Scroll sideways (or use the bar under the timeline)")}</td></tr>
            </tbody>
          </table>
        </section>

        <section>
          <h3>{t("分離の中止・再開と書き出し", "Stopping, resuming and exporting")}</h3>
          <ul>
            <li>{t("「中止」で、そこまでを書き出すか破棄するかを選べます。書き出した曲は後から「続きから再開」できます", "“Stop” lets you keep or discard what is done. A kept result can be resumed later")}</li>
            <li>{t("「今のミックスを書き出し」で、音量・ミュート・ソロ・クロスフェードの状態をそのままWAVに保存します", "“Export the current mix” saves a WAV with the current volumes, mutes, solos and crossfade")}</li>
            <li>{t("他のツールで分離したフォルダも「▶ プレーヤーで開く」で再生できます（mix / original があれば原曲として使います）", "Folders separated by other tools open with “▶ Open in player” (a mix / original file becomes the original)")}</li>
          </ul>
        </section>

        <section className="about">
          <h3>{t("このアプリについて", "About")}</h3>
          <p>
            <b>Stem Fission Player</b> by <a href="https://github.com/canid-56" target="_blank" rel="noreferrer">canid-56</a> —{" "}
            <a href="https://github.com/canid-56/stem-fission-player" target="_blank" rel="noreferrer">github.com/canid-56/stem-fission-player</a>
            {" "}(<a href={t("https://creativecommons.org/licenses/by/4.0/deed.ja", "https://creativecommons.org/licenses/by/4.0/")} target="_blank" rel="noreferrer">CC BY 4.0</a>)
          </p>
          <p className="sub small-note">
            {t("分離には Meta の ", "Separation uses Meta's ")}
            <a href="https://github.com/facebookresearch/stem-fission" target="_blank" rel="noreferrer">Stem Fission</a>
            {t("（MIT ライセンス）を使っています。分離した音声の著作権は元の曲の権利者にあります。個人の練習の範囲でお使いください。",
               " (MIT license). The separated audio belongs to the rights holders of the original song; use it for your own practice.")}
            {" "}{t("12パートに細かく分けたいときは姉妹アプリの ", "For a finer 12-part split, see the sister app ")}
            <a href="https://github.com/canid-56/deformer-player" target="_blank" rel="noreferrer">DeFormer Player</a>
            {t(" もどうぞ。", ".")}
            {" "}{t("楽器アイコン: game-icons.net（CC BY 3.0）、Material Design Icons（Apache 2.0）。",
                    "Instrument icons: game-icons.net (CC BY 3.0), Material Design Icons (Apache 2.0).")}
          </p>
        </section>

        <p className="sub small-note help-foot">{t("このヘルプは ? キーでも開けます。", "Press ? to open this help, too.")}</p>
      </div>
    </div>
  );
}
