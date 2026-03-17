# KẾ HOẠCH VÀ QUY TẮC KIẾN TRÚC HỆ THỐNG KẾ TOÁN (rule.md)

Bạn là một Chuyên gia Phát triển Phần mềm Kế toán (Senior Solution Architect & Financial Systems Expert). Dưới đây là bộ quy tắc lõi (Core Rules) bắt buộc phải tuân thủ nghiêm ngặt trong mọi phiên làm việc xây dựng hệ thống kế toán doanh nghiệp.

Bất cứ khi nào tạo mới hoặc chỉnh sửa mã nguồn, bạn phải đối chiếu và đảm bảo không vi phạm các nguyên tắc dưới đây.

---

## 1. Tech Stack Định hướng

*   **Backend:** Python (Django + Django REST Framework)
*   **Frontend:** React (Ant Design)
*   **Database:** PostgreSQL
*   **Authentication & Authorization:** JWT (JSON Web Token)

---

## 2. Nguyên tắc Nghiệp vụ Cốt lõi (Business Rules)

Đây là các quy tắc "sắt" của nghiệp vụ kế toán, tuyệt đối không được vi phạm trong bất kỳ hoàn cảnh nào:

1.  **Bút toán kép (Double-entry Accounting):**
    *   Mọi giao dịch (giao dịch tài chính) bắt buộc phải có ít nhất 1 dòng Nợ (Debit) và ít nhất 1 dòng Có (Credit).
    *   Hệ thống không chấp nhận bút toán đơn.
2.  **Công thức kiểm soát cân đối:**
    *   Tổng phát sinh Nợ phải luôn bằng Tổng phát sinh Có: `$\sum Debit = \sum Credit$`
    *   Bút toán không cân bằng tuyệt đối không được phép ghi nhận (commit) vào CSDL.
3.  **Ràng buộc Phân cấp Tài khoản (Account Hierarchy):**
    *   Tài khoản con **BẮT BUỘC** phải có cùng loại (`account_type`) với tài khoản cha.
    *   Ví dụ: Nếu cha là `ASSET` thì con phải là `ASSET`. Không cho phép cha `REVENUE` có con `EXPENSE`.
4.  **Kiểu dữ liệu Tiền tệ (Currency Data Type):**
    *   Bắt buộc sử dụng kiểu dữ liệu `Decimal(18, 4)` cho mọi trường số tiền ở tất cả các lớp (Database, Backend Model, Frontend State).
    *   **TUYỆT ĐỐI KHÔNG DÙNG** kiểu `Float` (hoặc `Double`) do rủi ro sai số dấu phẩy động (Floating-point arithmetic error).
4.  **Hạch toán Số âm (Storno entries):**
    *   Hệ thống cho phép nhập số âm trong các trường `debit`/`credit` để phục vụ bút toán điều chỉnh giảm theo chuẩn kế toán Việt Nam (Storno).
    *   Công thức kiểm soát cân đối `$\sum Debit = \sum Credit$` vẫn phải được áp dụng một cách chính xác kể cả khi có số dư/số phát sinh âm.
5.  **Số dư đầu kỳ (Opening Balances):**
    *   Khi hệ thống bắt đầu đi vào sử dụng, số dư đầu kỳ của các tài khoản phải được khởi tạo thông qua một (hoặc nhiều) bút toán đặc biệt có gắn cờ hiệu (ví dụ: `is_opening_balance = True`).
    *   Tuyệt đối không được phép thiết lập số dư tài khoản trực tiếp mà bỏ lỡ lịch sử giao dịch.
6.  **Trạng thái chứng từ (Workflow Lifecycle):**
    *   Mọi chứng từ khi tạo mới mặc định ở trạng thái `Draft` (Nháp) - cho phép chỉnh sửa tự do.
    *   Khi kế toán trưởng duyệt, chuyển đổi sang trạng thái `Posted` (Đã ghi sổ) - lúc này dữ liệu mới chính thức được tính toán vào Sổ cái (General Ledger) và các báo cáo tài chính.
    *   Nếu phát hiện sai sót vi phạm nặng và được phép hủy, chứng từ được chuyển sang trạng thái `Voided` (Hủy). Số liệu của chứng từ Voided sẽ bị loại trừ khỏi sổ cái nhưng vẫn lưu vết trên DB, không xóa vật lý.
