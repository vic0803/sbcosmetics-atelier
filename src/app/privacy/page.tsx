import type { Metadata } from "next";
import { LegalDocumentClient, type LegalLocaleDoc } from "@/components/LegalDocumentClient";

export const metadata: Metadata = {
  title: "Політика конфіденційності та Cookies | Sophie Bilynska Cosmetics",
  description:
    "Політика конфіденційності Sophie Bilynska Cosmetics: захист персональних даних, Google OAuth, передача даних партнерам та керування файлами Cookies.",
  alternates: { canonical: "/privacy" },
};

const PRIVACY_UK: LegalLocaleDoc = {
  eyebrow: "Юридична інформація · Захист даних",
  title: "Політика конфіденцій\u00adності та файлів Cookies",
  meta: "Останнє оновлення: [ЗАПОВНИТИ: дата публікації] · Sophie Bilynska Cosmetics (Львів, Україна)",
  sections: [
    {
      heading: "1. Загальні положення",
      paragraphs: [
        "1.1. Ця Політика конфіденційності пояснює, як Sophie Bilynska Cosmetics — [ЗАПОВНИТИ: ФОП / ТОВ «...»], РНОКПП / ЄДРПОУ [ЗАПОВНИТИ], м. Львів, Україна (далі — «Компанія», «ми») — збирає, використовує, зберігає та захищає персональні дані користувачів Сайту.",
        "1.2. Обробка персональних даних здійснюється відповідно до Закону України «Про захист персональних даних» №2297-VI та інших нормативно-правових актів України.",
      ],
    },
    {
      heading: "2. Які дані ми збираємо",
      paragraphs: [
        "Ми збираємо лише ті дані, які необхідні для оформлення замовлень, роботи особистого кабінету та клієнтської підтримки:",
      ],
      bullets: [
        "Контактні та ідентифікаційні дані: прізвище, ім'я, номер телефону, адреса електронної пошти;",
        "Дані для доставки: місто, номер відділення або поштомата Нової Пошти, або адреса кур'єрської доставки;",
        "Дані про замовлення та вподобання: склад замовлень, історія покупок, список бажань (Wishlist), використані промокоди/сертифікати та результати квізу «Підбір ритуалу»;",
        "Звернення до підтримки: повідомлення, надіслані через форму зворотного зв'язку або email;",
        "Технічні дані: IP-адреса (зокрема для захисту від зловживань та rate-limiting), тип браузера, мовні налаштування (uk / en) та файли cookies.",
      ],
    },
    {
      heading: "3. Вхід через Google (Google OAuth)",
      paragraphs: [
        "3.1. Для зручного входу в особистий кабінет ви можете скористатися кнопкою «Увійти через Google» або входом за одноразовим 6-значним кодом на електронну пошту.",
        "3.2. При авторизації через Google ми отримуємо виключно базові дані профілю: адресу електронної пошти (email), ім'я та зображення профілю.",
        "3.3. Ці дані використовуються виключно для створення та ідентифікації вашого облікового запису в інтернет-магазині Sophie Bilynska Cosmetics і синхронізації ваших замовлень, кошика та збережених адрес доставки. Ми не отримуємо доступ до ваших листів, контактів чи файлів Google і не передаємо дані Google третім особам для реклами.",
      ],
    },
    {
      heading: "4. Мета обробки персональних даних",
      bullets: [
        "Оформлення, підтвердження, пакування, доставка та відстеження ваших замовлень;",
        "Формування електронних фіскальних чеків та виконання вимог податкового законодавства України;",
        "Авторизація в особистому кабінеті, збереження списку бажань, результатів підбору догляду та улюблених відділень Нової Пошти;",
        "Надсилання транзакційних повідомлень (код входу, підтвердження замовлення, ТТН, електронний чек);",
        "Надання клієнтської підтримки та консультацій технолога за вашим запитом.",
      ],
    },
    {
      heading: "5. Передача даних третім особам",
      paragraphs: [
        "Ми не продаємо та не передаємо персональні дані стороннім компаніям для маркетингу. Дані передаються лише перевіреним технічним і логістичним партнерам в обсязі, необхідному для виконання вашого замовлення:",
      ],
      bullets: [
        "ТОВ «Нова Пошта» — ПІБ, номер телефону та адреса/відділення для створення ТТН і доставки посилки;",
        "АТ «Універсал Банк» (Monobank Acquiring) — сума та ідентифікатор замовлення для проведення онлайн-оплати (дані банківських карток нами не зберігаються);",
        "Checkbox (ПРРО) — склад замовлення та email для видачі електронного фіскального чека;",
        "Brevo (транзакційна пошта) — email-адреса для доставки одноразових кодів входу, підтверджень замовлень та чеків;",
        "Державні органи України — виключно на законних підставах у випадках, передбачених чинним законодавством.",
      ],
    },
    {
      heading: "6. Файли Cookies та локальне сховище (localStorage)",
      paragraphs: [
        "Сайт використовує дві категорії файлів cookies та локального сховища браузера:",
      ],
      bullets: [
        "Необхідні (технічні) cookies та localStorage — працюють завжди, оскільки без них інтернет-магазин не може функціонувати: збереження активної сесії входу в особистий кабінет (HTTP-only захищені cookies), товарів у кошику, списку бажань, обраної мови інтерфейсу (UA / EN) та захисту форм.",
        "Аналітичні та маркетингові cookies (лише за вашою згодою): Google Analytics 4 (GA4), Meta Pixel (Facebook / Instagram) та TikTok Pixel. Вони активуються тільки після натискання «Прийняти» у cookie-банері. Якщо ви обрали «Лише необхідні», ці скрипти не завантажуються.",
      ],
    },
    {
      heading: "7. Строк зберігання та захист даних",
      paragraphs: [
        "7.1. Дані облікового запису зберігаються протягом періоду користування кабінетом або до отримання вашого запиту на видалення. Дані про виконані замовлення та фіскальні документи зберігаються протягом строків, встановлених податковим та бухгалтерським законодавством України.",
        "7.2. Ми застосовуємо сучасні технічні заходи захисту: шифрування з'єднання (HTTPS/TLS), хешування одноразових кодів входу, криптографічні підписи посилань відстеження (HMAC-SHA256) та обмеження частоти запитів.",
      ],
    },
    {
      heading: "8. Ваші права",
      paragraphs: [
        "Відповідно до ст. 8 Закону України «Про захист персональних даних» ви маєте право знати, які дані зберігаються, вимагати їх виправлення або повного видалення облікового запису, а також відкликати згоду на обробку. Для реалізації цих прав напишіть на sb.cosm@gmail.com — ми опрацюємо запит протягом 10 робочих днів.",
      ],
    },
    {
      heading: "9. Контакти з питань конфіденційності",
      paragraphs: [
        "Sophie Bilynska Cosmetics ([ЗАПОВНИТИ: ФОП / ТОВ «...»]) · Львів, Україна · Email: sb.cosm@gmail.com · Телефон: +380 (63) 179-06-42.",
      ],
    },
  ],
};

