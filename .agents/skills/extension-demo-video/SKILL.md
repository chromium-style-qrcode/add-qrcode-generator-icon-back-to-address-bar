---
name: extension-demo-video
description: >
  Produce or update a localized, narrated, subtitled product demo video of this
  Chrome extension (QR Code Generator 2.0) by driving the real built MV3
  extension with Playwright page.screencast inside a staged Chrome-like frame,
  then adding Edge neural TTS voiceover, burned-in + SRT/VTT subtitles, and an
  original synthesized music bed. Use when asked to record, re-record, localize
  (zh-CN, en, ...), add narration/music/subtitles to, or refresh the Chrome Web
  Store / V2EX / YouTube promo demo video.
---

# Extension Demo Video (QR Code Generator 2.0)

One command records a complete localized promo video from the **real built
extension** (`.output/chrome-mv3`): a 1280×800 staged Chrome browser wraps the
actual popup and options pages; every feature is exercised with real clicks,
downloads, decodes and storage assertions. Edge neural TTS (`edge-tts`, no API
key) records the voiceover, `ffmpeg` mixes it with an original synthesized music
bed (ducked under speech), and Playwright's screencast API captures the
burned-in subtitles frame by frame.

## Deliverables

Running `record-demo.mjs` with `--out-dir <dir>` writes:

| File | Content |
|------|---------|
| `<name>.mp4` | H.264 yuv420p 1280×800 30 fps + AAC 44.1 kHz stereo, loudness-normalized (−16 LUFS), faststart — upload this |
| `<name>.webm` | Original Playwright VP9 screencast (silent master) |
| `<name>-poster.png` | 1280×800 RGB poster frame at the hero subtitle |
| `<name>.srt` / `<name>.vtt` | Subtitle tracks matching the voiceover and burned-in subtitles |

