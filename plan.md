# LỘ TRÌNH PHÁT TRIỂN HỆ THỐNG KẾ TOÁN (plan.md)

Tài liệu này xác định lộ trình phát triển chi tiết cho hệ thống kế toán doanh nghiệp được chia thành 6 giai đoạn (Phases) mang tính thực thi cao. 

> **Lưu ý Kỹ thuật (Tech Stack):**
> *   **Backend:** Python (Django + Django REST Framework)
> *   **Frontend:** React (Ant Design)
> *   **Database:** PostgreSQL
> *   **Authentication:** JWT
> *   **Ràng buộc Tối thượng:** Mọi bước phát triển trong lộ trình này bắt buộc phải tuân thủ nghiêm ngặt các quy tắc nghiệp vụ và chuẩn mã hóa đã được định nghĩa tại `rule.md`.

---

## 🚀 Phase 1: Foundation (Cơ sở hạ tầng)
*Mục tiêu: Xây dựng nền móng vững chắc cho dự án từ môi trường, bảo mật đến các base models.*

- [ ] Khởi tạo dự án Django (Backend) & React (Frontend) với cấu trúc thư mục chuẩn.
- [ ] Thiết lập môi trường phát triển (Docker config cho PostgreSQL, Redis).
- [ ] Cấu hình Authentication & Authorization sử dụng JWT.
- [ ] Xây dựng Base Models / Mixins để tự động lưu vết kiểm toán (Audit Trail: `created_by`, `updated_by`, `created_at`, `updated_at`).
- [ ] Tích hợp Ant Design và thiết lập Layout UI tổng thể (Sidebar, Header, Routing cơ bản).

## 🗂️ Phase 2: Master Data (Dữ liệu chủ)
*Mục tiêu: Hoàn thiện các tệp dữ liệu danh mục nền tảng bắt buộc trước khi phát sinh giao dịch.*

- [ ] **Kỳ kế toán (Fiscal Periods):** Xây dựng bảng `FiscalPeriod` (Open/Closed periods), APIs & giao diện quản lý.
- [ ] **Hệ thống tài khoản (Chart of Accounts):** Xây dựng bảng `Account` với cấu trúc cây (Parent-Child).
- [ ] Thiết kế UI dạng Tree components (Ant Design) để quản lý danh mục tài khoản.
- [ ] **Danh mục đối tượng (Partner Dimension):** Xây dựng bảng `Partner` để quản lý Khách hàng, Nhà cung cấp, Nhân viên.
- [ ] Phát triển APIs và giao diện quản lý danh mục Partner.

## ⚙️ Phase 3: Core Accounting Engine (Bộ máy hạch toán)
*Mục tiêu: Cốt lõi của hệ thống xử lý bút toán kép, chứng từ ghi sổ và toàn vẹn dữ liệu.*

- [ ] Thiết kế Schema cho Giao dịch: Bảng `JournalEntry` (Header) và `JournalItem` (Dòng chi tiết).
- [ ] **Workflow Chứng từ:** Cài đặt state machine (Draft -> Posted -> Voided) và cấu hình phân quyền (Chỉ Kế toán trưởng mới được Post/Void).
- [ ] **Logic Cân đối (Validation):** Triển khai kiểm tra $\sum Debit = \sum Credit$ ở cả 2 lớp API (Serializer) và Form (Frontend).
- [ ] **Concurrency Handling:** Thiết kế cơ chế sinh mã chứng từ tự động (`[Loại]-YYYYMM-[Số thứ tự]`), sử dụng Lock DB chống trùng số.
- [ ] **Storno & VAT:** Tích hợp logic xử lý Bút toán số âm và quản lý thông tin Thuế GTGT trên các dòng `JournalItem`.
- [ ] Xây dựng màn hình UI nhập liệu chứng từ đa dòng (Multi-line Entry Form) hỗ trợ chọn Partner (bắt buộc với TK công nợ).
- [ ] **Opening Balances:** Hỗ trợ nhập số dư đầu kỳ thông qua bút toán đặc biệt (có cờ `is_opening_balance = True`).

## 🔄 Phase 4: Sub-ledgers & Automation (Nghiệp vụ tự động)
*Mục tiêu: Mở rộng các phân hệ vệ tinh, tự động hóa quy trình nhập liệu định khoản.*

- [ ] Phân hệ Bán hàng (AR - Accounts Receivable): Quản lý công nợ khách hàng, tạo và theo dõi hóa đơn bán ra.
- [ ] Phân hệ Mua hàng (AP - Accounts Payable): Quản lý công nợ phải trả, theo dõi hóa đơn mua vào.
- [ ] Phân hệ Tiền mặt & Ngân hàng (Cash & Bank Management): Quản lý phiếu thu, phiếu chi, giấy báo có/nợ và đối chiếu sổ quỹ.
- [ ] Phân hệ Tài sản cố định (Fixed Assets): Quản lý hồ sơ tài sản, tính toán và hạch toán khấu hao tự động hàng tháng, xử lý mua mới và thanh lý.

## 📊 Phase 5: Reporting (Báo cáo)
*Mục tiêu: Kết xuất dữ liệu, tổng hợp các thông tin quản trị và tài chính.*

- [ ] Sổ chi tiết & Sổ cái (General Ledger) cho phân tích biến động từng Tài khoản / Đối tượng.
- [ ] Bảng cân đối số phát sinh (Trial Balance).
- [ ] Bảng cân đối kế toán (Balance Sheet) & Báo cáo kết quả hoạt động kinh doanh (P&L).
- [ ] Báo cáo Bảng kê Thuế GTGT Đầu vào / Đầu ra chi tiết phục vụ quyết toán thuế.
- [ ] Tính năng xuất file báo cáo ra định dạng Excel và PDF.

## 🛡️ Phase 6: Hardening (Hoàn thiện)
*Mục tiêu: Đóng gói, kiểm thử chéo và gia cố hệ thống trước khi đưa vào vận hành (Production).*

- [ ] Viết Unit Test & Integration Test cho các nghiệp vụ lõi (Kiểm tra Storno, Concurrency mã chứng từ).
- [ ] Kiểm thử luồng khóa sổ (Fiscal Lock): Xác minh hệ thống chặn toàn bộ thao tác Create/Update/Delete nếu kỳ kế toán đã khóa (`is_closed=True`).
- [ ] Hoàn thiện UI cho Audit Trail (Xem lịch sử chỉnh sửa, vết lưu thời gian và người dùng).
- [ ] Tối ưu hóa Database: Đánh Index trên các trường truy vấn tần suất cao (`date`, `account`, `partner`, `period_code`).
- [ ] Viết tài liệu hướng dẫn sử dụng (User Manual) và bàn giao hệ thống.
