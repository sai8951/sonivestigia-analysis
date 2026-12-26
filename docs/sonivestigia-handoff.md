# Sonivestigia Codex への引き継ぎ — Omnia の実録音8本での観察

## 現行環境（2026-12-26）

観察結果は旧 af952fc で取得した歴史的記録。現在は Sonivestigia Analysis に観察UIを移し、正式版 Sonivestigia 0.2.0 を同梱している。Chromium / Playwright WebKit で合成PCMの Batch / Stream 一致、マイク入力・WAV保存・再入力時のPCMビット一致と全11出力配列の一致を確認済み。ただし以下の実録音8本について正式版での再解析は未実施。旧版の観察を現行版で再現できるか確認する。

## Analysis の実装・検証状況

- `web/app.js`：入力、解析要求、再生制御。`plots.js`：共通時間軸、表示範囲、カーソル、描画。`worker.js`：Omnia Batch / Stream。`capture.js`：AudioWorklet入力。`wav.js`：Float32 WAV生成。`i18n.js` / `language.js`：日英表示。
- 表示範囲を再生区間とする。全体も同じ区間ループ設定に従う。音程維持と区間ループは初期ON。音程維持ONかつ1倍速以外は選択PCMをメモリ内WAVにしてブラウザの音程維持機能を使う。それ以外はAudioBufferSourceNode。解析PCMと出力は変更しない。
- 2026-12-26 の `tests/playback.cjs`、`tests/browser.cjs`、`tests/microphone-wav.cjs` の実行結果は [validation.md](validation.md) に記録。音程の定量評価、ループ境界の音響的連続性、実録音8本の正式版再解析は未実施。
- 今後の候補：Mono統合、スペクトログラム、解析出力のCSV/NPZ等への保存、設定比較、注釈。今回のリリース前検証とは分けて扱う。

## 検討してほしいこと

Sonus Pictus Phase 0 で、実録音の小さな立ち上がりと、近接するピークの選択が気になった。まず以下の3点を再現し、入力由来の現象、仕様どおりの挙動、実装上の不具合の可能性を分けて報告してほしい。現時点で不具合は確定していない。既定値やAPIの変更は前提にしない。

この8本は探索用。独立評価用データは使わず、今回の音声も独立評価セットへ混ぜない。音声とPDFはローカルでのみ参照し、リポジトリには追加しない。

## 検証条件と一致した範囲

