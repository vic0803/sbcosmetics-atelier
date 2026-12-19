import { assetPath } from "@/lib/assets";
import type { Lang } from "@/lib/format";

export type Category = "face" | "body" | "hair";
export type RitualStep = "cleanse" | "tone" | "treat" | "seal" | "body" | "hair";
export type SkinType = "dry" | "combo" | "oily" | "sensitive" | "all";
export type SkinConcern =
  | "hydration"
  | "eyes"
  | "barrier"
  | "calming"
  | "cleansing"
  | "body"
  | "hair";

export interface LocalizedText {
  uk: string;
  en: string;
}

export interface LocalizedList {
  uk: string[];
  en: string[];
}

export interface ActiveDetail {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  note: LocalizedText;
}

export interface ProductVariant {
  label: LocalizedText;
  price: number;
}

export interface ProductSpecRow {
  label: LocalizedText;
  value: LocalizedText;
}

export interface Product {
  id: string;
  category: Category;
  ritualStep: RitualStep;
  stepNumber: string;
  badge: "bestseller" | "new" | null;
  rating: number;
  reviews: number;
  image: string;
  gallery: string[];
  line?: LocalizedText;
  productType: LocalizedText;
  name: LocalizedText;
  shortTagline: LocalizedText;
  story?: LocalizedText;
  texture: LocalizedText;
  price: number;
  variants: ProductVariant[];
  skinTypes: SkinType[];
  concerns: SkinConcern[];
  specs?: ProductSpecRow[];
  freeFrom?: LocalizedList;
  actives: ActiveDetail[];
  inci: string;
  benefits: LocalizedList;
  usage: LocalizedText;
  usageSteps?: LocalizedList;
  amPm: "am-pm" | "am" | "pm";
}

