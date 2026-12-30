# HARJS UI (@harjs/vue-ui): Geliştirme Kuralları

Bu dosya kanonik kural setidir. Yeni yazılan **her bileşen** ve mevcut bir bileşene yapılan her büyük değişiklik bu kurallara uyar.

Paket, `@harjs/react-ui` (`../harjs-design-react-ui`) paketinin Vue karşılığıdır: klasör yapısı, dosya adları, CSS, token'lar ve prop adları aynıdır. Bir bileşen eklenirken kaynak React bileşenidir; oradaki davranış ve CSS korunur, yalnızca React'e özgü kısım Vue'ya çevrilir.

## Komutlar

```bash
npm ci
npx tsc --noEmit                 # tip kontrolü
npm run build                    # dist/ + dist/styles.css
npm test                         # helper birim testleri (Node 22+)
npm run lint:css                 # CSS'te ham değer (px, hex, weight) kalmadığını denetler
npm run tokens                   # tokens.json'dan core token CSS'ini yeniden üretir
npm run test:compat -- vite      # uyumluluk smoke testi (vite, nuxt, vue-cli, quasar, astro, vitepress)
```

`test:compat -- nuxt` Nuxt 4 gereği Node 22.22.3+, 24.15+ ya da 26+ ister.
Astro 7 en az Node 22.23.4 ister.

Bir değişiklik bitmeden önce tip kontrolü, birim testleri ve `lint:css` geçmelidir.

## 1. Klasör yapısı

```
src/components/<kategori>/<bileşen>/
  index.tsx          # public giriş, bileşenin kendisi (ya da compound bağlama)
  IProps.ts | Props.ts  # prop tipleri (hangisi olacağı kalıtım biçimine bağlı, bkz. §5)
  helpers.ts         # saf mantık (Vue'suz, test edilebilir)
  helpers.test.ts    # node:test ile helper testleri
  <Alt>.tsx / <alt>/ # alt parçalar (Group, Item, Header ...)
src/assets/css/components/<kategori>/<bileşen>/
  styles.css, color.css, radius.css ...  # React paketindekiyle aynı dosyalar
  templates/*.template.css + css.cjs     # renk/radius/size CSS'ini üreten şablonlar
src/libs/core/application/
  contexts/          # provider'lar (provide/inject)
  hooks/             # composable'lar
  locales/<bileşen>/ # I<Bileşen>Locale.ts, tr.ts, en.ts
src/libs/infrastructure/
  shared/            # Utils, DATE, NUMBER, PHONE, SEARCH, SLOTS, Enums
  types/             # ortak tipler ve prop arayüzleri
```