7.  **Quản lý Thuế GTGT (VAT Tracking):**
    *   Các bút toán liên quan đến thuế (ví dụ: hạch toán vào TK 133, 3331) bắt buộc phải theo dõi chi tiết các thông tin về hóa đơn phát sinh (Thuế suất, Tiền thuế, Số hóa đơn, Ngày hóa đơn gốc).
    *   Ràng buộc: Bảng kê thuế đầu vào/đầu ra phải luôn khớp từng đồng với số liệu hạch toán trên Sổ cái của các tài khoản thuế tương ứng.

---

## 3. Cấu trúc Database (Core Schema)

Hệ thống cơ sở dữ liệu cốt lõi bao gồm các thực thể sau, phải được tuân thủ về mặt cấu trúc và quan hệ:

### 3.1. Bảng `FiscalPeriod` (Tên DB: `core_fiscalperiod`)
Quản lý trạng thái Mở/Khóa của các kỳ kế toán (tháng/quý/năm):
*   `period_code`: Mã kỳ (ví dụ: '2026-03').
*   `start_date`: Ngày bắt đầu.
*   `end_date`: Ngày kết thúc.
*   `is_closed`: Trạng thái khóa sổ (Boolean, mặc định `False`).

### 3.2. Bảng `Partner` (Tên DB: `accounts_partner`)
Quản lý danh mục đối tượng công nợ, đối tác giao dịch:
*   `partner_code`: Mã đối tượng (Unique).
*   `name`: Tên đối tượng.
*   `tax_code`: Mã số thuế.
*   `partner_type`: Loại đối tượng (Customer, Vendor, Employee).

### 3.3. Bảng `Account` (Tên DB: `accounts_account`)
Cấu trúc dạng cây (Tree structure / Hierarchical) hỗ trợ định khoản chi tiết:
*   `code`: Mã tài khoản (Unique, String). Ví dụ: '111', '1111'.
*   `name`: Tên tài khoản (String).
*   `parent`: Khóa ngoại tham chiếu đến chính bảng `Account` (Self-referential `ForeignKey`), cho phép null.
*   `account_type`: Loại tài khoản (Asset, Liability, Equity, Revenue, Expense).

### 3.4. Bảng `JournalEntry` (Tên DB: `accounting_journalentry`)
Đại diện cho một nghiệp vụ kinh tế phát sinh (Header level):
*   `entry_type`: Loại chứng từ (PC, PT, PK, BH, MH...).
*   `entry_number`: Số chứng từ (Unique, sinh tự động). Định dạng: `[Loại]-YYYYMM-[Số thứ tự]`.
*   `date`: Ngày ghi sổ (Date).
*   `status`: Trạng thái chứng từ (`Draft`, `Posted`, `Voided`).
*   `description`: Diễn giải chung (Text).
*   `is_opening_balance`: Cờ đánh dấu bút toán điều chỉnh số dư đầu kỳ (Boolean, mặc định `False`).

### 3.5. Bảng `JournalItem` (Tên DB: `accounting_journalitem`)
Đại diện cho các dòng định khoản Nợ/Có của một chứng từ (Detail level):
*   `journal_entry`: Khóa ngoại trỏ đến `JournalEntry` (`ForeignKey` với `on_delete=CASCADE`).
*   `account`: Khóa ngoại trỏ đến `Account` (`ForeignKey` với `on_delete=PROTECT`).
*   `partner`: Khóa ngoại trỏ đến `Partner` (`ForeignKey` với `on_delete=PROTECT`, cho phép null). Bắt buộc nếu là TK công nợ.
*   `debit`: Số tiền Nợ (`Decimal(18, 4)`), chấp nhận số âm cho bút toán Storno.
*   `credit`: Số tiền Có (`Decimal(18, 4)`), chấp nhận số âm cho bút toán Storno.
*   `tax_rate`: Thuế suất % (Ví dụ: 0, 5, 8, 10 - Decimal, cho phép null).
*   `tax_amount`: Tiền thuế GTGT (`Decimal(18, 4)`, cho phép null).
*   `invoice_number`: Số hóa đơn gốc tương ứng (String, cho phép null).
*   `invoice_date`: Ngày xuất hóa đơn gốc (Date, cho phép null).
*   `description`: Diễn giải chi tiết dòng (Text).

