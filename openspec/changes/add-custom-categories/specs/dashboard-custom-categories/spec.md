## ADDED Requirements

### Requirement: Categories are stored in the settings

The settings SHALL hold `categories`, an ordered list of `{ "id": string, "name": string, "color": string }`. Classification rules, manual category overrides, the legend order, and the pinned category SHALL refer to a category by its `id`, so renaming a category or changing its color SHALL NOT change which projects belong to it. The user SHALL never see or type an `id`.

- A category added from the settings tab SHALL get the `id` `category-` followed by 8 random lowercase letters and digits that no other category in the list uses.
- The category with `id` `other` SHALL always be in the list and SHALL always be the last item.
- When the settings are loaded or saved, the list SHALL be cleaned item by item: an item that is not an object, has no non-empty string `id`, or repeats an earlier `id` SHALL be dropped; a `name` that is not a string SHALL become `""`, and any other `name` SHALL be stored with spaces at both ends removed; a `color` that is not `#` followed by six hexadecimal digits SHALL become the default color for the item's position, and a valid color SHALL be stored in lowercase. When no item has the `id` `other`, `{ "id": "other", "name": "其他", "color": "#6b7280" }` SHALL be appended; when it is not last, it SHALL be moved to the end.
- A classification rule whose category is not an `id` in the cleaned list SHALL be dropped when the settings are cleaned.

#### Scenario: Renaming keeps the rules

- **GIVEN** a category `{ "id": "category-a1b2c3d4", "name": "工作", "color": "#4a7fd4" }` and the rule `顧問` → `category-a1b2c3d4`
- **WHEN** the user renames the category to `客戶工作`
- **THEN** after the change is saved the rule MUST still point to `category-a1b2c3d4`
- **AND** a project named `P-2026 顧問案` MUST be shown in the category `客戶工作`

#### Scenario: A list without other gets it back

- **WHEN** the stored settings hold `categories` with only `{ "id": "work", "name": "工作", "color": "#4A7FD4" }`
- **THEN** the cleaned list MUST be `work` (`工作`, `#4a7fd4`) followed by `other` (`其他`, `#6b7280`)

#### Scenario: Other is moved to the end

- **WHEN** the stored settings hold `categories` in the order `other`, `work`, `study`
- **THEN** the cleaned list MUST be in the order `work`, `study`, `other`

---

### Requirement: New installs and earlier data get different default categories

When the plugin data is missing entirely (Obsidian returns `null` or `undefined` from `loadData`), the settings SHALL start with these categories, in this order: `work` `工作` `#4a7fd4`, `study` `學習` `#2f9e6e`, `life` `生活` `#e08a2c`, `other` `其他` `#6b7280`; and with these classification rules, in this order: `工作` → `work`, `學習` → `study`, `生活` → `life`.

When the plugin data exists but its settings have no `categories` list — every plugin data saved before this change — the settings SHALL get these seven categories, in this order, with the same names and colors the dashboard showed before: `corporate` `企業內訓` `#3b82f6`, `online_course` `線上課程 / Cohort` `#f97316`, `coaching` `1-on-1 教練` `#a855f7`, `publishing` `出版` `#10b981`, `sponsorship` `業配 / 合作` `#ca8a04`, `life` `生活` `#ec4899`, `other` `其他` `#6b7280`. When such settings also have no classification rule list, they SHALL get the ten rules used before this change. Rules and manual overrides already stored SHALL keep working without any change by the user.

#### Scenario: A first install starts with four categories

- **GIVEN** the plugin has never saved any data
- **WHEN** the plugin loads
- **THEN** the categories MUST be `工作`, `學習`, `生活`, `其他`, in this order
- **AND** a project named `P-2026 學習計畫` MUST be shown in `學習`

#### Scenario: An earlier user sees no change

- **GIVEN** plugin data saved by version 0.6.0 with settings that hold the rule `內訓` → `corporate` and no `categories`
- **WHEN** the plugin loads
- **THEN** the categories MUST be the seven categories listed above, with the same names and colors
- **AND** a project named `P-2026 範例內訓` MUST be shown in `企業內訓` with the color `#3b82f6`

