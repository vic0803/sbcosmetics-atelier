import { assetPath } from "@/lib/assets";
import type { LocalizedText } from "./products";

export interface JournalSection {
  heading: LocalizedText;
  body: LocalizedText;
}

export interface JournalArticle {
  slug: string;
  category: LocalizedText;
  readTime: LocalizedText;
  date: LocalizedText;
  title: LocalizedText;
  excerpt: LocalizedText;
  cover: string;
  featuredProductIds: string[];
  sections: JournalSection[];
}

const RAW_ARTICLES: JournalArticle[] = [
  {
    slug: "barrier-science-cold-season",
    category: { uk: "Наука шкіри", en: "Skin Science" },
    readTime: { uk: "4 хв читання", en: "4 min read" },
    date: { uk: "Грудень 2026", en: "December 2026" },
    title: {
      uk: "Чому шкіра втрачає вологу взимку — і як відновити бар'єр за 3 кроки",
      en: "Why Skin Loses Moisture in Cold Air — And How to Rebuild Your Barrier in 3 Steps",
    },
    excerpt: {
      uk: "Розбираємо модель «цегли й розчину» рогового шару, механізм трансепідермальної втрати вологи (TEWL) та роль рослинних ліпідів у холодний сезон.",
      en: "A technologist's guide to the brick-and-mortar stratum corneum, transepidermal water loss (TEWL), and why cold-pressed plant lipids outperform heavy occlusives.",
    },
    cover: "/assets/editorial/journal-lipid-barrier.jpg",
    featuredProductIds: ["serum-gel", "day-cream"],
    sections: [
      {
        heading: {
          uk: "1. Очищення без «скрипу» та руйнування ліпідів",
          en: "1. Cleanse Without That Squeaky Feeling",
        },
        body: {
          uk: "Роговий шар працює як цегляна кладка: клітини-корнеоцити скріплені міжклітинними ліпідами (церамідами, холестерином та вільними жирними кислотами). Агресивні сульфатні гелі змивають цей ліпідний розчин за 20 секунд, а на його відновлення шкірі потрібні години. Перехід на делікатний коко-глюкозид із ромашкою зупиняє мікропошкодження бар'єру вже на етапі вмивання.",
          en: "Your stratum corneum works like brick-and-mortar: corneocytes bound by an intercellular lipid matrix of ceramides, cholesterol, and free fatty acids. Harsh sulfate cleansers strip that mortar in 20 seconds while repair takes hours. Switching to gentle plant-derived coco-glucoside with chamomile stops barrier fatigue at step one.",
        },
      },
      {
        heading: {
          uk: "2. Правило вологої шкіри для гіалуронової кислоти",
          en: "2. The Damp-Skin Rule for Hyaluronic Acid",
        },
        body: {
          uk: "Гіалуронова кислота зв'язує воду у пропорції до 1000:1, але у сухому повітрі опалювальних приміщень без зовнішньої вологи вона не розкриває свій потенціал. Наносьте гель-сироватку «Дотик шовку» одразу після тоніка на злегка вологе обличчя, щоб зафіксувати воду у верхніх шарах епідермісу.",
          en: "Hyaluronic acid binds up to 1,000 times its weight in water, yet in dry heated rooms it needs surface moisture to perform. Press Silk Touch Gel Serum onto freshly toned, slightly damp skin so it anchors hydration inside the upper epidermis.",
        },
      },
      {
        heading: {
          uk: "3. Дихаюче запечатування рослинними ліпідами",
          en: "3. Seal With Breathable Plant Lipids",
        },
        body: {
          uk: "Щоб зменшити трансепідермальну втрату вологи (TEWL), зволоження потрібно закріпити фізіологічними ліпідами. Холоднопресовані олії мигдалю та виноградних кісточок у кремі «Базовий догляд» заповнюють мікротріщини бар'єру та захищають від вітру й перепадів температур без парникового ефекту.",
          en: "To curb transepidermal water loss (TEWL), humectants must be sealed with biocompatible lipids. Cold-pressed sweet almond and grapeseed oils in Essential Care Daily Cream fill micro-fissures in the lipid matrix—shielding against biting wind and dry indoor heat without suffocating pores.",
        },
      },
    ],
  },
  {
    slug: "european-apothecary-chamomile-calendula",
    category: { uk: "Ботанічна спадщина", en: "Botanical Heritage" },
    readTime: { uk: "5 хв читання", en: "5 min read" },
    date: { uk: "Листопад 2026", en: "November 2026" },
    title: {
      uk: "Ромашка, календула й трояндова вода: що дерматологія підтвердила з європейських аптекарських трактатів",
      en: "Chamomile, Calendula & Rosewater: What Modern Dermatology Confirmed From European Apothecary Texts",
    },
    excerpt: {
      uk: "Від монастирських садів Середньовіччя та холодного крему Галена до бісабололу й тритерпенів, які досі лежать в основі догляду за чутливою шкірою.",
      en: "From medieval physic gardens and Galen's original cold cream to bisabolol and triterpenoids—how centuries-old botanical rituals earned clinical validation.",
    },
    cover: "/assets/editorial/journal-chamomile-apothecary.jpg",
    featuredProductIds: ["face-foam", "body-cream"],
    sections: [
      {
        heading: {
          uk: "Монастирські сади та народження європейської аптеки",
          en: "Physic Gardens and the Birth of the European Apothecary",
        },
        body: {
          uk: "У середньовічній Європі догляд за шкірою не відокремлювали від медицини. У монастирських садах вирощували лікарські рослини за трактатами Діоскорида, готуючи мазі від обвітрювання, почервонінь і зимової сухості. З XIII століття парова дистиляція, принесена з праць Авіценни, подарувала аптекарям чисті квіткові гідролати.",
          en: "In medieval Europe, skincare and medicine were one discipline. Monastic physic gardens cultivated botanicals documented since Dioscorides to calm windburn, redness, and winter chapping. By the 13th century, steam distillation refined through Avicenna's texts gave European apothecaries pure floral waters.",
        },
      },
      {
        heading: {
          uk: "Ромашка та календула під мікроскопом сучасної науки",
          en: "Chamomile and Calendula Under Modern Chromatography",
        },
        body: {
          uk: "Те, що травники помічали емпірично, сучасна хроматографія пояснила на рівні молекул. Ромашка багата на бісаболол і хамазулен — потужні протизапальні сполуки, які заспокоюють реактивну шкіру. Календула містить тритерпенові ефіри та каротиноїди, що прискорюють регенерацію епідермісу.",
          en: "What herbalists observed empirically, modern chromatography explained at the molecular level. Chamomile is rich in bisabolol and chamazulene—potent calming terpenoids for reactive skin—while calendula delivers triterpenoid esters and carotenoids that accelerate epidermal recovery.",
        },
      },
      {
        heading: {
          uk: "Холоднопресовані олії та перший «колд-крем»",
          en: "Cold-Pressed Oils and the Original Cold Cream",
        },
        body: {
          uk: "Ще античний лікар Гален поєднав бджолиний віск, олію солодкого мигдалю та трояндову воду, створивши першу емульсію в історії. Сьогодні в лабораторіях ми вдосконалили цю ж ідею: легкі рослинні емульсії без важких восків, які зберегли головну чесноту аптекарської традиції — мінімум зайвого й максимум живої ботаніки.",
          en: "Galen's classic emulsion of beeswax, sweet almond oil, and rosewater laid the blueprint for modern moisturizers. Contemporary formulation refines that lineage into featherlight botanical emulsions that preserve the apothecary ideal: minimal filler, maximum plant integrity.",
        },
      },
    ],
  },
  {
    slug: "co2-extracts-vs-synthetic",
    category: { uk: "Інгредієнти", en: "Ingredients" },
    readTime: { uk: "3 хв читання", en: "3 min read" },
    date: { uk: "Листопад 2026", en: "November 2026" },
    title: {
      uk: "Що таке CO₂-екстракти та чому технолог обирає їх для малих партій",
      en: "What Are CO₂ Botanical Extracts — And Why Small-Batch Formulas Rely on Them",
    },
    excerpt: {
      uk: "Як надкритична екстракція зберігає 100% біоактивних молекул алое та зеленого чаю без нагрівання і хімічних розчинників.",
      en: "How supercritical extraction preserves 100% of active plant molecules from aloe and green tea without heat or chemical solvents.",
    },
    cover: "/assets/editorial/journal-actives.jpg",
    featuredProductIds: ["toner-aloe", "serum-gel"],
    sections: [
      {
        heading: {
          uk: "Чистота без високих температур і розчинників",
          en: "Purity Without Thermal Degradation or Solvents",
        },
        body: {
          uk: "Класичне виварювання руйнує вітаміни та антиоксиданти, а дешева екстракція часто залишає сліди гексану. Надкритичний CO₂ під тиском діє одночасно як газ і рідина при низькій температурі, витягуючи найцінніші ліпіди й поліфеноли. Після скидання тиску вуглекислий газ повністю випаровується — у формулі залишається чиста есенція рослини.",
          en: "Traditional heat distillation degrades delicate vitamins and antioxidants, while cheap solvent extraction can leave hexane traces. Pressurized supercritical CO₂ extracts active polyphenols and plant lipids at gentle temperatures and then evaporates completely—leaving pure botanical potency behind.",
        },
      },
      {
        heading: {
          uk: "Чому концентрати найкраще працюють у малих партіях",
          en: "Why Concentrated Extracts Belong in Small Batches",
        },
        body: {
          uk: "Живі антиоксиданти та рослинні полісахариди найефективніші свіжими. У нашій лабораторії у Львові ми варимо косметику невеликими партіями кожні кілька тижнів, щоб кожен флакон потрапляв до вас на піку біоактивності.",
          en: "Live antioxidants and plant polysaccharides perform best when fresh. At our Lviv atelier, we compound small batches every few weeks so every bottle reaches your shelf at peak bioactivity.",
        },
      },
    ],
  },
  {
    slug: "skin-microbiome-acid-mantle",
    category: { uk: "Наука шкіри", en: "Skin Science" },
    readTime: { uk: "4 хв читання", en: "4 min read" },
    date: { uk: "Жовтень 2026", en: "October 2026" },
    title: {
      uk: "Мікробіом та кислотна мантія: чому pH 4.8–5.5 змінює стан шкіри за два тижні",
      en: "The Skin Microbiome & Acid Mantle: Why pH 4.8–5.5 Changes Everything in Two Weeks",
    },
    excerpt: {
      uk: "Шкіра не стерильна — вона живе в симбіозі з корисною мікрофлорою. Розбираємо, як зсув pH у лужний бік запускає почервоніння та висипання.",
      en: "Skin is not sterile—it thrives in symbiosis with protective flora. Learn how shifting pH toward alkaline triggers redness, tightness, and breakouts.",
    },
    cover: "/assets/editorial/journal-microbiome-ph.jpg",
    featuredProductIds: ["face-foam", "toner-aloe"],
    sections: [
      {
        heading: {
          uk: "Що таке кислотна мантія і навіщо вона мікробіому",
          en: "What the Acid Mantle Does for Your Microbiome",
        },
        body: {
          uk: "Поверхня здорової шкіри має слабокисле середовище (pH 4.5–5.5). Саме в цьому діапазоні комфортно почуваються корисні коменсальні бактерії, які тренують локальний імунітет і не дають розмножуватися патогенам. Лужне мило з pH 9–10 миттєво змінює середовище й позбавляє шкіру природного щита.",
          en: "Healthy skin maintains a mildly acidic surface between pH 4.5 and 5.5. Beneficial commensal bacteria flourish in this range, supporting immune tolerance and crowding out opportunistic pathogens. Alkaline cleansers at pH 9–10 disrupt that equilibrium instantly.",
        },
      },
      {
        heading: {
          uk: "Як повернути баланс без складних протоколів",
          en: "Restoring Balance Without Overcomplicating Your Shelf",
        },
        body: {
          uk: "Перший крок — м'яка пінка з фізіологічним pH та тонік на гідролаті алое, який миттєво нейтралізує жорсткість водопровідної води. Вже через 10–14 днів такого спокійного режиму зменшується реактивність, зникає відчуття стягнутості після вмивання й вирівнюється тон.",
          en: "Start with a pH-balanced cleanser followed immediately by an aloe-based toner to buffer hard tap water. Within 10 to 14 days of calm, barrier-respectful care, post-wash tightness fades and skin tone visibly settles.",
        },
      },
    ],
  },
  {
    slug: "panthenol-and-plant-lipids",
    category: { uk: "Інгредієнти", en: "Ingredients" },
    readTime: { uk: "4 хв читання", en: "4 min read" },
    date: { uk: "Жовтень 2026", en: "October 2026" },
    title: {
      uk: "D-пантенол (провітамін B5) та холоднопресовані олії: дует для заспокоєння шкіри",
      en: "D-Panthenol (Pro-Vitamin B5) & Cold-Pressed Oils: The Clinical Duo for Calm Skin",
    },
    excerpt: {
      uk: "Як провітамін B5 перетворюється в пантотенову кислоту всередині епідермісу, прискорює загоєння й посилює дію рослинних олій.",
      en: "How pro-vitamin B5 converts into pantothenic acid inside the epidermis to accelerate barrier recovery and amplify plant lipids.",
    },
    cover: "/assets/editorial/atelier-compounding.jpg",
    featuredProductIds: ["day-cream", "body-cream"],
    sections: [
      {
        heading: {
          uk: "Біохімія провітаміну B5 у роговому шарі",
          en: "The Biochemistry of Pro-Vitamin B5 in the Stratum Corneum",
        },
        body: {
          uk: "D-пантенол має низьку молекулярну масу, тому легко проникає в епідерміс і перетворюється на пантотенову кислоту — ключовий компонент коензиму A, який відповідає за клітинну енергію та синтез власних ліпідів. Клінічні дослідження підтверджують його здатність зменшувати почервоніння та прискорювати ре-епітелізацію.",
          en: "Thanks to its small molecular size, D-panthenol penetrates the stratum corneum and converts into pantothenic acid—a building block of Coenzyme A that drives cellular energy and lipid synthesis. Clinical studies consistently confirm its ability to calm erythema and speed re-epithelialization.",
        },
      },
      {
        heading: {
          uk: "Чому пантенол працює краще в парі з оліями холодного віджиму",
          en: "Why Panthenol Shines Alongside Cold-Pressed Oils",
        },
        body: {
          uk: "Пантенол працює як зволожувач і заспокійливий сигнал, а холоднопресовані олії мигдалю, ши та виноградних кісточок дають шкірі готові незамінні жирні кислоти (лінолеву та олеїнову). Разом вони одночасно знімають подразнення й відновлюють еластичність бар'єру.",
          en: "Panthenol acts as both a humectant and soothing signal, while cold-pressed almond, shea, and grapeseed oils supply essential linoleic and oleic fatty acids. Together they quiet irritation and restore supple elasticity in one step.",
        },
      },
    ],
  },
  {
    slug: "morning-depuffing-ritual",
    category: { uk: "Ритуали", en: "Rituals" },
    readTime: { uk: "3 хв читання", en: "3 min read" },
    date: { uk: "Вересень 2026", en: "September 2026" },
    title: {
      uk: "Ранкові 10 хвилин: як прибрати набряки під очима без одноразових патчів",
      en: "The 10-Minute Morning Ritual: Depuffing Eyes Without Single-Use Patches",
    },
    excerpt: {
      uk: "Поєднання охолодженої гель-маски «Рідкі патчі» з кофеїном та легкого лімфодренажу подушечками пальців.",
      en: "Pairing chilled caffeine Liquid Patches with featherlight lymphatic tapping for an instant wide-awake look.",
    },
    cover: "/assets/editorial/campaign-ritual.jpg",
    featuredProductIds: ["gel-mask", "eye-cream"],
    sections: [
      {
        heading: {
          uk: "Холод + кофеїн = миттєвий дренаж без сміття",
          en: "Chill + Caffeine = Immediate Drainage With Zero Waste",
        },
        body: {
          uk: "Зберігайте баночку «Рідких патчів» на дверцятах холодильника. Прохолодний смарагдовий гель із кофеїном і зеленим чаєм м'яко стимулює мікроциркуляцію, не сповзає по обличчю й за 10 хвилин повертає свіжість погляду — без десятків одноразових гідрогелевих пластинок.",
          en: "Keep your Liquid Patches jar chilled in the fridge door. Cool emerald gel infused with botanical caffeine and green tea stimulates microcirculation without slipping down your cheeks—refreshing tired eyes in 10 minutes without disposable hydrogel waste.",
        },
      },
      {
        heading: {
          uk: "Закріплення кремом 2в1 по орбітальній кістці",
          en: "Locking In Along the Orbital Bone",
        },
        body: {
          uk: "Після змивання маски нанесіть півкраплі крему для очей 2в1 легкими рухами безіменного пальця від зовнішнього куточка до внутрішнього — шкіра стане гладенькою, зволоженою й готовою до макіяжу.",
          en: "After rinsing, tap a rice-grain drop of 2-in-1 Eye Cream gently along the orbital bone using your ring finger—leaving the delicate under-eye smooth, hydrated, and ready for concealer.",
        },
      },
    ],
  },
  {
    slug: "succinic-acid-gentle-glow",
    category: { uk: "Інгредієнти", en: "Ingredients" },
    readTime: { uk: "3 хв читання", en: "3 min read" },
    date: { uk: "Вересень 2026", en: "September 2026" },
    title: {
      uk: "Янтарна кислота 0,2%: делікатне оновлення навіть для чутливої шкіри",
      en: "0.2% Succinic Acid: Gentle Daily Renewal Even for Sensitive Skin",
    },
    excerpt: {
      uk: "Чому янтарна кислота в тоніку «Фреш Алое» дарує свіжий тон без лущення, печіння й підвищеної чутливості до сонця.",
      en: "Why low-dose succinic acid in Fresh Aloe Toner delivers clarity and radiance without peeling, stinging, or redness.",
    },
    cover: "/assets/editorial/campaign-giftset.jpg",
    featuredProductIds: ["toner-aloe", "face-foam"],
    sections: [
      {
        heading: {
          uk: "Розумна альтернатива жорстким кислотним пілінгам",
          en: "A Thoughtful Alternative to Aggressive Acid Peels",
        },
        body: {
          uk: "На відміну від високих концентрацій гліколевої чи саліцилової кислот, 0,2% янтарної кислоти у поєднанні з гідролатом алое вера працює делікатно: підтримує цикл Кребса (клітинне дихання), контролює надлишковий себум, зменшує тьмяність і заспокоює схильну до почервонінь шкіру щодня.",
          en: "Unlike high-percentage glycolic or salicylic peels, 0.2% succinic acid suspended in aloe hydrosol works calmly every day—supporting cellular respiration, balancing sebum, brightening dullness, and respecting sensitive skin.",
        },
      },
    ],
  },
  {
    slug: "evening-recovery-ritual",
    category: { uk: "Ритуали", en: "Rituals" },
    readTime: { uk: "4 хв читання", en: "4 min read" },
    date: { uk: "Серпень 2026", en: "August 2026" },
    title: {
      uk: "Вечірній ритуал відновлення: як змивати день, не пошкоджуючи бар'єр",
      en: "The 5-Minute Evening Recovery Ritual: Cleansing the Day Away Without Stripping",
    },
    excerpt: {
      uk: "Вночі шкіра переходить у фазу пікової регенерації. Розбираємо, чому температура води й три прості кроки перед сном вирішують усе.",
      en: "Skin enters peak cellular repair overnight. Discover why water temperature and three calm evening steps do more than a 10-step shelf.",
    },
    cover: "/assets/editorial/journal-evening-ritual.jpg",
    featuredProductIds: ["face-foam", "serum-gel", "day-cream"],
    sections: [
      {
        heading: {
          uk: "Циркадні ритми шкіри після заходу сонця",
          en: "Skin Circadian Rhythms After Dusk",
        },
        body: {
          uk: "Увечері проникність епідермісу зростає, а клітини готуються до нічного оновлення. Гаряча вода в цей момент миттєво розширює капіляри й вимиває захисні ліпіди. Обирайте приємно теплу воду та м'яку пінку без сульфатів, щоб зняти пил і SPF без стресу.",
          en: "At night, epidermal permeability rises as cells prepare for repair. Hot water dilates capillaries and strips protective lipids right when you need them most. Use lukewarm water and a sulfate-free botanical foam to lift daily buildup and SPF gently.",
        },
      },
      {
        heading: {
          uk: "Спокійна триступенева формула перед сном",
          en: "A Calm Three-Step Sequence Before Sleep",
        },
        body: {
          uk: "М'яке очищення, заспокійливий тонік і тандем гіалуронової сироватки з кремом створюють ідеальні умови для нічного відновлення. Замість перевантаження шкіри п'ятьма різними активами дайте їй чисте зволоження й ліпідну підтримку.",
          en: "Gentle cleansing, soothing toner, and a pairing of hyaluronic serum plus barrier cream give your skin everything it needs overnight. Instead of stacking five competing actives, let clean hydration and plant lipids do the quiet work.",
        },
      },
    ],
  },
  {
    slug: "transepidermal-water-loss-dehydration",
    category: { uk: "Наука шкіри", en: "Skin Science" },
    readTime: { uk: "4 хв читання", en: "4 min read" },
    date: { uk: "Липень 2026", en: "July 2026" },
    title: {
      uk: "Зневоднена чи суха шкіра? Як технолог відрізняє дефіцит води від дефіциту ліпідів",
      en: "Dehydrated or Dry Skin? How a Technologist Tells Water Loss From Lipid Deficiency",
    },
    excerpt: {
      uk: "Навіть жирна шкіра може бути гостро зневодненою. Простий тест і пояснення, коли потрібні гумектанти, а коли — рослинні емоленти.",
      en: "Even oily skin can be acutely dehydrated. A simple diagnostic guide to when your skin needs humectants versus lipid-rich emollients.",
    },
    cover: "/assets/editorial/atelier-vessels.jpg",
    featuredProductIds: ["serum-gel", "toner-aloe", "day-cream"],
    sections: [
      {
        heading: {
          uk: "Тип шкіри vs тимчасовий стан",
          en: "Skin Type vs. Temporary Condition",
        },
        body: {
          uk: "Суха шкіра — це тип, якому генетично бракує власного себуму (ліпідів). Зневоднення — це тимчасовий стан дефіциту води, який трапляється і на комбінованій, і на жирній шкірі через кондиціонери, перельоти чи надмірне очищення, часто проявляючись дрібними лініями й компенсаторним блиском у Т-зоні.",
          en: "Dry skin is a skin type naturally low in sebum (lipids). Dehydration is a temporary lack of water that affects combination and oily skin alike—triggered by air conditioning, flights, or over-cleansing—showing up as fine tightness lines alongside rebound T-zone shine.",
        },
      },
      {
        heading: {
          uk: "Як правильно поєднувати воду та ліпіди",
          en: "Balancing Water-Binders and Emollients",
        },
        body: {
          uk: "Зневодненій шкірі насамперед потрібні вологоутримувачі (гіалуронова кислота, алое, пантенол) у легкій гелевій текстурі, тоді як сухій — додатковий шар рослинних олій та емолентів, що утримують вологу всередині протягом усього дня.",
          en: "Dehydrated skin craves lightweight humectants—hyaluronic acid, aloe polysaccharides, and panthenol—while dry skin needs an additional cushion of cold-pressed plant oils and emollients to keep hydration sealed from morning to night.",
        },
      },
    ],
  },
  {
    slug: "small-batch-lviv-apothecary-craft",
    category: { uk: "Ботанічна спадщина", en: "Botanical Heritage" },
    readTime: { uk: "4 хв читання", en: "4 min read" },
    date: { uk: "Червень 2026", en: "June 2026" },
    title: {
      uk: "Мистецтво малих партій: від галицьких аптекарів до сучасної косметичної лабораторії",
      en: "The Art of Small Batches: From Galician Apothecaries to a Modern Lviv Lab",
    },
    excerpt: {
      uk: "Чому у Львові традиція ремісничої аптеки жива вже понад три століття і як малий масштаб виробництва впливає на чистоту формул.",
      en: "Why Lviv's apothecary heritage still resonates after three centuries—and how small-scale compounding protects formula purity.",
    },
    cover: "/assets/editorial/campaign-atelier.jpg",
    featuredProductIds: ["day-cream", "body-cream"],
    sections: [
      {
        heading: {
          uk: "Спадщина львівських аптек і повага до сировини",
          en: "Lviv's Apothecary Legacy and Respect for Raw Botanicals",
        },
        body: {
          uk: "Львів історично був містом аптекарів і травників, де цінували точність ваг, свіжість збору та індивідуальний підхід до людини. Масове промислове виробництво ХХ століття витіснило цю культуру на користь трирічних термінів придатності та сильних синтетичних консервантів.",
          en: "Lviv has been a city of apothecaries and herbalists for centuries—valuing precision scales, seasonal harvests, and personal care. Twentieth-century mass manufacturing traded that craft for three-year shelf lives and heavy synthetic preservation.",
        },
      },
      {
        heading: {
          uk: "Що дає малий масштаб у сучасній сертифікованій лабораторії",
          en: "What Small Scale Unlocks in a Certified Lab",
        },
        body: {
          uk: "Сьогодні малі партії поєднують найкраще з двох світів: офіційну мікробіологічну сертифікацію та живі, свіжозварені формули. Ми можемо використовувати делікатні «зелені» консерванти й високі концентрації ботанічних екстрактів, бо флакони не лежать роками на розподільчих складах.",
          en: "Modern small-batch compounding unites the best of both worlds: official microbiological certification and freshly compounded actives. Because bottles never sit for years in distribution warehouses, we can rely on gentle green preservation and peak-potency botanical extracts.",
        },
      },
    ],
  },
];

export const JOURNAL_ARTICLES: JournalArticle[] = RAW_ARTICLES.map((a) => ({
  ...a,
  cover: assetPath(a.cover),
}));

export function getArticleBySlug(slug: string): JournalArticle | undefined {
  return JOURNAL_ARTICLES.find((a) => a.slug === slug);
}
