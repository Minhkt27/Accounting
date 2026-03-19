# Frontend - Hệ thống Kế toán Doanh nghiệp

Đây là phân hệ giao diện người dùng (Frontend) cho dự án phần mềm Kế toán - ERP thu nhỏ.

## 🚀 Công nghệ sử dụng
- **Lõi**: React 18, TypeScript, Vite.
- **UI Framework**: [Ant Design (V5)](https://ant.design/) - Cung cấp bộ component chuyên nghiệp và nhất quán.
- **Biểu đồ**: [Recharts](https://recharts.org/) - Xây dựng các Dashboard phân tích Doanh thu, Trạng thái Hóa đơn trực quan.
- **Routing**: `react-router-dom` (v6) với hệ thống bảo vệ route (`ProtectedRoute`) để bắt buộc xác thực đăng nhập.
- **Xử lý Thời gian**: `dayjs` - Hiển thị và xử lý các mốc thời gian kế toán tài chính.
- **Giao thức gọi API**: `axios` với custom interceptors tự động điều hướng nếu token hết hạn hoặc lỗi 500/404.

## 📂 Tổ chức mã nguồn
- `/src/features`: Gói gọn các phân hệ theo chức năng kinh doanh thực tế (vd: `accounts`, `auth`, `cash_bank`, `dashboard`, `fixed_assets`, `invoicing`, `journals`, `partners`, `reports`). Nhờ đó cấu trúc thư mục vô cùng rõ ràng và tập trung.
- `/src/layouts`: Khung hiển thị chính (Sidebar, Header, Footer) sử dụng Ant Design Layout.
- `/src/services`: Cấu hình base URL (`localhost:8000/api/`) và quản trị HTTP client axios.
- `/src/utils`: Các hàm tiện ích dùng chung (định dạng tiền tệ, xử lý chuỗi tiếng việt, error handler).

## 💡 Khởi chạy Môi trường Phát triển (Dev)
```bash
# 1. Cài đặt các thư viện (chỉ thực hiện lần đầu)
npm install

# 2. Khởi chạy máy chủ phát triển
npm run dev
```

Máy chủ sẽ lắng nghe ở cổng mặc định `localhost:5173` (hoặc `5174` nếu cổng 1 đã bị chiếm dụng).
Đảm bảo bạn đã khởi động `Backend Django` ở cổng `8000` trước khi sử dụng giao diện.
