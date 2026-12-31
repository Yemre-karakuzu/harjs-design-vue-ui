import type { Color, PieChartDataType } from "../../../libs/infrastructure/types";

// [dilim zemini, üzerindeki metin]
const SLICE_COLORS = [
  ["var(--yellow-300)", "var(--black)"],
  ["var(--green-700)", "var(--white)"],
  ["var(--orange-400)", "var(--white)"],
  ["var(--red-500)", "var(--white)"],
  ["var(--pink-600)", "var(--white)"],
  ["var(--purple-900)", "var(--white)"],
  ["var(--purple-700)", "var(--white)"],
  ["var(--blue-700)", "var(--white)"],
  ["var(--cyan-700)", "var(--white)"],
  ["var(--teal-400)", "var(--black)"],
] as const;

const PALETTE: Record<Color, string> = {
  primary: "var(--primary-600)",
  blue: "var(--blue-600)",
  purple: "var(--purple-600)",
  pink: "var(--pink-600)",
  red: "var(--red-600)",
  orange: "var(--orange-600)",
  yellow: "var(--yellow-600)",
  green: "var(--green-600)",
  teal: "var(--teal-600)",
  cyan: "var(--cyan-600)",
  gray: "var(--gray-600)",
  white: "var(--white)",
};

// Dışarıdan verilen rengin üstündeki metin: açık zeminde siyah, koyu zeminde beyaz
const getCustomColors = (color: string) => {
  const background = PALETTE[color as Color] ?? color;
  return [background, `oklch(from ${background} clamp(0, (0.68 - l) * 1000, 1) 0 0)`] as const;
};

const GAP_COLOR = "var(--color-background-floating)";
// Dilimler arasındaki ayırıcı çizginin genişliği (%)
const GAP = 0.5;

export type PieSlice = {
  key: string;
  text: string;
  percent: number;
  background: string;
  color: string;
};

// Her değeri toplam içindeki yüzdesine çevirir; renkler ondan fazla dilimde baştan başlar.
export const getSlices = (data: PieChartDataType[]): PieSlice[] => {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const seen = new Map<string, number>();

  return data.map((item, index) => {
    const [background, color] = item.color ? getCustomColors(item.color) : SLICE_COLORS[index % SLICE_COLORS.length];
    // Aynı metin birden çok kez gelebilir; kaçıncı olduğu anahtarı benzersiz yapar.
    const order = seen.get(item.text) ?? 0;
    seen.set(item.text, order + 1);

    return {
      key: `${item.text}-${order}`,
      text: item.text,
      percent: total > 0 ? (item.value / total) * 100 : 0,
      background,
      color,
    };
  });
};

export const formatPercent = (percent: number): string => String(Math.round(percent * 10) / 10);

// Dilimlerden conic-gradient üretir; gösterilecek değer yoksa undefined döner.
export const getConicGradient = (slices: PieSlice[]): string | undefined => {
  if (!slices.some((slice) => slice.percent > 0)) return undefined;

  const stops = [`${GAP_COLOR} ${GAP}% 0%`];
  let start = 0;

  slices.forEach(({ percent, background }) => {
    const end = start + percent;

    stops.push(`${background} ${start}% ${end}%`);
    stops.push(`${GAP_COLOR} ${end}% ${end + GAP}%`);
    start = end;
  });

  return `conic-gradient(${stops.join(", ")})`;
};
