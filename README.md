# Sonivestigia Analysis

Part of the [Sonivestigia Project](https://sai8951.github.io/sonivestigia-project/).

An interactive audio analysis and visualization workbench for [Sonivestigia](https://github.com/sai8951/sonivestigia), with synchronized playback, acoustic feature inspection, and algorithm validation.

**Status: Working local prototype — not yet released.**

## Purpose

Sonivestigia Analysis is designed to support the development, evaluation, and refinement of Sonivestigia, an audio analysis library.

By synchronizing audio playback with multiple acoustic feature visualizations on a shared timeline, the workbench aims to make it possible to directly examine the relationship between audible phenomena and their computational representations.

The goal is not merely to visualize sound, but to understand how sound is interpreted by analysis algorithms.

## Intended Use Cases

- Exploratory analysis of real-world audio recordings
- Inspection of acoustic features and detected events
- Investigation of false positives, false negatives, and detection timing
- Algorithm development, debugging, and refinement
- Evaluation using synthetic and real-world audio
- Comparison of analysis parameters and algorithm versions
- Creation of annotated reference datasets
- Research in acoustics and digital signal processing

The workbench is intended to be applicable to a broad range of audio sources, including speech, singing, musical instruments, environmental sounds, and potentially biomedical acoustic signals.

## Current Features

- Local audio and supported video file loading, drag and drop, and microphone input.
- Sonivestigia Omnia 0.2.0 analysis in a Web Worker using bundled Pyodide and NumPy; batch and streaming analysis of the same PCM.
- PCM waveform, level, eight-band power and share, spectral centroid, flatness, spectral change, rise, score, and detected attack positions on a shared timeline.
- Synchronized playback cursor, click-to-seek, zoom, and draggable time-range selection.
- Playback at 0.25×, 0.5×, 0.75×, 1×, 1.5×, and 2×, with optional pitch preservation.
- Playback gain from −24 to +24 dB in 3 dB steps, with one-tap reset to 0 dB; applies to both pitch modes. New recordings reset the gain. Positive gain may clip.
- Optional loop playback of the selected range, including the full recording. Looping and pitch preservation are enabled by default.
- User-initiated export of microphone PCM as mono IEEE float32 WAV.
- Japanese and English interface.

## Getting Started

From the repository root, start a local HTTP server (Python 3 is sufficient):

```sh
python3 -m http.server 8147 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8147/ in a browser. No Python package installation is needed for browser analysis. Microphone access requires browser permission and a secure context (localhost is supported).

Choose a file or use the microphone. After analysis, select a time range using the lower range control, seek using the upper control or a plot, and adjust playback speed, playback volume, pitch preservation, and looping as needed. The full-range button resets the range without changing the loop setting.

## Analysis and Limitations

The bundled engine uses Omnia with `outputs=None`, an internal sample rate of 22,050 Hz, 1024/512-sample Hann windows, and a 256-sample hop. Input channels are averaged to mono. Decoding and supported codecs depend on the browser; the original sample rate and channel count may be unknown. Microphone processing is requested with automatic gain control, noise suppression, and echo cancellation disabled, but hardware processing cannot be ruled out.

Playback controls do not modify the analysis PCM or feature arrays. Pitch-preserved playback at non-unit speeds uses browser media playback of an in-memory WAV of the selected interval. Pitch accuracy and acoustic continuity at loop boundaries have not been quantitatively validated. The playback cursor follows browser playback clocks, not measured physical audio output.

Audio and results are held in device memory, not uploaded to a server. Long recordings require increasing memory; mobile and multi-hour limits have not been established. This is an exploratory workbench, not a validated clinical or source-classification tool.

## Validation

On 2026-12-26, Chromium 159.0.8154.113 and Playwright WebKit 27.2 passed playback-control tests, including all six speeds, loop/stop behavior, pitch-mode switching, and resizing. Batch and stream outputs matched within each browser for 10-second and 300-second synthetic inputs. Microphone PCM, exported WAV PCM, reloaded PCM, and all eleven analysis output arrays matched in the tested recordings in both browsers.

The playback-gain checks can be run with `node tests/gain-unit.cjs` (mock Web Audio) and `node tests/gain.cjs chromium webkit` (real browser and the existing `build/test.wav` fixture).

See [validation notes (Japanese)](docs/validation.md) for conditions, results, and limitations. Playwright WebKit results do not establish compatibility with all Safari versions or devices.

## Roadmap

- Sonivestigia Mono integration, F0 contours, spectrograms, and event-level inspection.
- Interactive parameter adjustment and comparisons across configurations and engine versions.
- Manual annotation, reference comparison, and quantitative evaluation.
- Machine-readable analysis and annotation export.
- Support for future Sonivestigia modules.

## Design Principles

### Shared Timeline

All time-dependent visualizations should use a common temporal reference, allowing acoustic phenomena and computational results to be examined simultaneously.

### Separation of Concerns

Sonivestigia provides the audio analysis algorithms.

Sonivestigia Analysis provides the interactive environment for observing, evaluating, and investigating their results.

Analysis algorithms should not be independently reimplemented within the workbench.

### Reproducibility

Analysis results should be traceable to the input audio, Sonivestigia version, and analysis configuration used to generate them.

### Modularity and Extensibility

The workbench should accommodate new acoustic features, event types, and analysis modules as Sonivestigia evolves.

### Local-First Processing and Privacy

Audio recordings and analysis results should be processed locally by default, without requiring external uploads.

Private recordings, sensitive data, and unpublished research datasets should not be committed to the repository.

## Related Projects

- [Sonivestigia](https://github.com/sai8951/sonivestigia) — Audio analysis library and computational foundation.
- [Vox Picta](https://github.com/sai8951/vox-picta) — Artistic transformation of vocal performances into paintings.
- [Sonus Pictus](https://github.com/sai8951/sonus-pictus) — Artistic exploration and visualization of sound.

## About the Creator

Created by Sayaka Iwano ([@sai8951](https://github.com/sai8951)), a former cell biologist, AI engineer, and artist working at the intersection of science, technology, and art.

## License

MIT License.
