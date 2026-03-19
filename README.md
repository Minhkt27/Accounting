# Enterprise Accounting System (Hệ thống Kế toán Doanh nghiệp)

Hệ thống quản trị tài chính kế toán hiện đại, hỗ trợ các quy trình từ kế toán chi tiết đến kế toán tổng hợp, tự động hóa bút toán và cung cấp báo cáo tức thời.

## 🎯 Hệ thống này dùng để làm gì?

Dự án này được thiết kế để giải quyết bài toán quản trị tài chính cho doanh nghiệp vừa và nhỏ, cụ thể:
*   **Số hóa toàn bộ quy trình kế toán:** Thay thế việc ghi chép sổ sách thủ công bằng hệ thống cơ sở dữ liệu nhất quán.
*   **Tự động hóa hạch toán:** Giảm thiểu sai sót con người bằng cách tự động sinh các bút toán Nợ/Có từ các nghiệp vụ kinh tế phát sinh (Hóa đơn, Thu chi, Khấu hao).
*   **Quản lý công nợ & Dòng tiền:** Theo dõi chi tiết nợ phải thu của khách hàng, nợ phải trả nhà cung cấp và biến động tiền mặt/tiền gửi theo thời gian thực.
*   **Kiểm soát tài sản:** Theo dõi vòng đời tài sản cố định từ lúc mua đến khi khấu hao hết.
*   **Cung cấp số liệu báo cáo:** Giúp chủ doanh nghiệp và kế toán trưởng nắm bắt nhanh tình hình tài chính thông qua Bảng cân đối phát sinh và Sổ cái.

---

## 🚀 Tính năng nổi bật gần đây (Vừa nâng cấp)

*   **Tìm kiếm thông minh (Accent-Insensitive Search):** Hỗ trợ tìm kiếm tiếng Việt không dấu trên toàn hệ thống (Ví dụ: gõ "tien mat" sẽ tìm được "Tiền mặt").
*   **Tìm kiếm đa thuộc tính:** Các ô tìm kiếm cho phép tìm theo nhiều tiêu chí cùng lúc (Mã tài khoản - Tên tài khoản, Số chứng từ - Tên đối tượng).
*   **Tự động hóa bút toán:** Các nghiệp vụ Hóa đơn, Thu/Chi, Khấu hao tài sản tự động sinh bút toán kế toán tổng hợp chính xác.

---

## 🏗️ Cấu trúc dự án

Dự án được xây dựng theo kiến trúc Client-Server hiện đại:

### 1. Backend (Django REST Framework)
*   **Ngôn ngữ:** Python 3.x
*   **Cơ sở dữ liệu (Database):**
    *   **Phát triển (Local):** SQLite 3 (Lưu trữ trực tiếp trong file `db.sqlite3` tại thư mục gốc backend).
    *   **Triển khai (Docker):** PostgreSQL 15 (Được cấu hình sẵn trong `docker-compose.yml`).
*   **Module chính:**
    *   `accounts`: Quản lý Hệ thống tài khoản (cấu trúc cây) và Danh mục Đối tượng.
    *   `accounting`: Lõi kế toán tổng hợp (Chứng từ gốc, Định khoản Nợ/Có).
    *   `invoicing`: Phân hệ mua hàng/bán hàng và quản lý công nợ.
    *   `cash_bank`: Phân hệ quản lý tiền mặt và tiền gửi ngân hàng.
    *   `fixed_assets`: Quản lý tài sản cố định và trích khấu hao tự động.
    *   `financial_reports`: Hệ thống tính toán Báo cáo Tài chính tự động (Bảng CĐKT, KQKD, Sổ cái).
    *   `reports`: Cung cấp Bảng Cân đối Phát sinh (Trial Balance).

### 2. Frontend (React + Ant Design)
*   **Framework:** Vite + React + TypeScript
*   **UI Library:** Ant Design (V5)
*   **Giao diện:** Modern dark mode, Glassmorphism, thiết kế ưu tiên trải nghiệm người dùng.

---

## 🛠️ Hướng dẫn cài đặt

