## ADDED Requirements

### Requirement: useFieldPermission composable provides role-based field access checks
The system SHALL provide a `useFieldPermission` composable that checks whether the current user can view or edit a given field based on its `viewRoles`/`editRoles` setting and the user's backend roles.

#### Scenario: Field has viewRoles configured and user has matching role
- **WHEN** a field's `viewRoles` is `"DB_MANAGER,HR_MANAGER"` and the user has `HR_MANAGER` role
- **THEN** `canView(field)` SHALL return `true`

#### Scenario: Field has viewRoles configured and user has no matching role
- **WHEN** a field's `viewRoles` is `"DB_MANAGER"` and the user has only `GENERAL_USER` role
- **THEN** `canView(field)` SHALL return `false`

#### Scenario: Field has empty viewRoles
- **WHEN** a field's `viewRoles` is `undefined` or empty string
- **THEN** `canView(field)` SHALL return `true` (backward compatible)

#### Scenario: Field has editRoles configured and user has no matching role
- **WHEN** a field's `editRoles` is `"DB_MANAGER"` and the user has only `GENERAL_USER` role
- **THEN** `canEdit(field)` SHALL return `false`

#### Scenario: User has multiple roles matching editRoles
- **WHEN** a field's `editRoles` is `"HR_MANAGER"` and the user has `["GENERAL_USER", "HR_MANAGER"]`
- **THEN** `canEdit(field)` SHALL return `true` (union of roles)

### Requirement: Field store filters visibleFields by viewRoles
The `visibleFields` computed in the field store SHALL filter out fields where the current user does not have a matching viewRole.

#### Scenario: User views personnel form with restricted fields
- **WHEN** a GENERAL_USER loads the personnel form and some fields have `viewRoles` set to `"DB_MANAGER"`
- **THEN** those fields SHALL NOT appear in `visibleFields`

#### Scenario: All downstream computeds reflect viewRoles filtering
- **WHEN** `visibleFields` filters out a field
- **THEN** `fieldsByCategory`, `staticFields`, `dynamicFields`, `requiredFields`, and `buildInitialFormData` SHALL also exclude that field

### Requirement: DynamicFormItem respects editRoles for field editability
The `DynamicFormItem` component SHALL disable fields where the current user does not have a matching editRole.

#### Scenario: User without editRole sees field as read-only
- **WHEN** a field's `editRoles` is `"DB_MANAGER,ORG_MANAGER"` and the user has only `HR_MANAGER` role
- **THEN** the field SHALL be rendered as disabled (read-only)

#### Scenario: Field with empty editRoles remains editable
- **WHEN** a field's `editRoles` is `undefined` or empty
- **THEN** the field SHALL remain editable (controlled only by `isEditable` and form disabled state)

### Requirement: Export field selector filters by viewRoles
The `ExportFieldSelector` component SHALL only show fields the current user can view.

#### Scenario: User opens export dialog with restricted fields
- **WHEN** a GENERAL_USER opens the export field selector and some fields have `viewRoles` set to `"DB_MANAGER"`
- **THEN** those fields SHALL NOT appear in the selectable list
