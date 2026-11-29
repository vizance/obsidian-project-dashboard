## MODIFIED Requirements

### Requirement: Manual category override persisted

The dashboard SHALL let the user manually assign a project's category from the UI, and SHALL persist that assignment keyed by the project's full name (the `stripStatus`-cleaned project name) mapped to the `id` of a category in the settings' category list (see dashboard-custom-categories). When no override is stored for a project, the system SHALL treat it as unset and continue scanning normally.

#### Scenario: Override survives re-scan and restart

- **GIVEN** a project `P-2026 範例專案 A` that no classification rule matches, so it is placed in `other`
- **WHEN** the user assigns it to the `life` category in the UI
- **THEN** the stored overrides MUST contain an entry mapping that project's full name to `"life"`
- **AND** after the next re-scan (or restart) the project MUST still be categorized as `life`

#### Scenario: Missing override store is not an error

- **GIVEN** no overrides are stored
- **WHEN** the scanner runs
- **THEN** classification MUST proceed using the classification rules from the settings with no error

---

### Requirement: Saving an override validates the category and writes atomically

Saving an override SHALL accept a project's full name and a category key, or `null`/empty to clear it. When the category is the `id` of a category in the settings' category list, the save SHALL write/update that project's entry; when the category is `null` or empty, the save SHALL remove that project's entry (reverting to automatic classification). When the category is non-null and not the `id` of a category in that list, the save SHALL be rejected and MUST NOT modify the stored overrides. A write SHALL be atomic, so a concurrent or interrupted save cannot corrupt the override store.

#### Scenario: Valid assignment is written

- **WHEN** the user assigns project `P-2026 範例：家庭生活專案 @小明 @小美` to category `life`
- **THEN** the save MUST succeed
- **AND** the stored overrides MUST contain that project mapped to `"life"`

#### Scenario: Clearing an override removes the entry

- **GIVEN** an existing override for a project
- **WHEN** the user clears it
- **THEN** the project's entry MUST be removed from the stored overrides
- **AND** the project MUST revert to its automatically classified category on the next scan

#### Scenario: Unknown category is rejected

- **WHEN** a save is attempted with category `"not-a-real-category"`
- **THEN** the save MUST be rejected
- **AND** the stored overrides MUST NOT be modified
