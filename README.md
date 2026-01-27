# Viewed Content Tracking System

Система відстеження переглянутого контенту з візуальним маркером на картках.

## Як працює

1. Користувач відкриває сторінку статті/відео
2. Система генерує унікальний ID на основі типу та назви контенту
3. ID зберігається в Memberstack JSON
4. На сторінках з картками — переглянуті позначаються галочкою

## Webflow налаштування

### На картках CMS колекції

```html
<div data-type="a" data-name="{Name}">
  <!-- ... -->
  <div class="item-check-icon" style="display: none;">✓</div>
  <div class="item-plan_icon">🔒</div>
</div>
```

- `data-type` — тип контенту: `"a"` (стаття) або `"v"` (відео)
- `data-name` — назва контенту з CMS

### На body сторінки контенту

```html
<body data-page-type="a" data-page-name="{Name}"></body>
```

- `data-page-type` — тип сторінки: `"a"` або `"v"`
- `data-page-name` — назва контенту з CMS

## Технічні деталі

### Формат ID

```
a1234567890
│└─────────── 10-символьний хеш (base36)
└──────────── тип контенту
```

### Зберігання

- **Де:** Memberstack JSON (`getMemberJSON` / `updateMemberJSON`)
- **Ключ:** `viewedContent`
- **Значення:** масив ID
- **Ліміт:** 50,000 записів (FIFO — найстаріші видаляються)

### Розмір даних

- ~14 байт на запис
- 50,000 записів ≈ 700 KB
- Ліміт Memberstack: 1 MB

### Колізії хешів

Використовується комбінація двох хеш-алгоритмів для мінімізації колізій:

| Кількість статей | Ймовірність колізії |
| ---------------- | ------------------- |
| 1,000            | ~0.00001%           |
| 10,000           | ~0.001%             |

## Finsweet CMS Load

Автоматично оновлює маркери при динамічному завантаженні контенту через Finsweet CMS Load.

## Тільки для залогінених

Функціонал працює тільки для авторизованих користувачів Memberstack. Гості не отримують маркери.

---

# Gated Content System

Система контролю доступу до контенту на основі плану користувача.

## Як працює

1. При завантаженні сторінки система визначає план користувача через Memberstack
2. Кожна картка має атрибут `data-gate` з рівнем доступу
3. Якщо користувач не має доступу — посилання замінюється на `<div>`, показується замок та тултіп

## Ієрархія планів

| План | Рівень |
| ---- | ------ |
| `free-content` / `free-plan` | 0 |
| `insider-monthly` | 1 |
| `insider-annual` | 2 |
| `all-access` | 3 |

Користувач з вищим рівнем має доступ до всього контенту нижчих рівнів.

## Webflow налаштування

### На картках CMS колекції

```html
<a href="/article/..." data-gate="insider-monthly">
  <div class="item-plan_badge">
    <span class="item-plan_text">Exclusive</span>
  </div>
  <div class="item-plan_icon" style="display: none;">🔒</div>
  <div class="item-plan_tooltip" style="opacity: 0; pointer-events: none;">
    <p class="plan-description">Available to paid members only.</p>
    <span class="is--link">Upgrade</span>
  </div>
</a>
```

- `data-gate` — рівень доступу: `free-content`, `insider-monthly`, `insider-annual`, `all-access`

## Поведінка

### Якщо є доступ (`is-unlocked`)
- Посилання працює нормально
- Замок прихований
- Тултіп не показується

### Якщо немає доступу (`is-locked`)
- `<a>` замінюється на `<div>` (посилання не працює)
- Показується замок
- При hover/click показується тултіп з описом та посиланням на `/pricing`
- `span.is--link` автоматично замінюється на `<a href="/pricing">`

## Бейджі

Автоматично додається клас `badge--{gate}` до `.item-plan_badge`:
- `badge--free-content`
- `badge--insider-monthly`
- `badge--insider-annual`
- `badge--all-access`

## Тексти

| Gate | Текст бейджа | Опис в тултіпі |
| ---- | ------------ | -------------- |
| `free-content` | Free | — |
| `free-plan` | Free | — |
| `insider-monthly` | Exclusive | Available to paid members only. |
| `insider-annual` | Exclusive | Available to Insider Annual tier and higher. |
| `all-access` | Exclusive | Available to All Access only. |

## Finsweet інтеграція

Автоматично обробляє нові картки при:
- **CMS Load** — динамічне завантаження контенту
- **CMS Filter** — фільтрація контенту

## Touch-пристрої

На пристроях без hover:
- Тултіп показується/ховається по кліку
- Клік за межами картки закриває всі тултіпи
