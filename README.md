# ComfyUI Audio Volume & Pan Automation

![Icon](icon.png)

[English](#english) | [日本語](#%E6%97%A5%E6%9C%AC%E8%AA%9E)

---

## English

A fast, zero-extra-dependency ComfyUI custom node for keyframe-based **Volume (-60 dB to +12 dB / 0% to 398%)** and **LR Balance / Pan (L100 to C to R100)** automation with dual stacked waveform panels, 4 easing curves, a zoomable timeline, seek bar, and real-time Web Audio A/B preview.

### Features

* **Dual Stacked Automation Lanes**
  * **Volume Lane**: Dual Y-axis display with **dB** on the left (cyan) and **%** on the right (amber). Overlays the actual input audio RMS/peak level envelope (amber) on top of the waveform background (cyan).
  * **LR Balance / Pan Lane**: Inverted axis (**L** on top, **R** on bottom) with an unfilled amber stereo balance trace line derived from L/R RMS comparison (`(RMS_R - RMS_L) / (RMS_R + RMS_L) * 100`).
* **Pan Mode Toggle**
  * **入力のまま (相対) / Stereo Relative**: Preserves the original stereo image and shifts the LR balance relatively.
  * **モノラル化→パン (絶対) / Mono-sum then Pan**: Sums the input to mono before panning to place the audio accurately at the target LR position.
* **4 Easing Curves**
  * Linear (`linear`), Ease In (`ease_in`), Ease Out (`ease_out`), and Ease In & Out (`ease_in_out`).
* **Zoomable Timeline & Auto-Scroll**
  * Horizontal zoom from **Fit (1.0x)** up to **8.0x**.
  * Automatic horizontal scroll tracking during playback and seeking.
  * Synchronized scrolling between the Volume and LR Balance lanes.
* **Real-Time Web Audio A/B Preview**
  * Instant **A: Dry / B: Wet** comparison toggle right inside the node without re-running the queue.
  * Interactive seek bar and loop playback.
* **Soft Clip (tanh)**
  * Optional smooth `np.tanh` soft clipping when boosting volume above `0 dB` to prevent harsh digital clipping.
* **Zero Extra Dependencies**
  * Built purely with `numpy`, `torch`, and ComfyUI built-in modules.

### Installation

#### Method 1: Manual Installation

1. Download the latest release or clone this repository into your `ComfyUI/custom_nodes/` directory:

   ```bash
   cd ComfyUI/custom_nodes
   git clone https://github.com/trancesupura/comfyui-audio-volume-pan.git
   ```
2. Restart ComfyUI and hard-reload your browser (`Ctrl + Shift + R` / `Cmd + Shift + R`).

#### Method 2: ComfyUI Manager

Search for **ComfyUI Audio Volume & Pan** in ComfyUI Manager and click **Install**.

### Usage

1. Add the **Audio Volume & Pan Automation** node (Category: `audio/effects`).
2. Connect an `AUDIO` input and run the queue once to generate the waveform peaks and audio preview.
3. Edit keyframes directly on the canvas:
   * **Click**: Add a new keyframe (or select an existing one).
   * **Drag**: Move a keyframe in time and value.
   * **Double-click** or **Delete button**: Remove the selected keyframe.
   * **Curve Dropdown**: Change the easing curve from the selected keyframe to the next.
4. Use **▶ Play**, **A: Dry / B: Wet**, and the **Seek Bar** to audition your automation in real time.
5. Re-run the queue to apply the updated automation to the output `AUDIO`.

#### Badge Status

* **SYNCED** (Green): The current UI parameters match the last executed output.
* **EST** (Amber): Parameters have been edited since the last execution. Preview plays using Web Audio estimation; run the queue to render the final audio.

### Parameters

| Parameter | Description |
| :--- | :--- |
| `audio` | Input ComfyUI `AUDIO` dictionary (`waveform`, `sample_rate`). |
| `state_json` | *(Hidden)* Serialized JSON storing keyframes, zoom level, pan mode, and Soft Clip state. |
| `Soft Clip (tanh)` | Applies `tanh` soft saturation to prevent digital clipping above `0 dB`. |

### Version History

* **v1.0.0**: Initial public release featuring dual stacked waveform panels (Volume dB/% & LR Balance), L/R RMS pan trace line, Stereo Relative / Mono Absolute pan modes, 4 easing curves (default `ease_in_out`), horizontal zoom with auto-scroll, real-time Web Audio A/B preview, and clean `Reset`.

---

## 日本語

追加の外部ライブラリ不要（ゼロ依存）で動作する、キーフレームベースの **音量（-60 dB 〜 +12 dB / 0% 〜 398%）** と **LRバランス／パン（L100 〜 C 〜 R100）** のオートメーション用 ComfyUI カスタムノードです。上下2段の波形パネル、4種のイージングカーブ、ズーム可能なタイムライン、シークバー、リアルタイム Web Audio A/B 試聴機能を備えています。

### 主な機能

* **上下2段のオートメーションレーン**
  * **Volume レーン**: 左軸に **dB**（シアン）、右軸に **%**（アンバー）の両軸表示。背景波形（シアン）の上に入力音声の実際の RMS/ピーク音量波形（アンバー）を重ねて視覚化します。
  * **LR Balance / Pan レーン**: 上が **L**、下が **R** の反転軸。L/R の実効値（RMS）比較（`(RMS_R - RMS_L) / (RMS_R + RMS_L) * 100`）による、塗りつぶしなしの定位トレースライン（アンバー）を表示します。
* **パンモード切替**
  * **入力のまま (相対)**: 元の入力音声を保ったまま、相対的にLRバランスを調整します。ボーカル以外のパートに最適です。
  * **モノラル化→パン (絶対)**: 入力音声を一度モノラル化してからパンを掛けることで、指定したLR位置へピタッと配置します。ボーカルやナレーションなどに向いています。
* **4種のイージングカーブ**
  * リニア（`linear`）、イーズイン（`ease_in`）、イーズアウト（`ease_out`）、イーズイン＆イーズアウト（`ease_in_out`）。初期値は滑らかな `ease_in_out` に統一されています。
* **横軸ズームと自動スクロール追従**
  * **Fit (1.0x)** から最大 **8.0x** までの横軸ズームに対応。
  * 再生・シーク位置に合わせてタイムラインが自動で横スクロール追従し、Volume・LR Balance 両レーンが同期して動きます。
* **リアルタイム Web Audio A/B 試聴**
  * キューを再実行することなく、ノード内で **A: Dry（原音） / B: Wet（編集後）** を即座に切り替えて聴き比べできます。
* **Soft Clip (tanh)**
  * `0 dB` を超えるブースト時に波形を $\tanh(x)$ でなめらかに丸め、デジタル音割れ（クリッピング）を防ぎます。
* **追加依存なし**
  * `numpy`、`torch`、および ComfyUI 標準モジュールのみで高速に動作します。

### インストール方法

#### 方法 1: 手動インストール

1. 最新リリースをダウンロードするか、`ComfyUI/custom_nodes/` ディレクトリでリポジトリをクローンします：

   ```bash
   cd ComfyUI/custom_nodes
   git clone https://github.com/trancesupura/comfyui-audio-volume-pan.git
   ```
2. ComfyUI を再起動し、ブラウザをスーパーリロード（`Ctrl + Shift + R` / Mac は `Cmd + Shift + R`）します。

#### 方法 2: ComfyUI Manager

ComfyUI Manager で **ComfyUI Audio Volume & Pan** を検索し、**Install** をクリックします。

### 使い方

1. **Audio Volume & Pan Automation** ノード（カテゴリ: `audio/effects`）を追加します。
2. `AUDIO` 入力を接続し、一度キューを実行（Run Queue）して波形データとプレビュー音声を読み込みます。
3. キャンバス上でキーフレームを直接編集します：
   * **クリック**: 新規キーフレームの追加（既存ポイントの選択）
   * **ドラッグ**: 時間・値の移動
   * **ダブルクリック** または **削除 (Delete) ボタン**: 選択中のキーフレームを削除
   * **カーブ選択ドロップダウン**: 選択中キーフレームから次のキーフレームまでのイージングを変更
4. **▶ Play**、**A: Dry / B: Wet**、**シークバー** でリアルタイムに仕上がりを確認します。
5. 最後にキューを再実行すると、編集したオートメーションが適用された `AUDIO` が出力されます。

#### バッジ表示の意味

* **SYNCED**（緑）: 現在のUI設定と直前の出力結果が一致しています。
* **EST**（アンバー）: 最後の実行後に設定が変更されています。プレビューは Web Audio による即時推定再生のため、最終出力を得るにはキューを再実行してください。

### パラメータ

| パラメータ | 説明 |
| :--- | :--- |
| `audio` | 入力となる ComfyUI の `AUDIO` データ（`waveform`, `sample_rate`）。 |
| `state_json` | *(非表示)* キーフレーム、ズーム倍率、パンモード、Soft Clip 状態を保存する内部 JSON。 |
| `Soft Clip (tanh)` | `0 dB` 超のブースト時に $\tanh$ による滑らかなサチュレーションを掛け、音割れを防ぎます。 |

### 更新履歴

* **v1.0.0**: 初回公開リリース。上下2段波形パネル（Volume dB/%・LR Balance）、L/R RMS 定位トレースライン、相対/絶対パンモード切替、4種イージングカーブ（初期値 `ease_in_out`）、横軸ズーム・自動スクロール追従、リアルタイム Web Audio A/B 試聴、クリーンな `Reset` 機能を搭載。

---

## License

See [LICENSE](LICENSE) for details.