# MÔ TẢ NGHIỆP VỤ CHI TIẾT HỆ THỐNG KẾ TOÁN (features.md)

Tài liệu này được soạn thảo bởi **Senior Functional Consultant** nhằm định nghĩa chi tiết cách hệ thống vận hành, các luồng dữ liệu (Data Flow) và logic xử lý hạch toán tự động (theo chuẩn Thông tư 200/BTC). 

Tất cả các mô tả dưới đây đều được ánh xạ chặt chẽ với kiến trúc kỹ thuật tại `rule.md` và `plan.md` nhằm định hướng cho Developer implement chính xác nhất.

---

## 1. Phân hệ Kế toán Tổng hợp (General Ledger - GL)
*Đây là trái tim của hệ thống phần mềm, nơi lưu trữ cuối cùng của mọi giao dịch kinh tế phát sinh.*

### 1.1. Quản lý Hệ thống Tài khoản (Chart of Accounts)
- **Cấu trúc:** Tài khoản mẹ - con (ví dụ: `111` -> `1111`, `1112`).
- **Ràng buộc Hạch toán:** Chỉ được phép ghi sổ (định khoản) vào tài khoản cấp nhỏ nhất (Leaf account - tài khoản không có con). Trình xác thực (`Validator`) phải chặn mọi bút toán trực tiếp vào tài khoản mẹ.
- **Tổng hợp Số dư:** Khi báo cáo hoặc truy vấn, số dư của tài khoản mẹ sẽ là tổng (Sum) số dư của tất cả các tài khoản con trực thuộc.

### 1.2. Chứng từ Ghi sổ (Journal Entry)
- **Chu trình sống (Workflow Lifecycle):**
  1. `Draft` (Nháp): Giai đoạn khởi tạo, Kế toán viên có quyền tự do thêm/sửa/xóa dòng tiền.
  2. `Validation` (Kiểm tra): Hệ thống kiểm tra công thức cân đối tuyệt đối $\sum Debit = \sum Credit$. Nếu dòng tiền không khớp dù chỉ 0.0001 (do dùng `Decimal(18, 4)`), giao diện chặn lệnh Submit.
  3. `Posted` (Đã ghi sổ): Quyền hạn của Kế toán trưởng. Dữ liệu chính thức được đẩy vào Sổ cái. Từ lúc này, áp dụng nguyên tắc **Immutability**. Không được sửa.
  4. `Voided` (Hủy): Chỉ khi có sai sót nghiêm trọng. Dữ liệu bị loại khỏi Sổ cái nhưng vẫn giữ lại trên Database (Soft-delete/Audit).
- **Ràng buộc Đối tượng (Partner_ID):** Nếu tài khoản hạch toán là các tài khoản công nợ (`131`, `331`, `141`), hệ thống bắt buộc Kế toán viên phải nhập thông tin vào trường `partner` trong `JournalItem`.
- **Mã chứng từ:** Tuân thủ chuẩn `[Loại]-YYYYMM-[Số thứ tự]` (Ví dụ: `GL-202603-0001`), quản lý qua cơ chế Lock/Sequence cấp DB.

---

## 2. Phân hệ Quản lý Bán hàng & Công nợ phải thu (AR)

### 2.1. Hóa đơn bán hàng (Sales Invoice)
Trực tiếp ghi nhận doanh thu và công nợ phải thu khách hàng.
- **Dữ liệu đầu vào:** Khách hàng (Partner), ngày hóa đơn, danh sách mặt hàng, tiền trước thuế, thuế suất VAT.
- **Ràng buộc tạo mới:** Nếu Khách hàng đang ở trạng thái `Lock` hoặc công nợ đã vượt hạn mức tín dụng (Credit Limit), hệ thống cảnh báo và chặn phát hành hóa đơn.
- **Hạch toán tự động:**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) | Dữ liệu hỗ trợ |
  | :--- | :--- | :--- | :--- |
  | Ghi nhận Doanh thu | `131` | `511` | Bắt buộc đính kèm `Partner_ID` cho TK `131`. |
  | Ghi nhận Thuế GTGT đầu ra | `131` | `3331` | Bắt buộc nhập `tax_rate`, `tax_amount`, `invoice_number` ở dòng thuế. |

