# Project Handover & Knowledge Base

This document serves as a persistent memory for the Serena system to help future AI assistants understand the project context quickly and save tokens.

## Project Overview
- **Backend**: Django REST Framework (DRF) with PostgreSQL.
- **Frontend**: React (Vite) + Ant Design + Recharts.
- **Core Modules**:
  - `accounting`: General Ledger, Journal Entries.
  - `invoicing`: AR (Sale) and AP (Purchase) Invoices.
  - `fixed_assets`: Asset tracking and Depreciation (Individual/Bulk).
  - `cash_bank`: Payments and Receipts.

## Key Implementations (March 2026)
1. **Role-Based Access Control (RBAC)**:
   - Roles: `ADMIN`, `CHIEF_ACCOUNTANT`, `ACCOUNTANT`.
   - `ACCOUNTANT` can create/edit but cannot `post` (Ghi sổ) or `void` (Hủy).
   - `CHIEF_ACCOUNTANT` / `ADMIN` have full permissions.
2. **Journal Detail View**:
   - Centralized actions (Ghi sổ, Sửa, Hủy) within the detail view.
   - Fixed numeric formatting (Locale `vi-VN`) to avoid string concatenation errors.
3. **Dashboard Stats & Charts**:
   - Uses `recharts` for visualization.
   - **Revenue Chart**: Supports Time Filtering (Month, Quarter, Year).
   - **Invoice Status**: Donut chart showing Draft, Posted, Voided ratios.
   - *Note*: `ResponsiveContainer` requires fixed-height parents (350px) to render in AntD Cards.
4. **Financial Reports (`financial_reports` / Feature `reports`)**:
   - Includes Balance Sheet, Income Statement (P&L), and a highly detailed General Ledger (T-Account).
   - Designed using backend ORM aggregations (`Coalesce`, `Sum`, `Q` filters) for performance.
   - Routing: Merged custom views with the legacy `TrialBalanceView` into `backend/reports/urls.py` using `api/reports/` to prevent route conflict.

## Technical Gotchas
- **Invoice Status**: Backend codes are `DRAFT`, `POSTED`, `VOIDED`.
- **Currency**: Always use `Number()` before `toLocaleString('vi-VN')` for backend decimal fields (sent as strings).
- **Frontend Ports**: If port `5173` is busy, check `5174`.
- **Ant Design `Table` Tree Data**: If an `Account` has an empty `children: []` array, AntD still renders the `+` expansion icon. Always run `cleanTreeData` recursively to `delete` empty `children` keys before rendering the table.
- **Django ORM Annotations**: When using `filter=Q(...)` inside a `Sum` annotation applied on a parent model (e.g., `Account`), ensure field lookups traverse the relationship properly (e.g., use `journalitem__journal_entry__status='POSTED'`, NOT just `journal_entry__status`).

## 📅 Kế toán (Accounting) - v1.2: Khóa sổ (Closing)
### Cấu trúc
- **Model**: `AccountingPeriod` (month, year, status: OPEN/CLOSED).
- **Security**: Logic chặn sửa dữ liệu nằm tại `JournalEntry.clean()`. Khi gọi `full_clean()`, nó sẽ kiểm tra trạng thái kỳ tương ứng với `date` của chứng từ.
- **Auto-Closing**: API tích hợp trong `AccountingPeriodViewSet` tính toán số dư Revenue/Expense và kết chuyển về 911, sau đó sang 421.
- **Frontend**: Trang `ClosingPage.tsx` tích hợp Alert thông tin và Table liệt kê trạng thái các kỳ thực tế.

---

*Note: Khi kết xuất báo cáo, luôn đảm bảo không có chứng từ DRAFT để số liệu chính xác tuyệt đối.*