### Bước 1: Thiết lập Backend
1. Di chuyển vào thư mục `backend/`.
2. Tạo môi trường ảo: `python -m venv .venv`.
3. Kích hoạt môi trường: `.venv\Scripts\activate` (Windows) hoặc `source .venv/bin/activate` (Mac/Linux).
4. Cài đặt thư viện: `pip install -r requirements.txt`.
5. Chạy migrate để tạo database: `python manage.py migrate`.
6. Chạy server: `python manage.py runserver`.

### Bước 2: Thiết lập Frontend
1. Di chuyển vào thư mục `frontend/`.
2. Cài đặt dependencies: `npm install`.
3. Chạy server phát triển: `npm run dev`.

---

## 📝 Hướng dẫn sử dụng chi tiết

### 1. Quản lý Danh mục (Master Data)

#### 🔹 Hệ thống tài khoản
*   **Dùng để làm gì?**: Xây dựng "xương sống" cho toàn bộ hệ thống kế toán. Đây là nơi định nghĩa các tài khoản kế toán (theo Thông tư 200 hoặc 133) để phân loại nghiệp vụ.
*   **Dùng như thế nào?**: 
    1. Nhấn "Thêm mới Tài khoản".
    2. Nhập mã (VD: 111) và tên tài khoản.
    3. Chọn "Tài khoản mẹ" nếu bạn muốn tạo cấu trúc phân cấp (VD: 1111 là con của 111).
    4. Tìm kiếm nhanh bằng ô tìm kiếm có hỗ trợ gõ không dấu.

#### 🔹 Danh sách đối tượng
*   **Dùng để làm gì?**: Lưu trữ thông tin Khách hàng, Nhà cung cấp hoặc Nhân viên để theo dõi công nợ chi tiết (TK 131, 331).
*   **Dùng như thế nào?**: Nhập mã đối tượng, tên công ty và mã số thuế. Hệ thống hỗ trợ tìm kiếm theo cả **Mã** và **Tên** để bạn dễ dàng quản lý khi danh sách dài lên.

### 2. Nghiệp vụ Hóa đơn (Invoicing)
*   **Dùng để làm gì?**: Ghi nhận hoạt động mua bán hàng hóa, dịch vụ và tự động tính toán thuế GTGT.
*   **Dùng như thế nào?**:
    1. Chọn "Lập Hóa Đơn Mới", chọn loại Bán ra hoặc Mua vào.
    2. Chọn Đối tượng (Khách hàng/NCC).
    3. Thêm các dòng hàng, chọn tài khoản doanh thu/chi phí tương ứng.
    4. **Quan trọng**: Sau khi lưu, hóa đơn ở trạng thái "Nháp". Bạn cần nhấn nút **Duyệt** (màu xanh) để hệ thống chính thức ghi sổ và sinh bút toán.

### 3. Sổ quỹ (Cash & Bank)
*   **Dùng để làm gì?**: Quản lý dòng tiền mặt tại quỹ và tiền gửi ngân hàng. Theo dõi mọi khoản thu/chi thực tế.
*   **Dùng như thế nào?**: Lập Phiếu Thu (khi bán hàng thu tiền ngay) hoặc Phiếu Chi (khi thanh toán lương, trả nợ NCC). Hệ thống sẽ tự động hạch toán Nợ/Có vào các tài khoản tiền tương ứng ngay lập tức.

### 4. Tài sản cố định (Fixed Assets)
*   **Dùng để làm gì?**: Quản lý các tài sản có giá trị lớn, cần phân bổ chi phí dần theo thời gian (khấu hao).
*   **Dùng như thế nào?**:
    1. Khai báo thẻ tài sản với Nguyên giá và Thời gian sử dụng.
    2. Mỗi tháng một lần, nhấn nút **"Khấu Hao"** tại dòng tài sản tương ứng. Hệ thống sẽ tự động sinh bút toán chi phí khấu hao cho tháng đó.

### 5. Kiểm tra dữ liệu & Báo cáo