### 2.2. Thu tiền khách hàng (Customer Payment)
Xử lý các khoản thu tiền mặt (Phiếu thu) hoặc tiền gửi ngân hàng (Giấy báo có).
- **Hạch toán tự động:**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) | Dữ liệu hỗ trợ |
  | :--- | :--- | :--- | :--- |
  | Thu tiền nợ | `111` / `112` | `131` | Gắn `Partner_ID` hợp lệ. |
- **Tính năng mở rộng (Knock-off / Matching):** Cho phép đối trừ công nợ chi tiết theo từng hóa đơn bán hàng cụ thể để theo dõi số tiền còn nợ/đã trả của từng phiếu (Tuổi nợ).

---

## 3. Phân hệ Quản lý Mua hàng & Công nợ phải trả (AP)

### 3.1. Hóa đơn mua hàng (Purchase Invoice)
Xử lý đầu vào mua vật tư, hàng hóa, dịch vụ và công nợ nhà cung cấp.
- **Ràng buộc:** Kiểm tra định dạng Mã số thuế (Tax Code) của Nhà cung cấp để tránh hạch toán hóa đơn không có thực, giảm rủi ro tuân thủ thuế.
- **Hạch toán tự động:**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) | Dữ liệu hỗ trợ |
  | :--- | :--- | :--- | :--- |
  | Giá trị hàng hóa/chi phí | `152` / `156` / `642` | `331` | `Partner_ID` đối với `331`. |
  | Thuế GTGT được khấu trừ | `1331` | `331` | Cập nhật detail thuế (`tax_amount`, `invoice_number`). |

---

## 4. Phân hệ Quản lý Kho (Inventory)

### 4.1. Nhập - Xuất kho
- **Nhập kho (Goods Receipt):** Thường song hành cùng Hóa đơn mua hàng hoặc Phiếu nhập kho nội bộ.
- **Xuất kho (Goods Issue):** Khi ghi nhận Doanh thu bán hàng, hệ thống tự động sinh bút toán Giá vốn hàng bán liền kề để khớp doanh thu/chi phí.
- **Cơ chế tính giá:** Sử dụng FIFO (vào trước ra trước) hoặc Bình quân gia quyền cuối kỳ (Weighted Average) để tính giá trị xuất kho.
- **Hạch toán tự động Giá vốn:**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) | Dữ liệu hỗ trợ |
  | :--- | :--- | :--- | :--- |
  | Ghi nhận Giá vốn/Giảm tồn kho| `632` | `156` / `155` | |

---

## 5. Phân hệ Quản lý Tài sản cố định (Fixed Assets)

### 5.1. Ghi tăng Tài sản (Asset Acquisition)
- **Chu trình:** Thường phát sinh từ Hóa đơn mua hàng (AP) hoặc các bút toán Xây dựng cơ bản hoàn thành.
- **Ràng buộc:** Phải gắn liền với một mã tài sản (`asset_code`) đã được định nghĩa trong danh mục `FixedAsset`. Tổng nguyên giá tài sản khai báo phải khớp với bút toán ghi tăng trên Sổ cái (TK 211).
- **Hạch toán tự động (Mua mới đưa vào sử dụng ngay):**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) |
  | :--- | :--- | :--- |
  | Ghi nhận nguyên giá TSCD | `211` | `331` / `111` / `112` |
  | Thuế GTGT đầu vào | `1332` | `331` / `111` / `112` |

### 5.2. Khấu hao Tài sản (Depreciation)
- **Chu trình:** Tính và phân bổ chi phí khấu hao định kỳ (thường là hàng tháng) vào cuối kỳ kế toán.
- **Cơ chế tính:** Sử dụng phương pháp Đường thẳng (Straight-Line) phân bổ đều nguyên giá theo thời gian sử dụng hữu ích (tháng).
- **Hạch toán tự động Khấu hao định kỳ:**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) | Dữ liệu hỗ trợ |
  | :--- | :--- | :--- | :--- |
  | Phân bổ chi phí khấu hao | `expense_account` (VD: 642, 627) | `depreciation_account` (VD: 214) | Tính tự động từ base `original_cost` / `useful_life` |

