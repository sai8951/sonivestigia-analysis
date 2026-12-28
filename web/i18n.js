// Translation dictionary: the single source of localized Analysis UI text.
const messages = {
  "ja": {
    "preservePitch": "音程を維持",
    "playbackGain": "再生音量",
    "gainDown": "再生音量を3 dB下げる",
    "gainUp": "再生音量を3 dB上げる",
    "gainReset": "再生音量を0 dBに戻す",
    "gainWarning": "再生専用のゲインです。上げすぎると音が歪む場合があります。",
    "loopRange": "区間ループ",
    "deviceOnly": "ファイルは端末内で処理",
    "introduction": "音響特徴量の可視化・解析・検証",
    "pickRecording": "動画・音声を選ぶ",
    "startMic": "マイクで入力",
    "stopMic": "停止して結果を見る",
    "micPrivacy": "音声は解析・再生のため、端末のメモリに一時保持します。サーバーには送信しません。マイク入力は必要に応じてWAVとして保存できます。",
    "dropRecording": "ここにドラッグ＆ドロップ",
    "pcmNote": "解析・再生は全チャンネルの算術平均 (Float32)。Hz はデコード後またはマイク入力時の値。",
    "analysisTiming": "解析条件・性能",
    "timingNote": "処理時間はWorker内の呼び出し合計。RTFは処理秒数÷音声秒数。初回は最初の出力まで。ファイルは待機なし。メモリはWasm確保量。",
    "fit": "全体",
    "view": "表示範囲",
    "plotNote": "クリックで移動。縦軸は項目ごとの全区間の最大値に合わせ、波形は正負対称。密な区間は画素ごとの最小〜最大を表示。NaN は欠測。帯域は下記の順です。連続値は最寄りのフレーム、検出は範囲内の先頭4件まで表示。",
    "analyzing": "解析中…",
    "readingAudio": "デコード中…",
    "loadingEngine": "解析環境を準備中…",
    "error": "エラー",
    "empty": "",
    "language": "表示言語",
    "playback": "再生位置",
    "pan": "表示範囲の移動",
    "downloadWav": "マイク入力音声をWAVで保存"
  },
  "en": {
    "preservePitch": "Preserve pitch",
    "playbackGain": "Volume",
    "gainDown": "Decrease playback gain by 3 dB",
    "gainUp": "Increase playback gain by 3 dB",
    "gainReset": "Reset playback gain to 0 dB",
    "gainWarning": "Playback gain only. Excessive gain may cause clipping.",
    "loopRange": "Loop range",
    "deviceOnly": "Files processed locally",
    "introduction": "Acoustic feature visualization, analysis, and validation",
    "pickRecording": "Choose video or audio",
    "startMic": "Use microphone",
    "stopMic": "Stop and analyze",
    "micPrivacy": "Audio is temporarily held in device memory for analysis and playback. Audio is never uploaded. Microphone input can be saved as a WAV file on request.",
    "dropRecording": "Drag and drop a file here",
    "pcmNote": "Analysis and playback use the arithmetic mean of channels (Float32). Hz refers to decoded or capture PCM.",
    "analysisTiming": "Analysis & timing",
    "timingNote": "Work sums worker calls. RTF = work / audio duration. First measures time to first output. Files run unpaced. Memory is Wasm capacity.",
    "fit": "Fit",
    "view": "View",
    "plotNote": "Click to seek. Each axis spans zero to the maximum over the full input, symmetric for PCM. Dense pixels show min–max. NaN is missing. Bands follow the legend order. Readouts use the nearest frame and list up to four visible attacks.",
    "analyzing": "Analyzing…",
    "readingAudio": "Decoding…",
    "loadingEngine": "Loading analyzer…",
    "error": "Error",
    "empty": "",
    "language": "Interface language",
    "playback": "Playback",
    "pan": "Pan",
    "downloadWav": "Download microphone audio as WAV"
  }
};
export const LANGUAGE_CHANGE = "languagechange";
export function text(key) {
  return messages[document.documentElement.lang === "en" ? "en" : "ja"][key] ?? key;
}
export function updateLanguage() {
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = text(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-label]")) {
    element.setAttribute("aria-label", text(element.dataset.i18nLabel));
  }
  for (const element of document.querySelectorAll("[data-i18n-title]")) {
    element.title = text(element.dataset.i18nTitle);
  }
  for (const button of document.querySelectorAll("button[data-language]")) {
    button.setAttribute("aria-pressed", String(button.dataset.language === document.documentElement.lang));
  }
}
