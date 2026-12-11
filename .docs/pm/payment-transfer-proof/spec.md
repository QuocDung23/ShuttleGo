# Biên lai chuyển khoản khi đặt sân

**Đã duyệt · Đã triển khai**

## Mục tiêu

Người chơi phải đính kèm một ảnh biên lai trước khi báo đã chuyển khoản. Chủ sân có thể xem ảnh trong chi tiết đơn để đối chiếu với giao dịch thực nhận rồi xác nhận thanh toán.

Luồng hiện tại đã chuyển đơn sang `pending` / `pending_verification` khi người chơi bấm **Tôi đã chuyển khoản**. Feature bổ sung điều kiện có biên lai trước khi chuyển trạng thái đó.

## Luồng người chơi

1. Sau khi chọn sân, người chơi thấy popup **Thanh toán** với thông tin đơn, QR và thông tin ngân hàng.
2. Ô **Ảnh biên lai chuyển khoản** nằm dưới thông tin ngân hàng và trên dòng **Thời gian giữ chỗ**. Người chơi chọn một ảnh từ thư viện. Đề xuất hỗ trợ JPG và PNG, tối đa 10 MB. Ảnh hợp lệ hiển thị bản xem trước và nút **Đổi ảnh**.
3. Nút **Tôi đã chuyển khoản** chỉ bật khi ảnh đã tải thành công và lượt giữ chỗ còn hiệu lực. Trong lúc tải hoặc khi ảnh lỗi, nút tắt. Ô tải ảnh dùng viền trung tính mặc định và hiển thị viền đỏ cùng lý do nếu có lỗi. Người chơi có thể thử lại hoặc chọn ảnh khác.
4. Sau khi gửi thành công, người chơi thấy **Chờ chủ sân xác nhận**. Nếu hết hạn giữ chỗ trước khi gửi thành công, ứng dụng hướng dẫn chọn giờ lại.

## Luồng chủ sân

- Chủ sân mở chi tiết đơn chờ xác nhận để xem ảnh, phóng to và đối chiếu số tiền, nội dung chuyển khoản với giao dịch thực nhận.
- Chủ sân dùng thao tác xác nhận thanh toán hoặc từ chối hiện có sau khi đối chiếu. Đề xuất triển khai luồng yêu cầu gửi lại ảnh trong một đợt riêng vì cần quy định thời hạn phản hồi và cách giữ sân.
- Với đơn cũ thiếu ảnh, hiển thị **Đơn này chưa có ảnh biên lai** và giữ các thao tác hiện có.

## Tiêu chí nghiệm thu

- Người chơi chỉ gửi báo chuyển khoản khi ảnh hợp lệ đã được tải cho đúng đơn. Backend từ chối yêu cầu thiếu ảnh, dùng ảnh của đơn khác hoặc gửi sau khi hết hạn giữ chỗ.
- Sau khi gửi, đơn vẫn chờ xác nhận. Gửi lặp do bấm nhiều lần hoặc mất mạng chỉ tạo một lần chuyển trạng thái và một thông báo chủ sân.
- Chỉ người đặt và chủ sân quản lý đơn được đọc biên lai. Tài khoản khác không lấy được ảnh dù biết mã đơn hoặc mã ảnh.
- Chủ sân xem được ảnh từ chi tiết đơn. Lỗi tải ảnh có thông báo và thao tác thử lại.
- Các đơn cũ đã báo chuyển khoản vẫn được mở và xử lý bình thường.