#### Scenario: Data with only manual overrides counts as earlier data

- **GIVEN** plugin data `{ "categoryOverrides": { "P-2026 範例專案 A": "publishing" } }` with no settings
- **WHEN** the plugin loads
- **THEN** the categories MUST be the seven earlier categories
- **AND** `P-2026 範例專案 A` MUST be shown in `出版`

---

### Requirement: Category names and colors

A category's display name SHALL be its stored `name`. When the stored `name` is empty, the display name SHALL be `其他` for the `other` category, and `分類 N` for any other category, where N is the category's position in the list counting from 1. Two categories MAY have the same display name.

The default color for a position SHALL be taken in turn from `#4a7fd4`, `#2f9e6e`, `#e08a2c`, `#8e5bd6`, `#1b9aaa`, `#d6559e`, starting again after the sixth, where position 1 takes `#4a7fd4`. No default color SHALL be red. A category added from the settings tab SHALL store the default color for the position it is inserted at.

#### Scenario: An unnamed category gets a numbered name

- **GIVEN** the categories `工作`, a category with an empty name, and `其他`
- **WHEN** the legend is shown
- **THEN** the legend MUST read `工作`, `分類 2`, `其他`

#### Scenario: An added category gets the next default color

- **GIVEN** the categories `工作`, `學習`, `生活`, `其他`
- **WHEN** the user presses `Add a category`
- **THEN** the new category MUST be fourth in the list, right before `其他`, with the color `#8e5bd6`

---

### Requirement: Deleting a category

Deleting a category SHALL remove it from the list and SHALL remove, in the same save, every classification rule whose category is that category. The `other` category SHALL NOT be deletable. A manual override that points to a deleted category SHALL stay in the plugin data but SHALL be ignored, so the project is classified by the rules as if it had no override. A deleted category SHALL disappear from the legend; when it was pinned, no category SHALL be pinned.

#### Scenario: Deleting a category deletes its rules

- **GIVEN** the categories `工作`, `學習`, `生活`, `其他` and the rules `工作` → `work`, `學習` → `study`, `讀書` → `study`
- **WHEN** the user deletes `學習`
- **THEN** after the change is saved the categories MUST be `工作`, `生活`, `其他`
- **AND** the rules MUST be only `工作` → `work`
- **AND** a project named `P-2026 讀書會` MUST be shown in `其他`

#### Scenario: A manual pick of a deleted category is ignored

- **GIVEN** the manual override `{ "P-2026 範例專案 A": "study" }` and no rule that matches that name
- **WHEN** the user deletes `學習` and the dashboard re-scans
- **THEN** `P-2026 範例專案 A` MUST be shown in `其他`
- **AND** the plugin data MUST still hold the override

---

### Requirement: The dashboard uses the category list everywhere

Every place that shows or offers a category SHALL read the category list from the settings: the legend (display names and colors), the color of each project's bars, cells, and name dot in the year view and the month view, the per-row category control `.cat-select` (display names, after the option `自動（清除覆寫）`), and the category dropdown of each classification rule in the settings tab. A project whose classification gives an `id` that is not in the list SHALL be shown in `other`. After the settings are saved with a changed category list, name, or color, every open dashboard SHALL re-scan and re-render, and SHALL rebuild its legend order and pinned category against the new list without writing the stored legend order.

#### Scenario: A new name shows up on the open dashboard

- **GIVEN** a dashboard tab is open and the category `生活` has projects
- **WHEN** the user renames `生活` to `家庭` in the settings tab
- **THEN** within 1 second after the change is saved the dashboard's legend MUST show `家庭`
- **AND** each project in that category MUST keep its row color

#### Scenario: The row control lists the user's categories

- **GIVEN** the categories `工作`, `學習`, `生活`, `其他` and the legend order is the list order
- **WHEN** the user turns on `編輯分類與狀態`
- **THEN** each row's category control MUST list `自動（清除覆寫）`, `工作`, `學習`, `生活`, `其他`, in this order
