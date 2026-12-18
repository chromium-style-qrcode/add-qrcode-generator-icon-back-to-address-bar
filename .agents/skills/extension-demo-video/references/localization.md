# Localization & publishing matrix

The extension ships 7 UI locales: `en`, `zh_CN`, `zh_TW`, `ja`, `fr`, `hi`,
`pt_BR` (see `locales/*.yml`; `_locales/<dir>` in the build). The Chrome Web
Store listing's primary language is English, and the promo-video field accepts
only a YouTube URL, configured per listing language.

## Do all 7 languages need a localized video?

No. The video has three independently localizable layers:

1. **UI language** (what the real popup/options render — requires re-recording;
   automated by this skill: one command per locale once copy exists).
2. **Voiceover** (neural TTS per locale; default `edge-tts` voices:
   `zh-CN-XiaoxiaoNeural` zh-CN, `en-US-AvaNeural` en-US; other options include
   `zh-CN-YunxiNeural`/`YunyangNeural`, `zh-TW-HsiaoChenNeural`/
   `HsiaoYuNeural`, `ja-JP-NanamiNeural`/`KeitaNeural`,
   `fr-FR-DeniseNeural`/`HenriNeural`, `hi-IN-SwaraNeural`/`MadhurNeural`,
   `pt-BR-FranciscaNeural`/`AntonioNeural` — list with
   `uvx edge-tts --list-voices`. Offline fallback `--tts say` uses macOS
   `say` voices: `Tingting` zh_CN, `Meijia` zh_TW, `Kyoko` ja, etc.).
3. **Subtitles** (burned-in + SRT/VTT; cheapest layer — text only).

Recommended tiers for this project:

| Locale | UI | Voiceover | Subtitles | Why |
|--------|----|-----------|-----------|-----|
| `en` (default/global) | ✅ full re-record | ✅ `Samantha` | ✅ burned-in + SRT/VTT | Default listing language, CWS global audience |
| `zh-CN` (simplified) | ✅ full re-record | ✅ `Tingting` | ✅ burned-in + SRT/VTT | Home market, V2EX/Chinese promo channels |
| `zh-TW`, `ja` | Optional (same command once copy JSON is translated) | Optional | ✅ SRT/VTT on English master now; full video if store analytics show meaningful installs | UI is localized; Taiwanese/Japanese users often accept English video, captions lower the barrier |
| `fr`, `hi`, `pt_BR` | Reuse English master | Reuse English voiceover | Localized title/description + SRT/VTT | Smaller install share; full re-record only when data justifies the translation/QA cost |

Rules of thumb:

- **Voiceover + subtitles must match the UI language shown in the video.**
  A Chinese voice over an English popup feels disjointed; a localized UI with
  English narration is worse than a consistent English video with Chinese
  subtitles. So either localize all three layers (UI + voice + subtitles) or
  none of the UI (English master + localized subtitles/metadata).
- **Don't maintain 7 separately recorded videos by hand.** Keep one storyboard
  (`record-demo.mjs`) + one JSON per locale. Adding a full locale is: copy
  `locales/en.json` → translate strings → set `extensionLocale` (must exist in
  `_locales`) → choose voice → `--dry` → record.
- **YouTube is the hub.** Upload the English master and the zh-CN video as
  separate unlisted/public videos, each with localized title, description and
  SRT/VTT captions. A single English video can carry multiple subtitle tracks,
  but YouTube does not let you swap the spoken language.
- **Chrome Web Store**. The promo video field only accepts YouTube URLs and is
  per-language listing. Set the zh-CN listing's video to the Chinese video and
  keep the English/global listing on the English master. Screenshots are also
  per-language; the English 1280×800 set is already uploaded as global
  screenshots.

## Adding a locale JSON

1. `cp locales/en.json locales/<BCP47>.json` (e.g. `ja.json`, `zh-TW.json`).
2. Set:
   - `lang`: BCP 47 tag (`ja`, `zh-TW`).
   - `extensionLocale`: folder name in the build's `_locales`
     (`ja`, `zh_TW`, `fr`, `hi`, `pt_BR`, `zh_CN`, `en`).
   - `playwrightLocale`: e.g. `ja-JP` (only affects `Intl`/formatters).
   - `htmlLang`: e.g. `ja`.
   - `voice`: `{ "provider": "edge", "name": "<edge voice>", "rate": "+4%",
     "pitch": "+0Hz", "say": { "name": "<say fallback>", "rate": <wpm> } }`.
3. Translate `stage`, `chapters`, `toasts`, `outro`, `narration`.
   - Keep HTML snippets (`<span class="kbd">`, `<strong>`, `<kbd>`) in stage,
     checklist, outro items. `stage.h1` and `outro.h1` are rendered as HTML
     too, so use `<br>` to place a deliberate line break.
   - The landing `stage` copy (brand, eyebrow, h1, lead, checklist) and its
     typography mirror slide 1 of `scripts/compose-store-screenshots.mjs`
     (en → `promo/screenshots/01-hero.png`, zh-CN →
     `promo/screenshots/zh-cn/01-hero.png`). When the store hero copy changes,
     update the locale JSON and `assets/stage.css` together so the video's
     0:00 frame stays consistent with the listing artwork. `--dry` enforces
     this via `scripts/hero-match.mjs`, which renders slide 1 from the compose
     script and fails on any copy, line-break, tick-icon, keycap or computed
     typography drift (the zh-CN lead's approved two-line wrap is allowlisted
     there).
   - Keep `{w}`, `{h}`, `{kb}` placeholders in `toasts`.
   - Keep UI selectors/assertions locale-independent (no text lookups).
   - `narration` entries may be a string (subtitle = TTS) or
     `{ "text": "<subtitle>", "tts": "<spoken form>" }` for symbols/numbers.
     Add `tag` + `tone` (`"free"`/`"pro"`/`"new"`) to show the tier chip inside
     the subtitle bar, e.g. `{ "text": "...", "tag": "Pro", "tone": "pro" }`.
     Do not add a separate caption sentence that repeats the narration.
4. Run `--dry`. Fix layout overflows (subtitle >2 lines, tag clipped,
   outro overflow) by shortening text; adjust `body.lang-*` CSS only if needed.
5. Record, inspect frames, verify duration is still ~60 s.

## Publishing steps (after user confirmation)

1. Upload `<name>.mp4` to YouTube; set title/description in the video language;
   upload the matching `<name>.srt`/`.vtt` as subtitles; pick `<name>-poster.png`.
2. Chrome Web Store dashboard → Store listing → per-language listing → Promo
   video: paste the YouTube URL (replace the old global video only after
   confirming with the user).
3. Keep the local MP4/SRT/poster alongside the session deliverables; the
   reproducible command is in `SKILL.md`.
