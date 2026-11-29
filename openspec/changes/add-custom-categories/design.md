## Context

分類目前由 `src/core/config.ts` 的 `CATEGORIES` 常數決定，七個代號（corporate、online_course、coaching、publishing、sponsorship、life、other）各有固定的中文名稱與顏色。程式裡用到它的地方：

- 分類規則的檢查與預設規則：`src/core/settings.ts` 只接受這七個代號。
- 掃描：`src/core/scan.ts` 的 `classify` 與色碼查詢。
- 圖例順序與置頂：`src/core/prefs.ts` 的 `parseCategoryOrder`、`parsePinnedCategory`，以及寫死的 `DEFAULT_CATEGORY_ORDER`。
- 手動分類存檔前的檢查：`applyCategoryOverride`。
- 畫面：`src/view.ts` 的圖例與 `categoryOrder`，`src/project-column.ts` 的 `.cat-select` 下拉選單，`src/month-view.ts` 透過 host 拿順序。
- 設定頁：`src/settings-tab.ts` 的規則下拉選單。
- 截圖：`scripts/screenshots/demo/fixtures.ts` 直接用 `defaultSettings()`。

`prefs.ts` 與 `applyCategoryOverride` 已經接受「有效代號清單」參數，只是呼叫端傳的是常數。

介面簡化檢查（動手前的四題）：

1. 誰、在做什麼：第一次設定外掛的新使用者，想讓專案依自己的工作類型分顏色；朱騏偶爾新增一類。
2. 主要工作還是附帶事：設定時的附帶事，不是每天的規劃動作。
3. 相近的控制項：設定頁既有的 `Categories` 規則區塊。新清單放在同一個地方，拆成兩個標題各有一顆主要按鈕，不在儀表板上加任何東西。
4. 多久用一次：很少，所以只放在設定頁。

## Goals / Non-Goals

**Goals:**

- 使用者可以新增、改名、改色、刪除分類，名稱接受任何文字，包含中文。
- 已經在用的人升級後畫面完全不變（同樣七類、同樣名稱、顏色與規則）。
- 第一次安裝的人拿到中性的預設分類。
- 儀表板各處（圖例、色條、名稱欄點、手動分類選單、月視圖）都讀同一份清單。

**Non-Goals:**

- 不在設定頁做分類的上移、下移；圖例拖拉已經能改顯示順序（存在各裝置的本機偏好）。
- 不做分類圖示或分類的說明文字。
- 不清除外掛資料裡指向已刪分類的手動分類項目；掃描本來就會略過不存在的代號。
- 手機的儀表板不新增分類編輯；手機的設定頁照常顯示這兩個區塊。
- 不改說明面板文字；它只寫「專案的分類，對照上方圖例」，沒有列出分類名稱。

## Decisions

### 分類存在設定裡，用看不到的代號當身分

`DashboardSettings` 加上 `categories: CategorySetting[]`，每一項是 `{ id, name, color }`。規則、手動分類、圖例順序與置頂都記 `id`，所以改名不影響它們。新分類的 `id` 是 `category-` 加 8 個小寫英數字，避開清單裡已用的代號；使用者永遠看不到代號。舊的七個代號原樣沿用，舊規則與舊手動分類才會繼續有效。

替代方案是用名稱當身分，但改名就會讓規則與手動分類全部失效，所以不採用。

### `other` 是固定的最後一類

代號 `other` 一定在清單裡而且排最後。整理資料時，缺少就補上 `{ id: 'other', name: '其他', color: '#6b7280' }`，位置不對就移到最後。設定頁的 `other` 那一列沒有 `Delete`，但可以改名與改色。新增的分類插在 `other` 前面。沒有符合任何規則、手動分類指向不存在的代號時，專案都歸到 `other`。

### 舊資料與新安裝的預設不同

- 外掛資料存在但設定裡沒有 `categories`（0.6.0 以前的所有使用者）：補上舊的七類，名稱、顏色、順序與現在的 `CATEGORIES` 完全相同。規則欄位也不存在時，照舊補十條舊預設規則。
- 外掛資料完全不存在（第一次安裝，`loadData` 回傳 `null` 或 `undefined`）：`defaultSettings()` 給四類 `work 工作 #4a7fd4`、`study 學習 #2f9e6e`、`life 生活 #e08a2c`、`other 其他 #6b7280`，以及三條規則 `工作 → work`、`學習 → study`、`生活 → life`。

