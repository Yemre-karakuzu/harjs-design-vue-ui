// `upperCase` dönüşümü: Türkçe harfleri ASCII büyük harf karşılığına çevirir.
export const convertToUpperCase = (str: string) => {
  return str
    .replace(/ş/g, "S")
    .replace(/Ş/g, "S")
    .replace(/ı/g, "I")
    .replace(/I/g, "I")
    .replace(/ç/g, "C")
    .replace(/Ç/g, "C")
    .replace(/ğ/g, "G")
    .replace(/Ğ/g, "G")
    .replace(/ö/g, "O")
    .replace(/Ö/g, "O")
    .replace(/ü/g, "U")
    .replace(/Ü/g, "U")
    .replace(/[a-z]/g, (match) => match.toUpperCase());
};

export interface IDecimalFormat {
  group: string;
  decimal: string;
  /** Ondalık basamak sınırları. */
  digits: { minimum: number; maximum: number };
  /** Yalnızca rakamlardan oluşan tam kısmı yerele göre gruplar. */
  formatInteger: (integer: string) => string;
}

export interface IDecimalText {
  /** Alanda görünen metin. */
  text: string;
  /** Ondalık ayırıcısı nokta olan yalın değer. */
  value: string;
  /** İmlecin yeni metindeki yeri. */
  caret: number;
}

const digitsOf = (text: string) => text.replace(/[^0-9]/g, "");

/**
 * Yazılmakta olan sayıyı gruplar. Yazılan ayırıcı ve sıfırlar korunur, fazla ondalık basamak yuvarlanmadan atılır,
 * imleç aynı rakamın yanında kalır.
 */
export const formatDecimalText = (
  typed: string,
  caret: number,
  format: IDecimalFormat,
  previous = "",
): IDecimalText => {
  const { group, decimal, digits, formatInteger } = format;
  // Sabit ondalıkta ayırıcı silinemez, imleç yalnızca soluna geçer; yoksa "5,00" bir anda "500" olur
  const isPointRemoved = digits.minimum > 0 && previous.includes(decimal) && typed === previous.replace(decimal, "");
  const raw = isPointRemoved ? previous : typed;
  const point = digits.maximum > 0 ? raw.indexOf(decimal) : -1;
  const hasPoint = point >= 0;
  const typedInteger = digitsOf(hasPoint ? raw.slice(0, point) : raw.split(decimal)[0]);
  const fraction = hasPoint ? digitsOf(raw.slice(point)).slice(0, digits.maximum) : "";

  // Tam kısım silinince geriye kalan ",00" boş sayılır; tek başına yazılan ayırıcı "0," olur
  if (typedInteger === "" && (!hasPoint || /^0+$/.test(fraction))) return { text: "", value: "", caret: 0 };

  const integer = typedInteger.replace(/^0+(?=\d)/, "") || "0";
  const integerText = formatInteger(integer);
  const showPoint = hasPoint || digits.minimum > 0;
  const text = integerText + (showPoint ? decimal + fraction.padEnd(digits.minimum, "0") : "");
  const value = fraction ? `${integer}.${fraction}` : integer;

  if (hasPoint && caret > point) {
    const passed = digitsOf(raw.slice(point, caret)).length;
    return { text, value, caret: Math.min(integerText.length + decimal.length + passed, text.length) };
  }

  // Baştaki sıfırlar atıldıysa imlecin solundaki rakam sayısı da azalır
  let remaining = digitsOf(raw.slice(0, caret)).length - Math.max(typedInteger.length - integer.length, 0);
  let position = 0;
  while (remaining > 0 && position < integerText.length) {
    if (integerText[position] !== group) remaining -= 1;
    position += 1;
  }

  return { text, value, caret: position };
};