#### 🔹 Sổ cái (General Ledger)
*   **Dùng để làm gì?**: Trình bày báo cáo dạng chữ T cho một tài khoản cụ thể. Giúp bạn rà soát từng giao dịch (Phiếu thu, chi, hóa đơn) đã làm thay đổi số dư tài khoản đó ra sao.
*   **Dùng như thế nào?**: Mở Sổ cái Kế toán, chọn Tài khoản từ danh sách (có bộ lọc tìm kiếm) và khoảng thời gian.

#### 🔹 Báo cáo Kết quả Kinh doanh (P&L)
*   **Dùng để làm gì?**: Đánh giá hiệu quả hoạt động. Tự động cộng trừ Doanh thu và Chi phí trong kỳ để chốt số Lãi/Lỗ ròng.
*   **Dùng như thế nào?**: Truy cập kết quả kinh doanh, chọn từ ngày đến ngày và nhận biểu báo cáo dạng chuẩn.

#### 🔹 Bảng Cân đối Kế toán (Balance Sheet)
*   **Dùng để làm gì?**: Xem chi tiết khung tài sản và nợ phải trả / vốn chủ sở hữu tính tới một ngày cụ thể (Đảm bảo Tài sản = NGUỒN VỐN).
*   **Dùng như thế nào?**: Chọn ngày muốn chốt sổ, hệ thống sẽ gom nhóm và tính số dư tích lũy.

#### 🔹 Bảng cân đối phát sinh (Trial Balance)
*   **Dùng để làm gì?**: Kiểm tra tính cân đối của hệ thống kế toán. Đảm bảo Tổng Nợ luôn bằng Tổng Có trên tất cả các tài khoản.
*   **Dùng như thế nào?**: Xem định kỳ để phát hiện lệnh hạch toán. Nếu bảng báo "LỆCH", hãy rà soát lại Chứng từ gốc.

#### 🔹 Khóa sổ kế toán (Period-End Closing)
*   **Dùng để làm gì?**: Chốt số liệu cuối kỳ, ngăn chặn sửa đổi dữ liệu quá khứ và tự động kết chuyển lãi lỗ.
*   **Dùng như thế nào?**: Truy cập trang Khóa sổ, chọn kỳ (tháng/năm) và nhấn xác nhận. Hệ thống sẽ tự động sinh các bút toán loại `CL`.

---

## 📑 Quy trình vận hành chuẩn (Dành cho người mới)

Để sử dụng hệ thống hiệu quả, bạn nên tuân theo luồng công việc sau:

1.  **Thiết lập ban đầu**:
    *   Vào **Hệ thống tài khoản** để khai báo các tài khoản cần dùng (Ví dụ: 1111 - Tiền mặt, 131 - Phải thu khách hàng).
    *   Vào **Danh sách đối tượng** để khai báo khách hàng (KH001, KH002...) và nhà cung cấp.
2.  **Nhập liệu nghiệp vụ**:
    *   Nếu có mua/bán hàng: Vào **Quản lý Hóa đơn**. Nhập xong nhớ nhấn nút **Duyệt** để hệ thống hạch toán vào sổ cái.
    *   Nếu có thu/chi tiền: Vào **Thu chi tiền mặt**. Hệ thống sẽ tự động ghi sổ ngay khi bạn lưu phiếu.
    *   Hàng tháng: Vào **Tài sản cố định**, chọn tài sản và nhấn **Khấu hao** để hạch toán chi phí khấu hao.
3.  **Kiểm tra & Kết xuất**:
    *   Vào **Bảng cân đối phát sinh** để xem tổng thể. Nếu thấy "Cảnh báo LỆCH SỔ", hãy kiểm tra lại các bút toán tại trang **Chứng từ gốc**.
    *   Sử dụng **Sổ cái** để giải trình chi tiết cho từng tài khoản nếu cần.

---

## 💡 Mẹo sử dụng
*   Sử dụng phím **Enter** sau khi nhập từ khóa tìm kiếm để thực hiện truy vấn nhanh.
*   Trong các ô chọn (Select), bạn có thể gõ chữ cái đầu (không dấu) để hệ thống lọc nhanh danh sách.
*   Tại trang Báo cáo, luôn nhấn nút **Truy vấn** sau khi thay đổi khoảng thời gian.

---

**Được phát triển bởi Sen Architect © 2026**
