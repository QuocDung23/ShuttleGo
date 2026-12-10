# Kế hoạch triển khai biên lai chuyển khoản

**Đã duyệt · Đã triển khai**

## Hợp đồng FE và BE

Chốt hợp đồng này trước để FE dùng dữ liệu giả lập trong lúc BE triển khai. Tên endpoint và trường dưới đây là đề xuất.

| Thao tác | Hợp đồng đề xuất |
| --- | --- |
| Tải hoặc thay ảnh | `POST /bookings/:id/payment-proof` với multipart gồm một trường `image`. Trả về `proofId` sau khi lưu và kiểm tra ảnh thành công. |
| Báo chuyển khoản | Giữ `PATCH /bookings/:id`. Người chơi gửi `paymentStatus: pending_verification` và `proofId` đang được gắn với đơn. |
| Đọc ảnh | `GET /bookings/:id/payment-proof` trả ảnh qua endpoint có xác thực và kiểm tra quan hệ với đơn. |
| Hiện trạng ảnh | Chi tiết đơn trả `hasPaymentProof` cho tài khoản được phép xem. |
| Xử lý lỗi | Thống nhất mã cho ảnh lỗi, sai định dạng, quá dung lượng, hết hạn, ảnh bị thay, thiếu quyền và lỗi tạm thời. FE ánh xạ lỗi thành hướng dẫn cụ thể. |

## FE · Ứng dụng người chơi và chủ sân

- Mở rộng popup trong `frontend/src/app/(guest)/booking/confirm.tsx` và repository hiện có. Dùng `expo-image-picker`, cập nhật trạng thái chọn, tải, xem trước, đổi ảnh và thử lại. Kiểm tra khả năng cuộn trên màn hình nhỏ theo popup tham chiếu.
- Ràng buộc nút gửi bằng ảnh tải thành công và thời gian giữ chỗ. Khi đổi ảnh, chỉ bật lại nút sau khi tải ảnh mới thành công. Khi gửi gặp lỗi mạng, đọc lại trạng thái đơn trước khi cho gửi lại.
- Kiểm tra màn hình sau khi gửi và nội dung hiển thị cho người chơi. Thêm mục xem và phóng to biên lai trong chi tiết đơn của chủ sân, bao gồm trạng thái lỗi và trường hợp đơn cũ.

## BE · API, dữ liệu và quyền truy cập

- Thêm migration cho dữ liệu biên lai tùy chọn trên đơn cũ. Lưu ảnh trong kho riêng tư. Chốt kho lưu trữ và thời hạn lưu ảnh đã gửi trước khi cấu hình môi trường production. Dọn ảnh thay thế, ảnh tải dở hoặc ảnh tạm của đơn hủy và hết hạn.
- Kiểm tra quyền và thời hạn trên endpoint tải ảnh. Kiểm tra kích thước và định dạng theo nội dung tệp. Khi cập nhật ảnh sau khi ghi vào kho, kiểm tra lại trạng thái đơn để xử lý trường hợp hết hạn hoặc báo chuyển khoản đồng thời.
- Mở rộng `claimPayment` trong `bookings.service.ts` để kiểm tra `proofId` dưới khóa giao dịch hiện có. Giữ chuyển trạng thái, xóa hạn giữ chỗ và tạo thông báo chủ sân trong luồng hiện tại. Hỗ trợ gửi lại cùng ảnh sau khi phản hồi bị mất mà không tạo thêm thông báo.
- Bảo vệ endpoint đọc ảnh theo quyền với từng đơn. Cập nhật schema và OpenAPI. Đơn cũ đang chờ xác nhận hoặc đã xử lý tiếp tục dùng quy trình hiện tại.

## Quyết định triển khai

Ảnh được lưu trong PostgreSQL cùng đơn và chỉ được đọc qua API có xác thực. Ảnh đã báo chuyển khoản được lưu theo vòng đời của đơn. Ảnh tạm bị xóa khi đơn hủy hoặc hết hạn, và ảnh cũ bị ghi đè khi đổi ảnh.

## Tích hợp và phát hành

1. Duyệt spec và chốt hợp đồng API. FE và BE triển khai song song sau đó.
2. Ghép hai luồng trên môi trường kiểm thử. Chạy checklist trong `task.md` bằng một tài khoản player, chủ sân của đơn và một tài khoản ngoài đơn.
3. Phối hợp phát hành vì bắt buộc `proofId` sẽ ảnh hưởng app bản cũ. Nếu còn hỗ trợ app cũ, triển khai API ảnh trước, phát hành FE, rồi bật yêu cầu bắt buộc khi client đang dùng đã hỗ trợ hoặc đã áp dụng phiên bản tối thiểu.