判斷點只在 `normalizePluginData`：傳入的不是物件時用 `defaultSettings()`；是物件時交給 `normalizeSettings`，而 `normalizeSettings` 遇到缺少 `categories` 就用舊七類。這樣 `updateSettings` 傳進來的完整設定永遠保留使用者自己的清單。

### 名稱與顏色

- 名稱：存的時候去掉前後空白，可以是空字串（剛按 `Add a category` 還沒打字）。顯示時空白名稱的 `other` 顯示 `其他`，其他空白名稱顯示 `分類 N`，N 是它在清單裡從 1 起算的位置，和行事曆的 `行事曆 N` 同一套。重複的名稱照樣允許。
- 顏色：存成小寫 `#rrggbb`。新增時直接存一個預設色：依新分類在清單的位置，從 `#4a7fd4`、`#2f9e6e`、`#e08a2c`、`#8e5bd6`、`#1b9aaa`、`#d6559e` 輪流取（和行事曆同一組，避開紅色）。讀到不合格的顏色時，也用同樣的方式換成預設色。

### 刪除分類連同它的規則一起刪

按 `Delete` 會在同一次儲存裡移除那一類，以及每一條指向它的規則。規則的存在目的就是把名稱送進那一類，留著會變成指向不存在分類的規則。設定頁會立刻重畫，被刪的規則列直接從畫面消失，後果看得到。區塊說明也寫明「Deleting a category also deletes its rules.」。手動指定到它的專案在下次掃描時改回依規則分類。

### 圖例順序與置頂

`parseCategoryOrder` 的預設順序改成「設定裡的分類清單順序」，刪掉寫死的 `DEFAULT_CATEGORY_ORDER`。存過的順序照舊：保留有效代號、略過已不存在的、把新代號接在最後。置頂的分類不存在時視為沒有置頂。分類清單改變時（設定儲存後），儀表板重新整理順序與置頂，不寫回本機偏好，直到使用者下次拖拉。

### 截圖範例資料固定在舊七類

`demoPluginData()` 明確寫出舊七類與十條舊規則，不再依賴 `defaultSettings()` 的分類與規則。年視圖、月視圖等截圖因此逐位元不變。

## Implementation Contract

**`src/core/config.ts`**

- 保留 `CategoryDef`。
- 新增 `OTHER_CATEGORY_ID = 'other'`。
- `LEGACY_CATEGORIES: readonly CategorySetting[]`：七項，`id` 與現在的代號相同，`name` 為現在的中文名稱，`color` 為現在的顏色轉成小寫。
- `DEFAULT_CATEGORIES: readonly CategorySetting[]`：上述四項。
- `CATEGORIES` 與 `CATEGORY_KEYS` 移除，所有呼叫端改讀設定。
- `CategorySetting` 型別放在 `config.ts` 或 `settings.ts` 擇一，避免互相 import 造成循環。

**`src/core/settings.ts`**

- `LEGACY_CLASSIFICATION_RULES` 是現在 `DEFAULT_CLASSIFICATION_RULES` 的十條；`DEFAULT_CLASSIFICATION_RULES` 改成三條新預設規則。
- `defaultSettings()` 回傳新安裝的預設（四類、三條規則），每次都是新的陣列與物件。
- `normalizeSettings(raw)` 先整理 `categories`，再用整理後的代號整理規則（代號不在清單裡的規則丟掉，和現在一樣）。`categories` 不是陣列時用舊七類；`classificationRules` 不是陣列時用十條舊規則。
- 整理 `categories` 時：非物件、`id` 不是非空字串、`id` 重複（保留第一個）的項目丟掉；`name` 非字串視為空字串；`color` 不合格時換成依位置的預設色；最後確保 `other` 存在且在最後。
- `normalizePluginData(raw)`：`raw` 不是物件時回傳 `{ categoryOverrides: {}, settings: defaultSettings() }`。
- 新的純函式（都回傳新陣列與新物件）：
  - `categoryDisplayName(category, position)`。
  - `defaultCategoryColor(position)`。
  - `generateCategoryId(usedIds, random = Math.random)`。
  - `addCategory(categories, random = Math.random)`：插在 `other` 前面，名稱空白、顏色是依新位置的預設色。
  - `replaceCategory(categories, index, patch)`：只改 `name` 或 `color`，不改 `id`。
  - `removeCategory(settings, id)`：回傳 `{ categories, classificationRules }`，不允許刪 `other`（原樣回傳）。
