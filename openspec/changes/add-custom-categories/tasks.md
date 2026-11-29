## 1. 鎖定驗收

- [x] 1.1 由 Codex 另開一份副本寫驗收測試（Categories are stored in the settings；New installs and earlier data get different default categories；Category names and colors；Deleting a category；The dashboard uses the category list everywhere；Settings tab；類別順序持久化；Manual category override persisted；Saving an override validates the category and writes atomically；Category overrides are stored in plugin data）：新檔 tests/custom-categories.test.ts 涵蓋 design 的五種載入輸入（`null`、`undefined`、`{}`、只有 `categoryOverrides`、有設定但沒有 `categories`）、分類清單的整理規則、顯示名稱、預設色、`addCategory`、`replaceCategory`、`removeCategory`、`classify` 略過不存在的代號、`parseCategoryOrder` 以分類清單為預設；新檔 tests/settings-tab-categories.test.ts 涵蓋設定頁的五個區塊順序、`Categories` 每列的欄位與 `other` 沒有 `Delete`、`Add a category` 插在 `其他` 前面、`Delete` 連同規則一起刪、`Category rules` 下拉選單列出顯示名稱；儀表板部分涵蓋圖例名稱與顏色、`.cat-select` 選項、設定儲存後圖例更新。既有測試只能為了改讀設定而調整 fixture，不改期望行為。驗證：新測試在目前的程式上失敗，主代理逐項對照規格審查後記錄雜湊鎖定。

## 2. 實作

- [x] 2.1 資料模型與升級（Categories are stored in the settings；New installs and earlier data get different default categories；Category names and colors；Deleting a category；設計：分類存在設定裡，用看不到的代號當身分、`other` 是固定的最後一類、舊資料與新安裝的預設不同、名稱與顏色、刪除分類連同它的規則一起刪）：在 src/core/config.ts 放 `OTHER_CATEGORY_ID`、`LEGACY_CATEGORIES`、`DEFAULT_CATEGORIES`，移除 `CATEGORIES` 與 `CATEGORY_KEYS`；在 src/core/settings.ts 加 `categories` 欄位、整理規則、舊資料與新安裝的預設、`categoryDisplayName`、`defaultCategoryColor`、`generateCategoryId`、`addCategory`、`replaceCategory`、`removeCategory`。驗證：tests/custom-categories.test.ts 的資料模型部分通過，既有的 settings 與 plugin-data-store 測試照樣通過。
- [x] 2.2 掃描、圖例順序與置頂（類別順序持久化；Manual category override persisted；設計：圖例順序與置頂）：src/core/scan.ts 的 `classify` 接收有效代號清單、顏色改從分類清單查；src/core/prefs.ts 的 `parseCategoryOrder` 以分類清單順序為預設並刪掉 `DEFAULT_CATEGORY_ORDER`；置頂的分類不在清單裡時視為沒有置頂。驗證：tests/custom-categories.test.ts 的分類與順序部分通過。
- [x] 2.3 儀表板改讀分類清單（The dashboard uses the category list everywhere；Saving an override validates the category and writes atomically；Category overrides are stored in plugin data）：src/view.ts 的圖例、`categoryOrder`、`pinnedCategory`、手動分類存檔前的檢查；src/project-column.ts 的 `.cat-select` 選項；src/month-view.ts 的 host 介面；設定儲存後重算順序與置頂並重畫。驗證：儀表板相關的鎖定測試通過，年視圖與月視圖既有測試照樣通過。
- [x] 2.4 設定頁（Settings tab；Deleting a category）：src/settings-tab.ts 拆成 `Categories` 與 `Category rules` 兩個區塊，文字照 dashboard-settings 規格；styles.css 只新增 `.pd-category-row`。驗證：tests/settings-tab-categories.test.ts 通過，lint 沒有新增警告。
- [x] 2.5 截圖範例資料固定在舊七類（設計：截圖範例資料固定在舊七類）：scripts/screenshots/demo/fixtures.ts 的 `demoPluginData()` 明確寫入舊七類與十條舊規則。驗證：重拍後既有的 11 張截圖逐位元相同。

## 3. 驗收與文件

- [x] 3.1 整體驗證：全部測試通過、lint 0 個錯誤且警告不多於 12 個（新增的一個是 sentence-case 規則把句中的專有名詞 `Chinese` 當成要小寫，和既有的 `Saturday` 警告同類，規格文字照舊）、build 成功；在瀏覽器量電腦與手機寬度的設定頁 `Categories` 區塊，名稱欄、顏色、`Delete` 不溢出，手機上按鈕至少 44 像素高（展示頁沒有 Obsidian 手機版的樣式，刪除鈕和既有規則列一樣是 Obsidian 的圖示按鈕，真機大小由 Obsidian 決定，在回報裡註明）。驗證：量測結果記在回報裡。
- [x] 3.2 文件與截圖：截圖程式新增設定頁 `Categories` 區塊的截圖（`settings-categories.png`，README 兩份引用；`Category rules` 沿用原本沒有截圖的做法）；README.md、README.zh-TW.md、docs/details.md、docs/details.zh-TW.md 的分類說明改成自訂分類；CHANGELOG.md 加 0.7.0（Unreleased）；docs/beginner-guide.zh-TW.md 的分類段落改成自己建立分類。驗證：重讀 diff，隱私檢查沒有真實名稱或本機路徑。
- [ ] 3.3 朱騏實測：打開設定看到原本七類、顏色與規則都沒變；新增一類、改名、改色、刪掉一類，儀表板的圖例與顏色跟著變。驗證：朱騏在對話中確認。