Default `<name>` is `qr-code-generator-2.0-demo-<lang>`. Save outputs in the
session folder (or the user's requested folder), not in the repo.

## Prerequisites

- `pnpm build` in the repo (script copies `.output/chrome-mv3` to a temp dir;
  the real build and source tree are never modified).
- `pnpm exec playwright install chromium` (once; Playwright 1.66+ channel
  `chromium` supports `page.screencast`).
- **Edge neural TTS** for the voiceover: install once with
  `uv tool install edge-tts` (or `pipx install edge-tts` / `pip install edge-tts`);
  the script also falls back to `uvx --quiet edge-tts` if `edge-tts` is not on
  PATH. Requires network access only while synthesizing the 18 clips; no API
  key or account. Default voices: `zh-CN-XiaoxiaoNeural` (zh-CN, warm female)
  and `en-US-AvaNeural` (en-US, warm female) — same brand persona in both
  languages.
- Offline fallback: macOS `say` (`--tts say`) with `Tingting` (zh-CN) /
  `Samantha` (en-US). Check installed voices with `say -v '?'`. Robotic
  compared with neural voices; only use when offline is unavoidable.
- `ffmpeg` / `ffprobe` (H.264, AAC, loudnorm, volumedetect) and `python3`
  (standard library only; audio scripts use no third-party packages).
- No external music/sound assets are needed (the bed is synthesized locally).

## Commands

Run from the repo root:

```bash
pnpm build
# Chinese UI + Chinese voiceover + Chinese subtitles + music:
node .agents/skills/extension-demo-video/scripts/record-demo.mjs \
  --lang zh-CN --out-dir /path/to/session-folder
# English version:
node .agents/skills/extension-demo-video/scripts/record-demo.mjs \
  --lang en --out-dir /path/to/session-folder
# Fast interaction + layout check (no recording, no TTS):
node .agents/skills/extension-demo-video/scripts/record-demo.mjs --lang zh-CN --dry
```

Other flags: `--name <basename>`, `--tts edge|say`, `--voice <name>`,
`--rate <value>` (Edge: `+4%`; say: wpm), `--pitch <value>` (Edge),
`--no-audio` (silent video + subtitles), `--no-music` (voice only).
Example offline fallback: `--lang zh-CN --tts say --voice Tingting --rate 212`.

Always dry-run a new/changed locale first. A full run takes ~1.5–2 minutes
(~15 s synthesizing music + ~60 s recording + ~10 s mixing).

## Files

```
.agents/skills/extension-demo-video/
  SKILL.md                     ← this playbook
  assets/stage.html|css|js     ← 1280×800 mock Chrome frame + popup/options iframes,
                                 cursor, focus ring, the single subtitle bar (with
                                 Free/Pro tag chip), chapters, toast, outro; fills text
                                 from locale JSON
  locales/en.json, zh-CN.json  ← ALL on-screen copy, chapters, subtitles,
                                 narration (text + optional TTS pronunciation override)
                                 and voice settings
  scripts/record-demo.mjs      ← orchestrator: TTS → Playwright storyboard/assertions →
                                 SRT/VTT → music → mix → mux → ffprobe/volume verification
  scripts/hero-match.mjs       ← hard guard: renders slide 1 of scripts/compose-store-screenshots.mjs
                                 and fails the run if the stage's 0:00 hero copy, line
                                 breaks, tick icons, keycaps or key typography drift
  scripts/make-music.py        ← original copyright-free ambient bed (pure Python synth)
  scripts/mix-audio.py         ← places TTS clips on the timeline, ducks music, mixes
  references/localization.md   ← language tiers, extension/CWS/YouTube publishing matrix
```

## How it works

1. **Locale forcing.** The temp extension copy keeps only
   `_locales/<extensionLocale>` and patches `manifest.default_locale` to it, so
   `chrome.i18n` renders that UI language regardless of the host OS language.
   (Playwright's `locale` option and `--lang` do **not** change `chrome.i18n`
   on macOS — verified.)
2. **Voice first.** Each narration cue is synthesized with Edge neural TTS
   (`edge-tts --voice ... --rate=+4% --write-media cue.mp3`, retried up to 4
   times), then `ffmpeg` trims leading/trailing silence
   (`silenceremove` + `areverse`) and converts to 44.1 kHz mono WAV; its
   duration is known before recording. Optional `{"text": "...", "tts": "..."}`
   objects keep readable subtitles while giving TTS a natural spoken form
   (`1×` → "one times"/"一倍", `2.0` → "二点零"). `--tts say` swaps in macOS
   `say` without changing anything else.
3. **Narration-driven pacing.** `narrate(id, action)` shows the subtitle bar,
   checks it fits, runs the visual actions, then holds until the voice clip
   plus gap has elapsed. Chapter cards stay visible for the chapter narration.
   Visuals run *inside* the voice window, so the video is not narration + dead
   time. Toasts are shown **after** the cue ends so they never collide with
   subtitles.
4. **Subtitles only (no second caption).** Subtitles are rendered in `#subtitle`
   during recording (burned in) and exported as SRT/VTT from the exact recorded
   times. That bar is the ONLY bottom text overlay: what the voice says is what
   the viewer reads, so no separate feature caption may repeat/reword it. The
   Free/Pro tier is a small tag chip inside the bar (`narration[id].tag/tone`).
   The subtitle has **no background box**: 26–27px bold white glyphs with a dark
   stroke + soft shadow (`-webkit-text-stroke` + `paint-order: stroke fill`) so
   they read on both the light browser scene and dark chapter/outro scenes.
   Displayed subtitles and SRT/VTT drop the sentence-final period
   (`。`/`.`), while the TTS text keeps its own punctuation for intonation.
   Cues are capped at two lines; the bar sits at `bottom: 92px` (above video
   player controls), and assertions fail the run if a `#caption` element exists
   or the subtitle has a background/box-shadow.
5. **Music + mix.** `make-music.py` synthesizes a C-major pad + pluck arpeggio
   + sub bass. `mix-audio.py` places each TTS WAV at its cue start, builds a
   20 ms RMS envelope and ducks the music ~58% under speech, then fades out.
   `ffmpeg loudnorm=I=-16:TP=-1.5:LRA=11` normalizes the final AAC track.
6. **Verification.** `record-demo.mjs` asserts: real downloads (4× PNG is
   exactly 4× canvas, SVG embeds the logo, ZIP has 4 PNGs), decoded URL equals
   the encoded one, history contains only final generated values (no partial
   input), all layout boxes fit 1280×800, subtitles never overlap the compare
   card/toast/chapter/outro content and stay above the bottom 88px player-control
   safe area, no duplicate caption overlay exists, subtitles have no background
   box and no trailing period,
   cue windows never overlap, final MP4 is h264 1280×800 30 fps + aac 44.1 kHz
   stereo with matching duration and non-silent volume. Before recording it
   also renders the Chrome Web Store hero screenshot's slide 1 from
   `scripts/compose-store-screenshots.mjs` (`heroReferenceHtml`) and asserts the
   stage's landing hero has identical brand/eyebrow/headline/lead/checklist
   copy, headline line breaks, 4 blue tick icons, keycap styling and key
   computed typography (`scripts/hero-match.mjs`). Fix the locale JSON and
   `assets/stage.css` rather than relaxing the guard.

## Storyboard

| Cue | Visual | Real assertion |
|-----|--------|----------------|
| `intro` | Chapter 1 card | chapter overlay fits |
| `hero` | Cursor → toolbar icon → tooltip → click → popup opens; hero subtitle with Free tag | popup shows 450×450 QR for landing URL; history has 1 entry |
| `live` | Clear input, type `https://example.com/hello-world`, QR regenerates | history gains exactly 1 clean entry (no prefixes) |
| `styleIntro` | Chapter 2 card | — |
| `styleControls` | Options scene: module `squares`, locator `square`, foreground `#1a73e8` | — |
| `styleLogo` | Upload custom logo, Save | `chrome.storage.sync` has saved style; live preview canvas turns blue |
| `exportIntro` | Chapter 3 card | — |
| `exportPng` | Caret → download menu → PNG 4× | download `...@4x.png`, 1800×1800 = canvas × 4; toast after cue |
| `exportSvg` | SVG button | `qrcode.svg` starts `<svg`, contains `<image>` logo; toast |
| `proIntro` | Chapter 4 card | — |
| `batch` | Batch tab → 4 lines → ZIP | `qrcodes.zip` with `qrcode_001..004.png`; toast |
| `history` | History tab, search `example` | exactly 4 matching entries |
| `vcard` | Contact form: Alex Chen, +1 555 0100, alex@example.com, Acme Studio | history top entry is the final vCard only |
| `event` | Calendar event: Product Launch, 20261218T100000–110000, Online | history top entry is the final VEVENT only |
| `decode` | Decode tab → choose image → upload generated PNG | decoded text equals `https://example.com/decode-me` |
| `decodeBack` | Generate QR | history top equals decoded URL, canvas restored |
| `outro1`, `outro2` | Dark outro: Free/Pro cards + CTA + store URL | columns/footer fit and do not overlap; subtitles clear footer |

## Editing the demo

- **Copy / translation / voice**: edit `locales/<lang>.json` only. Every
  visible string in the stage, chapters, outro, toasts and subtitles/narration
  lives there. Add a new locale by copying `en.json`, changing `lang`,
  `extensionLocale` (must match a `_locales/<dir>` in the build, e.g. `zh_TW`,
  `ja`, `fr`, `hi`, `pt_BR`), `playwrightLocale`, `htmlLang`, voice, and the
  copy.
- **Pacing**: `narrate(..., { gap })` (post-speech hold, default 260 ms),
  chapter hold formula in `chapterWithNarration`, final outro hold (1600 ms).
  Keep total ≤ ~60 s where possible by trimming narration text, not by cutting
  assertions.
- **New feature**: add a narration key to every locale JSON (optional `tag`/`tone`
  for the Free/Pro chip), add one
  `await narrate('cueId', async () => { ...real interactions + assertions...
  })` block in storyboard order, and add the cue id to `NARRATION_IDS`.
- **New chapter card**: add `chapters.<key>` + narration cue and call
  `chapterWithNarration('<key>', '<cueId>')`.
- **Stage layout**: `assets/stage.css`; the subtitle sits at `bottom: 92px`
  (`width: max-content; max-width: 1120px` so `left: 50%` doesn't cap it at half
  the stage and wrap English lines early), with transparent background and no
  shadow box. The landing compare card moved to `top: 530px` (absolute bottom
  ~652px, clear of the subtitle top ~672px and the hero copy bottom ~604px).
  Toast at `bottom: 86px` (right) is only shown while no subtitle is visible.
  CJK font stacks/adjustments use `body.lang-zh` / `body.lang-ja`.
- **Never add a second bottom caption.** A separate feature-caption pill next to
  the narration subtitle duplicated the same message on screen (and the pill at
  `bottom: 18px` was hidden behind YouTube/CWS player controls). Keep one text
  overlay; put tier/status in the subtitle tag chip.
- **Subtitle look.** No background color/pill — plain bold white text outline
  (`-webkit-text-stroke: 3.5px rgba(8,13,24,.9)` + `paint-order: stroke fill` +
  soft `text-shadow`) works over light, dark and busy scenes. Keep the stroke
  behind the fill (`paint-order`), otherwise glyphs turn into dark blobs.
  Subtitles never end with `。` or `.`; `stripTrailingPeriod` handles this at
  display time and the TTS clips are unaffected.

## Hard-won pitfalls (do not regress)

- **Locale-independent selectors.** Extension UI language varies by host. Use
  structure: tab buttons `div.flex.gap-1.border-b > button` (0 Link/Text,
  1 Batch, 2 Decode, 3 History), form inputs `div.flex.flex-col.gap-2 > input`
  (vCard: first, last, phone, email, organization; event: title, start, end,
  location), scan view first button = choose image, last = generate QR, batch
  button = `textarea + div button`, history search = `input.chromium-input`.
  Download menu items are `menuitemradio` (3rd is `PNG 4×`); Pro SVG button has
  exact accessible name `SVG`.
- **Options Save vs Deactivate.** On Pro the license row is
  `div.mt-3.flex.items-center.gap-3 > button` and also matches
  `div.flex.gap-3 > button`; `.last()` clicks **Deactivate** and breaks saving.
  Always use `div.flex.gap-3:not(.mt-3) > button` and assert count = 2.
- **Clean history after popup iframe loads.** The popup auto-fills the active
  tab (the stage page), generating and recording a stage URL. Let that settle,
  `chrome.storage.local.remove('history')`, then clear the input, wait for the
  240×240 empty canvas and fill `HERO_URL`. Expect exactly `[HERO_URL]`.
- **History pollution regression.** The app records history only when the
  generated QR's text equals current input. The script asserts 7 entries after
  typing (6 seeded + final), 4 `example` matches, and final-only vCard/event
  entries. Keep those assertions.
- **Canvas "old QR" races.** After clearing the input, wait until canvas is
  240×240 before typing; after filling forms, wait >300 ms for the debounce
  plus `!document.querySelector('.animate-spin')`, then assert history.
- **Frame access.** `frameLocator` lacks `waitForFunction`; get real frames
  with `stage.frames().find(f => f.url().includes('popup.html' |
  'configuration.html'))` for `waitForFunction`/`evaluate`, and use
  `frameLocator` for locators. `locator.boundingBox()` inside iframes already
  returns top-level coordinates for the custom cursor overlay.
- **Dry mode.** `--dry` scales action waits by 0.02 but CSS transitions stay
  real-time, so the subtitle helper adds a real settle wait in dry mode.
  Dry mode checks selectors, storage, downloads, decode and layout boxes; it is
  not a substitute for inspecting final MP4 frames.
- **Music must not be fetched.** `make-music.py` is an original procedural
  composition (no samples, no third-party assets), safe for YouTube/CWS.
- **ffmpeg build may lack libass/drawtext.** Burn subtitles in the HTML stage
  (as done here) and export SRT/VTT; do not rely on `subtitles=`/`drawtext`.
- **Voice quality & consistency.** Prefer Edge neural voices over `say`;
  `Tingting`/`Samantha` sound noticeably robotic and make mixed
  Chinese/English tech terms (PNG, SVG, ZIP, Pro) feel disjointed. Keep one
  warm-female persona per language (`zh-CN-XiaoxiaoNeural` +
  `en-US-AvaNeural`) and use native locale voices rather than a multilingual
  voice for the main render (native voices have the best accent). Locale JSON
  `voice.provider: "edge"` stores `name`, `rate` (`"+4%"` string), `pitch`,
  and a `say` fallback block.
- **Edge TTS silence.** Edge clips include ~0.2 s leading and 0.3–0.6 s
  trailing silence; always trim it before probing duration, otherwise
  subtitles lag the voice and pacing balloons.
- **Voice durations.** TTS duration drives pacing; after editing narration,
  rerun a non-dry recording (or probe the cues) and confirm total runtime.

## Verification checklist before handing off

1. `pnpm test` stays green (unit + e2e, including `tests/e2e/history.spec.ts`).
2. `--dry` passes for every locale you touched (it asserts subtitle transparency, no trailing period, tag containment, safe-area fit and that the landing hero matches the store hero screenshot; look for `hero match: <lang> matches store screenshot slide 1`).
3. Non-dry run prints `verified: h264 1280x800 30fps, ... aac 44.1k stereo` and
   audio loudness within range; check `ffprobe` shows one video + one audio
   stream and the SRT cue count equals narration cues.
4. Spot-check rendered frames with `ffmpeg -ss <t> -i <mp4> -frames:v 1 ...` at
   each chapter, a subtitle line, a toast and the outro; confirm Chinese text
   is not clipped and subtitles are readable.
5. Deliver MP4 + poster + SRT/VTT + reproducible command. If the user asks to
   upload to YouTube or update the Chrome Web Store listing, confirm first:
   CWS accepts only a **YouTube URL** for the promo video and the field is
   per-language. See `references/localization.md`.