const RAW_PRODUCTS: Product[] = [
  {
    id: "serum-gel",
    category: "face",
    ritualStep: "treat",
    stepNumber: "03",
    badge: "bestseller",
    rating: 4.95,
    reviews: 131,
    image: "/assets/products/serum-gel.jpg",
    gallery: [
      "/assets/products/serum-gel.jpg",
      "/assets/editorial/campaign-ritual.jpg",
      "/assets/editorial/journal-actives.jpg",
    ],
    line: { uk: "Дотик шовку", en: "Silk Touch" },
    productType: {
      uk: "Гель-сироватка для обличчя, шиї та декольте",
      en: "Hydrating gel serum for face, neck & décolleté",
    },
    name: {
      uk: "Гель-сироватка для обличчя, шиї та декольте «Дотик шовку»",
      en: "Silk Touch — Hydrating Gel Serum",
    },
    shortTagline: {
      uk: "Невагоме зволоження та шовковисте сяйво під макіяж",
      en: "Weightless deep hydration & luminous finish under makeup",
    },
    texture: {
      uk: "Прозорий невагомий гель · миттєве вбирання",
      en: "Crystal-clear weightless gel · instant absorption",
    },
    price: 1200,
    variants: [
      { label: { uk: "50 мл", en: "50 ml" }, price: 1200 },
      { label: { uk: "30 мл", en: "30 ml" }, price: 820 },
    ],
    skinTypes: ["dry", "combo", "sensitive", "all"],
    concerns: ["hydration", "barrier"],
    actives: [
      {
        id: "hyaluronic",
        name: { uk: "Гіалуронова кислота", en: "Hyaluronic Acid" },
        role: { uk: "Глибоке зволоження", en: "Deep Hydration" },
        note: {
          uk: "Утримує вологу в епідермісі та розгладжує мікрорельєф без липкості.",
          en: "Binds moisture in the epidermis and smooths texture without stickiness.",
        },
      },
      {
        id: "aloe-co2",
        name: { uk: "Алое вера (CO₂)", en: "Aloe Vera (CO₂)" },
        role: { uk: "Заспокоєння", en: "Calming" },
        note: {
          uk: "Чистий CO₂-екстракт миттєво знімає почервоніння та дискомфорт.",
          en: "Pure CO₂ extract rapidly calms redness and tightness.",
        },
      },
      {
        id: "panthenol",
        name: { uk: "D-пантенол & Бетаїн", en: "D-Panthenol & Betaine" },
        role: { uk: "Відновлення бар'єру", en: "Barrier Repair" },
        note: {
          uk: "Зміцнюють ліпідний бар'єр та підтримують водний баланс клітин.",
          en: "Reinforce the lipid barrier and maintain cellular hydration balance.",
        },
      },
      {
        id: "vitamin-e",
        name: { uk: "Вітамін E", en: "Vitamin E" },
        role: { uk: "Антиоксидант", en: "Antioxidant" },
        note: {
          uk: "Захищає шкіру від оксидативного стресу та передчасного старіння.",
          en: "Shields skin from oxidative stress and environmental fatigue.",
        },
      },
    ],
    inci: "Aqua, Sodium Hyaluronate, Aloe Barbadensis Leaf Extract, Glycerin, Betaine, Panthenol, Tocopherol (Vitamin E), Allantoin",
    benefits: {
      uk: [
        "Інтенсивне багаторівневе зволоження на весь день",
        "Ідеальна легка основа під крем та макіяж без скочування",
        "Підходить для обличчя, зони навколо очей, шиї та декольте",
      ],
      en: [
        "Intense multi-level hydration throughout the day",
        "Featherlight base under cream and makeup with zero pilling",
        "Safe for face, eye contour, neck and décolleté",
      ],
    },
    usage: {
      uk: "Нанесіть 2–3 краплі на злегка вологу шкіру після тоніка вранці та ввечері. Запечатайте кремом.",
      en: "Press 2–3 drops onto damp skin after toning, morning and evening. Follow with moisturizer.",
    },
    amPm: "am-pm",
  },
  {
    id: "eye-cream",
    category: "face",
    ritualStep: "treat",
    stepNumber: "03",
    badge: "bestseller",
    rating: 4.9,
    reviews: 118,
    image: "/assets/products/eye-cream.jpg",
    gallery: [
      "/assets/products/eye-cream.jpg",
      "/assets/editorial/campaign-giftset.jpg",
    ],
    line: { uk: "Крем для очей та обличчя 2в1", en: "2-in-1 Eye & Face Cream" },
    productType: {
      uk: "Зволожувальний догляд для делікатної зони навколо очей",
      en: "Hydrating care for delicate eye contour & face",
    },
    name: {
      uk: "Зволожувальний крем для шкіри навколо очей та обличчя 2в1",
      en: "Hydrating 2-in-1 Eye Contour & Face Cream",
    },
    shortTagline: {
      uk: "Кофеїн і гіалуронова кислота проти набряків і втоми",
      en: "Caffeine & hyaluronic acid for depuffing and rested radiance",
    },
    texture: {
      uk: "Шовковиста невагома емульсія · без ароматів",
      en: "Silky featherlight emulsion · gentle around eyes",
    },
    price: 1200,
    variants: [{ label: { uk: "30 мл", en: "30 ml" }, price: 1200 }],
    skinTypes: ["dry", "combo", "sensitive", "all"],
    concerns: ["eyes", "hydration"],
    actives: [
      {
        id: "caffeine",
        name: { uk: "Кофеїн", en: "Caffeine" },
        role: { uk: "Дренаж і тонус", en: "Depuffing & Tone" },
        note: {
          uk: "Активує мікроциркуляцію, зменшує ранкові набряки та темні кола.",
          en: "Boosts microcirculation to soften morning puffiness and fatigue.",
        },
      },
      {
        id: "hyaluronic",
        name: { uk: "Гіалуронова кислота", en: "Hyaluronic Acid" },
        role: { uk: "Пружність", en: "Plumping" },
        note: {
          uk: "Наповнює тонку шкіру навколо очей вологою та пом'якшує зморшки сухості.",
          en: "Replenishes delicate eye skin to soften dehydration fine lines.",
        },
      },
      {
        id: "shea",
        name: { uk: "Олія ши & Вітамін E", en: "Shea Butter & Vitamin E" },
        role: { uk: "Живлення", en: "Nourishment" },
        note: {
          uk: "Забезпечують м'якість і комфорт без відчуття тяжкості.",
          en: "Deliver lasting softness and comfort without heaviness.",
        },
      },
    ],
    inci: "Aqua, Caprylic/Capric Triglyceride, Glycerin, Butyrospermum Parkii Butter, Caffeine, Tocopherol",
    benefits: {
      uk: [
        "Помітно зменшує набряки та ознаки втоми зранку",
        "Універсальна делікатна формула 2в1 для повік і всього обличчя",
        "Гігієнічний вакуумний дозатор зберігає свіжість активів",
      ],
      en: [
        "Visibly reduces morning puffiness and signs of fatigue",
        "Gentle 2-in-1 formula calibrated for both eye contour and face",
        "Airless pump preserves potency and purity of every drop",
      ],
    },
    usage: {
      uk: "Вранці та ввечері наносьте легкими постукуваннями подушечок пальців по орбітальній кістці та обличчю.",
      en: "Morning and evening, tap lightly along the orbital bone and face with fingertips.",
    },
    amPm: "am-pm",
  },
  {
    id: "day-cream",
    category: "face",
    ritualStep: "seal",
    stepNumber: "04",
    badge: "bestseller",
    rating: 4.88,
    reviews: 89,
    image: "/assets/products/day-cream.jpg",
    gallery: [
      "/assets/products/day-cream.jpg",
      "/assets/products/day-cream-5.jpg",
      "/assets/products/day-cream-2.jpg",
      "/assets/products/day-cream-3.jpg",
      "/assets/products/day-cream-4.jpg",
    ],
    line: { uk: "Щоденний зволожувальний крем", en: "Daily Hydrating Cream" },
    productType: {
      uk: "Для обличчя, шиї та зони декольте",
      en: "For face, neck & décolleté",
    },
    name: {
      uk: "Щоденний зволожувальний крем для обличчя, шиї та декольте",
      en: "Essential Care — Daily Hydrating Face & Neck Cream",
    },
    shortTagline: {
      uk: "Зміцнення шкірного бар'єру та оксамитовий комфорт на весь день",
      en: "Daily barrier nourishment with a velvety satin finish all day",
    },
    story: {
      uk: "Щоденний зволожувальний крем створений для відновлення ліпідного бар'єру та м'якого захисту шкіри обличчя, шиї й зони декольте. Холоднопресовані олії солодкого мигдалю та виноградних кісточок у парі з протеїнами пшениці й екстрактами алое та зеленого чаю глибоко живлять, заспокоюють чутливість і дарують оксамитовий фініш без жирного блиску.",
      en: "Formulated to rebuild the lipid barrier and gently shield face, neck, and décolleté skin. Cold-pressed sweet almond and grapeseed oils paired with wheat proteins, aloe, and green tea extracts deeply nourish, calm sensitivity, and leave a velvety satin finish with zero greasy shine.",
    },
    texture: {
      uk: "Збитий крем-флюїд · оксамитовий фініш без блиску",
      en: "Whipped satin cream · breathable matte-velvet finish",
    },
    price: 950,
    variants: [{ label: { uk: "50 мл", en: "50 ml" }, price: 950 }],
    skinTypes: ["dry", "combo", "sensitive", "all"],
    concerns: ["barrier", "hydration", "calming"],
    specs: [
      {
        label: { uk: "Тип шкіри", en: "Skin Type" },
        value: {
          uk: "Суха, нормальна, комбінована та чутлива",
          en: "Dry, normal, combination & sensitive",
        },
      },
      {
        label: { uk: "Зона нанесення", en: "Target Area" },
        value: {
          uk: "Обличчя, шия та зона декольте · ранок і вечір",
          en: "Face, neck & décolleté · morning and evening",
        },
      },
      {
        label: { uk: "Класифікація", en: "Standard" },
        value: {
          uk: "Натуральна · Малі партії · База під макіяж",
          en: "Natural · Small-Batch · Makeup-Friendly Base",
        },
      },
    ],
    freeFrom: {
      uk: [
        "Без важких силіконів",
        "Без мінеральних олій",
        "Без парабенів",
        "Без синтетичних барвників",
      ],
      en: [
        "No heavy silicones",
        "Mineral-oil free",
        "Paraben-free",
        "No synthetic dyes",
      ],
    },
    actives: [
      {
        id: "almond-grape",
        name: { uk: "Олії мигдалю та винограду", en: "Almond & Grapeseed Oils" },
        role: { uk: "Ліпідний баланс", en: "Lipid Balance" },
        note: {
          uk: "Холоднопресовані олії живлять і пом'якшують, не забиваючи пори.",
          en: "Cold-pressed botanical oils nourish deeply without clogging pores.",
        },
      },
      {
        id: "wheat-protein",
        name: { uk: "Протеїни пшениці", en: "Wheat Protein" },
        role: { uk: "Еластичність", en: "Elasticity" },
        note: {
          uk: "Підтримують природний бар'єр і надають шкірі пружності.",
          en: "Reinforce skin resilience and velvety smoothness.",
        },
      },
      {
        id: "green-tea",
        name: { uk: "Зелений чай & Лаванда", en: "Green Tea & Lavender" },
        role: { uk: "Антиоксиданти", en: "Antioxidant Shield" },
        note: {
          uk: "Заспокоюють чутливу шкіру та дарують природний тонкий аромат.",
          en: "Calm reactive skin with a subtle natural botanical aroma.",
        },
      },
    ],
    inci: "Aqua, Betaine, Aloe Barbadensis Leaf Extract, Prunus Amygdalus Dulcis Oil, Vitis Vinifera Seed Oil, Camellia Sinensis Leaf Extract, Hydrolyzed Wheat Protein, Panthenol, Lavandula Angustifolia Oil",
    benefits: {
      uk: [
        "Відновлює та захищає ліпідний бар'єр протягом дня",
        "Швидко вбирається без жирної плівки чи блиску",
        "Підходить для обличчя, шиї та ніжної зони декольте",
      ],
      en: [
        "Restores and protects the skin barrier all day",
        "Absorbs cleanly with zero greasy residue",
        "Designed for face, neck and delicate décolleté",
      ],
    },
    usage: {
      uk: "Нанесіть невелику кількість крему після сироватки вранці та ввечері легкими висхідними рухами.",
      en: "Smooth a pearl-sized amount over serum morning and evening using upward strokes.",
    },
    usageSteps: {
      uk: [
        "Очистіть шкіру та нанесіть тонік і зволожувальну сироватку (наприклад, «Дотик шовку»).",
        "Візьміть невелику кількість крему розміром із перлину та розігрійте між подушечками пальців.",
        "Розподіліть легкими висхідними рухами по масажних лініях обличчя, шиї та зони декольте.",
        "Використовуйте щодня вранці (ідеальна основа під макіяж) та ввечері для запечатування вологи.",
      ],
      en: [
        "Cleanse skin and apply toner followed by your hydrating serum (such as Silk Touch).",
        "Take a pearl-sized amount of cream and warm it gently between fingertips.",
        "Smooth across face, neck, and décolleté with light upward massage strokes.",
        "Use morning (as a velvety makeup base) and evening to seal in lasting hydration.",
      ],
    },
    amPm: "am-pm",
  },
  {
    id: "toner-aloe",
    category: "face",
    ritualStep: "tone",
    stepNumber: "02",
    badge: "new",
    rating: 4.85,
    reviews: 27,
    image: "/assets/products/toner-aloe.jpg",
    gallery: [
      "/assets/products/toner-aloe.jpg",
      "/assets/editorial/journal-actives.jpg",
    ],
    line: { uk: "Фреш Алое", en: "Fresh Aloe" },
    productType: {
      uk: "Тонік для обличчя з янтарною кислотою",
      en: "Botanical face toner with succinic acid",
    },
    name: {
      uk: "Тонік для обличчя «Фреш Алое» з янтарною кислотою",
      en: "Fresh Aloe — Botanical Facial Mist Toner",
    },
    shortTagline: {
      uk: "Делікатне оновлення pH та свіжість гідролату алое",
      en: "pH-restoring aloe hydrosol with 0.2% succinic acid glow",
    },
    texture: {
      uk: "Дрібнодисперсний освіжальний міст · аромат вербени",
      en: "Ultra-fine botanical mist · crisp lemon verbena note",
    },
    price: 600,
    variants: [{ label: { uk: "200 мл", en: "200 ml" }, price: 600 }],
    skinTypes: ["combo", "oily", "sensitive", "all"],
    concerns: ["hydration", "calming", "cleansing"],
    actives: [
      {
        id: "aloe-hydrosol",
        name: { uk: "Гідролат алое вера", en: "Aloe Vera Hydrosol" },
        role: { uk: "Зволоження", en: "Soothing Hydration" },
        note: {
          uk: "Насичує вологою одразу після контакту з водою та знімає стягнутість.",
          en: "Replenishes moisture immediately after cleansing and eases tightness.",
        },
      },
      {
        id: "succinic",
        name: { uk: "Янтарна кислота 0,2%", en: "Succinic Acid 0.2%" },
        role: { uk: "Делікатне оновлення", en: "Gentle Renewal" },
        note: {
          uk: "М'яко вирівнює тон, освіжає пори та надає здорового сяйва без подразнень.",
          en: "Refines tone and pores softly without irritation or photosensitivity.",
        },
      },
      {
        id: "verbena",
        name: { uk: "Вербена лимонна", en: "Lemon Verbena" },
        role: { uk: "Тонізація", en: "Botanical Toning" },
        note: {
          uk: "Тонізує та освіжає шкіру, готуючи її до кращого проникнення сироватки.",
          en: "Revitalizes skin and preps it for optimal serum absorption.",
        },
      },
    ],
    inci: "Aqua (Aloe Barbadensis Hydrosol), Betaine, Succinic Acid, Vitis Vinifera Seed Oil, Hydrolyzed Wheat Protein, Lippia Citriodora Oil, Panthenol",
    benefits: {
      uk: [
        "Миттєво відновлює фізіологічний pH після вмивання",
        "Янтарна кислота 0,2% м'яко освітлює тон без агресії",
        "Підсилює дію наступної сироватки та крему",
      ],
      en: [
        "Restores balanced pH immediately after cleansing",
        "0.2% succinic acid brightens gently without stinging",
        "Boosts absorption of your serum and moisturizer",
      ],
    },
    usage: {
      uk: "Розпиліть безпосередньо на очищене обличчя або нанесіть долонями. Не змивайте.",
      en: "Mist directly over cleansed skin or press in with palms. Do not rinse.",
    },
    amPm: "am-pm",
  },
  {
    id: "gel-mask",
    category: "face",
    ritualStep: "treat",
    stepNumber: "03",
    badge: "bestseller",
    rating: 4.9,
    reviews: 36,
    image: "/assets/products/gel-mask.jpg",
    gallery: [
      "/assets/products/gel-mask.jpg",
      "/assets/editorial/campaign-giftset.jpg",
    ],
    line: { uk: "Рідкі патчі", en: "Liquid Patches" },
    productType: {
      uk: "Гель-маска для обличчя та зони під очима",
      en: "Cooling gel mask for face & under-eyes",
    },
    name: {
      uk: "Гель-маска для обличчя та зони під очима «Рідкі патчі»",
      en: "Liquid Patches — Cooling Eye & Face Gel Mask",
    },
    shortTagline: {
      uk: "Експрес-ліфтинг і свіжість за 10 хвилин вранці",
      en: "10-minute botanical cooling wake-up for eyes & face",
    },
    texture: {
      uk: "Охолоджувальний смарагдовий гель · ефект патчів",
      en: "Cooling emerald botanical gel · instant patch effect",
    },
    price: 500,
    variants: [{ label: { uk: "100 мл", en: "100 ml" }, price: 500 }],
    skinTypes: ["dry", "combo", "oily", "sensitive", "all"],
    concerns: ["eyes", "hydration", "calming"],
    actives: [
      {
        id: "caffeine",
        name: { uk: "Кофеїн", en: "Caffeine" },
        role: { uk: "Проти набряків", en: "Anti-Puffiness" },
        note: {
          uk: "Швидко прибирає сліди недосипання та повертає погляду свіжість.",
          en: "Rapidly diminishes signs of late nights and revitalizes tired eyes.",
        },
      },
      {
        id: "hyaluronic",
        name: { uk: "Гіалуронова кислота", en: "Hyaluronic Acid" },
        role: { uk: "Експрес-зволоження", en: "Flash Hydration" },
        note: {
          uk: "Розгладжує шкіру за 10 хвилин перед важливою подією чи макіяжем.",
          en: "Plumps and smooths skin in 10 minutes before makeup or events.",
        },
      },
      {
        id: "green-tea",
        name: { uk: "Зелений чай & Алантоїн", en: "Green Tea & Allantoin" },
        role: { uk: "Охолодження", en: "Cooling Relief" },
        note: {
          uk: "Дарують приємну прохолоду, заспокоюють і підвищують пружність.",
          en: "Deliver gentle cooling comfort while calming and toning.",
        },
      },
    ],
    inci: "Aqua, Caffeine, Betaine, Sodium Hyaluronate, Allantoin, Panthenol, Aloe Barbadensis Leaf Extract, Camellia Sinensis Leaf Extract, Tocopherol",
    benefits: {
      uk: [
        "Замінює десятки одноразових патчів — вистачає на місяці",
        "Приємно охолоджує та знімає ранкові набряки за 10–15 хв",
        "Не потребує обов'язкового змивання — залишки ніжно вбиваються",
      ],
      en: [
        "Replaces dozens of single-use patches — lasts for months",
        "Cools and depuffs under-eyes in 10–15 minutes",
        "Leave-on friendly — gently tap any remaining veil into skin",
      ],
    },
    usage: {
      uk: "Нанесіть тонким шаром під очі або на все обличчя на 10–15 хвилин. Зберігайте у холодильнику для підсиленого ефекту.",
      en: "Apply a thin veil under eyes or across face for 10–15 minutes. Chill in the fridge for extra depuffing.",
    },
    amPm: "am",
  },
  {
    id: "face-foam",
    category: "face",
    ritualStep: "cleanse",
    stepNumber: "01",
    badge: null,
    rating: 4.82,
    reviews: 73,
    image: "/assets/products/face-foam.jpg",
    gallery: ["/assets/products/face-foam.jpg"],
    line: { uk: "Делікатна пінка для вмивання", en: "Gentle Cleansing Foam" },
    productType: {
      uk: "Для щоденного очищення обличчя",
      en: "For daily facial cleansing",
    },
    name: {
      uk: "Делікатна пінка для щоденного очищення обличчя",
      en: "Gentle Daily Botanical Cleansing Foam",
    },
    shortTagline: {
      uk: "Хмаринка очищення з ромашкою без сухості та стягнутості",
      en: "Airy chamomile foam that cleanses without stripping",
    },
    texture: {
      uk: "Невагома вершкова мікропіна · pH-нейтральна",
      en: "Airy botanical micro-foam · pH-balanced",
    },
    price: 890,
    variants: [{ label: { uk: "150 мл", en: "150 ml" }, price: 890 }],
    skinTypes: ["dry", "sensitive", "combo", "all"],
    concerns: ["cleansing", "calming", "barrier"],
    actives: [
      {
        id: "chamomile",
        name: { uk: "Екстракт ромашки", en: "Chamomile Extract" },
        role: { uk: "Заспокоєння", en: "Soothing" },
        note: {
          uk: "Знімає реактивність і підтримує комфорт навіть дуже чутливої шкіри.",
          en: "Calms reactive skin and keeps cleansing completely comfortable.",
        },
      },
      {
        id: "coco-glucoside",
        name: { uk: "Рослинні ПАР (Coco-Glucoside)", en: "Plant-Derived Cleansers" },
        role: { uk: "М'яке очищення", en: "Gentle Cleanse" },
        note: {
          uk: "Видаляють забруднення та легкий макіяж, не руйнуючи ліпідний бар'єр.",
          en: "Lift impurities and daily buildup without disturbing natural lipids.",
        },
      },
      {
        id: "panthenol",
        name: { uk: "D-пантенол", en: "D-Panthenol" },
        role: { uk: "М'якість", en: "Conditioning" },
        note: {
          uk: "Залишає шкіру м'якою й зволоженою одразу після вмивання.",
          en: "Leaves skin supple and calm immediately after rinsing.",
        },
      },
    ],
    inci: "Aqua, Coco-Glucoside, Glycerin, Panthenol, Chamomilla Recutita Flower Extract",
    benefits: {
      uk: [
        "Очищує без відчуття скрипу, стягнутості та сухості",
        "Без сульфатів (SLS/SLES), спирту та різких ароматів",
        "Ідеальна для чутливої та зневодненої шкіри щодня",
      ],
      en: [
        "Cleanses thoroughly with zero tightness or dryness",
        "Free from harsh sulfates (SLS/SLES) and drying alcohols",
        "Ideal daily cleanser for sensitive and dehydrated skin",
      ],
    },
    usage: {
      uk: "Видавіть 1–2 натискання пінки на вологе обличчя, м'яко помасажуйте 30 секунд і змийте теплою водою.",
      en: "Massage 1–2 pumps onto damp skin for 30 seconds and rinse with lukewarm water.",
    },
    amPm: "am-pm",
  },
  {
    id: "wash-gel",
    category: "face",
    ritualStep: "cleanse",
    stepNumber: "01",
    badge: null,
    rating: 4.75,
    reviews: 51,
    image: "/assets/products/wash-gel.jpg",
    gallery: ["/assets/products/wash-gel.jpg"],
    line: { uk: "Крем-гель для вмивання", en: "Cream-Gel Facial Wash" },
    productType: {
      uk: "Для підлітків та дорослих",
      en: "For teens & adults",
    },
    name: {
      uk: "Крем-гель для вмивання обличчя для підлітків та дорослих",
      en: "Cream-Gel Facial Wash for Teens & Adults",
    },
    shortTagline: {
      uk: "Кремова текстура для м'якого очищення комбінованої й проблемної шкіри",
      en: "Creamy sulfate-free wash for balanced, clear daily skin",
    },
    texture: {
      uk: "Ніжний зволожувальний крем-гель",
      en: "Cushioning hydrating cream-gel",
    },
    price: 500,
    variants: [{ label: { uk: "200 мл", en: "200 ml" }, price: 500 }],
    skinTypes: ["combo", "oily", "all"],
    concerns: ["cleansing", "calming"],
    actives: [
      {
        id: "aloe-juice",
        name: { uk: "Сік алое вера", en: "Aloe Vera Juice" },
        role: { uk: "Баланс", en: "Clarity & Calm" },
        note: {
          uk: "Заспокоює схильну до висипань шкіру та запобігає пересушуванню.",
          en: "Calms blemish-prone skin without triggering rebound oiliness.",
        },
      },
      {
        id: "panthenol",
        name: { uk: "D-пантенол & Гліцерин", en: "D-Panthenol & Glycerin" },
        role: { uk: "Комфорт", en: "Hydration" },
        note: {
          uk: "Пом'якшують шкіру та підтримують здоровий мікробіом.",
          en: "Keep skin soft and balanced through daily cleansing.",
        },
      },
    ],
    inci: "Aqua, Coco-Glucoside, Glycerin, Aloe Barbadensis Leaf Juice, Panthenol",
    benefits: {
      uk: [
        "Безпечна формула для підліткової та дорослої шкіри",
        "Дбайливо прибирає надлишок себуму без пересушування",
        "Економний об'єм 200 мл зі зручним дозатором",
      ],
      en: [
        "Thoughtful formula tailored for both teen and adult skin",
        "Removes excess sebum gently without stripping",
        "Generous 200 ml bottle with easy pump dispenser",
      ],
    },
    usage: {
      uk: "Нанесіть на вологу шкіру обличчя вранці та ввечері, ніжно помасажуйте і змийте водою.",
      en: "Massage onto damp face morning and evening, then rinse thoroughly.",
    },
    amPm: "am-pm",
  },
  {
    id: "body-cream",
    category: "body",
    ritualStep: "body",
    stepNumber: "05",
    badge: "new",
    rating: 4.92,
    reviews: 31,
    image: "/assets/products/body-cream.jpg",
    gallery: ["/assets/products/body-cream.jpg"],
    line: { uk: "Універсальний крем для тіла", en: "Universal Body Cream" },
    productType: {
      uk: "Відновлення, заспокоєння і зволоження",
      en: "Repair, calming & deep hydration",
    },
    name: {
      uk: "Універсальний крем для тіла: відновлення, заспокоєння та зволоження",
      en: "Universal Botanical Body Repair Cream",
    },
    shortTagline: {
      uk: "Сквалан, алое та олія ши для шовкової шкіри після душу",
      en: "Olive squalane, aloe & shea for deeply restored supple skin",
    },
    texture: {
      uk: "Насичений невагомий лосьйон · швидке вбирання",
      en: "Rich-yet-fluid lotion · zero sticky film",
    },
    price: 400,
    variants: [{ label: { uk: "200 мл", en: "200 ml" }, price: 400 }],
    skinTypes: ["dry", "sensitive", "all"],
    concerns: ["body", "barrier", "hydration"],
    actives: [
      {
        id: "shea-almond",
        name: { uk: "Олія ши та мигдалю", en: "Shea & Sweet Almond Oils" },
        role: { uk: "Живлення", en: "Deep Nourishment" },
        note: {
          uk: "Миттєво усувають лущення та сухість на ліктях, гомілках і руках.",
          en: "Instantly relieve dryness and rough patches across body and hands.",
        },
      },
      {
        id: "panthenol",
        name: { uk: "D-пантенол & Алое", en: "D-Panthenol & Aloe" },
        role: { uk: "Після процедур", en: "Post-Care Calm" },
        note: {
          uk: "Заспокоюють шкіру після засмаги, депіляції та жорсткої води.",
          en: "Calm skin after sun exposure, hair removal, or dry winter air.",
        },
      },
    ],
    inci: "Aqua, Butyrospermum Parkii Butter, Prunus Amygdalus Dulcis Oil, Glycerin, Panthenol, Aloe Barbadensis Leaf Extract, Tocopherol",
    benefits: {
      uk: [
        "Відновлює суху та чутливу шкіру тіла з першого нанесення",
        "Вбирається за хвилину — можна одразу одягатися",
        "Ніжна формула підходить для всієї родини",
      ],
      en: [
        "Restores dry, sensitive body skin from the very first application",
        "Absorbs cleanly in under a minute — dress right away",
        "Gentle botanical formula suited for the whole family",
      ],
    },
    usage: {
      uk: "Наносьте на чисту злегка вологу шкіру тіла після душу плавними масажними рухами.",
      en: "Massage smoothly onto clean, slightly damp skin after showering.",
    },
    amPm: "pm",
  },
  {
    id: "intimate-foam",
    category: "body",
    ritualStep: "body",
    stepNumber: "05",
    badge: null,
    rating: 4.85,
    reviews: 42,
    image: "/assets/products/intimate-foam.jpg",
    gallery: ["/assets/products/intimate-foam.jpg"],
    line: { uk: "Пінка «Щоденна»", en: "Pure Daily Foam" },
    productType: {
      uk: "Для зовнішньої інтимної гігієни",
      en: "For gentle intimate hygiene",
    },
    name: {
      uk: "Делікатна пінка для зовнішньої інтимної гігієни «Щоденна»",
      en: "Pure Daily — Gentle Intimate Hygiene Foam",
    },
    shortTagline: {
      uk: "Молочна кислота та сік алое для природного балансу pH",
      en: "Lactic acid & aloe juice respecting natural physiological pH",
    },
    texture: {
      uk: "Ультрам'яка невагома пінка без віддушок",
      en: "Ultra-soft fragrance-free botanical foam",
    },
    price: 600,
    variants: [{ label: { uk: "150 мл", en: "150 ml" }, price: 600 }],
    skinTypes: ["sensitive", "all"],
    concerns: ["body", "calming"],
    actives: [
      {
        id: "lactic",
        name: { uk: "Молочна кислота", en: "Lactic Acid" },
        role: { uk: "Природний pH", en: "Physiological pH" },
        note: {
          uk: "Підтримує здоровий кислотно-лужний баланс і комфорт щодня.",
          en: "Supports healthy natural pH and daily comfort.",
        },
      },
      {
        id: "aloe-panthenol",
        name: { uk: "Алое вера & D-пантенол", en: "Aloe Vera & D-Panthenol" },
        role: { uk: "Делікатність", en: "Soothing Care" },
        note: {
          uk: "Запобігають подразненню та сухості найделікатнішої шкіри.",
          en: "Prevent dryness and irritation on the most delicate skin.",
        },
      },
    ],
    inci: "Aqua, Coco-Glucoside, Lactic Acid, Glycerin, Aloe Barbadensis Leaf Juice, Panthenol",
    benefits: {
      uk: [
        "Фізіологічний pH із натуральною молочною кислотою",
        "Без мила, сульфатів та синтетичних ароматизаторів",
        "Рекомендована для щоденного делікатного догляду",
      ],
      en: [
        "Physiological pH balanced with natural lactic acid",
        "Zero soap, sulfates, or synthetic fragrances",
        "Crafted for gentle everyday comfort",
      ],
    },
    usage: {
      uk: "Нанесіть невелику кількість пінки, делікатно очистіть і змийте теплою водою.",
      en: "Apply a small pump, cleanse gently and rinse with lukewarm water.",
    },
    amPm: "am-pm",
  },
  {
    id: "shampoo",
    category: "hair",
    ritualStep: "hair",
    stepNumber: "06",
    badge: null,
    rating: 4.8,
    reviews: 58,
    image: "/assets/products/shampoo.jpg",
    gallery: [
      "/assets/products/shampoo.jpg",
      "/assets/products/shampoo-2.jpg",
      "/assets/products/shampoo-3.jpg",
      "/assets/products/shampoo-4.jpg",
      "/assets/products/shampoo-5.jpg",
      "/assets/products/shampoo-6.jpg",
    ],
    line: { uk: "Шампунь для об'єму волосся", en: "Volumizing Hair Shampoo" },
    productType: {
      uk: "Для укріплення і стимулювання росту волосся",
      en: "For strengthening & stimulating hair growth",
    },
    name: {
      uk: "Шампунь для об'єму волосся · Для укріплення і стимулювання росту волосся",
      en: "Volumizing Hair Shampoo · For Strengthening & Stimulating Hair Growth",
    },
    shortTagline: {
      uk: "Твердий натуральний шампунь ручної роботи для зміцнення коренів, прикореневого об’єму та здорового росту волосся.",
      en: "A handcrafted natural solid shampoo bar formulated for root strength, natural volume, and healthy hair growth.",
    },
    story: {
      uk: "Цей шампунь розроблений спеціально для тих, хто хоче не тільки ефективно очищати волосся, а й стимулювати його ріст, зміцнювати корені та запобігати ламкості. Унікальне поєднання природних компонентів допомагає активізувати «сплячі» волосяні фолікули, покращує кровообіг шкіри голови та створює ідеальні умови для росту густого, здорового волосся.",
      en: "Formulated specifically for those who want more than gentle cleansing — it actively stimulates hair growth, fortifies roots, and prevents breakage. A synergy of botanical actives helps awaken dormant hair follicles, boosts scalp microcirculation, and creates ideal conditions for thicker, resilient hair.",
    },
    texture: {
      uk: "Твердий концентрований брусок ручної роботи",
      en: "Concentrated handcrafted solid shampoo bar",
    },
    price: 800,
    variants: [{ label: { uk: "100 г", en: "100 g" }, price: 800 }],
    skinTypes: ["all"],
    concerns: ["hair"],
    specs: [
      {
        label: { uk: "Тип волосся", en: "Hair Type" },
        value: {
          uk: "Усі типи, особливо тонке, ослаблене та схильне до випадіння",
          en: "All types, especially fine, weakened & prone to thinning",
        },
      },
      {
        label: { uk: "Шкіра голови", en: "Scalp Type" },
        value: {
          uk: "Нормальна, суха, чутлива, жирна та проблемна",
          en: "Normal, dry, sensitive, oily & problem-prone",
        },
      },
      {
        label: { uk: "Класифікація", en: "Standard" },
        value: {
          uk: "Натуральна · Гіпоалергенна · Унісекс",
          en: "Natural · Hypoallergenic · Unisex",
        },
      },
    ],
    freeFrom: {
      uk: [
        "Без сульфатів (SLS / ALS)",
        "Без силіконів",
        "Без парабенів",
        "Без синтетичних барвників і віддушок",
      ],
      en: [
        "Sulfate-free (no SLS / ALS)",
        "Silicone-free",
        "Paraben-free",
        "No synthetic dyes or fragrances",
      ],
    },
    actives: [
      {
        id: "laurel-oil",
        name: { uk: "Олія лавра", en: "Bay Laurel Oil" },
        role: { uk: "Проти випадіння", en: "Anti-Hair Loss" },
        note: {
          uk: "Зміцнює волосся від коренів до кінчиків, запобігає випадінню та покращує еластичність.",
          en: "Fortifies hair from root to tip, reduces shedding, and improves elasticity.",
        },
      },
      {
        id: "lactic-acid",
        name: { uk: "Молочна кислота", en: "Lactic Acid" },
        role: { uk: "Оновлення шкіри", en: "Scalp Renewal" },
        note: {
          uk: "Дбайливо відлущує ороговілі клітини, покращує мікроциркуляцію та підтримує зволоженість шкіри голови.",
          en: "Gently exfoliates buildup, boosts microcirculation, and maintains scalp hydration.",
        },
      },
      {
        id: "phytokeratin",
        name: { uk: "Фітокератин", en: "Phytokeratin" },
        role: { uk: "Відновлення", en: "Repair & Shine" },
        note: {
          uk: "Відновлює пошкоджену структуру волосся, робить його сильним, блискучим і гладеньким.",
          en: "Rebuilds damaged hair structure for stronger, smoother, glossier strands.",
        },
      },
      {
        id: "d-panthenol",
        name: { uk: "D-пантенол", en: "D-Panthenol" },
        role: { uk: "Заспокоєння", en: "Soothing" },
        note: {
          uk: "Заспокоює шкіру голови, зменшує свербіж і подразнення, надає м’якості та шовковистості.",
          en: "Calms scalp itchiness and irritation while leaving hair soft and silky.",
        },
      },
      {
        id: "menthol",
        name: { uk: "Ментол", en: "Menthol" },
        role: { uk: "Свіжість і тонус", en: "Cooling Tone" },
        note: {
          uk: "Забезпечує приємне охолодження, стимулює кровообіг у шкірі голови та освіжає волосся.",
          en: "Delivers crisp cooling freshness and stimulates scalp blood flow.",
        },
      },
      {
        id: "red-pepper",
        name: { uk: "Екстракт червоного перцю", en: "Red Pepper Extract" },
        role: { uk: "Стимуляція росту", en: "Growth Activation" },
        note: {
          uk: "Активізує ріст волосся, покращуючи приплив крові до волосяних фолікулів.",
          en: "Activates hair growth by boosting blood flow to hair follicles.",
        },
      },
      {
        id: "burdock",
        name: { uk: "Екстракт лопуха", en: "Burdock Root Extract" },
        role: { uk: "Живлення коренів", en: "Root Strength" },
        note: {
          uk: "Зміцнює корені, живить волосся та робить його більш стійким до зовнішніх впливів.",
          en: "Nourishes follicles and builds resilience against environmental stress.",
        },
      },
      {
        id: "sage-oil",
        name: { uk: "Ефірна олія шавлії", en: "Sage Essential Oil" },
        role: { uk: "Себорегуляція", en: "Scalp Balance" },
        note: {
          uk: "Допомагає нормалізувати роботу сальних залоз, зберігаючи волосся свіжим і доглянутим.",
          en: "Balances sebum production to keep roots fresh and weightless longer.",
        },
      },
    ],
    inci: "Sodium Cocoyl Isethionate, Laurus Nobilis (Bay Laurel) Oil, Lactic Acid, Hydrolyzed Wheat Protein (Phytokeratin), Panthenol (D-Panthenol), Menthol, Capsicum Annuum (Red Pepper) Extract, Arctium Lappa (Burdock) Root Extract, Salvia Officinalis (Sage) Essential Oil",
    benefits: {
      uk: [
        "Глибоко очищує волосся та шкіру голови без агресивного впливу",
        "Живить корені та стимулює ріст нового волосся",
        "Зміцнює структуру волосся, запобігаючи ламкості",
        "Заспокоює шкіру голови, зменшуючи подразнення та лущення",
        "Освіжає та тонізує, додаючи об’єму та легкості",
      ],
      en: [
        "Deeply cleanses hair and scalp without harsh stripping",
        "Nourishes roots and stimulates new hair growth",
        "Strengthens the hair shaft to reduce breakage",
        "Calms the scalp, easing irritation and flakiness",
        "Refreshes and tones while adding natural root volume",
      ],
    },
    usage: {
      uk: "Ретельно змочіть волосся та шкіру голови теплою водою, спіньте брусок у долонях або біля коренів, помасажуйте 1–2 хвилини та змийте. Зберігайте брусок у відкритій мильниці без стоячої води.",
      en: "Saturate hair and scalp with warm water, lather the bar in palms or at the roots, massage for 1–2 minutes, and rinse clean. Store on a draining soap dish between uses.",
    },
    usageSteps: {
      uk: [
        "Ретельно змочіть волосся та шкіру голови теплою водою.",
        "Спіньте брусок у вологих долонях або проведіть 2–3 рази по прикореневій зоні до утворення піни.",
        "Помасажуйте шкіру голови 1–2 хвилини, щоб активувати кровообіг, та ретельно змийте теплою водою. За потреби повторіть.",
        "Зберігайте брусок у відкритій мильниці без стоячої води, щоб він встигав підсихати між миттями.",
      ],
      en: [
        "Thoroughly saturate hair and scalp with warm water.",
        "Lather the bar in wet palms or glide 2–3 times over the roots until foam builds.",
        "Massage the scalp for 1–2 minutes to stimulate circulation, then rinse clean. Repeat if needed.",
        "Store on a draining soap dish between washes so the bar dries cleanly.",
      ],
    },
    amPm: "am-pm",
  },
  {
    id: "scrub-soap",
    category: "body",
    ritualStep: "body",
    stepNumber: "05",
    badge: null,
    rating: 4.78,
    reviews: 64,
    image: "/assets/products/scrub-soap.jpg",
    gallery: ["/assets/products/scrub-soap.jpg"],
    line: { uk: "Мило-скраб з гвоздикою", en: "Spiced Clove Scrub Soap" },
    productType: {
      uk: "Натуральне мило ручної роботи",
      en: "Handcrafted botanical exfoliating bar",
    },
    name: {
      uk: "Мило-скраб ручної роботи з пряною гвоздикою",
      en: "Handcrafted Spiced Clove Exfoliating Soap",
    },
    shortTagline: {
      uk: "Натуральне делікатне оновлення шкіри та теплий пряний аромат",
      en: "Small-batch botanical exfoliation with warm clove spice",
    },
    texture: {
      uk: "Крафтовий брусок у матовій чорній коробці з тисненням",
      en: "Artisanal bar in matte black botanical-foil gift box",
    },
    price: 270,
    variants: [{ label: { uk: "100 г", en: "100 g" }, price: 270 }],
    skinTypes: ["all"],
    concerns: ["body", "cleansing"],
    actives: [
      {
        id: "clove",
        name: { uk: "Мелена гвоздика", en: "Ground Clove" },
        role: { uk: "Природний ексфоліант", en: "Natural Exfoliant" },
        note: {
          uk: "М'яко полірує шкіру та стимулює мікроциркуляцію без мікропластику.",
          en: "Polishes skin smoothly and boosts circulation without microplastics.",
        },
      },
      {
        id: "plant-oils",
        name: { uk: "Омилені рослинні олії", en: "Saponified Plant Oils" },
        role: { uk: "М'яка піна", en: "Creamy Lather" },
        note: {
          uk: "Очищують шкіру, зберігаючи її м'якою й доглянутою.",
          en: "Cleanse effectively while leaving skin comfortable and velvety.",
        },
      },
    ],
    inci: "Sodium Palmate, Sodium Cocoate, Aqua, Glycerin, Eugenia Caryophyllus (Clove) Powder, Parfum",
    benefits: {
      uk: [
        "Зварене вручну малими партіями за авторським рецептом",
        "100% біорозкладний скраб без синтетичних часток",
        "Готове подарункове пакування у фірмовій чорно-золотій коробці",
      ],
      en: [
        "Small-batch handcrafted soap made from scratch",
        "100% biodegradable natural exfoliation",
        "Arrives gift-ready in signature matte black & gold box",
      ],
    },
    usage: {
      uk: "Спіньте у вологих руках або прямо по вологій шкірі тіла 2–3 рази на тиждень, змийте теплою водою.",
      en: "Lather onto wet skin 2–3 times weekly in circular motions, then rinse warm.",
    },
    amPm: "pm",
  },
];

