"""Paths, persistent settings, model catalogue and stem names."""
from __future__ import annotations

import json
import os
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Models and settings live in STEM_FISSION_PLAYER_DATA (set by the Windows launcher to
# %LOCALAPPDATA%\\StemFissionPlayer, shared by every app version), else in the app folder.
DATA_DIR = Path(os.environ.get("STEM_FISSION_PLAYER_DATA") or ROOT)
CKPT_DIR = DATA_DIR / "models"
CACHE_DIR = DATA_DIR / ".cache"
SETTINGS_FILE = DATA_DIR / "settings.json"
FRONTEND_DIST = ROOT / "frontend" / "dist"

SAMPLE_RATE = 44100
CHANNELS = 2

# speed: processing time / song length at the default quality.
#   measured on an RTX 4060 Laptop (8 GB) and its CPU (Core i7, Small); Large on the CPU is estimated.
# min_vram_gb: below this the model is not recommended on the GPU (Large peaks at about 5.2 GB).
# recommended_model(): Large only with 12 GB+; on 8 GB GPUs Small separates faster than playback.
MODELS = [
    dict(id="v1-Small", label="Stem Fission Small", params="444M", size_gb=1.8, min_vram_gb=4,
         default_quality="medium", gpu_speed=0.56, cpu_speed=11),
    dict(id="v1-Large", label="Stem Fission Large", params="1034M", size_gb=4.1, min_vram_gb=6,
         default_quality="medium", gpu_speed=2.3, cpu_speed=45),
]
# Relative time of each quality setting (stem_fission README), per model.
QUALITY_COST = {"v1-Small": {"medium": 1, "high": 1, "highest": 2}, "v1-Large": {"medium": 1, "high": 3, "highest": 6}}
QUALITIES = ("medium", "high", "highest")

STEMS = ("vocals", "drums", "bass", "other")   # what both models separate
# Stem ids that other separators (Demucs, Spleeter, UVR, DeFormer, ...) use, for opening their folders.
KNOWN_STEMS = ("vocals", "drums", "bass", "other", "piano", "keys", "e_guitar", "ac_guitar", "guitar", "wind",
               "strings", "pitched_perc", "sitar", "sfx", "instrumental", "accompaniment", "vocal", "drum", "synth")
STEM_ORDER = list(KNOWN_STEMS)
ORIGINAL_NAMES = {"mix", "original", "mixture", "input", "原曲"}

AUDIO_EXTS = {".wav", ".flac", ".mp3", ".m4a", ".aac", ".ogg", ".opus", ".aif", ".aiff", ".wma",
              ".alac", ".dsf", ".dff", ".wv", ".ape", ".mka", ".webm"}


def device() -> str:
    """Torch device for separation: STEM_FISSION_PLAYER_DEVICE (cuda / cpu / mps) or auto (CUDA when available)."""
    import torch
    wanted = os.environ.get("STEM_FISSION_PLAYER_DEVICE", "auto").strip().lower()
    if wanted in ("cpu", "mps"):
        return wanted
    return "cuda" if torch.cuda.is_available() else "cpu"


def vram_gb() -> float | None:
    import torch
    if device() != "cuda":
        return None
    return torch.cuda.get_device_properties(0).total_memory / 2**30


def weight_files(model_id: str) -> list[str]:
    from stem_fission import MODELS as SPECS
    spec = SPECS[model_id]
    return [spec.encoder_weights, *spec.separator_weights.values()]


def model_available(model_id: str) -> bool:
    return all((CKPT_DIR / f).exists() for f in weight_files(model_id))


def recommended_model() -> str:
    """Large when the GPU has room for it, else Small (also on the CPU, where Large is far too slow)."""
    vram = vram_gb()
    return "v1-Large" if vram is not None and vram >= 12 else "v1-Small"


def model_info():
    """API `Model` list: `speed` is the estimate for the device in use at the default quality."""
    key = "cpu_speed" if device() == "cpu" else "gpu_speed"
    rec = recommended_model()
    out = []
    for m in MODELS:
        info = {k: v for k, v in m.items() if k not in ("gpu_speed", "cpu_speed")}
        out.append(dict(info, speed=m[key], recommended=m["id"] == rec, available=model_available(m["id"])))
    return out


class Settings:
    """input_dir / output_dir, persisted to settings.json."""

    def __init__(self):
        self._lock = threading.Lock()
        # Defaults: the user's Music folder for songs, and a StemFissionPlayer folder inside it for results.
        music = Path.home() / "Music"
        base = music if music.is_dir() else Path.home()
        self.data = {"input_dir": str(base), "output_dir": str(base / "StemFissionPlayer")}
        if SETTINGS_FILE.exists():
            try:
                self.data.update(json.loads(SETTINGS_FILE.read_text(encoding="utf-8")))
            except (OSError, ValueError):
                pass
        for key in ("input_dir", "output_dir"):
            Path(self.data[key]).mkdir(parents=True, exist_ok=True)

    @property
    def input_dir(self) -> Path:
        return Path(self.data["input_dir"])

    @property
    def output_dir(self) -> Path:
        return Path(self.data["output_dir"])

    def update(self, patch: dict) -> dict:
        from .i18n import msg
        with self._lock:
            for key in ("input_dir", "output_dir"):
                if key in patch and patch[key]:
                    p = Path(patch[key]).expanduser()
                    if not p.is_dir():
                        raise ValueError(msg(f"フォルダが見つかりません: {p}", f"Folder not found: {p}"))
                    self.data[key] = str(p.resolve())
            SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
            SETTINGS_FILE.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
            return dict(self.data)


settings = Settings()
