# Sonivestigia Analysis

An interactive audio analysis and visualization workbench for [Sonivestigia](https://github.com/sai8951/sonivestigia), with synchronized playback, acoustic feature inspection, and algorithm validation.

**Status: Early development — not yet released.**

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

## Planned Features

### Phase 1 — Synchronized Audio Inspection

- [ ] Audio file loading and playback
- [ ] PCM waveform visualization
- [ ] Shared time axis across all visualizations
- [ ] Synchronized playback cursor across the waveform and feature plots
- [ ] Click-to-seek interaction
- [ ] Synchronized zooming and scrolling
- [ ] Time-range selection and loop playback

### Phase 2 — Acoustic Feature Visualization

- [ ] Integration with Sonivestigia Mono
- [ ] Integration with Sonivestigia Omnia
- [ ] Fundamental frequency (F0) contours
- [ ] Amplitude and energy profiles
- [ ] Spectral feature visualization
- [ ] Spectrogram visualization
- [ ] Attack and onset detection results
- [ ] Detected event visualization
- [ ] Event-level feature inspection
- [ ] Support for future Sonivestigia analysis modules

### Phase 3 — Algorithm Development and Evaluation

- [ ] Interactive analysis parameter adjustment
- [ ] Reanalysis with modified parameters
- [ ] Diagnostic visualization of intermediate analysis results
- [ ] Comparison of analysis results across parameter configurations
- [ ] Comparison across Sonivestigia versions
- [ ] Manual event annotation
- [ ] Reference annotation and detected event comparison
- [ ] Quantitative evaluation of detection performance
- [ ] Export of analysis results and annotations in machine-readable formats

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
- Sonus Pictus (coming soon) — Artistic exploration and visualization of sound.

## About the Creator

Created by Sayaka Iwano ([@sai8951](https://github.com/sai8951)), a former cell biologist, AI engineer, and artist working at the intersection of science, technology, and art.

## License

MIT License.
