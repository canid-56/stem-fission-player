"""Streaming wrapper around Stem Fission's StemSeparator.

StemSeparator.separate() returns the whole song at once. To play the stems while the
song is being separated, this module runs the same chunked overlap-add (same chunks,
windows and order as stem_fission.pipeline) and yields each stretch of samples as soon
as no later chunk can change it. Every chunk start is such a boundary, so a stopped
job can be resumed from its last boundary with results identical to an uninterrupted run.
"""
from __future__ import annotations

import hashlib
import re
import urllib.request
from collections.abc import Callable, Iterator
from pathlib import Path

import torch
import torch.nn.functional as F
from torch import Tensor

from stem_fission.pipeline import CHUNK_LENGTH, QUALITY, StemSeparator

from .config import weight_files
from .i18n import msg

CHUNK = 1 << 20


def download(model: str, weights_dir: Path, progress: Callable[[int, int], None]) -> None:
    """Downloads the model's missing weight files into ``weights_dir``, reporting (bytes done, bytes total).

    Each file name carries the first 8 hex digits of its SHA-256, which is checked as torch.hub does.
    ``progress`` may raise to abort (the partial file is removed).
    """
    from stem_fission.models import WEIGHTS_URL

    weights_dir.mkdir(parents=True, exist_ok=True)
    missing = [f for f in weight_files(model) if not (weights_dir / f).exists()]
    sizes = {}
    for f in missing:
        req = urllib.request.Request(f"{WEIGHTS_URL}/{f}", method="HEAD")
        with urllib.request.urlopen(req, timeout=60) as r:
            sizes[f] = int(r.headers.get("Content-Length") or 0)
    total, done = sum(sizes.values()), 0
    progress(done, total)
    for f in missing:
        target = weights_dir / f
        part = target.with_suffix(".part")
        h = hashlib.sha256()
        try:
            with urllib.request.urlopen(f"{WEIGHTS_URL}/{f}", timeout=60) as r, part.open("wb") as out:
                while block := r.read(CHUNK):
                    out.write(block)
                    h.update(block)
                    done += len(block)
                    progress(done, total)
            prefix = re.search(r"-([0-9a-f]{8,})\.pt$", f)
            if prefix and not h.hexdigest().startswith(prefix.group(1)):
                raise RuntimeError(msg(f"モデルのダウンロードが壊れていました: {f}（もう一度お試しください）",
                                       f"The model download was corrupted: {f} (please try again)"))
            part.replace(target)
        finally:
            part.unlink(missing_ok=True)


def load(model: str, device: str, weights_dir: str) -> StemSeparator:
    """The model with all of its separators (every stem); see ``subset``."""
    return StemSeparator.from_pretrained(model, device=device, weights_dir=weights_dir)


def subset(full: StemSeparator, stems: list[str], quality: str) -> StemSeparator:
    """A separator for ``stems`` at ``quality`` that shares the loaded networks of ``full``.

    Like from_pretrained(stems=...): only the separators the stems need run (v1-Large has
    one per stem, and "other" is the residual, so it needs all of them).
    """
    passes, overlap = QUALITY[quality]
    separators = {names: s for names, s in full.separators.items()
                  if full.residual in stems or not set(names).isdisjoint(stems)}
    return StemSeparator(full.encoder, separators, stems, residual=full.residual,
                         extend_edges=full.extend_edges, passes=passes, overlap=overlap)


def _layout(sep: StemSeparator, samples: int) -> tuple[int, list[int], int]:
    """(padding, chunk starts, padded length), exactly as StemSeparator._separate_song."""
    hop = CHUNK_LENGTH // sep.overlap
    margin = CHUNK_LENGTH - hop
    padding = margin if sep.extend_edges and samples > 2 * margin else 0
    if sep.extend_edges:
        starts = [*range(0, padding + samples, hop)]
    else:
        last = max(0, samples - CHUNK_LENGTH)
        starts = [*range(0, last, hop), last]
    return padding, starts, samples + 2 * padding


@torch.inference_mode()
def iter_separate(sep: StemSeparator, mixture: Tensor, start_sample: int = 0) -> Iterator[tuple[int, Tensor]]:
    """Yields (offset, stems [K, 2, m]) for consecutive stretches of ``mixture`` [2, N] (44.1 kHz).

    Stems come in ``sep.stems`` order. ``start_sample`` must be 0 or an offset this
    generator yielded earlier for the same song and settings (resume).
    """
    samples = mixture.shape[-1]
    padding, starts, length = _layout(sep, samples)
    padded = F.pad(mixture, (padding, padding), mode="reflect") if padding else mixture
    names = [stem for stems in sep.separators for stem in stems]

    # Chunks that cover the first sample to produce: start > start_sample + padding - CHUNK_LENGTH.
    first = 0
    if start_sample > 0:
        target = start_sample + padding
        first = next((i for i, s in enumerate(starts) if s > target - CHUNK_LENGTH), len(starts))
    total = torch.zeros(len(names), 2, length)
    weight = torch.zeros(length)
    emitted = start_sample + padding          # padded index of the next sample to hand out

    for i in range(first, len(starts)):
        start = starts[i]
        end = min(start + CHUNK_LENGTH, length)
        window = sep._window(end - start, first=start == 0, last=end == length)
        estimates = window * sep._separate_chunk(padded[:, start:end].to(sep.device))
        total[..., start:end] += estimates.float().cpu()
        weight[start:end] += window.float().cpu()
        final = starts[i + 1] if i + 1 < len(starts) else length   # later chunks start here
        final = min(final, padding + samples)
        if final > emitted:
            yield emitted - padding, _finish(sep, names, total, weight, padded, emitted, final)
            emitted = final
    if emitted < padding + samples:      # only reachable for songs shorter than one hop
        yield emitted - padding, _finish(sep, names, total, weight, padded, emitted, padding + samples)


def _finish(sep, names, total, weight, padded, a: int, b: int) -> Tensor:
    est = dict(zip(names, total[..., a:b] / weight[a:b].clamp_min(1e-8)))
    if sep.residual in sep.stems:
        est[sep.residual] = padded[:, a:b].cpu() - sum(est.values())
    return torch.stack([est[s] for s in sep.stems])
