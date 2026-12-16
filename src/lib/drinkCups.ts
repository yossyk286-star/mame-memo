/**
 * 改良版10：ドリンクの中身を、グラスの断面図で見せるための割合（下から順に積む）。
 * 合計がだいたい 1 になるようにする。辞典のドリンクの名前と合わせる
 */
export type Layer = "espresso" | "coffee" | "water" | "milk" | "foam" | "cream" | "choco" | "ice" | "tonic" | "icecream" | "matcha" | "hojicha" | "syrup";

export const LAYER_INFO: Record<Layer, { label: string; color: string }> = {
  espresso: { label: "エスプレッソ", color: "#3b2418" },
  coffee: { label: "コーヒー", color: "#5a3a26" },
  water: { label: "お湯", color: "#cfe3f5" },
  milk: { label: "ミルク", color: "#e8d3b0" },
  foam: { label: "泡", color: "#f7f0e4" },
  cream: { label: "クリーム", color: "#fffdf7" },
  choco: { label: "チョコ", color: "#6b3a22" },
  ice: { label: "氷", color: "#e4f2ff" },
  tonic: { label: "トニック", color: "#e9f7d9" },
  icecream: { label: "アイス", color: "#fbf1cf" },
  matcha: { label: "抹茶", color: "#6f9a3a" },
  hojicha: { label: "ほうじ茶", color: "#8a5a35" },
  syrup: { label: "シロップ", color: "#c98a3a" },
};

/** small = 小さなカップ、tall = 背の高いグラス */
export type Cup = { size: "small" | "mid" | "tall"; layers: [Layer, number][] };

export const DRINK_CUPS: Record<string, Cup> = {
  エスプレッソ: {
    size: "small",
    layers: [
      ["espresso", 0.9],
      ["foam", 0.1],
    ],
  },
  ドッピオ: {
    size: "small",
    layers: [
      ["espresso", 0.92],
      ["foam", 0.08],
    ],
  },
  リストレット: {
    size: "small",
    layers: [
      ["espresso", 0.55],
      ["foam", 0.08],
    ],
  },
  ルンゴ: {
    size: "small",
    layers: [
      ["espresso", 0.95],
      ["foam", 0.05],
    ],
  },
  アメリカーノ: {
    size: "mid",
    layers: [
      ["espresso", 0.3],
      ["water", 0.7],
    ],
  },
  ロングブラック: {
    size: "mid",
    layers: [
      ["water", 0.6],
      ["espresso", 0.32],
      ["foam", 0.08],
    ],
  },
  カフェラテ: {
    size: "tall",
    layers: [
      ["espresso", 0.2],
      ["milk", 0.68],
      ["foam", 0.12],
    ],
  },
  カプチーノ: {
    size: "mid",
    layers: [
      ["espresso", 0.3],
      ["milk", 0.35],
      ["foam", 0.35],
    ],
  },
  フラットホワイト: {
    size: "mid",
    layers: [
      ["espresso", 0.4],
      ["milk", 0.52],
      ["foam", 0.08],
    ],
  },
  コルタード: {
    size: "small",
    layers: [
      ["espresso", 0.5],
      ["milk", 0.5],
    ],
  },
  ジブラルタル: {
    size: "small",
    layers: [
      ["espresso", 0.48],
      ["milk", 0.42],
      ["foam", 0.1],
    ],
  },
  マキアート: {
    size: "small",
    layers: [
      ["espresso", 0.75],
      ["foam", 0.25],
    ],
  },
  カフェモカ: {
    size: "tall",
    layers: [
      ["choco", 0.15],
      ["espresso", 0.2],
      ["milk", 0.5],
      ["cream", 0.15],
    ],
  },
  カフェオレ: {
    size: "tall",
    layers: [
      ["coffee", 0.5],
      ["milk", 0.5],
    ],
  },
  コールドブリュー: {
    size: "tall",
    layers: [
      ["coffee", 1],
      ["ice", 0],
    ],
  },
  エスプレッソトニック: {
    size: "tall",
    layers: [
      ["tonic", 0.7],
      ["espresso", 0.3],
    ],
  },
  アフォガート: {
    size: "small",
    layers: [
      ["icecream", 0.65],
      ["espresso", 0.35],
    ],
  },
  ウインナーコーヒー: {
    size: "mid",
    layers: [
      ["coffee", 0.65],
      ["cream", 0.35],
    ],
  },
  アインシュペナー: {
    size: "tall",
    layers: [
      ["coffee", 0.6],
      ["cream", 0.4],
    ],
  },
  シェケラート: {
    size: "tall",
    layers: [
      ["espresso", 0.55],
      ["foam", 0.45],
    ],
  },
  コールドフォーム: {
    size: "tall",
    layers: [
      ["coffee", 0.7],
      ["foam", 0.3],
    ],
  },
  抹茶ラテ: {
    size: "tall",
    layers: [
      ["matcha", 0.25],
      ["milk", 0.65],
      ["foam", 0.1],
    ],
  },
  ダーティー抹茶: {
    size: "tall",
    layers: [
      ["matcha", 0.25],
      ["milk", 0.5],
      ["espresso", 0.25],
    ],
  },
  ほうじ茶ラテ: {
    size: "tall",
    layers: [
      ["hojicha", 0.25],
      ["milk", 0.65],
      ["foam", 0.1],
    ],
  },
};

/** 氷を浮かべるドリンク（グラスの中に四角を描く） */
export const ICED = new Set(["コールドブリュー", "エスプレッソトニック", "シェケラート", "コールドフォーム"]);