- 対象は sai8951/sonivestigia の dev/v020、**af952fc12b83cbbe7dc5d7083de4610778de959d**。公開版0.1.0と同じバージョン表記のためコミットで識別。現行ブランチが進んでいたら、この版と現行版の結果を区別してほしい。
- [解析実装と検出条件](https://github.com/sai8951/sonivestigia/blob/af952fc12b83cbbe7dc5d7083de4610778de959d/src/sonivestigia/omnia/analysis.py#L159-L167)・[公開API](https://github.com/sai8951/sonivestigia/blob/af952fc12b83cbbe7dc5d7083de4610778de959d/docs/omnia-api.md)。
- 入力は同名のM4AとSonus PictusのPDF各8本。端末内の場所は下記コード参照。FFmpegで48 kHz、1ch、Float32 PCMに復号。追加のゲイン調整、正規化、平滑化、無音除去なし。Omniaの内部クロックは22050 Hz、hop 256。outputs=None。
- Pythonで同一PCMの analyze と Stream（4096サンプルずつpush、末尾でfinish）を比較。全8本で全9出力・time_s・attack_times_s がNaN込みで一致。ブラウザのPDFとは長さ、フレーム数、総検出件数、先頭4件の時刻が表示精度で一致。PDFから全出力の一致までは確認できない。

| M4A名（拡張子略） | 秒 | フレーム | attack件数 | level最大 |
|---|---:|---:|---:|---:|
| silent_room | 12.416 | 1070 | 22 | 0.00282 |
| tongue | 12.907 | 1112 | 29 | 0.02353 |
| clap | 12.971 | 1118 | 51 | 0.31397 |
| spoon_and_plate | 13.120 | 1131 | 33 | 0.64892 |
| paper | 17.493 | 1507 | 83 | 0.15319 |
| voice | 14.656 | 1263 | 30 | 0.06191 |
| water | 16.725 | 1441 | 25 | 0.01153 |
| water_clap_voice | 18.411 | 1586 | 33 | 0.09296 |

## 1. 全8本で先頭の検出がフレーム4に揃う

**観測**　最初のattackは全件 0.04644 秒。7本で次がフレーム19、waterのみ20。FFmpeg復号後は全件、先頭1024サンプルが厳密なゼロで、フレーム4のrise_dbは36.02〜49.06 dB/hop。先頭0.5秒を除いて再解析した対照では、最初の検出はフレーム1〜75に分散し、4はゼロ件。切り出しではフレーム位置や履歴も変わるため、原因は特定できない。

**期待と確認案**　完全なゼロ入力では検出ゼロを期待する。一方、低い床からの急上昇は検出対象になり得る。全ゼロ、定常音、同じ信号に異なる長さの先頭ゼロを付けた合成PCMで比較してほしい。開始位置を変えたときに検出が入力の立ち上がりに追従するか、解析開始から固定の位置に残るかを確認する。収録機器・AACの先頭処理・デコーダー・Omniaの端点処理を区別したい。機械的に先頭を捨てる根拠はまだない。

## 2. 静かな区間でも小さな変化を検出する

**観測**　silent_roomではlevel中央値0.00115、最大0.00282で22件。小さな物音が聞こえる。tongueでは聞き取れた6回すべての近くに検出がある（1.718、3.413、5.039、5.700、7.059、8.475秒）が、総数は29件。waterでは流れの強い7〜10秒は0件、冒頭0〜2秒は4件。paperは2〜5秒で9件、11〜14秒で26件。voiceの持続音10〜12秒は0件。

**期待と確認案**　attackは混合信号の短窓パワーの相対的な急上昇で、知覚した出来事の数を保証しない。聴取メモを正解ラベルとして精度を計算しない。静かな区間の実際のrise_db・score・levelを照合し、小さな入力を拾う利点と背景変動への感度を整理してほしい。線形levelは物理音圧ではなく、録音ゲインは未統制。検出の意味や限界をAPI文書でさらに説明する必要があるかも検討してほしい。

## 3. 弱い先行ピークの後で大きなピークが抑制される

**再現**　clapを先頭から解析。局所切り出しで履歴を変えない。

| frame | time_s | score | attack_framesに含まれる |
|---:|---:|---:|---|
| 414 | 4.80653 | 5.752 | はい |
| 417 | 4.84136 | 32.103 | いいえ |

**期待と実際**　旧版で確認した仕様は閾値5超の局所ピークを採用後、次の4ホップを抑制。差は3ホップ（34.83 ms）で仕様と一致する。類例はclapの4.412秒付近と11.006秒付近、spoon_and_plateの9.834秒付近。water_clap_voiceの5.5〜6.5秒は拍手が4回聞こえ、検出は5.654、5.898、6.130、6.351、6.409秒の5件。混合音なので各検出の音源は断定できない。

**検討点**　最初の立ち上がりを優先する現在の意味と、強いピークを代表時刻とする用途の差を整理してほしい。代案を検討する場合は、追加の先読み・出力遅延、近い別音の取りこぼし、BatchとStreamの一致、ブロック境界の影響も併記してほしい。

## 再現用Python

このMacのSonivestigia Analysis同梱の正式版0.2.0 wheelを直接importする。NumPyとFFmpegが必要。実録音の保管場所は従来のパスを維持する（移動していれば root を変更）。旧版を再現する場合は当時のwheelを別途用意し、ハッシュも旧版に合わせる。結果は標準出力のみ。

```python
import hashlib
import shutil
import subprocess
import sys
from pathlib import Path
import numpy as np

home = Path.home()
root = home / "Desktop/sonivestigia_project/sonus-pictus/experiments"
wheel = home / "repo/sonivestigia-analysis/web/sonivestigia-0.2.0-py3-none-any.whl"
assert hashlib.sha256(wheel.read_bytes()).hexdigest() == "5aa6bfe30236931f77bc50ca450e2d143384367265e91ffd96d00f6e825c79c8"
sys.path.insert(0, str(wheel))
from sonivestigia import omnia

ffmpeg = shutil.which("ffmpeg") or str(home / "miniconda3/envs/voxpicta/bin/ffmpeg")
keys = "level band_power band_share centroid_hz flatness change rise_db score attack_frames time_s attack_times_s".split()
for name in "silent_room tongue clap spoon_and_plate paper voice water water_clap_voice".split():
    raw = subprocess.check_output([ffmpeg, "-v", "error", "-i", str(root / (name + ".m4a")),
                                   "-ac", "1", "-ar", "48000", "-f", "f32le", "-"])
    x = np.frombuffer(raw, dtype="<f4")
    f = omnia.analyze(x, 48000)
    parts = []
    stream = omnia.Stream(sample_rate=48000, on_frames=parts.append)
    for start in range(0, len(x), 4096):
        stream.push(x[start:start+4096])
    stream.finish()
    for key in keys:
        joined = np.concatenate([getattr(p, key) for p in parts])
        assert np.array_equal(getattr(f, key), joined, equal_nan=True), (name, key)
    print(name, len(x)/48000, f.count, len(f.attack_frames), f.level.max(),
          f.attack_frames[:4], np.flatnonzero(x)[0], f.rise_db[4],
          omnia.analyze(x[24000:], 48000).attack_frames[:1])
    if name == "clap":
        for i in range(413, 420):
            print(i, f.time_s[i], f.score[i], i in f.attack_frames)
```

補足資料はSonus Pictus Phase 0 から移管した [実録音の観察 01](recordings-01.md) と [Phase 0 の条件・性能測定](phase0.md)。元の実録音とPDFはこれらの文書に埋め込んでいない。
