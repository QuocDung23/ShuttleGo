# Checklist triển khai biên lai chuyển khoản

**Đã duyệt · Đã triển khai**

## Chuẩn bị chung

- [ ] **PM-01** Duyệt phạm vi, định dạng và dung lượng ảnh. Chốt kho lưu trữ, thời hạn lưu và cách phát hành với app bản cũ.
- [x] **PM-02** FE và BE thống nhất payload, mã lỗi và dữ liệu giả lập theo `plan.md`.

## FE · Ứng dụng

- [x] **FE-01** Thêm ô tải ảnh dưới thông tin ngân hàng và trên đồng hồ giữ chỗ. Tích hợp thư viện ảnh, xem trước và đổi ảnh.
- [x] **FE-02** Hiện trạng thái đang tải, lỗi tại ô ảnh và thao tác thử lại. Khóa cả hai biến thể nút **Tôi đã chuyển khoản** cho tới khi ảnh tải thành công và đơn còn hạn. Phụ thuộc FE-01.
- [x] **FE-03** Nối API tải và gửi ảnh. Hiện trạng thái **Chờ chủ sân xác nhận**, đọc lại đơn khi phản hồi gửi bị mất và xử lý hết hạn. Phụ thuộc FE-02 và BE-03 để tích hợp thật.
- [x] **FE-04** Thêm xem và phóng to biên lai cho chủ sân. Hiện trạng thái tải, lỗi, thử lại và thông báo thiếu ảnh cho đơn cũ. Phụ thuộc BE-04 để tích hợp thật.

## BE · Máy chủ

- [x] **BE-01** Tạo migration và cấu hình kho riêng tư. Hỗ trợ đơn cũ thiếu ảnh.
- [x] **BE-02** Tạo API tải và thay ảnh theo quyền người đặt. Kiểm tra nội dung, kích thước, hạn giữ chỗ và xử lý ảnh tạm, ảnh thay thế. Phụ thuộc BE-01.
- [x] **BE-03** Bắt buộc ảnh hợp lệ thuộc đúng đơn khi báo chuyển khoản. Xử lý gửi lặp, ảnh bị thay và thao tác đồng thời với hết hạn hoặc hủy. Cập nhật nội dung thông báo thành báo chuyển khoản chờ đối chiếu. Phụ thuộc BE-02.
- [x] **BE-04** Tạo API đọc ảnh theo quyền, thêm trường trạng thái ảnh vào chi tiết và cập nhật OpenAPI. Phụ thuộc BE-01.

## Nghiệm thu FE và BE

- [ ] **QA-01** Player tải ảnh hợp lệ, đổi ảnh và gửi thành công. Chủ sân nhận một thông báo, mở đúng ảnh và xác nhận sau khi đối chiếu.
- [ ] **QA-02** Thử thiếu ảnh, ảnh quá dung lượng, sai định dạng, tải lỗi, đổi ảnh lỗi, hết hạn khi đang tải và hết hạn trước khi gửi. Kiểm tra cả giao diện lẫn gọi API trực tiếp.
- [x] **QA-03** Gửi lặp và thử lại sau khi mất phản hồi. Kiểm tra chỉ có một lần chuyển trạng thái và một thông báo.
- [ ] **QA-04** Thử đọc hoặc dùng ảnh của đơn khác bằng tài khoản player khác và chủ sân khác. Kiểm tra đơn cũ thiếu ảnh vẫn xử lý được.
- [ ] **QA-05** Kiểm tra popup trên màn hình nhỏ, nội dung khi chờ xác nhận và trình tự phát hành FE–BE.