- Kategoriler: `charts`, `data-display`, `feedback`, `form`, `icons`, `layout`, `navigation`.
- Bileşenler `.vue` dosyası değil, `defineComponent` kullanan `.tsx` dosyasıdır. Böylece React paketindeki dosya düzeni korunur ve paket yalnızca `tsc` ile derlenir. Tüketici uygulamalar bileşenleri `.vue` şablonlarında normal şekilde kullanır.
- `helpers.ts` React paketinden olduğu gibi kopyalanır. Yalnız tip taşıyan import'lar `import type` ile yazılır; testler dosyayı derlemeden çalıştırır.
- Kullanıcıya görünen sabit metin koda gömülmez. `hooks/useTranslation` + `locales/<bileşen>/{tr,en}.ts` kullanılır (`@harjs/translation` React'e bağlı olduğu için burada kullanılmaz).

## 2. `index.tsx` iskeleti

```tsx
// 1) Vue
import { defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
// 2) Tipler
import type IProps from "./IProps";
// 3) Bileşenin CSS'i
import "../../../assets/css/components/<kategori>/<bileşen>/styles.css";
// 4) Diğer bileşenler, ikonlar, Utils, locale
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

// 5) Dosya düzeyi sabitler ve küçük yardımcılar (window/document'e modül seviyesinde ERİŞME)

const Xyz = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    // states
    // hooks
    // variables
    // methods
    // effects

    return () => {
      const _xyzClassName: string[] = [
        "har-xyz",
        ...Utils.GetClassName(props.variant, props.status, undefined, props.border),
      ];

      return <div class={_xyzClassName}>{slots.default?.()}</div>;
    };
  },
  {
    name: "Xyz",
    props: {
      variant: { default: "surface" }, // varsayılanlar burada verilir
      status: { default: "information" },
      border: { default: () => ({ radius: "4" as const }) },
      disabled: Boolean,
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Xyz;
```

### Bölüm başlıkları (zorunlu ve bu sırayla)

Boş kalan bölümün başlığı yazılmaz:

| Başlık | İçerik |
| --- | --- |
| `// refs` | Template ref'leri, reaktif olmayan değerler (`let _timer`) ve className dizileri |
| `// states` | `ref` / `shallowRef` / `reactive` |
| `// hooks` | `useTranslation`, `useId`, `inject`, özel composable'lar |
| `// variables` | `computed` ve türetilmiş değerler |
| `// methods` | Olay işleyicileri ve iç fonksiyonlar |
| `// effects` | `watch`, `watchEffect`, `onMounted`, `onBeforeUnmount` |

- `setup` yalnızca bir kez çalışır. Prop'tan türetilen her değer (className dizisi dahil) ya `computed` ile ya da render fonksiyonunun içinde hesaplanır; `setup` gövdesinde `const { size } = props` yazılmaz.
- Açık olmayan effect'lerin üstüne ne zaman ve neden çalıştığını anlatan tek satırlık Türkçe bir açıklama yazılır.

## 3. React'ten Vue'ya karşılıklar

| React | Vue |
| --- | --- |
| `children` | Varsayılan slot; JSX'te bileşene fonksiyon verilir: `<Button>{() => "Kaydet"}</Button>` |
| `{...attributes}`, `className`, `style` | Yazılmaz: Vue bunları kök elemana kendisi aktarır (`class`, `style`, `on*`, `aria-*`) |
| Destructuring varsayılanı | `props: { size: { default: "md" } }` |
| `useRef` (DOM) | `ref<HTMLElement \| null>(null)` |
| `useRef` (değer) | `setup` içinde `let _ad` ya da `const _ad = new Map()` |
| `useState` | `ref`; dizi ve nesne tümden değiştiriliyorsa `shallowRef` |
| `useMemo` / `useCallback` | `computed` / düz fonksiyon |
| `useEffect(fn, [x])` + cleanup | `watch(() => props.x, (value, previous, onCleanup) => ...)` |
| `createContext` / `useContext` | `InjectionKey` + `provide` / `inject` |
| `createPortal(..., document.body)` | `<Teleport to="body">`, yalnızca mount sonrasında |
| `onFocus` / `onBlur` (kapsayıcıda) | `onFocusin` / `onFocusout`; Vue'da `focus` ve `blur` yukarı çıkmaz |
| `onChange` (metin girişinde) | `onInput`; Vue'da `change` yalnızca odak çıkınca tetiklenir |
| `style={{ width: 10 }}` | `style={{ width: "10px" }}`; Vue sayıya `px` eklemez |
| `dangerouslySetInnerHTML` | `innerHTML` |
| `forwardRef` / `useImperativeHandle` | `expose({ ... })` |
| `Button.Group = ButtonGroup` | `Object.assign(ButtonBase, { Group: ButtonGroup })` |
| `displayName` | `name` |

- `props` seçeneğinde **bildirilmeyen** alan `props` içinde `undefined` gelir ve kök elemana nitelik olarak aktarılır. Bileşenin okuduğu her prop bildirilir; yalnızca kök elemana gidecek HTML nitelikleri bildirilmez.
- Boolean prop'lar `Boolean` ile bildirilir. Aksi halde şablondaki `<Button loading>` yazımı boş metin olarak gelir.
- Kök eleman tek değilse (Fragment, Teleport) nitelikler kendiliğinden aktarılmaz; `inheritAttrs: false` ile `attrs` elle bağlanır.
- Slot metnine ya da boşluğuna bakmak gerekiyorsa `shared/SLOTS` kullanılır.
- `key`, JSX'te yayılan prop'lardan önce yazılır: `<Item key={id} {...props} />`. Sonra yazılırsa `tsc`, Vue'da olmayan `createElement`'i import eder ve hata ancak tüketici uygulamada görülür.

## 4. İsimlendirme ve className

- Bileşen: PascalCase (`DatePicker`). Klasör: kebab-case (`date-picker`).
- Template ref'leri, reaktif olmayan değerler ve className dizileri `_` önekiyle yazılır. State'ler, türetilmiş değerler ve metotlar önek almaz.
- Olay işleyicileri `handle*`, dışarıdan gelen callback prop'ları `on*` biçimindedir. `onConfirm` olarak bildirilen prop, şablonda `@confirm` ile de çalışır.
- Kök CSS sınıfı `har-<bileşen>` olur. Alt elemanlar sade sınıf adları alır (`.body`, `.icon`) ve kök altında nesting ile yazılır.
- className dizisi `Utils.GetClassName(...)` ile kurulur ve `class={_xyzClassName}` olarak verilir. Kullanıcının `class` değerini Vue en sona ekler.
- Helper fonksiyonları camelCase, sabitler UPPER_SNAKE_CASE olur.

## 5. Prop tipleri (`IProps.ts` / `Props.ts`)

Dosya ve tip adı, tipin nasıl kurulduğuna göre seçilir:

| Durum | Dosya | Tanım |
| --- | --- | --- |
| Sözleşme `interface ... extends` ile kurulabiliyorsa (ortak `I*Props` arayüzleri + `HTMLAttributes`) | `IProps.ts` | `interface IProps extends ... { }` + `export default IProps` |
| Sözleşme `&` kesişimi ve/veya `\|` birleşimi gerektiriyorsa (tekli/çoklu discriminated union, başka bir bileşenin prop'larını `Omit<...>` ile devralıp birleştirme) | `Props.ts` | `type Props = { ... } & (IMultiple \| ISingle) & Omit<...>` |

Örnekler: Alert, Modal, Table → `IProps.ts`. Select, DatePicker, Upload (`IMultiple | ISingle`), Checkbox, Button.Group, Radio.Group (kesişim) → `Props.ts`. Union'ın kolları `IMultiple` / `ISingle` gibi `I` önekli interface olarak aynı dosyada yazılır.

`IProps.ts` örneği:

```ts
import type { HTMLAttributes } from "vue";
import type { IVariantProps, IStatusProps, IBorderProps } from "../../../libs/infrastructure/types/IGlobalProps";

export type XyzSide = "start" | "end";

interface IProps
  extends IVariantProps<{ component: "xyz" }>,
    IStatusProps<{ component: "xyz" }>,
    IBorderProps,
    HTMLAttributes {
  message?: string;
  config?: {                // bileşene özel ayarlar config altında toplanır
    bar?: boolean | { side?: XyzSide };
  };
}

export default IProps;
```

`Props.ts` örneği:

```ts
export interface IMultiple { multiple: true; modelValue: Option[]; "onUpdate:modelValue"?: (v: Option[]) => void; }
export interface ISingle { multiple?: false; modelValue?: Option; "onUpdate:modelValue"?: (v: Option | undefined) => void; }

type Props = {
  options: Option[];
  config?: { clear?: boolean };
} & (IMultiple | ISingle) &
  Omit<IInputProps, "modelValue" | "onUpdate:modelValue">;

export default Props;
```

- Önce `IGlobalProps.ts` ve `libs/infrastructure/types/index.ts` içindeki ortak tipler kullanılır. Yeni union veya enum yalnızca gerçekten yoksa eklenir (enum'lar için `shared/Enums.ts` düzeni izlenir).
- `any` kullanılmaz. Bilinmeyen tipler için `unknown` + daraltma kullanılır.
- Davranış farkları tipte ayrılır:
  - Tekli/çoklu seçim için discriminated union kullanılır (`multiple: true` → `modelValue: Option[]`).
  - Controlled açılıp kapanma ve değerler `v-model` ile çalışır: React'teki `open: { get, set }` yerine `open` prop'u + `update:open` olayı (`v-model:open`), `value` + `onChange` yerine `modelValue` + `update:modelValue` kullanılır.
  - Controlled/uncontrolled ayrımı için prop tanımlıysa controlled, değilse iç state kullanılır.

## 6. Davranış kuralları

- **SSR güvenliği:** `window`, `document`, `sessionStorage` yalnızca `onMounted`, `watch` geri çağrısı veya handler içinde kullanılır. `watch(..., { immediate: true })` ve `watchEffect` sunucuda da çalışır. Teleport içeriği `mounted` bayrağından sonra render edilir.
- **Overlay'ler** (Modal, Popover, Tooltip, Drawer): `<Teleport to="body">` kullanılır. ESC ile kapanma, dışarı tıklama, focus yönetimi ve focus geri yükleme zorunludur. Örnek: `feedback/popup-confirm`.
- **Erişilebilirlik:** Doğru `role` ve `aria-*` nitelikleri kullanılır. Klavye ile gezinme sağlanır (ok tuşları, Enter, Escape).
- **Listeler:** Sıralanabilen ya da değişebilen listelerde `key={index}` kullanılmaz. Kararlı bir id kullanılır.
- **HTML enjeksiyonu:** `innerHTML` yalnızca escape edilmiş ya da sanitize edilmiş içerikle kullanılır.
- **Temizlik:** Zamanlayıcı ve dinleyiciler `onCleanup` ya da `onBeforeUnmount` ile kaldırılır.

## 7. CSS

- Ana dosya `src/assets/css/components/<kategori>/<bileşen>/styles.css` olur. Kurallar kök sınıf (`.har-xyz`) altında native CSS nesting (`&.blue`, `> .body`) ile yazılır.
- **Ham değer yazılmaz.** Uzunluk, renk, font ve süre değerlerinin hepsi `var(--...)` token'ı ile yazılır; `border-radius: 5px`, `padding: 14px`, `color: #333`, `font-weight: 600` gibi değerler kabul edilmez. `npm run lint:css` bunu denetler ve PR öncesi geçmelidir.
- Token katmanları (`src/assets/css/core/`):

  | Katman | Dosya | Örnek |
  | --- | --- | --- |
  | Primitive (Figma) | `tokens/primitives.css` | `--space-12`, `--radius-4`, `--stroke-1`, `--gray-500`, `--primary-600`, `--font-weight-strong` |
  | Semantic (Figma, Light/Dark) | `tokens/semantic.css` | `--color-text-primary`, `--color-background-default`, `--color-border-subtle`, `--color-background-brand-default` |
  | Tipografi (Figma text style) | `tokens/typography.css` | `--font-size-14`, `--line-height-20`, `--letter-spacing-minus-1`, `.har-type-body-md` |
  | Efekt (Figma) | `tokens/effects.css` | `--shadow-subtle`, `--shadow-default` |
  | Ölçek (Figma dışı kararlar) | `scale.css` | `--size-control-md`, `--size-icon-sm`, `--size-360`, `--z-index-popup`, `--motion-duration-220` |

- `tokens/` altındaki dosyalar `src/scripts/tokens/tokens.json` kaynağından `npm run tokens` ile üretilir ve elle düzenlenmez. Figma'da bir değişken değiştiğinde önce `tokens.json` güncellenir.
- Yalnız HARJS docs'undaki Colors sayfasındaki renkler kullanılır: primitive palet (`tokens/primitives.css`, `--<aile>-<ton>` ör. `--blue-600`) ve Figma semantic token'ları (`tokens/semantic.css`, `--color-*`). Kütüphane bunların dışında renk değişkeni üretmez ve tanımlamaz; `core/tokens` altında olmayan bir `--color-*` adı `npm run lint:css` ile yakalanır.
- Temaya göre değişmesi gereken zemin, metin, ikon ve çerçeve renklerinde semantic token kullanılır (`--color-text-*`, `--color-icon-*`, `--color-background-*`, `--color-border-*`). Kullanıcının seçtiği palet renkleri (`color="blue"`) primitive tonu doğrudan kullanır (`--blue-600`). Primitive tonlar temaya göre değişmez; dark'ta farklı bir ton gerekiyorsa yeni değişken yazılmaz, `light-dark(var(--blue-700), var(--blue-400))` kullanılır (`color-scheme` semantic.css'teki `data-theme` seçicilerinden miras alınır). Karartma katmanı `--color-transparent-overlay`, dolu zemin ya da görsel üstü metin `--color-text-on-dark` ile yazılır; daha açık bir ton ya da saydam bir palet tonu gerekiyorsa `color-mix(in srgb, var(--blue-500) 8%, transparent)` kullanılır.
- Tema `<html data-theme="light|dark">` ile seçilir; nitelik yoksa sistem tercihi (`prefers-color-scheme`) uygulanır.
- Boşluk ve küçük ölçüler (≤ 80px) `--space-*`, daha büyük genişlik/yükseklikler `--size-*`, kontrol yükseklikleri `--size-control-*`, ikonlar `--size-icon-*` ile yazılır. Ölçekte olmayan bir değer gerekiyorsa en yakın token seçilir; gerçekten ölçek dışı bir sınır (ör. çizim tuvali) gerekiyorsa bileşen kökünde `--_<ad>-<amaç>: 8000px;` olarak tanımlanır ve kullanımda `var()` ile çağrılır.
- `em` ve `%` gibi göreli birimler ile `@media` kırılım değerleri serbesttir.
- Yeni bir ortak değer gerekiyorsa bileşene gömülmez; `scale.css` dosyasına (ya da Figma değişkeniyse `tokens.json` dosyasına) eklenir.
- Konuya göre ayrılan parça dosyaları (`color.css`, `radius.css`, `size.css`, `icon.css`, `statuses.css` ...) `styles.css` en üstünde `@import url("./color.css");` biçiminde çekilir.
- **Üretilen CSS elle düzenlenmez.** Renk, radius ve size varyantları birçok bileşende `templates/*.template.css` şablonlarından (`__COLOR__`, `__RADIUS__`, `__SIZE__` yer tutucuları) `css.cjs` ile üretilir. Değişiklik şablona yapılır, ardından o klasörde `node css.cjs` çalıştırılır.
- **Değişkenden değişken türetilmez.** Her token ham değerini taşır (`--color-text-primary: #09090b; /* gray-950 */`); `--a: var(--b)` biçiminde takma ad yazılmaz. Bileşenler core token'ı doğrudan kullanır: `font-weight: var(--font-weight-strong)`, `letter-spacing: var(--letter-spacing-minus-1)`. Bileşen kökünde `--_<ad>` yalnızca ölçek dışı ham bir değer için tanımlanır, başka bir token'ı yeniden adlandırmak için tanımlanmaz.
- Renk ailesi Figma'nın rol zincirini izler: Brand (`color="primary"`), Neutral (`gray`) ve Danger (`red`) için `--color-background-<rol>-default|strong|stronger|weakest`, `--color-text-<rol>`, `--color-border-<rol>`, `--color-transparent-<rol>-0|8|12` kullanılır. Diğer palet renkleri aynı tarifi primitive tonlarla izler: default 600, strong 700, stronger 800 (iki temada aynı), weakest 50 → dark 950, metin/ikon/çerçeve 700 → dark 400, yumuşak çerçeve 300 → dark 700 (Figma Danger zinciriyle aynı), etkileşim katmanı 500'ün %8 / %12'si (şablonlar için `src/scripts/css-cjs-shared.cjs` → `paletteRole`). Hover ve pressed durumları Strong / Stronger ya da %8 / %12 etkileşim katmanıdır; disabled, varsayılan görünümün `opacity: var(--opacity-disabled)` ile soluklaşmış halidir.

## 8. Public API

- Yeni bileşen `src/index.ts` içine hem import hem `export { ... }` olarak, doğru kategori başlığı altına eklenir.
- Yeni dışa açık tip `libs/infrastructure/types` altından export edilir.
- Paket sürümü (`package.json` → `version`) yayın öncesi yükseltilir.

## 9. Yeni bileşen kontrol listesi

- [ ] React paketindeki karşılığı ve buradaki benzer en az 1 bileşen incelendi
- [ ] CSS klasörü ve `helpers.ts` + `helpers.test.ts` React paketinden kopyalandı
- [ ] `IProps.ts` / `Props.ts` hazır; bileşenin okuduğu her prop `props` seçeneğinde bildirildi
- [ ] `index.tsx` iskeleti ve bölüm başlık sırası doğru
- [ ] Metinler locale dosyalarında (tr + en)
- [ ] `src/index.ts` export'u eklendi
- [ ] `npx tsc --noEmit`, `npm test` ve `npm run lint:css` geçti