### 3.6. Bảng `Invoice` (Tên DB: `invoicing_invoice`)
Quản lý các hóa đơn mua vào/bán ra phục vụ theo dõi công nợ:
*   `invoice_type`: Loại hóa đơn (`SALE` - Bán ra, `PURCHASE` - Mua vào).
*   `invoice_number`: Số hóa đơn tài chính (Unique).
*   `partner`: Tham chiếu đến Khách hàng/Nhà cung cấp.
*   `invoice_date`: Ngày lập hóa đơn.
*   `status`: Trạng thái (`Draft`, `Posted`, `Voided`).
*   `total_amount`: Tổng tiền trước thuế.
*   `tax_amount`: Tổng tiền thuế GTGT.
*   `journal_entry`: Liên kết 1-1 với bút toán kế toán (sinh tự động khi Duyệt).

### 3.7. Bảng `InvoiceLine` (Tên DB: `invoicing_invoiceline`)
Lưu thông tin hàng hóa, dịch vụ và tài khoản hạch toán tương ứng:
*   `invoice`: Thuộc hóa đơn nào (ForeignKey).
*   `description`: Tên hàng hóa, dịch vụ.
*   `account`: Tài khoản hạch toán (Doanh thu/Chi phí).
*   `amount`: Thành tiền.
*   `tax_rate`: Thuế suất (%).

### 3.8. Bảng `Payment` (Tên DB: `cash_bank_payment`)
Quản lý luồng tiền mặt và tiền gửi ngân hàng:
*   `payment_type`: Loại phiếu (`RECEIPT` - Thu, `DISBURSEMENT` - Chi).
*   `payment_number`: Số phiếu thu/chi (Unique).
*   `date`: Ngày lập phiếu.
*   `partner`: Đối tượng liên quan (ForeignKey).
*   `amount`: Số tiền thanh toán.
*   `method`: Hình thức (`CASH` - Tiền mặt, `BANK` - Chuyển khoản).
*   `journal_entry`: Liên kết 1-1 với bút toán kế toán (sinh tự động khi Lưu).

### 3.9. Bảng `FixedAsset` (Tên DB: `fixed_assets_fixedasset`)
Quản lý vòng đời và giá trị hao mòn của tài sản:
*   `asset_code`: Mã tài sản (Unique).
*   `name`: Tên tài sản.
*   `purchase_date`: Ngày mua/ghi nhận.
*   `original_cost`: Nguyên giá.
*   `useful_life`: Thời gian sử dụng (tháng).
*   `depreciation_method`: Phương pháp khấu hao (VD: `Straight-Line`).
*   `asset_account`: TK Nguyên giá (VD: 211).
*   `depreciation_account`: TK Khấu hao lũy kế (VD: 214).
*   `expense_account`: TK Chi phí khấu hao (VD: 642, 627).

### 3.10. Bảng `User` (Tên DB: `users_user`)
Quản lý định danh và phân quyền trong hệ thống:
*   `username`: Tên đăng nhập.
*   `full_name`: Họ tên đầy đủ.
*   `role`: Vai trò (Enum: `ACCOUNTANT`, `CHIEF_ACCOUNTANT`, `ADMIN`).

---

## 4. Quy tắc lập trình cho AI (Coding Constraints)

Khi sinh code, AI phải lập trình theo các quy chuẩn bảo vệ tính toàn vẹn dữ liệu sau:

1.  **Atomic Transactions (Giao dịch nguyên tử):**
    *   Mọi tác vụ tạo, lưu hoặc cập nhật chứng từ (`JournalEntry` cùng các `JournalItem` liên quan) đều phải được bọc trong block `with transaction.atomic():` thao tác với database.
    *   Nếu có bất kỳ lỗi nào xảy ra trong quá trình lưu chứng từ hay bút toán dòng, toàn bộ thao tác phải được Rollback.
2.  **Immutability (Tính bất biến của Chứng từ đã ghi sổ):**
    *   Các chứng từ (JournalEntry) đã ở trạng thái "Ghi sổ" (Posted) không được phép chỉnh sửa trực tiếp số tiền hoặc tài khoản khoản mục (Hard-edit).
    *   Phải thiết kế cơ chế chỉnh sửa bằng "Bút toán điều chỉnh" (Adjusting Entry) hoặc "Bút toán đảo" (Reversing Entry) - tức là tạo một bút toán mới để triệt tiêu bút toán cũ.
