## MODIFIED Requirements

### Requirement: 類別順序持久化

The category order SHALL be persisted to `localStorage` under the key `dashboard.categoryOrder` as a JSON-stringified array of category keys (e.g., `'["publishing","corporate","online_course",...]'`). On page load, the dashboard SHALL read this key and apply the stored order. When the key is absent, contains invalid JSON, or contains a non-array value, the dashboard SHALL use the order of the category list in the settings. For plugin data saved before custom categories, that list is `[corporate, online_course, coaching, publishing, sponsorship, life, other]`. A stored order SHALL keep its valid `id`s in their stored order, skip `id`s that are not in the category list, and add the missing `id`s at the end in category list order.

#### Scenario: 拖拉後寫入 localStorage

- **WHEN** 使用者完成一次拖拉，Legend 順序變為 `[publishing, online_course, corporate, coaching, sponsorship, life, other]`
- **THEN** `localStorage.getItem('dashboard.categoryOrder')` MUST 回傳字串 `'["publishing","online_course","corporate","coaching","sponsorship","life","other"]'`

#### Scenario: 載入時套用儲存順序

- **GIVEN** `localStorage.getItem('dashboard.categoryOrder')` 為字串 `'["publishing","corporate","online_course","coaching","sponsorship","life","other"]'`
- **WHEN** 使用者重新整理頁面
- **THEN** Legend 渲染順序 MUST 從左至右為 publishing → corporate → online_course → coaching → sponsorship → life → other
- **AND** 表格中專案排序 MUST 依此順序

#### Scenario: 損毀或缺失時使用預設順序

- **GIVEN** 設定裡的分類清單是升級前的七類
- **AND** `localStorage.getItem('dashboard.categoryOrder')` 為 `null` 或非 JSON 陣列字串（例如 `'abc'`）
- **WHEN** 使用者載入儀錶板
- **THEN** Legend MUST 使用預設順序 `[corporate, online_course, coaching, publishing, sponsorship, life, other]`

#### Scenario: 儲存順序含未知或缺失 key 時自動修正

- **GIVEN** `data.categories` 的有效 key 為 `[corporate, online_course, coaching, publishing, sponsorship, life, other]`
- **AND** `localStorage` 儲存的順序為 `["publishing","unknown_cat","corporate"]`（缺多個有效 key、含一個未知 key）
- **WHEN** 使用者載入儀錶板
- **THEN** 套用的順序 MUST 為 `[publishing, corporate, online_course, coaching, sponsorship, life, other]`（保留儲存順序的有效部分、忽略 `unknown_cat`、附加缺失 key 到末尾）

#### Scenario: 新增的分類接在儲存順序的最後

- **GIVEN** 設定裡的分類清單是 `[work, study, life, other]`，`localStorage` 儲存的順序為 `["life","work","study","other"]`
- **WHEN** 使用者在設定頁新增一個分類 `category-a1b2c3d4`，它在清單裡排在 `other` 前面
- **THEN** 套用的順序 MUST 為 `[life, work, study, other, category-a1b2c3d4]`
- **AND** `localStorage` 儲存的順序 MUST 維持不變，直到使用者下次拖拉圖例
