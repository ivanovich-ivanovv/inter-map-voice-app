# 📍 Hướng Dẫn Sử Dụng Self-Tracking

## Tính năng mới: Tự động phát hiện máy của bạn

Giờ đây bạn có thể **track chính máy tính/điện thoại** đang chạy React app này!

---

## Cách sử dụng:

### Bước 1: Mở ứng dụng
```bash
cd inter-map-voiceapp
npm start
```

### Bước 2: Tìm panel "MY TRACKING"
- Ở góc trên bên trái của map
- Có icon 📍 và màu xanh lá

### Bước 3: Nhập tên của bạn
- Ví dụ: "Nguyễn Văn A"
- Tên này sẽ được lưu và hiển thị khi bạn được chào mừng

### Bước 4: Bật tracking
- Click nút **"BẬT TRACKING"**
- Trình duyệt sẽ hỏi quyền truy cập GPS → click **"Allow"**

### Bước 5: Di chuyển!
- Nếu bạn đang xa server (>5m): marker màu đỏ
- Khi bạn đến gần (<5m): marker màu vàng
- Khi đã được chào: marker màu xanh dương + phát âm thanh 🎉

---

## Lưu ý:

### ✅ Hoạt động tốt trên:
- Chrome, Firefox, Safari, Edge
- Desktop, Laptop, Tablet, Mobile
- HTTP localhost (test)
- HTTPS production

### ⚠️ Cần chú ý:
- **GPS trình duyệt có thể không chính xác trong nhà**
- Độ chính xác: 5-50m tùy thiết bị
- Nếu dùng laptop, GPS có thể không khả dụng
- Mobile phone có GPS tốt hơn laptop

### 🔒 Bảo mật:
- GPS chỉ gửi khi bạn BẬT tracking
- Dữ liệu chỉ gửi đến backend của bạn
- Không chia sẻ với bên thứ ba
- Tắt tracking bất cứ lúc nào

---

## Test với Simulator:

Nếu GPS không khả dụng, bạn vẫn có thể test hệ thống bằng simulator:

```bash
cd inter-map-backend
node simulateDevices.js
```

Simulator sẽ tạo 30 thiết bị giả đi về phía server.

---

## Demo Scenario:

**Tình huống 1: Test trong văn phòng**
1. Mở backend trên máy server (FPT Cần Thơ)
2. Mở frontend trên điện thoại
3. Nhập tên + bật tracking
4. Đi bộ đến gần máy server
5. Khi vào vùng 5m → nghe được lời chào!

**Tình huống 2: Test từ xa**
1. Mở backend server
2. Chạy simulator: `node simulateDevices.js`
3. Mở frontend → xem bản đồ
4. Thấy 30 thiết bị đang di chuyển về server
5. Khi đến gần → tự động phát lời chào

---

## Troubleshooting:

### GPS không hoạt động?
- Kiểm tra trình duyệt đã cho phép GPS chưa
- Thử reload trang và cho phép lại
- Kiểm tra Settings → Privacy → Location của hệ điều hành
- Desktop có thể không có GPS → dùng mobile

### Không nghe được âm thanh?
- Kiểm tra backend đã cài Edge TTS chưa: `pip install edge-tts`
- Kiểm tra Python có trong PATH chưa
- Xem console log backend có lỗi TTS không

### Marker không hiện trên map?
- Mở DevTools Console (F12) xem có lỗi không
- Kiểm tra backend đang chạy: `http://localhost:3000/devices`
- Kiểm tra WebSocket kết nối: sidebar có "● LIVE" màu xanh không

---

## Kết luận:

Bây giờ bạn có **3 cách để detect thiết bị**:

1. 📡 **WiFi Scanner** (server-side, cần node-wifi)
2. 🚶 **Simulator** (fake devices)
3. 📍 **Self-Tracking** (browser GPS) ← MỚI!

Chúc bạn vui vẻ! 🎉
