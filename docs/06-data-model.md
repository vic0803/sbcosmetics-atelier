# 06 — Data Model & ER Diagram (`sbcosmetics-atelier`)

> **Canonical physical schema:** [`prisma/schema.prisma`](../prisma/schema.prisma)  
> **Seed script:** [`prisma/seed.ts`](../prisma/seed.ts)  
> **Engine:** PostgreSQL 16 + Prisma ORM (`DATABASE_URL` pooled + `DIRECT_URL` direct) · **Monetary values:** integer kopecks (`Int`) + `currency = "UAH"` · **Soft deletes:** `deleted_at` / `is_active = false` on users, products, variants, addresses, lots, and orders.

---

## ER-диаграмма (полная схема перед первой миграцией — 31 таблица)

```mermaid
erDiagram
    %% Block 1: Auth, Roles & Customer Profile
    user ||--o{ session : "Cascade"
    user ||--o{ account : "Cascade"
    user ||--o{ passkey : "Cascade"
    user ||--o| customer_profiles : "Cascade"
    user ||--o{ customer_addresses : "Cascade"
    user ||--o{ ritual_profiles : "Cascade"
    user ||--o{ carts : "SetNull"
    user ||--o{ merge_logs : "Cascade"
    user ||--o{ wishlist_items : "Cascade"
    user ||--o{ orders : "SetNull"
    user ||--o{ promo_code_redemptions : "SetNull"
    user ||--o{ gift_certificates : "SetNull"
    user ||--o{ inventory_ledger : "actor (SetNull)"

    %% Block 2: Catalog, UA/EN Translations, Media & Bundles
    categories ||--o{ categories : "parent_id (SetNull)"
    categories ||--o{ category_translations : "Cascade"
    categories ||--o{ products : "Restrict"

    products ||--o{ product_translations : "Cascade"
    products ||--o{ product_variants : "Restrict"
    products ||--o{ product_media : "Cascade"
    products ||--o{ wishlist_items : "Cascade"

    product_variants ||--o{ product_variant_translations : "Cascade"
    product_variants ||--o{ product_media : "Cascade (nullable)"
    product_variants ||--o{ bundle_items : "bundle_variant_id (Restrict)"
    product_variants ||--o{ bundle_items : "child_variant_id (Restrict)"

    %% Block 3: Inventory Lots (FEFO), Ledger & Reservations
    product_variants ||--o{ inventory_lots : "Restrict"
    product_variants ||--o{ inventory_ledger : "Restrict"
    product_variants ||--o{ stock_reservations : "Restrict"
    product_variants ||--o{ order_item_allocations : "Restrict"

    inventory_lots ||--o{ inventory_ledger : "Restrict"
    inventory_lots ||--o{ stock_reservations : "Restrict"
    inventory_lots ||--o{ order_item_allocations : "Restrict"

    %% Block 4: Carts & Promo Codes
    promo_codes ||--o{ carts : "SetNull"
    promo_codes ||--o{ promo_code_redemptions : "Restrict"
    carts ||--o{ carts : "merged_into_cart_id (SetNull)"
    carts ||--o{ cart_items : "Cascade"
    carts ||--o{ stock_reservations : "SetNull"
    product_variants ||--o{ cart_items : "Restrict"

    %% Block 5: Orders, Allocations, Payments, Shipments, Returns & Fiscal Receipts
    orders ||--o{ order_items : "Restrict"
    orders ||--o{ payments : "Restrict"
    orders ||--o{ shipments : "Restrict"
    orders ||--o{ returns : "Restrict"
    orders ||--o{ fiscal_receipts : "Restrict"
    orders ||--o{ inventory_ledger : "Restrict"
    orders ||--o{ stock_reservations : "Restrict"
    orders ||--o{ promo_code_redemptions : "Restrict"
    orders ||--o{ gift_certificates : "purchased_order_id (Restrict)"
    orders ||--o{ gift_certificate_transactions : "Restrict"

    product_variants ||--o{ order_items : "SetNull"
    order_items ||--o{ order_item_allocations : "Restrict"
    order_items ||--o{ return_items : "Restrict"

    returns ||--o{ return_items : "Restrict"
    returns ||--o{ fiscal_receipts : "Restrict"
    returns ||--o{ inventory_ledger : "Restrict"
    returns ||--o{ gift_certificate_transactions : "Restrict"

    payments ||--o{ fiscal_receipts : "Restrict"
    fiscal_receipts ||--o{ fiscal_receipts : "parent_receipt_id (Restrict)"

    %% Block 6: Gift Certificates
    gift_certificates ||--o{ gift_certificate_transactions : "Restrict"
```

*(Плюс независимые таблицы `verification`, `outbox_events` и `audit_events`.)*

---

## Сводка по 6 блокам и правилам целостности

| Блок | Таблицы | Ключевые инварианты |
| :--- | :--- | :--- |
| **1. Auth & Профиль** | `user`, `session`, `account`, `verification`, `passkey`, `customer_profiles`, `customer_addresses`, `ritual_profiles` | `user.role` (`customer \| content_manager \| warehouse \| order_manager \| admin`) никогда не принимается из клиентских DTO; OTP хранится в хеше (`storeOTP: "hashed"`). |
| **2. Каталог, UA/EN и наборы** | `categories`, `category_translations`, `products`, `product_translations`, `product_variants`, `product_variant_translations`, `product_media`, `bundle_items` | Двуязычность через `UNIQUE (<entity>_id, locale)`; фото привязываются к товару или конкретной фасовке (`variant_id` nullable); наборы (`is_bundle = true`) ссылаются на реальные дочерние SKU через `bundle_items`. |
| **3. Склад (FEFO) и резервы** | `inventory_lots`, `inventory_ledger`, `stock_reservations` | Доступный остаток вычисляется из активных непросроченных партий минус активные резервы; списание по ближайшему `expires_at` (FEFO). |
| **4. Корзина и избранное** | `carts`, `cart_items`, `merge_logs`, `wishlist_items` | Атомарное слияние гость → клиент в одной транзакции (`SELECT ... FOR UPDATE` + `ON CONFLICT DO UPDATE` + `status = 'merged'` + `merge_logs`). |
| **5. Заказы, возвраты и ПРРО** | `orders`, `order_items`, `order_item_allocations`, `payments`, `shipments`, `returns`, `return_items`, `fiscal_receipts` | 3 независимых статуса заказа (`order_status`, `payment_status`, `fulfillment_status`); привязка партий к строкам заказа; `operation_key` чека сохраняется **до** запроса в Checkbox (`unknown_outcome`). |
| **6. Промо, сертификаты, Outbox** | `promo_codes`, `promo_code_redemptions`, `gift_certificates`, `gift_certificate_transactions`, `outbox_events`, `audit_events` | Коды сертификатов хранятся в `code_hash` + `code_last4`; баланс сверяется с `gift_certificate_transactions`; внешние интеграции (Resend, Checkbox, Новая Пошта, Twenty CRM) идут через `outbox_events`. |

### Правило `onDelete`
- **Никогда не используется `CASCADE`** на таблицах `orders`, `order_items`, `order_item_allocations`, `payments`, `shipments`, `returns`, `return_items`, `fiscal_receipts`, `inventory_lots`, `inventory_ledger`, `stock_reservations`, `promo_code_redemptions`, `gift_certificate_transactions` — только `Restrict` или `SetNull`.
