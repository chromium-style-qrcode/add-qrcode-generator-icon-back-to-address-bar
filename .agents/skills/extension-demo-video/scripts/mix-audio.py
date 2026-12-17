#!/usr/bin/env python3
"""Mix pre-generated voiceover cues with the music bed and duck the music.

Inputs:
  --timeline  JSON list of cues: [{"id", "startMs", "endMs", "audio"}, ...]
              `audio` is a 44.1 kHz mono 16-bit WAV produced by macOS `say` + ffmpeg.
  --music     44.1 kHz stereo 16-bit WAV produced by make-music.py.
  --duration  Video duration in seconds; the mix is trimmed/zero-padded to it.
  --out       Output stereo 16-bit WAV (44.1 kHz).

The music is ducked smoothly whenever the voice is active, so narration stays
intelligible without manually riding faders. Only the standard library is used.

Usage:
  python3 mix-audio.py --timeline timeline.json --music music.wav \
      --duration 61.2 --out mix.wav
"""

import argparse
import array
import json
import math
import wave

SR = 44100
BASE_MUSIC_GAIN = 0.27
DUCK_DEPTH = 0.58
VOICE_GAIN = 0.95


def read_wav(path):
    with wave.open(path, "rb") as wav:
        channels = wav.getnchannels()
        width = wav.getsampwidth()
        rate = wav.getframerate()
        frames = wav.readframes(wav.getnframes())
    if width != 2:
        raise ValueError(f"{path}: expected 16-bit PCM, got {width * 8}-bit")
    if rate != SR:
        raise ValueError(f"{path}: expected {SR} Hz, got {rate}")
    data = array.array("h")
    data.frombytes(frames)
    if channels == 1:
        left = array.array("d", (v / 32768.0 for v in data))
        return left, left
    left = array.array("d", (data[i] / 32768.0 for i in range(0, len(data), 2)))
    right = array.array("d", (data[i] / 32768.0 for i in range(1, len(data), 2)))
    return left, right


def write_wav(path, left, right):
    n = len(left)
    data = array.array("h", [0]) * (n * 2)
    for i in range(n):
        l = int(left[i] * 32767.0)
        r = int(right[i] * 32767.0)
        data[2 * i] = 32000 if l > 32000 else (-32000 if l < -32000 else l)
        data[2 * i + 1] = 32000 if r > 32000 else (-32000 if r < -32000 else r)
    with wave.open(path, "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(data.tobytes())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--timeline", required=True)
    parser.add_argument("--music", default="")
    parser.add_argument("--no-music", action="store_true")
    parser.add_argument("--duration", type=float, required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()

    with open(args.timeline, "r", encoding="utf-8") as fh:
        cues = json.load(fh)

    n = int(round(args.duration * SR))
    voice = array.array("d", [0.0]) * n

    placed = 0
    for cue in cues:
        audio_path = cue.get("audio")
        if not audio_path:
            continue
        mono, _ = read_wav(audio_path)
        start = int(round(cue["startMs"] * SR / 1000.0))
        if start >= n:
            continue
        length = min(len(mono), n - start)
        for i in range(length):
            voice[start + i] += mono[i] * VOICE_GAIN
        placed += 1

    if args.no_music or not args.music:
        music_l = array.array("d", [0.0]) * n
        music_r = array.array("d", [0.0]) * n
    else:
        music_l, music_r = read_wav(args.music)
        if len(music_l) < n:
            pad = array.array("d", [0.0]) * (n - len(music_l))
            music_l.extend(pad)
            music_r.extend(pad)

    # Voice activity envelope in 20 ms blocks -> smooth ducking gain.
    block = int(0.02 * SR)
    blocks = (n + block - 1) // block
    duck = array.array("d", [0.0]) * blocks
    env = 0.0
    for b in range(blocks):
        s = b * block
        e = min(n, s + block)
        if e <= s:
            break
        acc = 0.0
        for i in range(s, e):
            v = voice[i]
            acc += v * v
        rms = math.sqrt(acc / (e - s))
        target = max(0.0, min(1.0, (rms - 0.012) / 0.05))
        rate = 0.22 if target > env else 0.045
        env += (target - env) * rate
        duck[b] = env

    # Mix music (with ducked gain) + voice, plus a short safety fade-out.
    out_l = array.array("d", [0.0]) * n
    out_r = array.array("d", [0.0]) * n
    gain_prev = BASE_MUSIC_GAIN
    for b in range(blocks):
        s = b * block
        e = min(n, s + block)
        if e <= s:
            break
        gain_next = BASE_MUSIC_GAIN * (1.0 - DUCK_DEPTH * duck[b])
        span = e - s
        for i in range(s, e):
            frac = (i - s) / span
            g = gain_prev + (gain_next - gain_prev) * frac
            out_l[i] = voice[i] + music_l[i] * g
            out_r[i] = voice[i] + music_r[i] * g
        gain_prev = gain_next

    fade_out = int(1.1 * SR)
    for i in range(min(fade_out, n)):
        g = i / fade_out
        out_l[n - 1 - i] *= g
        out_r[n - 1 - i] *= g
    fade_in = int(0.15 * SR)
    for i in range(min(fade_in, n)):
        g = i / fade_in
        out_l[i] *= g
        out_r[i] *= g

    peak = max(max(abs(v) for v in out_l), max(abs(v) for v in out_r), 1e-9)
    if peak > 0.98:
        k = 0.98 / peak
        for i in range(n):
            out_l[i] *= k
            out_r[i] *= k

    write_wav(args.out, out_l, out_r)
    print(f"mix: {args.out} ({args.duration:.2f}s, {placed} voice cues, peak {min(peak, 0.98):.2f})")


if __name__ == "__main__":
    main()
