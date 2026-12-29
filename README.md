# Stem Fission Player 🎛️

**曲を4つのパートに分けて、分けながら聴ける耳コピ用プレーヤー**
**— A practice player that splits songs into 4 parts and lets you listen while it separates**

[日本語](#日本語) · [English](#english)

![Stem Fission Player の画面 / screenshot](docs/screenshot.jpg)

🎬 デモ動画 / Demo: https://youtu.be/2-vUhWAogMU

> 姉妹アプリ / Sister app: **[DeFormer Player](https://github.com/canid-56/deformer-player)** — 12パートに細かく分けたいとき（非商用モデル）/ for a finer 12-part split (non-commercial model). [デモ動画 / Demo video](https://youtu.be/Z7vYhBx84_8)

---

## 日本語

Meta が公開した音源分離 AI「[Stem Fission](https://github.com/facebookresearch/stem-fission)」で、曲を **ボーカル・ドラム・ベース・その他** の4パートに分け、パソコン上のブラウザで聴けるアプリです。分離が終わった部分から順に聴けるので、曲全体の処理を待つ必要はありません。

### できること

- 🎚️ **4パートに分離**: ボーカル / ドラム / ベース / その他（ギター・ピアノなど残りの楽器）
- ⏯️ **分離しながら再生**: 分離が終わった所から順に再生できます
- 🎧 **パートごとのミキサー**: ソロ、ミュート、音量。原曲との聴き比べ（クロスフェーダー）
- 📍 **耳コピ用マーカー**: 数字キーで場所に印を付け、同じキーでそこから何度でも聴き直し
- 💾 **書き出し**: パートごとの WAV、好きなバランスで混ぜたミックス（例: ベースを抜いたマイナスワン）
- ⏸️ **中断と再開**、📂 **他のツールの分離結果も再生**、🌐 **日本語 / English**

### はじめかた（Windows）

1. **[Releases](https://github.com/canid-56/stem-fission-player/releases/latest)** から **`StemFissionPlayer.exe`** をダウンロードします
2. ダブルクリックします
   - 「**Windows によって PC が保護されました**」と出たら、「**詳細情報**」→「**実行**」を押してください（署名のないアプリに出る確認です）
3. 初回は黒い画面で準備が自動で進みます（Python と AI ライブラリで数GB。10〜20分ほど）。終わるとブラウザが開きます
4. 曲を選んで「分離を開始」。**初めての分離のときだけ、AI モデル（1.8〜4.1GB）を自動でダウンロードします**

次回からは exe をダブルクリックするだけです。黒い画面は開いたままにしてください（閉じると終了します）。

- アカウント登録、Python のインストール、設定ファイルの編集は**いりません**
- **Python をすでに入れている方も大丈夫です**。このアプリは専用の Python を別の場所に用意して使い、今お使いの Python・conda・ライブラリには触れません
- アプリ本体・Python・モデル・設定は `%LOCALAPPDATA%\StemFissionPlayer` に入ります

### 動作環境と処理時間の目安

| | |
|---|---|
| OS | Windows 10 / 11（64bit）。Mac / Linux は `bash start.sh`（試験的） |
| GPU | NVIDIA の GPU をおすすめ（VRAM 4GB 以上。Large モデルは 6GB 以上） |
| ディスク | 空き 10GB 程度 |
| ネット | 初回のみ（数GB のダウンロード） |

4分の曲を分離する時間の目安（RTX 4060 Laptop・VRAM 8GB で計測、品質「速い」）:

| モデル | GPU | CPU のみ |
|---|---|---|
| **Small**（1.8GB） | 約2分15秒（再生より速く分離） | 約45分 |
| **Large**（4.1GB・より高品質） | 約9分 | 約3時間 |

VRAM 12GB 以上の GPU では Large、それ以外では Small が最初に選ばれます。品質を「標準」「最高」にすると、Large は3倍・6倍の時間がかかります。

### 使い方

| 操作 | 動き |
|---|---|
| `Space` | 再生 / 一時停止 |
| `←` `→` | 5 秒戻る / 進む（`Shift` で 1 秒） |
| 数字キー `1`〜`9` `0` | 空きなら今の場所にマーカーを登録、登録済みならそこから再生 |
| **S** / **M** | ソロ（そのパートだけ聴く）/ ミュート |
| 原曲 ⇄ リミックス | クロスフェーダーで元の曲と聴き比べ |
| `?` | ヘルプ |

**例: ベースを耳コピする** — ベースの **S** を押し、フレーズの頭で `1` を押して登録。あとは `1` で何度でも聴き直せます。

### 困ったときは

<details><summary><b>「GPU メモリが不足しました」と出る</b></summary>

GPU を使うほかのアプリ（ゲームなど）を閉じるか、モデルを **Small** にしてください。
</details>

<details><summary><b>分離がとても遅い</b></summary>

画面上の表示が「CPU」になっている場合は GPU が使われていません。NVIDIA のドライバーを最新にして PC を再起動してください。品質を「速い」にする、パートを減らす（Large のみ）と速くなります。
</details>

<details><summary><b>準備やモデルのダウンロードに失敗する</b></summary>

インターネット接続と空き容量（10GB 程度）を確認して、もう一度起動してください。続きから進みます。
</details>

<details><summary><b>ブラウザが開かない</b></summary>

黒い画面に表示されている `http://127.0.0.1:…` をブラウザで開いてください。
</details>

### アンインストール

`%LOCALAPPDATA%\StemFissionPlayer` フォルダと exe を削除します。分離結果は `ミュージック\StemFissionPlayer` に残っているので、不要なら削除してください。

### ライセンス・利用上の注意

- **Stem Fission** 本体と AI モデルは Meta による **MIT ライセンス**です
- **音源の著作権**: 分離したパートは元の曲の一部です。**個人の練習の範囲で**お使いください。市販の曲から作ったパートやカラオケ音源を公開・配布・販売することはできません。「弾いてみた」などを公開するときは、権利者のガイドラインに従ってください
- 抜き出した歌声を、本人になりすます音声づくりなどに使わないでください
- **このリポジトリ**: **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)**（[LICENSE](LICENSE)、[NOTICE](NOTICE)）。改変・再配布するときは次のようにクレジットを表示してください
  ```
  Stem Fission Player by canid-56 (https://github.com/canid-56/stem-fission-player), licensed under CC BY 4.0
  ```
- アイコン: [game-icons.net](https://game-icons.net)（CC BY 3.0）ほか。[CREDITS.md](CREDITS.md)
- このアプリは Meta とは関係のない非公式のツールです

---

## English

A local web app that splits songs into **vocals, drums, bass and other** with Meta's [Stem Fission](https://github.com/facebookresearch/stem-fission) and lets you listen in your browser while it separates — made for learning songs by ear.

### Features

- 🎚️ **4-part separation**: vocals / drums / bass / other (guitars, keys and everything else)
- ⏯️ **Listen while it separates**: finished stretches play right away
- 🎧 **Mixer**: solo, mute and volume per part, and a crossfader to compare with the original
- 📍 **Cue markers**: press a number key to mark a spot, press it again to replay from there
- 💾 **Export**: each part as WAV, or your own mix (e.g. a minus-one track without the bass)
- ⏸️ **Stop and resume**, 📂 **open stems made by other tools**, 🌐 **English / 日本語**

### Getting started (Windows)

1. Download **`StemFissionPlayer.exe`** from **[Releases](https://github.com/canid-56/stem-fission-player/releases/latest)**
2. Double-click it
   - If you see "**Windows protected your PC**", click "**More info**" → "**Run anyway**" (shown for unsigned apps)
3. The first run sets everything up in the console window (Python and AI libraries, a few GB, 10–20 minutes), then the browser opens
4. Pick a song and press "Start separating". **The first separation downloads the AI model (1.8–4.1 GB) automatically**

Next time, just double-click the exe. Keep the console window open (closing it quits the app).

- No account, no Python install and no config files
- **Already have Python? No problem.** The app uses its own private Python and never touches your Python, conda or packages
- The app, its Python, the models and settings live in `%LOCALAPPDATA%\StemFissionPlayer`

### Requirements and speed

| | |
|---|---|
| OS | Windows 10 / 11 (64-bit). macOS / Linux: `bash start.sh` (experimental) |
| GPU | NVIDIA recommended (4 GB+ VRAM; 6 GB+ for the Large model) |
| Disk | about 10 GB free |
| Network | first run only (a few GB) |

Time to separate a 4-minute song (measured on an RTX 4060 Laptop, 8 GB VRAM, "Fast" quality):

| Model | GPU | CPU only |
|---|---|---|
| **Small** (1.8 GB) | about 2 min 15 s (faster than playback) | about 45 min |
| **Large** (4.1 GB, higher quality) | about 9 min | about 3 hours |

Large is pre-selected on GPUs with 12 GB+ VRAM, Small otherwise. "Balanced" and "Best" quality take 3× and 6× as long with Large.

### Keys

| Key | Action |
|---|---|
| `Space` | Play / pause |
| `←` `→` | Back / forward 5 s (`Shift`: 1 s) |
| `1`–`9` `0` | Empty slot: mark the current position. Set slot: play from it |
| **S** / **M** | Solo / mute a part |
| `?` | Help |

### Troubleshooting

- **Out of GPU memory**: close other GPU apps (games), or switch to the **Small** model
- **Very slow**: if the top bar says "CPU", the GPU is not used — update the NVIDIA driver and restart. "Fast" quality is quicker
- **Setup or model download failed**: check the connection and free space (about 10 GB), then start again; it continues where it stopped
- **No browser window**: open the `http://127.0.0.1:…` address shown in the console

### Uninstall

Delete the exe and `%LOCALAPPDATA%\StemFissionPlayer`. Results stay in `Music\StemFissionPlayer`.

### License and fair use

- **Stem Fission** and its weights: **MIT License** (Meta)
- **Copyright of the music**: the separated parts belong to the rights holders of the original song. Use them **for your own practice**; do not publish, share or sell parts or karaoke tracks made from commercial songs. When you post a cover, follow the rights holder's guidelines
- Do not use isolated vocals to imitate the singer's voice
- **This repository**: **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)** ([LICENSE](LICENSE), [NOTICE](NOTICE)). Credit: `Stem Fission Player by canid-56 (https://github.com/canid-56/stem-fission-player), licensed under CC BY 4.0`
- Icons: [game-icons.net](https://game-icons.net) (CC BY 3.0) and others — see [CREDITS.md](CREDITS.md)
- Not affiliated with Meta

---

## 開発者向け / For developers

```
StemFissionPlayer.exe   Windows launcher (launcher/Launcher.cs, build: launcher/build.ps1)
backend/                FastAPI server: job queue, audio streaming, folders (API.md)
  engine.py             streaming overlap-add around Stem Fission (exact resume)
  i18n.py               Japanese / English API messages
frontend/               React + TypeScript + Vite (dist/ is committed so users need no Node.js)
```

```bash
uv sync && uv run python -m backend      # http://127.0.0.1:8000
cd frontend && npm ci && npm run dev     # http://localhost:5173 (proxies /api)
npm run dev:mock                         # UI only, with a mock API
npm run build                            # update frontend/dist (commit it)
```

`backend/engine.py` runs Stem Fission's chunked overlap-add itself and hands out each stretch as soon as no later chunk can change it; the output is bit-identical to `StemSeparator.separate()`, and a stopped job resumes with identical results.

The launcher pins uv (SHA-256 checked), sets `UV_PYTHON_PREFERENCE=only-managed`, `UV_NO_CONFIG=1` and clears `PYTHONPATH`, `PYTHONHOME`, `VIRTUAL_ENV`, `CONDA_*` for its child processes, so an existing Python setup cannot interfere.

### Acknowledgements

- [Stem Fission](https://github.com/facebookresearch/stem-fission) — Meta (Dunn et al., 2026)
- [uv](https://github.com/astral-sh/uv), [game-icons.net](https://game-icons.net), [Material Design Icons](https://pictogrammers.com/library/mdi/)
