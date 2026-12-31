# EXPIM · Макеты Full HD

[Открыть галерею](index.html). Нажатие на изображение открывает PNG. Все кадры выполнены встроенным ImageGen, экспортированы в 1920 × 1080 и согласованы владельцем. Декабрь 2026 года выбран для демонстрации. Поступление на 930 ₽ — пример исправления пропущенной операции, оно не входит в исходные итоги.

Для компонентов использованы примеры Ant Design [Menu](https://ant.design/components/menu/), [RangePicker](https://ant.design/components/date-picker/), [Statistic](https://ant.design/components/statistic/), [Table](https://ant.design/components/table/), [Drawer](https://ant.design/components/drawer/) и [Alert](https://ant.design/components/alert/). В реализации денежные значения выравниваются вправо, даже если на эскизе выравнивание отличается.

## Проверка после реализации

Сравните обзор и строки отчётов на одних данных в браузере 1920 × 1080 при масштабе 100%. Дождитесь загрузки шрифтов и завершения анимаций. Проверьте отсутствие обрезки, горизонтальной прокрутки, перекрытия кнопок и разницы в числах. Проверьте мышью и клавиатурой открытие и закрытие панелей, сохранение фильтров и возврат фокуса.

- Кадры 01–05 показывают состояние после загрузки всех расходов. Убедитесь, что фильтр Wildberries за 06.12 сохраняет себестоимость 1 000 ₽ и прибыль 200 ₽. На конец 06.12 стоимость общих остатков составляет 4 000 ₽.
- Кадры 06–07 показывают согласованный путь при дефиците. После ввода пропущенного поступления верните заполненную форму продажи. Проверьте однократное сохранение при повторе запроса.
- Кадр 08 предшествует кадру 03. После получения расходов прибыль меняется с 2 900 ₽ на 1 610 ₽. Отсутствие записей о расходах отличается от подтверждённого нулевого расхода. Частичный набор расходов не подтверждает полноту данных.

## Промпты ImageGen

### [01 · Обзор](01.png)

```text
Use case: ui-mockup. Generate ONE finished photorealistic screenshot of a desktop web interface, edge-to-edge landscape FULL HD aspect ratio 16:9 1920x1080. Sharp pixel-perfect typeset Russian text. No browser, monitor or device frame. EXPIM, calm modern financial analytics product. High-end enterprise design based on real Ant Design components: white horizontal Menu header, bright #1677ff active underline and primary button, simple 6px radius, outlined Ant icons, RangePicker with arrow and calendar, Select chevron, Statistic in white Card, Table with a very light gray header band, fine borders, row dividers, aligned tabular numerals. Light cool #f5f7fa page, near-black ink text, slate secondary labels. Single centered wide content grid with 8% exterior left/right margins, consistent 24px gutters. No gradients or 3D, no side menu, no line graphs, no decoration, no avatars. Bold beautifully spaced Cyrillic modern system sans. Make content fill height gracefully.
Top white horizontal bar, left custom tiny geometric blue mark of three ascending slanted bars and bold dark wordmark EXPIM. Then Обзор (active blue underline), Продажи, Поступления, Остатки. Far right blue '+ Добавить ⌄' dropdown.
Below, heading 'Обзор' on left. Right aligned two outlined filters '01.12.2026 → 07.12.2026' calendar and 'Все площадки' dropdown.
Wide white summary card. Strongest visual focus on left: label 'Прибыль за период' above very large dark bold '1 610 ₽' and pale mint green small tag '23,33% маржа' next to it. Fine vertical divider. Right side 3 equally spaced secondary statistics exact text 'Выручка' above '6 900 ₽', 'Себестоимость' above '4 000 ₽', 'Расходы' above '1 290 ₽'. Only one of each. 
Middle large white card titled 'Прибыль по товарам'. Single full width compact Ant Design Table: headers 'Товар' 'Выручка' 'Себестоимость' 'Расходы' 'Прибыль ↓' 'Маржа'. Two rows only with subtle right chevron at end. 'Товар А | 4 500 ₽ | 2 800 ₽ | 850 ₽ | 850 ₽ | 18,89%' then 'Товар Б | 2 400 ₽ | 1 200 ₽ | 440 ₽ | 760 ₽ | 31,67%'. Profit column dark semibold. No pipes rendered.
Bottom two adjacent white cards. Wider left card 'Расходы по площадкам', two slim precise horizontal comparison bars on muted tracks scaled by absolute amount. Label columns on right 'Расходы' and 'Доля выручки'. Ozon with blue bar length 90%, '990 ₽' and '18,33%'. Wildberries with violet bar length 27%, '300 ₽' and '20,00%'. Right smaller card 'В товарных остатках' then '2 800 ₽' large and '4 единицы · 2 товара', blue link 'Перейти к остаткам →'. Keep everything visible. No extra text.
```

### [02 · Прибыль товара А](02.png)

Основа — кадр 01.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Keep Overview behind a translucent dark mask with active Обзор. Open a white Ant Design Drawer flush to the RIGHT edge covering 37% width, full height with subtle shadow. Close ×. Title 'Товар А' subtitle '01.12.2026 — 07.12.2026'. Inside drawer, label 'Прибыль' value '850 ₽' and pale mint tag '18,89% маржа'. Neatly aligned summary list 'Выручка   4 500 ₽', 'Себестоимость   −2 800 ₽', 'Расходы   −850 ₽'. Divider then title 'Продажи'. Ant Collapse first item expanded '⌄ 05.12 · Ozon      650 ₽' showing 2 units. Detail lines 'Выручка    3 000 ₽', 'Себестоимость    1 800 ₽', bold subheading 'Списание по FIFO', two indented rows '01.12     1 × 800 ₽      800 ₽' and '03.12     1 × 1 000 ₽      1 000 ₽', then 'Комиссия  300 ₽', 'Логистика  100 ₽', 'Реклама  150 ₽'. Second item collapsed '› 06.12 · Wildberries    200 ₽'. Keep drawer content tidy, compact, airy and fully visible.
```

### [03 · Продажи](03.png)

Основа — кадр 01.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Replace entire content below header with sales page. Only Продажи has active blue underline. Heading 'Продажи', filters to right '01.12.2026 → 07.12.2026', 'Все товары', 'Все площадки'. White summary card with evenly spaced labeled values 'Продано' 5 шт., 'Выручка' 6 900 ₽, 'Себестоимость' 4 000 ₽, 'Расходы' 1 290 ₽, 'Прибыль' 1 610 ₽. Then ONE full-width white card with heading 'История продаж'. Crisp Ant Design table with light gray header. Exactly 8 columns and three rows, right-aligned amounts, bold profit and right-facing chevron at each row end. Column text separated by | here only:
Дата ↓ | Площадка | Товар | Кол-во | Выручка | Себестоимость | Расходы | Прибыль
07.12.2026 | Ozon | Товар Б | 2 | 2 400 ₽ | 1 200 ₽ | 440 ₽ | 760 ₽
06.12.2026 | Wildberries | Товар А | 1 | 1 500 ₽ | 1 000 ₽ | 300 ₽ | 200 ₽
05.12.2026 | Ozon | Товар А | 2 | 3 000 ₽ | 1 800 ₽ | 550 ₽ | 650 ₽
Use subtle blue Ozon and light violet Wildberries text tags. No other cards at bottom, no chart or pagination, clean blank background below table.
```

### [04 · Поступления](04.png)

Основа — кадр 01.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Replace entire content below header with receipts page. Only Поступления underlined blue. Heading 'Поступления', filters right '01.12.2026 → 07.12.2026', 'Все товары'. White summary card with 3 equal metrics 'Стоимость поступлений' 6 800 ₽, 'Поступило' 9 шт., 'Товаров' 2. Then ONE full-width white panel with title 'История поступлений'. Ant Design Table, light gray header band, right-aligned numbers, semibold last column. Exactly these five columns, three rows only:
Дата ↓ | Товар | Количество | Цена закупки | Стоимость
04.12.2026 | Товар Б | 5 шт. | 600 ₽ | 3 000 ₽
03.12.2026 | Товар А | 3 шт. | 1 000 ₽ | 3 000 ₽
01.12.2026 | Товар А | 1 шт. | 800 ₽ | 800 ₽
No other cards or chart, no pagination. Quiet neutral background below.
```

### [05 · Остатки](05.png)

Основа — кадр 01.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Replace everything below header with stock balance page. Only Остатки has active blue underline. Heading 'Остатки', filters on right single DatePicker '07.12.2026' calendar and 'Все товары'. Summary card with 3 metrics 'Стоимость остатков' 2 800 ₽, 'На складе' 4 шт., 'Товаров' 2. Below one full-width white card heading 'Остатки по товарам'. Render precise Ant Design expandable table light grey header. Five columns:
Товар | Поступило | Продано | Остаток | Стоимость
⌄ Товар А | 4 шт. | 3 шт. | 1 шт. | 1 000 ₽
Under this expanded row insert indented, lightly tinted inset detail table showing two lots with headers 'Дата поступления | Цена закупки | Осталось | Стоимость' then '01.12.2026 | 800 ₽ | 0 из 1 | 0 ₽' and '03.12.2026 | 1 000 ₽ | 1 из 3 | 1 000 ₽'. 
Final main row collapsed '› Товар Б | 5 шт. | 2 шт. | 3 шт. | 1 800 ₽'. No other cards or extra text, no charts or pagination.
```

### [06 · Дефицит товара](06.png)

Основа — кадр 03.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Keep sales page visible and dimmed behind a standard Ant Design form Drawer on the right, width 39%, white full height. Title 'Новая продажа', close ×. Form vertical, clear labels above inputs. Row 1 'Дата продажи' value '04.12.2026' calendar and 'Площадка' select 'Ozon', row 2 'Товар' select 'Товар А', row 3 'Количество' 2 шт. and 'Цена за единицу' 1 500 ₽. Summary 'Выручка   3 000 ₽'. Under it a light pink Ant Design error Alert with red circle X icon. Exact Russian heading 'Продажа не сохранена'. Body 'На 06.12.2026 не хватает 1 шт. товара А. Если вы пропустили поступление, добавьте его задним числом на фактическую дату и повторите продажу.' Inside alert two actions 'Посмотреть поступления' and 'Добавить поступление'. Sticky footer buttons 'Отмена' and blue 'Сохранить'. No other fields or errors.
```

### [07 · Новое поступление](07.png)

Основа — кадр 04.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Keep underlying receipts screen dimmed. Standard white Ant Design form Drawer at right width 39% screen, full height. Title 'Новое поступление', close ×. Vertical form with labels above fields. 'Дата поступления' date picker '04.12.2026', 'Товар' select 'Товар А', next row fields 'Количество' 1 шт. and 'Цена закупки за единицу' 930 ₽. Divider. Summary 'Стоимость поступления' bold '930 ₽'. Bottom sticky footer buttons 'Отмена' and primary blue 'Сохранить'. Lots of empty white space between form and footer. No other fields.
```

### [08 · Ожидание расходов](08.png)

Основа — кадр 03.

```text
Edit the attached EXPIM screenshot as a pixel-accurate design reference for a second state of this same Russian web app. Full HD 1920x1080 landscape 16:9 edge to edge, identical white Ant Design header with blue geometric EXPIM mark, same fonts, palette, margins, '+ Добавить ⌄' at top right. No extra decorations, no browser. Sharp readable typography, precise numbers, no extra data. Change the sales screenshot to the earlier moment when sales are loaded but all fees are still unknown. Same 3 rows. Keep original revenue, cost and quantity. Beneath page title and filters insert a slim pale yellow horizontal Ant Design Warning Alert with info icon: 'Прибыль предварительная. Расходы по трём продажам ещё не поступили.' Update summary: Продано 5 шт., Выручка 6 900 ₽, Себестоимость 4 000 ₽, Расходы —, Прибыль 2 900 ₽. In the table replace all three entries of 'Расходы' column with small light amber 'Ожидаются' tags. Replace 'Прибыль' column values top to bottom with '1 200 ₽', '500 ₽', '1 200 ₽' respectively. Keep the rest of the table and dates precisely unchanged. No other changes.
```
