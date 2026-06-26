## ADDED Requirements

### Requirement: Personnel select disabled until organization selected
The personnel select (NSelect) in create/edit user Modal SHALL be disabled when no organization is selected.

#### Scenario: No organization selected
- **WHEN** user opens create or edit Modal and organization field is empty
- **THEN** personnel NSelect SHALL be disabled
- **AND** placeholder SHALL display「請先選擇機關」

#### Scenario: Organization selected
- **WHEN** user selects an organization
- **THEN** personnel NSelect SHALL be enabled
- **AND** placeholder SHALL change to「選擇綁定人員（選填）」

### Requirement: Auto-load bindable personnel on organization change
When the organization selection changes, the system SHALL automatically load bindable personnel for the selected organization.

#### Scenario: Organization changed in create Modal
- **WHEN** user selects or changes organization in create Modal
- **THEN** system SHALL call `GET /api/personnel/bindable?organization_id={selectedOrgId}`
- **AND** populate personnel NSelect options with the response
- **AND** clear any previously selected personnel

#### Scenario: Organization changed in edit Modal
- **WHEN** user selects or changes organization in edit Modal
- **THEN** system SHALL call `GET /api/personnel/bindable?organization_id={selectedOrgId}&exclude_user_id={currentUserId}`
- **AND** populate personnel NSelect options with the response
- **AND** clear any previously selected personnel (unless it's the user's current binding under the same org)

### Requirement: Bound personnel shown as disabled with tag
Personnel already bound to other accounts SHALL be visible in the dropdown but not selectable.

#### Scenario: Bound personnel in dropdown
- **WHEN** bindable API returns a person with `bound = true`
- **THEN** that option SHALL be rendered with disabled state
- **AND** text color SHALL be gray (text-gray-400)
- **AND** a NTag (type: warning, size: small, bordered: false) displaying「已綁定」SHALL appear on the right side of the option

#### Scenario: Unbound personnel in dropdown
- **WHEN** bindable API returns a person with `bound = false`
- **THEN** that option SHALL be rendered normally and be selectable

### Requirement: Support clearing personnel binding
The personnel NSelect SHALL support clearable to allow unbinding.

#### Scenario: User clears personnel selection
- **WHEN** user clicks the clear button on personnel NSelect
- **THEN** the selected personnel SHALL be set to null
- **AND** this SHALL result in `personnelId: null` when submitting the form

### Requirement: Wording change from 關聯人員 to 綁定人員
All occurrences of「關聯人員」in user management UI SHALL be changed to「綁定人員」.

#### Scenario: Create Modal label
- **WHEN** user opens create user Modal
- **THEN** the personnel field label SHALL display「綁定人員」

#### Scenario: Edit Modal label
- **WHEN** user opens edit user Modal
- **THEN** the personnel field label SHALL display「綁定人員」
