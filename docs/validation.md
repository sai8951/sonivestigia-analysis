# 現行版の検証記録

2026-12-26 · Sonivestigia Analysis · Sonivestigia Omnia 0.2.0。以下はボスのMacで実行したテストの標準出力に基づく記録。アルゴリズムの独立精度評価ではない。

## 環境・再現手順

- macOS arm64、Node.js 22.24.0、Playwright 1.66.1（開発時の環境情報）。Chromium 159.0.8154.113、Playwright WebKit 27.2。
- 同梱wheel `sonivestigia-0.2.0-py3-none-any.whl` の期待SHA-256：`5aa6bfe30236931f77bc50ca450e2d143384367265e91ffd96d00f6e825c79c8`。Workerで読み込み時に照合する。今回の標準出力にはハッシュ値自体は含まれない。
- リポジトリ直下でローカルHTTPサーバーを起動する。

```sh
python3 -m http.server 8147 --bind 127.0.0.1 --directory web
```

別ターミナルでNode.js、Playwright、Chrome、Playwright WebKit、FFmpegを用意する。既存のテスト用音源がなければ以下で生成する（旧Phase 0と同じ条件）。

```sh
mkdir -p build
ffmpeg -f lavfi -i 'sine=frequency=440:duration=2' -ac 2 build/test.wav
ffmpeg -f lavfi -i color=size=160x90:duration=2 -i build/test.wav -c:v mpeg4 -c:a aac build/test.mp4
```

```sh
node tests/playback.cjs chromium webkit
node tests/browser.cjs chromium webkit
node tests/microphone-wav.cjs chromium webkit
```

マイク入力を伴うテストは録音許可のある環境で実行する。音源や生成WAVは公開用リポジトリに追加しない。

## 再生制御

両ブラウザで各16項目、計32項目PASS。速度6段階（0.25 / 0.5 / 0.75 / 1 / 1.5 / 2）、再生中の速度変更、音程維持ON/OFFそれぞれで全体・部分区間のループと停止、再生中の音程維持切替、1920 / 1280 / 1000 / 1600 pxでのリサイズを確認。座標同期の検証を含む。実際の音程の測定ではない。

## 解析回帰

WAV（44.1 kHz、2ch、2秒）、MP4（復号後48 kHz、2ch、2秒）を両ブラウザで読み込み、各173フレーム。WAVの再生、拡大、Stream再解析を確認。Chromiumのマイク入力は48 kHz処理、3.48267秒、300フレーム。トラック報告値は44.1 kHz、2ch、3種の補正はfalse。WebKitのマイクは次節の専用テストで確認した。

| ブラウザ | PCM秒 | Batch Work ms | Stream Work ms | Stream Elapsed ms | Wasm MiB | 差分 |
|---|---:|---:|---:|---:|---:|---|
| Chromium | 10 | 68.2 | 61.8 | 62.2 | 41.6 | なし |
| Chromium | 300 | 1178.4 | 1513.8 | 1535.2 | 103.0 | なし |
| WebKit | 10 | 75 | 52 | 54 | 41.6 | なし |
| WebKit | 300 | 1056 | 1327 | 1354 | 103.0 | なし |

全4組で `diff: {}`。各ブラウザ内のBatch/Stream比較であり、ブラウザ間の完全一致を主張しない。単発測定で、速度比較の統計的評価ではない。Work/Elapsed/Wasmの定義は [phase0.md](phase0.md) 参照。Wasm容量はブラウザ全体のメモリ量ではない。

## マイクPCM・WAV再現性

| ブラウザ | PCMサンプル数 | 処理レート | Worker PCM / 保存WAV | Worker PCM / 再入力PCM | 解析出力 |
|---|---:|---:|---|---|---|
| Chromium | 145664 | 48000 Hz | PASS | PASS | 11/11 PASS |
| WebKit | 150016 | 48000 Hz | PASS | PASS | 11/11 PASS |

出力：`time_s`, `level`, `band_power`, `band_share`, `centroid_hz`, `flatness`, `change`, `rise_db`, `score`, `attack_frames`, `attack_times_s`。各ブラウザで13項目、計26項目PASS。今回の試験PCMについての一致であり、任意のWAVや全デコーダーでのビット一致を保証するものではない。

## 未検証・制約

- 音程維持時の実出力F0、ループ境界の音響的連続性、物理出力と表示カーソルの遅延。
- 音程維持用の区間WAVは追加メモリを消費する。ブラウザ全体のピークメモリ、長時間・モバイルの上限は未測定。
- Firefox、実機Safari、全コーデック・全入力機器での互換性は未確立。
- 旧版の実録音8本は正式版0.2.0で未再解析。探索的観察と独立精度評価を区別する。
- 現時点の結果はローカル実行ログによる。公開・デプロイや最終コミットの監査は別工程。