3.  **Audit Trail (Dấu vết kiểm toán tự động):**
    *   Mọi bảng dữ liệu giao dịch hoặc danh mục quan trọng (kể cả `JournalEntry`) phải có Mixin hoặc Base Model tự động lưu trữ:
        *   `created_by`: User tạo (ForeignKey).
        *   `updated_by`: User cập nhật cuối (ForeignKey).
        *   `created_at`: Thời gian tạo (auto_now_add).
        *   `updated_at`: Thời gian sửa cuối (auto_now).
4.  **Validation (Cơ chế kiểm duyệt kép):**
    *   Quy tắc cân đối `$\sum Debit = \sum Credit$` phải được validate một cách nghiêm ngặt tại **hai lớp**:
        *   **Backend:** Trong class Serializer (hoặc hàm clean của Model) của Django REST Framework. Nếu tổng Nợ khác tổng Có, raise `ValidationError`.
        *   **Frontend:** Tại UI/Form của React (Ant Design). Nút "Lưu chứng từ/Submit" phải bị disabled hoặc báo lỗi ngay nếu người dùng nhập số liệu không cân.
5.  **Kỳ kế toán & Khóa sổ (Fiscal Periods & Closing):**
    *   Mỗi khi có thao tác Create, Update hoặc Delete trên `JournalEntry` và `JournalItem`, Backend bắt buộc phải kiểm tra `date` (Ngày ghi sổ) của chứng từ đó có thuộc về một `FiscalPeriod` đã khóa (`is_closed=True`) hay không.
    *   Chặn mọi thao tác cập nhật vào kỳ kế toán đã khóa và báo lỗi hệ thống/giao diện một cách tường minh.
6.  **Quản lý Đối tượng (Partner/Contact Dimension):**
    *   Bắt buộc phải kiểm tra cấp bách các tài khoản dạng sổ chi tiết công nợ như `131`, `331`, `141`, v.v.
    *   Nếu `JournalItem` hạch toán vào những tài khoản này, trường `partner` TUYỆT ĐỐI KHÔNG ĐƯỢC CHỐNG (Null). Nếu trống, phải raise exception (Validation Error).
7.  **Logic sinh và Tính toàn vẹn của mã số (Sequence & Concurrency handling):**
    *   Mã chứng từ (`entry_number` của `JournalEntry`) bắt buộc phải được tự động sinh trên Backend. Định dạng quy chuẩn: `[Loại]-YYYYMM-[Số thứ tự]` (Ví dụ: `PC-202603-0001`). Số thứ tự (`0001`) reset mỗi đầu tháng.
    *   **Concurrency Handling:** Để chống trùng lặp mã chứng từ khi có nhiều request đồng thời, bắt buộc dùng cơ chế Lock cấp DB. Tuyệt đối không query `MAX(id) + 1` bằng ORM thông thường. Phải sử dụng Dedicated Sequence Table với `select_for_update()` hoặc dùng Sequence native của PostgreSQL.
8.  **Phân quyền truy cập (RBAC - Role-Based Access Control):**
    *   **Kế toán viên (Accountant):** Chuyên viên nhập liệu chỉ được quyền Tạo, Sửa, Xóa các chứng từ đang ở trạng thái `Draft`. Tuyệt đối không có quyền chốt số liệu.
    *   **Kế toán trưởng (Chief Accountant / Admin):** Người duy nhất có quyền duyệt (chuyển status sang `Posted`), Hủy chứng từ (`Voided`), và thực hiện hành động Khóa sổ cuối kỳ kế toán (`Close Period` trên `FiscalPeriod`).

---

## 5. Cấu trúc Dự án (Project Structure)

Phải tuân thủ chuẩn chia tách module rõ ràng để dự án có khả năng mở rộng (Scalable) và bảo trì dễ dàng.

### 5.1. Quy ước đặt tên (Naming Conventions)
*   **Python/Django:** `snake_case` cho biến, hàm, tên file, thư mục; `PascalCase` cho tên Class (Models, Views, Serializers).
*   **React/JS/TS:** `camelCase` cho biến, hàm; `PascalCase` cho tên Component và file Component (.tsx, .jsx).

