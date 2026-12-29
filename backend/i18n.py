"""Japanese / English messages for the API.

The UI sends its language in the X-Lang header (or ?lang= for EventSource). Messages
made outside a request (in the worker thread) are kept as Text and rendered in the
language of whichever request reads them.
"""
from __future__ import annotations

from contextvars import ContextVar

lang: ContextVar[str] = ContextVar("lang", default="ja")


class Text(str):
    """A message in both languages; str() of it is the Japanese one (for logs)."""

    def __new__(cls, ja: str, en: str):
        obj = super().__new__(cls, ja)
        obj.ja, obj.en = ja, en
        return obj

    def render(self) -> str:
        return self.en if lang.get() == "en" else self.ja


def msg(ja: str, en: str) -> Text:
    return Text(ja, en)


def render(value) -> str | None:
    """Text in the request's language; plain strings unchanged."""
    if value is None:
        return None
    return value.render() if isinstance(value, Text) else str(value)


def pick(header: str | None) -> str:
    """'ja' or 'en' from an X-Lang value or an Accept-Language header."""
    if not header:
        return "ja"
    first = header.split(",")[0].strip().lower()
    return "ja" if first.startswith("ja") else "en"
