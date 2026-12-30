<div align="center">

# 魔塔 · HD-2D

**クラシック戦略ターン制ダンジョン RPG の現代 HD-2D リメイク Web 版**

[![Version](https://img.shields.io/badge/version-1.1.0-d4a040?style=flat-square)](https://github.com/luopc1218/magic-tower/releases)
[![Play Online](https://img.shields.io/badge/Play-GitHub%20Pages-2ea44f?style=flat-square)](https://luopc1218.github.io/magic-tower/)
[![Three.js](https://img.shields.io/badge/Three.js-HD--2D-000000?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)

[简体中文](./README.md) · [English](./README.en.md) · **日本語**

</div>

---

## 概要

**魔塔 · HD-2D** は **Three.js + React + TypeScript** で構築された、HD-2D ドット絵スタイルの戦略ダンジョンブラウザゲームです。3D の立体空間、チルトシフト被写界深度、動的な松明ライティングとドット絵演出を融合し、PC・スマートフォンの両方に対応。さらに単一 HTML ファイルでのオフライン起動にも対応しています。

## スクリーンショット

| タイトル画面 | HD-2D ダンジョン探索 |
| :---: | :---: |
| ![タイトル画面](./docs/screenshots/title.jpg) | ![HD-2D ダンジョン探索](./docs/screenshots/exploration.jpg) |

| ターン制バトル演出 | モバイル縦画面レイアウト |
| :---: | :---: |
| ![ターン制バトル演出](./docs/screenshots/battle.jpg) | <img src="./docs/screenshots/mobile.jpg" alt="モバイル縦画面レイアウト" width="240" /> |

## 主な特徴

- **HD-2D リアルタイム描画**：Three.js による立体石壁マップ、揺らぐ松明の光、ブルーム演出、視点回転および画質設定を搭載。
- **PC・モバイル両対応**：PC ではフルキーボード操作、モバイルでは高精度な十字キーとタップ移動（自動経路探索）に完全対応。
- **オリジナル＆アレンジ音源**：オリジナル音源と JRPG アレンジ音源をいつでも切替可能。シームレスループと事前デコードに対応。
- **多言語対応**：**簡体字中国語 / English / 日本語** を内蔵。ブラウザ言語を自動検出し、ゲーム内からリアルタイム切替可能。
- **快適なプレイ体験＆オフライン対応**：手動セーブ 5 スロット、オートセーブ、一手戻し、モンスター図鑑の予測被ダメージ表示、階層転送、さらにオフライン単一 HTML ビルドに対応。

## クイックスタート

### オンラインプレイ

GitHub Pages から PC・スマートフォンでそのまま遊べます：

👉 **[https://luopc1218.github.io/magic-tower/](https://luopc1218.github.io/magic-tower/)**

### オフライン単一ファイル版

[Releases](https://github.com/luopc1218/magic-tower/releases) から `MagicTower-HD2D-v1.1.html` をダウンロードし、モダンブラウザで開くだけで環境構築不要でオフラインプレイできます。

## 操作方法

| 機能 | PC（キーボード） | モバイル（タッチ） |
|---|---|---|
| 移動 / 調べる / 戦闘 | `↑ ↓ ← →` または `W A S D` | 画面左下の十字キー / マスタップ移動 |
| 戦闘演出の倍速化 | `Space` 長押し | 画面の任意の場所を長押し |
| モンスター図鑑 | `L` | 下部「図鑑」ボタン |
| 階層転送 | `G` | 下部「転送」ボタン |
| 一手戻す | `Z` | 下部「戻す」ボタン |
| 3D カメラ回転 | `Q` / `E` | 下部「視点」ボタン |
| セーブ・ロード / 設定 | `F` / `O` | 下部「記録」/「設定」ボタン |
| ミュート / タイトルへ戻る | `M` / `Esc` | 上部ミュート / ホームボタン |

## ローカル開発・ビルド

必要環境：Node.js `>= 18`

```bash
# 依存パッケージのインストール
npm install

# ローカル開発サーバーの起動
npm run dev

# 型チェックおよび本番ビルド（dist/ へ出力）
npm run build

# オフライン単一 HTML ビルド（release/MagicTower-HD2D-v1.1.html へ出力）
npm run build:singlefile
```

## 技術スタック

- **描画エンジン**：Three.js（WebGL、UnrealBloomPass、カスタムチルトシフトシェーダー）
- **フロントエンド**：React 19、TypeScript 5、Vite 6
- **オーディオ**：Web Audio API（シームレスループ、音源切替、起動時プリデコード）
- **データ保存**：ブラウザ `localStorage`（オートセーブ＆複数スロット永続化）
