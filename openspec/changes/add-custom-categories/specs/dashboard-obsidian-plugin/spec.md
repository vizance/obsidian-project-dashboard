## MODIFIED Requirements

### Requirement: Category overrides are stored in plugin data

The plugin SHALL store manual category overrides in its plugin data under `categoryOverrides`, as `{ <project full name>: <category key> }`, next to the `settings` object. Choosing a category in a row's category control SHALL write that entry; choosing `自動（清除覆寫）` SHALL delete the entry; a category `id` that is not in the settings' category list SHALL NOT be written. Saving an override SHALL keep `settings` unchanged. After a successful save the plugin SHALL re-scan, re-render, and show the toast `已更新分類`. When the save fails, the plugin SHALL show the error toast `分類儲存失敗，請再試一次`, restore the control to the project's actual category, and leave the stored overrides unchanged. Classification priority SHALL remain: exact full-name override, then the classification rules from the settings in list order (rules with empty text are skipped), then `other`. At most one toast SHALL be visible at a time.

#### Scenario: Override persists across restarts

- **GIVEN** the project `P-2026 範例專案 A` matches no classification rule and is classified as `other`
- **WHEN** the user turns on `編輯分類`, picks `生活` for that row, and relaunches Obsidian
- **THEN** the plugin data MUST contain `"P-2026 範例專案 A": "life"` under `categoryOverrides`
- **AND** the project MUST render in the `life` color and group

#### Scenario: Failed save reverts the control

- **GIVEN** writing plugin data fails
- **WHEN** the user picks a new category for a row
- **THEN** the toast `分類儲存失敗，請再試一次` MUST appear
- **AND** the row's control MUST show the project's actual category
