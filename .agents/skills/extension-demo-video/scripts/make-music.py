#!/usr/bin/env python3
"""Synthesize an original, copyright-free ambient music bed for demo videos.

Only the Python standard library is required (no numpy, no samples, no network).
The result is a warm pad + soft plucked arpeggio + sub bass in C major, written
as 44.1 kHz stereo 16-bit WAV with a fade-in and fade-out, peak-normalized so the
mixer script can set the final level relative to the voiceover.

Usage:
  python3 make-music.py --duration 64.5 --out /tmp/music.wav
"""

import argparse
import array
import math
import random
import wave

SR = 44100

# Two bars per chord at 92 BPM (~5.22 s), a gentle I-vi-IV-V-style loop.
PROGRESSION = [
    # (bass Hz, pad chord tones Hz)
    (87.31, [174.61, 220.00, 261.63, 329.63, 392.00]),   # Fmaj9
    (130.81, [130.81, 164.81, 196.00, 246.94, 293.66]),  # Cmaj9
    (110.00, [220.00, 261.63, 329.63, 392.00, 493.88]),  # Am9
    (98.00, [196.00, 246.94, 293.66, 329.63, 440.00]),   # G6/9
]


def write_wav(path, left, right):
    peak = max(max(abs(v) for v in left), max(abs(v) for v in right), 1e-9)
    scale = 0.30 / peak * 32767.0
    n = len(left)
    data = array.array("h", [0]) * (n * 2)
    for i in range(n):
        l = int(left[i] * scale)
        r = int(right[i] * scale)
        data[2 * i] = 32000 if l > 32000 else (-32000 if l < -32000 else l)
        data[2 * i + 1] = 32000 if r > 32000 else (-32000 if r < -32000 else r)
    with wave.open(path, "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(data.tobytes())


def add_pad_segment(left, right, start, length, tones, amp):
    """Slow-attack, slow-release chorus pad for one chord."""
    attack = min(1.4, length * 0.3)
    release = min(1.6, length * 0.32)
    two_pi = 2.0 * math.pi
    for idx, freq in enumerate(tones):
        detune = 1.0 + (idx - 2) * 0.0009
        phase_r = two_pi * freq * detune / SR
        phase_l = two_pi * freq * (1.0 - (idx - 2) * 0.0007) / SR
        phase_o = two_pi * freq * 2.0 / SR
        for i in range(length):
            t = i / SR
            if t < attack:
                env = 0.5 - 0.5 * math.cos(math.pi * t / attack)
            elif t > length - release:
                env = 0.5 - 0.5 * math.cos(math.pi * (length - t) / release)
            else:
                env = 1.0
            shimmer = 0.82 + 0.18 * math.sin(two_pi * 0.11 * t + idx)
            fundamental = math.sin(phase_l * i + idx * 1.3)
            fundamental_r = math.sin(phase_r * i + idx * 0.7)
            octave = 0.22 * math.sin(phase_o * i + idx)
            gain = amp * env * shimmer
            left[start + i] += (fundamental + octave) * gain
            right[start + i] += (fundamental_r + octave * 0.9) * gain


def add_note(left, right, start, length, freq, amp, pan, decay=5.2, echo=True):
    """Plucked sine/triangle-like note with exponential decay."""
    two_pi = 2.0 * math.pi
    w1 = two_pi * freq / SR
    w2 = two_pi * freq * 2.0 / SR
    w3 = two_pi * freq * 3.0 / SR
    end = min(len(left), start + length)
    gl = amp * (1.0 - pan * 0.55)
    gr = amp * (0.55 + pan * 0.45)
    for i in range(end - start):
        t = i / SR
        attack = min(1.0, t / 0.012)
        env = attack * math.exp(-decay * t)
        v = math.sin(w1 * i) + 0.28 * math.sin(w2 * i) + 0.09 * math.sin(w3 * i)
        left[start + i] += v * env * gl
        right[start + i] += v * env * gr * 0.96
    if echo:
        delay = int(0.489 * SR)
        echo_start = start + delay
        echo_end = min(len(left), echo_start + length)
        for i in range(echo_end - echo_start):
            t = i / SR
            env = math.exp(-decay * (t + 0.05))
            v = math.sin(w1 * i) + 0.2 * math.sin(w2 * i)
            left[echo_start + i] += v * env * amp * 0.20 * (0.55 + pan * 0.45)
            right[echo_start + i] += v * env * amp * 0.20 * (1.0 - pan * 0.55)


def add_bass(left, right, start, length, freq, amp):
    two_pi = 2.0 * math.pi
    w1 = two_pi * freq / SR
    w2 = two_pi * freq * 2.0 / SR
    end = min(len(left), start + length)
    for i in range(end - start):
        t = i / SR
        env = min(1.0, t / 0.03) * (0.68 + 0.32 * math.exp(-2.2 * t))
        release = min(1.0, (end - start - i) / (0.05 * SR))
        v = (math.sin(w1 * i) + 0.26 * math.sin(w2 * i)) * env * release * amp
        left[start + i] += v
        right[start + i] += v


def synthesize(duration, bpm=92, seed=7):
    rng = random.Random(seed)
    n = int(round(duration * SR)) + 1
    left = array.array("d", [0.0]) * n
    right = array.array("d", [0.0]) * n

    beat = 60.0 / bpm
    bar = beat * 4.0
    chord_len = bar * 2.0
    chord_samples = int(round(chord_len * SR))
    overlap = int(0.18 * SR)

    # 1) Warm chord pad, overlapping cross-fades between chords.
    events = []
    idx = 0
    pos = 0
    while pos < n:
        bass_hz, tones = PROGRESSION[idx % len(PROGRESSION)]
        seg_len = min(chord_samples + overlap, n - pos)
        events.append((pos, seg_len, idx, bass_hz, tones))
        pos += chord_samples
        idx += 1
    for start, seg_len, chord_idx, _bass, tones in events:
        add_pad_segment(left, right, start, seg_len, tones, 0.055)

    # 2) Sub bass, one soft note per half bar.
    for start, seg_len, _chord_idx, bass_hz, _tones in events:
        half = int(bar * SR)
        for offset in range(0, seg_len, half):
            add_bass(left, right, start + offset, min(half, seg_len - offset), bass_hz, 0.10)

    # 3) Plucked arpeggio in eighth notes, gently varied.
    patterns = [
        [0, 2, 1, 3, 2, 4, 3, 2],
        [0, 1, 2, 3, 4, 3, 2, 1],
        [0, 2, 3, 1, 4, 2, 3, 1],
    ]
    eighth = beat / 2.0
    total_eighths = int(duration / eighth)
    for step in range(total_eighths):
        start = int(round(step * eighth * SR))
        if start >= n - 1:
            break
        chord_idx = int((step * eighth) // chord_len) % len(PROGRESSION)
        _bass, tones = PROGRESSION[chord_idx]
        pattern = patterns[(chord_idx + step // 16) % len(patterns)]
        tone_idx = pattern[step % 8]
        if step % 16 in (7, 15):
            continue  # breathing space at phrase ends
        freq = tones[tone_idx] * 2.0
        if step % 32 in (0, 16):
            freq = tones[0] * 2.0
        pan = 0.25 if step % 2 == 0 else 0.78
        velocity = 0.032 + rng.random() * 0.008
        note_len = int(min(1.1, eighth * 3.2) * SR)
        add_note(left, right, start, note_len, freq, velocity, pan)

    # 4) Gentle master fades.
    fade_in = int(1.0 * SR)
    fade_out = int(2.4 * SR)
    for i in range(min(fade_in, n)):
        g = i / fade_in
        left[i] *= g
        right[i] *= g
    for i in range(min(fade_out, n)):
        g = i / fade_out
        left[n - 1 - i] *= g
        right[n - 1 - i] *= g

    return left, right


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--duration", type=float, required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--bpm", type=float, default=92.0)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()
    duration = max(4.0, args.duration + 0.3)
    left, right = synthesize(duration, bpm=args.bpm, seed=args.seed)
    write_wav(args.out, left, right)
    print(f"music: {args.out} ({duration:.1f}s, original synth, peak-normalized)")


if __name__ == "__main__":
    main()