export const PRODUCTS: Product[] = RAW_PRODUCTS.map((p) => ({
  ...p,
  image: assetPath(p.image),
  gallery: p.gallery.map(assetPath),
}));

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getRitualPairings(product: Product): Product[] {
  const stepOrder: Record<RitualStep, RitualStep[]> = {
    cleanse: ["tone", "treat", "seal"],
    tone: ["cleanse", "treat", "seal"],
    treat: ["tone", "seal", "cleanse"],
    seal: ["tone", "treat", "cleanse"],
    body: ["body", "hair", "treat"],
    hair: ["body", "treat", "seal"],
  };
  const desired = stepOrder[product.ritualStep] ?? ["treat", "seal", "tone"];
  const picked: Product[] = [];
  for (const step of desired) {
    const match = PRODUCTS.find(
      (p) => p.id !== product.id && p.ritualStep === step && !picked.includes(p)
    );
    if (match) picked.push(match);
  }
  return picked.slice(0, 3);
}

export function getCategoryLabel(category: Category, lang: Lang): string {
  const map: Record<Category, LocalizedText> = {
    face: { uk: "Обличчя", en: "Face" },
    body: { uk: "Тіло", en: "Body" },
    hair: { uk: "Волосся", en: "Hair" },
  };
  return map[category][lang];
}

export function getStepLabel(step: RitualStep, lang: Lang): string {
  const map: Record<RitualStep, LocalizedText> = {
    cleanse: { uk: "Крок 01 · Очищення", en: "Step 01 · Cleanse" },
    tone: { uk: "Крок 02 · Тонізація", en: "Step 02 · Tone" },
    treat: { uk: "Крок 03 · Актив", en: "Step 03 · Treat" },
    seal: { uk: "Крок 04 · Крем", en: "Step 04 · Seal" },
    body: { uk: "Ритуал тіла", en: "Body Ritual" },
    hair: { uk: "Догляд за волоссям", en: "Hair Ritual" },
  };
  return map[step][lang];
}