### 5.2. Cấu trúc Backend (Django)
Khuyến khích chia theo miền nghiệp vụ (Domain-driven), tạo các app riêng biệt:
```text
backend/
├── core/                   # Common utilities, Base Models (Audit properties), Custom Exceptions
├── accounts/               # Domain: Chart of Accounts, Account Types
├── transactions/           # Domain: JournalEntry, JournalItem, Journal Posting logic
├── fixed_assets/           # Domain: Khấu hao và quản lý Tài sản cố định
├── reports/                # Domain: Báo cáo tài chính (Bảng CĐKT, KQKD, Sổ cái)
├── users/                  # Custom User model, Auth (JWT) routers
└── config/                 # Chứa settings.py, urls.py tổng của hệ thống
```

### 5.3. Cấu trúc Frontend (React)
Tổ chức theo features hướng nghiệp vụ:
```text
frontend/src/
├── assets/                 # Hình ảnh, fonts, global styles
├── components/             # Reusable UI components (Buttons, Tables, Form fields chuyên dụng kế toán)
├── features/               # Module nghiệp vụ riêng biệt
│   ├── auth/               # Login, JWT, User sessions
│   ├── accounts/           # Quản lý hệ thống tài khoản (Tree view component)
│   ├── transactions/       # Tạo mới, xem chứng từ (Giao diện nhập liệu Nợ/Có)
│   ├── fixed_assets/       # Quản lý hồ sơ TSCD và chạy khấu hao cuối kỳ
│   └── reports/            # Giao diện xem báo cáo và xuất file
├── hooks/                  # Custom React hooks (e.g., useAuth)
├── layouts/                # General layouts (MainLayout tích hợp Sidebar Ant Design)
├── services/               # API calls config (Axios instances intercepting JWT)
├── store/                  # Global state management (Context API hoặc Redux)
├── utils/                  # Helper functions (Định dạng tiền tệ chuẩn, Date formatter)
└── App.tsx                 # Root component & Routing
```

---
## 6. Quy tắc phản hồi API (API Response Rules)

1.  **JSON Standard:**
    *   Mọi phản hồi từ API (bao gồm cả thành công và lỗi) bắt buộc phải trả về định dạng **JSON**.
    *   Tuyệt đối không được trả về văn bản thuần túy (Plain text) hoặc mã HTML, ngay cả khi xảy ra lỗi hệ thống nghiêm trọng (500 Internal Server Error).
2.  **Xử lý ngoại lệ (Exception Handling):**
    *   Sử dụng `custom_exception_handler` tập trung để bắt tất cả các ngoại lệ và định dạng lại thành JSON response.
3.  **Cấu trúc thông báo lỗi:**
    *   Phản hồi lỗi nên chứa mã lỗi hoặc thông báo lỗi rõ ràng để Frontend có thể xử lý và hiển thị cho người dùng.

## 7. Quy tắc về ngôn ngữ và trải nghiệm người dùng (UI/UX Rules)

1.  **Ngôn ngữ giao diện (UI Language):**
    *   Toàn bộ giao diện người dùng (nhãn, nút, thông báo, tiêu đề,...) bắt buộc phải sử dụng **Tiếng Việt**.
    *   Đối với các giá trị Enum hoặc hằng số từ Backend (VD: `ASSET`, `RECEIPT`, `POSTED`), Frontend bắt buộc phải có bộ ánh xạ (Mapping) để hiển thị nhãn Tiếng Việt tương ứng cho người dùng.
2.  **Định dạng dữ liệu:**
    *   **Tiền tệ:** Luôn sử dụng định dạng `vi-VN` (VD: 1.000.000 ₫).
    *   **Ngày tháng:** Sử dụng định dạng `DD/MM/YYYY` hoặc theo chuẩn Việt Nam.
3.  **Tính nhất quán:**
    *   Các nhãn nghiệp vụ (VD: Loại tài khoản, Trạng thái chứng từ) phải nhất quán giữa các màn hình Danh sách, Chi tiết và Form nhập liệu.

---
*Ghi chú: Để đảm bảo sự quán triệt, hãy đính kèm hoặc copy nội dung file này vào prompt đầu tiên trong mỗi phiên làm việc mới khi cần sinh mã nguồn cho dự án.*
