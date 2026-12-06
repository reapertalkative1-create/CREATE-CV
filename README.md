# CREATE-CV — CV Builder PU88

Bản sửa lỗi mã nguồn tĩnh, giữ giao diện và thương hiệu PU88 gốc. Không cần backend hoặc cơ sở dữ liệu.

## Cloudflare Pages
- Production branch: `main`
- Framework preset: `None`
- Build command: `exit 0` (hoặc bỏ trống nếu giao diện cho phép)
- Build output directory: `.`
- Root directory: để trống (repository root)
- Environment variables: không cần.

Thư mục gốc của repository phải chứa `index.html`, `css/`, `js/`, `assets/`. Có thể mở index.html trực tiếp bằng file:// hoặc qua HTTP/HTTPS. Font PDF đã được nhúng, không cần fetch.

## Các thay đổi
- Nhúng bốn kiểu font Roboto gốc trong js/pdf.js và đăng ký lại cho mỗi đối tượng PDF. Không cần tải file TTF lúc xuất.
- Phân trang theo dòng cho cả cột chính và cột phụ, không giới hạn tên ở hai dòng, không vẽ đè nền lên nội dung trang phụ; khắc phục nhãn dữ liệu bị trống.
- Crop giữa ảnh chân dung theo tỷ lệ khung, giảm kích thước; chỉ chấp nhận các định dạng ảnh raster phổ biến, tối đa 5 MB và giới hạn số điểm ảnh; chặn xuất PDF trùng và chờ ảnh xử lý.
- Kiểm tra các trường bắt buộc, định dạng điện thoại, email, ngày sinh, CCCD/CMND hoặc hộ chiếu (kiểm tra cú pháp, không xác thực giấy tờ), thời gian kinh nghiệm/học vấn. Hiển thị lỗi tại trường nhập.
- Lưu, khôi phục, xoá bản nháp thủ công bằng localStorage, có xác nhận. Dữ liệu không tự động gửi lên máy chủ. Bản nháp không mã hoá; không lưu trên thiết bị dùng chung. Xoá bản nháp không xoá nội dung đang nhập hoặc PDF đã tải xuống.
- Bỏ assets/provinces.json trùng lặp. Danh mục js/provinces.js vẫn là địa giới cũ; thêm địa chỉ tự do để nhập địa chỉ mới hoặc nước ngoài. Chưa thay bằng bộ địa giới mới đã xác minh.
- Gom cập nhật preview theo animation frame; tránh render lại danh sách không đổi; sửa chiều cao và tỷ lệ preview trên màn hình nhỏ; làm mới năm lựa chọn theo năm hiện tại.
- Không đóng gói browser profile, cache, ảnh kiểm thử hoặc hồ sơ ứng viên. Thêm các header bảo mật cơ bản cho Pages.

## Kiểm thử đã thực hiện
- Node.js: kiểm tra cú pháp JS, chạy jsPDF thật với dữ liệu giả lập; xuất liên tiếp giữ tiếng Việt, CV dài giữ nội dung cuối.
- Chromium/Playwright: nạp HTML/CSS/JS và tài nguyên nội tuyến vì môi trường kiểm thử chặn truy cập URL; giả lập fetch font và localStorage, thu PDF trực tiếp từ jsPDF thay vì tải file qua trình duyệt. Kiểm tra validation, thứ tự thời gian, crop ảnh, bản nháp, xuất PDF hai lần, CV 9 trang với 2.000 từ kinh nghiệm, 900 từ mục tiêu, 700 từ địa chỉ (đủ số lượng sau trích xuất), viewport 390 px không tràn ngang. Không ghi nhận lỗi JavaScript trong các tình huống kiểm tra.
- Chưa kiểm thử truy cập trực tiếp domain Cloudflare, tải xuống qua trình duyệt người dùng hoặc localStorage thật sau khi reload. Chưa push GitHub.

## Compact workspace update
- Five form tabs, two-column field grid, separate editor and preview scroll areas on desktop.
- Preview fit-to-page / fit-to-width and a separate mobile preview view.
- Export validation automatically opens the tab containing the first invalid field.
- All input IDs, data model, draft format, and PDF exporter are preserved.
- Verified via Chromium with local assets injected and storage/font loading simulated due to network restrictions.

## Chiều cao CV tự động
- Khung xem trước rộng tương đương A4, chiều cao theo nội dung thực tế của hai cột. Mục chưa điền tự ẩn; tự hiện lại khi nhập dữ liệu.
- PDF rộng 210 mm, trang cuối tự rút ngắn theo nội dung; các trang trước vẫn A4 để bảo toàn phân trang. Khi in giấy A4, chọn vừa trang nếu cần.

## PDF offline update
- Không còn fetch font, không phụ thuộc CDN. Ảnh mẫu và logo trong PDF cũng nhúng sẵn, tránh canvas bị chặn khi mở file HTML trực tiếp.
- Cập nhật version của app.js và pdf.js để tránh cache cũ sau deploy.
- Kiểm thử bản này: Chromium nạp tài nguyên nội tuyến, ép fetch luôn lỗi, sử dụng nút xuất PDF hai lần và thu bytes từ jsPDF. Cả hai PDF có tên tiếng Việt đúng, thời gian kinh nghiệm, logo và ảnh mẫu, chiều cao 130 mm. Truy cập file:// bị chặn bởi môi trường kiểm thử; chưa kiểm thử tải xuống trên Windows/Cloudflare.

### Sidebar background fix
- PDF and preview share solid navy (#0d2b44); removed abrupt dark band on every PDF page.
- Updated CSS/PDF asset versions to refresh browser cache.

## Email / Telegram
- Một ô liên hệ nhận email hoặc @username Telegram, có kiểm tra cú pháp cơ bản (không xác minh tài khoản).
- Nhãn trên CV và PDF tự đổi thành EMAIL hoặc TELEGRAM. Giữ nguyên ID trường và định dạng bản nháp cũ.

- Kiểm thử Chromium: email, @username, ô trống và dữ liệu sai định dạng; đối chiếu nhãn và nội dung trong PDF thực tế. Chặn fetch trong môi trường thử nghiệm. Chưa deploy Cloudflare.