### 5.3. Thanh lý/Nhượng bán (Disposal)
- **Chu trình:** Ghi giảm tài sản khi hết hữu dụng hoặc bán thanh lý.
- **Hạch toán tự động:**
  | Diễn giải | Tk Nợ (Debit) | Tk Có (Credit) |
  | :--- | :--- | :--- |
  | Ghi giảm Tài sản | `214` (Lũy kế), `811` (Giá trị còn lại) | `211` (Nguyên giá) |
  | Thu nhập thanh lý | `111` / `112` / `131` | `711` (Thu nhập khác) |

---

## 6. Quy trình Cuối kỳ (Period-end Closing Process)
*Được thực hiện vào ngày cuối cùng của Tháng/Quý bởi Kế toán trưởng.*

### 6.1. Kết chuyển Tự động (Auto-closing Entries)
Hệ thống tự động rà quét tất cả dư Nợ/Có của các tài khoản từ Loại 5 (Doanh thu) đến Loại 8 (Chi phí khác) để dọn dẹp số dư về 0, chuyển sang tài khoản `911` (Xác định Kết quả kinh doanh).
- **Bút toán kết chuyển Doanh thu:** Nợ TK `511`, `515`, `711` | Có TK `911`.
- **Bút toán kết chuyển Chi phí:** Nợ TK `911` | Có TK `632`, `641`, `642`, `811`, `821`.
*(Nếu cuối cùng TK 911 dư Có -> Lãi hạch toán về 4212; dư Nợ -> Lỗ).*

### 6.2. Khóa sổ kế toán (Fiscal Period Lock)
- Bước rào cản phòng vệ tối cao của hệ thống tài chính: Đổi state của bảng `FiscalPeriod` sang `is_closed = True`.
- **Hành vi hệ thống:** Backend DRF Middleware hoặc API View phải chặn **mọi** requests tạo (POST), sửa (PUT/PATCH), xóa (DELETE) chứng từ nếu trường `date` của chứng từ rơi vào tháng đã đóng. Trả về mã lỗi HTTP `403 Forbidden` cùng message giải thích.

---

## 7. Hệ thống Báo cáo (Reporting)
*Mọi báo cáo đều lấy nguồn trực tiếp từ các `JournalEntry` đã `Posted` (Ghi sổ).*

### 7.1. Danh sách Báo cáo Bắt buộc
- **Sổ cái (General Ledger):** Xem chi tiết sổ quỹ, sổ chi tiết theo từng Mã Tài Khoản (Ví dụ: Sổ cái TK 111).
- **Bảng Cân đối Số phát sinh (Trial Balance):** 
  - Hiển thị theo cột: `Mã TK` | `Tên TK` | `Dư Nợ Đầu Kỳ` | `Dư Có Đầu Kỳ` | `Phát sinh Nợ` | `Phát sinh Có` | `Dư Nợ Cuối Kỳ` | `Dư Có Cuối Kỳ`.
  - Checksum toàn bảng: Tổng Nợ = Tổng Có.
- **Báo cáo Công nợ Nâng cao:** Hiển thị chi tiết Công nợ theo từng `Partner_ID` (Khách hàng/Nhà cung cấp) kèm tuổi nợ và hạn mức.
- **Báo cáo TSCD (Thẻ Tài sản / Sổ Tài sản):** Danh mục tài sản, thời gian sử dụng, nguyên giá, hao mòn lũy kế, và giá trị còn lại theo kỳ.

### 7.2. Yêu cầu Filter (Tiêu chí lọc dữ liệu)
Cung cấp khả năng truy vấn đa chiều (OLAP-like) thông qua API:
- Lọc theo khoảng thời gian (`From Date` - `To Date`).
- Lọc theo Cấp tài khoản (Hiển thị tới Level 1, 2, 3 của hệ thống cây).
- Lọc theo cấu trúc Đối tượng (`PartnerType = Customer` / `Vendor`). 

---
*Lưu ý: Bất kỳ bút toán số âm nào được ghi nhận thông qua UI để điều chỉnh giảm (ví dụ: Giảm trừ doanh thu, Hàng bán bị trả lại) đều phải tương thích chuẩn với đặc tả `Storno entries` quy định tại `rule.md`*.
