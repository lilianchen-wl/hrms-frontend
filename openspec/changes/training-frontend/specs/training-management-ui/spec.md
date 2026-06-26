## ADDED Requirements

### Requirement: Training record list page
The system SHALL provide a training management page at `/training` route, accessible to ADMIN and MANAGER roles. The page SHALL display a paginated data table of training records with columns: 人員姓名、訓練年度、訓練名稱、訓練類型、時數、訓練日期、訓練機構、完成狀態、審核狀態、操作.

#### Scenario: View training list
- **WHEN** user navigates to `/training`
- **THEN** system loads and displays the training records in a paginated table

#### Scenario: Filter by year and type
- **WHEN** user selects year=2026 and type=資安 in the filter bar and clicks search
- **THEN** table refreshes showing only matching records

#### Scenario: Keyword search
- **WHEN** user enters keyword and clicks search
- **THEN** table refreshes showing records matching the keyword in training name, provider, location, or personnel name

### Requirement: Training record CRUD modal
The system SHALL provide add/edit/view modal with form fields: 人員（下拉）、訓練年度、訓練名稱、訓練類型（下拉）、訓練時數、訓練日期、訓練地點、訓練機構、是否完成（開關）.

DB_MANAGER users SHALL save directly. Other roles SHALL submit changes through the TRAINING_CHANGE approval workflow.

#### Scenario: Add new training record
- **WHEN** user clicks add button and fills required fields (personnel, year, name)
- **THEN** system creates the record and refreshes the list

#### Scenario: Edit as DB_MANAGER
- **WHEN** DB_MANAGER edits a training record and saves
- **THEN** system directly updates the record

#### Scenario: Edit as non-DB_MANAGER
- **WHEN** non-DB_MANAGER edits a training record and saves
- **THEN** system submits changes through TRAINING_CHANGE approval flow

#### Scenario: View training record
- **WHEN** user clicks view button
- **THEN** system shows the record details in read-only mode with file list

### Requirement: Training file management
The system SHALL support PDF file upload, preview, and deletion within the edit/view modal. Files are managed via `/api/training-records/{id}/files` endpoints.

#### Scenario: Upload PDF file
- **WHEN** user selects a PDF file (<=10MB) in edit mode
- **THEN** file is uploaded and appears in the file list

#### Scenario: Preview file
- **WHEN** user clicks preview on a file
- **THEN** system opens the PDF in a new browser tab via proxy download

#### Scenario: Delete file
- **WHEN** manager clicks delete on a file and confirms
- **THEN** file is removed from the list

### Requirement: Excel export
The system SHALL provide an export button that downloads training records matching current filter criteria as an .xlsx file.

#### Scenario: Export filtered results
- **WHEN** user sets filters and clicks export Excel
- **THEN** browser downloads an .xlsx file with matching records

### Requirement: Excel import
The system SHALL provide an import button (visible to managers) that opens a modal for uploading an .xlsx file. After import, the system SHALL display success/failure counts and error details.

#### Scenario: Successful import
- **WHEN** user uploads a valid .xlsx and clicks import
- **THEN** system shows success message with count

#### Scenario: Partial import failure
- **WHEN** some rows have errors
- **THEN** system shows warning with error detail list

### Requirement: Sidebar and router integration
The system SHALL add a "職能訓練" menu item with SchoolOutline icon in the sidebar, visible to ADMIN and MANAGER roles. The route SHALL be `/training` pointing to `TrainingManagement.vue`.

#### Scenario: Navigate via sidebar
- **WHEN** admin or manager clicks "職能訓練" in sidebar
- **THEN** system navigates to `/training` and shows the training management page
