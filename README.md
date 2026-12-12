# Ứng dụng Ôn tập THPT — CT 2018 (Bộ sách Kết nối tri thức với cuộc sống)

Ứng dụng web ôn tập đầy đủ **12 môn học THPT** cho cả **3 khối 10, 11, 12** theo Chương trình GDPT 2018, bộ sách **Kết nối tri thức với cuộc sống (KNTT)**.

## Tính năng chính
- **Đủ 36 thư mục môn học** (`content/lop-10`, `content/lop-11`, `content/lop-12` × 12 môn KNTT) tách biệt hoàn toàn với mã nguồn.
- **Tự động nhận diện nội dung mới**: Thêm file `.md`, `.quiz.json`, `.flashcards.json`, `.exam.json` vào thư mục môn/chương mà không cần sửa code.
- **Lý thuyết hỗ trợ công thức LaTeX (KaTeX)** cho Toán, Vật lí, Hóa học, Sinh học, Tin học.
- **Trắc nghiệm & Thi thử chuẩn Bộ GD&ĐT từ 2025**: Đủ 3 dạng câu hỏi (Nhiều lựa chọn, Đúng/Sai tính điểm bậc thang 0,1 / 0,25 / 0,5 / 1,0đ, Trả lời ngắn).
- **Flashcards lật thẻ 3D**, **Tìm kiếm toàn văn**, **Đánh dấu ôn lại (Bookmark)**, **Lưu tiến độ cục bộ (`localStorage`) + Sao lưu/Khôi phục JSON**, **Dark/Light Mode**.

## Khởi chạy ứng dụng

Mở terminal tại thư mục dự án:

```powershell
# 1. Cài đặt các thư viện (chỉ cần chạy lần đầu)
npm.cmd install

# 2. Chạy server phát triển (tự động quét nội dung khi bạn thêm/sửa file trong content/)
npm.cmd run dev
```

Sau đó mở địa chỉ hiển thị trên terminal (mặc định `http://localhost:5173`).

## Quản lý & Bổ sung Nội dung
Xem hướng dẫn chi tiết trong `content/README.md` hoặc dùng lệnh nhanh:

```powershell
# Tạo nhanh 3 file khung (.md, .quiz.json, .flashcards.json) cho bài mới
npm.cmd run new-lesson -- --grade 11 --subject vat-li --chapter chuong-01 --slug bai-02 --title "Bài 2: Mô tả dao động điều hòa"

# Đồng bộ lại chỉ mục nội dung thủ công
npm.cmd run sync-content

# Chạy kiểm thử tự động
npm.cmd test
```