- `addClassificationRule` 新增的規則分類仍是 `other`。

**`src/core/scan.ts`**

- `classify(name, overrides, rules, categoryIds)`：手動分類的代號不在 `categoryIds` 時略過；規則的代號一定有效（已整理過）。
- 專案顏色從設定的分類清單查。

**`src/core/prefs.ts`**

- `parseCategoryOrder(raw, categoryIds)` 的預設是 `categoryIds` 的順序。
- `parsePinnedCategory`、`applyCategoryOverride` 的簽名不變，呼叫端改傳目前的代號清單。

**`src/view.ts`、`src/project-column.ts`、`src/month-view.ts`**

- 圖例、名稱欄的 `.cat-select` 選項與月視圖都用分類清單的顯示名稱與顏色，依 `categoryOrder` 排。
- 設定儲存後（`store.subscribe` 收到設定變更），重算 `categoryOrder` 與 `pinnedCategory`，重新掃描與重畫。
- `renderProjectHeadCell` 改成接收一個可以查名稱的分類清單（或 `{ id, name }` 陣列），不再 import 常數。

**`src/settings-tab.ts`**

- 區塊順序：`Project notes`、`Categories`、`Category rules`、`Dates`、`Calendars`（手機上 `Calendars` 照現在的手機說明）。
- `Categories`：說明文字、每類一列（名稱欄、顏色、`Delete`，`other` 沒有 `Delete`）、`Add a category`。列的樣式沿用行事曆列，用新類別 `pd-category-row`。
- `Category rules`：現在的規則區塊原封不動搬過來，只換標題，下拉選單改列分類清單的顯示名稱。
- 新增或刪除分類後重畫設定頁；改名或改色只存檔，不重畫（輸入框不會失去焦點）。規則的下拉選單在下次重畫時更新名稱。

**`styles.css`**

- 只新增 `.pd-category-row` 的規則，和 `.pd-calendar-row` 相同的排版；既有規則的值一個都不改。

**`scripts/screenshots/demo/fixtures.ts`**

- `demoPluginData()` 的 `settings` 明確寫入 `LEGACY_CATEGORIES` 與 `LEGACY_CLASSIFICATION_RULES` 的複本。

## Risks / Trade-offs

- [舊使用者誤被當成新安裝] 只有外掛資料完全不存在時才給新預設；只要曾經存過任何設定或手動分類，就走舊七類。→ 測試涵蓋 `null`、`undefined`、`{}`、只有 `categoryOverrides`、有設定但沒有 `categories` 五種輸入。
- [刪錯分類回不來] 規則會一起消失。→ 說明文字先講清楚；外掛資料在 vault 的 `.obsidian` 裡，Obsidian Sync 與 vault 備份可以找回。
- [圖例順序在兩台裝置不同] 順序本來就存在各裝置的本機偏好，這次沒有改變。
- [設定頁重畫讓輸入框失去焦點] 只有新增與刪除會重畫；改名、改色不重畫。
- [點圖例的途中分類被同步刪掉] 按下圖例到放開之間，別台裝置的設定同步過來刪掉了那一類。→ 放開時先確認那一類還在目前的圖例順序裡，不在就不置頂也不寫偏好；拖拉換順序原本就有同樣的檢查。

## Migration Plan

- 不需要使用者動手。0.6.0 以前的外掛資料第一次載入時補上舊七類，下次任何儲存時一起寫進外掛資料。
- 截圖範例資料明確固定，年視圖與月視圖的截圖逐位元不變；設定頁沒有分類的截圖，不需要重拍。

## Open Questions

（無）
