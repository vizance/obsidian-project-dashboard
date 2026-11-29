## Why

分類現在寫死成七種（企業內訓、線上課程 / Cohort、1-on-1 教練、出版、業配 / 合作、生活、其他），名稱與顏色都在程式裡。這是朱騏自己事業的分法，外掛要公開給別人用，別人只能決定「哪些字歸到哪一類」，不能自己取分類名稱。公開前要讓使用者自己建立分類。

## What Changes

- 設定頁原本的 `Categories` 區塊拆成兩塊：新的 `Categories` 列出使用者自己的分類，每一列是名稱（可以打中文）、顏色、`Delete`，下面一顆 `Add a category`；原本的規則清單移到新標題 `Category rules`，規則的下拉選單改列使用者的分類。
- `其他` 一定存在、排在最後、不能刪，可以改名與改色；沒有符合任何規則的專案都歸到它。
- 刪除一個分類時，指向它的規則一起刪掉；手動指定到它的專案改回自動分類。
- 分類清單存進外掛資料的設定裡，會跟著 Obsidian Sync 同步。內部用使用者看不到的代號記住每一類，改名不會讓手動指定或規則失效。
- 已經在用的人（外掛資料裡已有設定或手動分類）升級後看到的分類、顏色與規則完全不變。第一次安裝的人預設拿到「工作、學習、生活、其他」四類與三條對應的範例規則。
- 圖例、年視圖與月視圖的顏色、名稱欄的手動分類選單、說明面板都改讀使用者的分類清單。圖例的預設順序改成設定頁的清單順序。

## Capabilities

### New Capabilities

- `dashboard-custom-categories`: 使用者自訂分類的資料、預設值、舊資料升級、名稱與顏色規則、刪除行為，以及儀表板各處改讀這份清單。

### Modified Capabilities

- `dashboard-settings`: 設定頁從四個區塊變成五個，新增 `Categories` 分類清單，原本的規則清單改名為 `Category rules`。
- `dashboard-category-override`: 手動分類可用的分類改成設定裡的分類清單，不再是固定的七個代號。
- `dashboard-obsidian-plugin`: 外掛資料裡的手動分類只接受設定裡存在的分類代號。
- `dashboard-sort-modes`: 圖例沒有存過順序時，改用設定頁的分類清單順序。

## Impact

- Affected specs: dashboard-custom-categories（新）、dashboard-settings、dashboard-category-override、dashboard-obsidian-plugin、dashboard-sort-modes
- Affected code:
  - New: tests/custom-categories.test.ts、tests/settings-tab-categories.test.ts
  - Modified: src/core/config.ts、src/core/settings.ts、src/core/scan.ts、src/core/prefs.ts、src/view.ts、src/project-column.ts、src/month-view.ts、src/settings-tab.ts、styles.css、scripts/screenshots/demo/fixtures.ts、README.md、README.zh-TW.md、docs/details.md、docs/details.zh-TW.md、docs/beginner-guide.zh-TW.md、CHANGELOG.md
  - Removed: 無