const PRIVACY_EN: LegalLocaleDoc = {
  eyebrow: "Legal Information · Data Protection",
  title: "Privacy & Cookies Policy",
  meta: "Effective Date: [FILL: Date] · Sophie Bilynska Cosmetics (Lviv, Ukraine)",
  sections: [
    {
      heading: "1. Data We Collect",
      paragraphs: [
        "Name, phone number, email address, Nova Poshta delivery details, order history, wishlist, Ritual Finder quiz results, and essential session/language cookies. We never collect or store payment card details — online payments are processed securely by Monobank.",
      ],
    },
    {
      heading: "2. Google Sign-In (OAuth)",
      paragraphs: [
        "When you sign in with Google, we request only your basic profile information (email, name, profile picture) solely to authenticate your customer account and sync your orders, cart, and saved delivery addresses. We do not access your Gmail, contacts, or Drive, and we never sell or share Google user data for advertising.",
      ],
    },
    {
      heading: "3. Service Providers",
      paragraphs: [
        "Order data is shared strictly as needed to fulfill your order with Nova Poshta (shipping), Monobank (payment processing), Checkbox (electronic fiscal receipts), and Brevo (transactional emails).",
      ],
    },
    {
      heading: "4. Cookies & Analytics",
      paragraphs: [
        "Essential cookies and local storage keep your cart, login session, and language preference working. Optional analytics and advertising cookies (Google Analytics 4, Meta Pixel, TikTok Pixel) load only after your explicit consent via our cookie banner, and you may change your preference at any time.",
      ],
    },
    {
      heading: "5. Your Rights & Deletion Requests",
      paragraphs: [
        "Under the Law of Ukraine 'On Personal Data Protection' (No. 2297-VI), you may request access, correction, or deletion of your account and personal data at any time by emailing sb.cosm@gmail.com.",
      ],
    },
  ],
};

export default function PrivacyPage() {
  return (
    <LegalDocumentClient
      uk={PRIVACY_UK}
      en={PRIVACY_EN}
      relatedHref="/offer"
      relatedLabelUk="Публічна оферта та умови використання →"
      relatedLabelEn="Public Offer & Terms of Use →"
      showCookieButton
    />
  );
}
