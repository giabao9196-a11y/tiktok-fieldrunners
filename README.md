# TikTok Fieldrunners — Quà Live Tower Defense

Game thủ thành **Fieldrunners** (lưới mở tự do xếp mê cung — mazing) kết hợp chủ đề **quà tặng TikTok Live**, hỗ trợ chạy trực tiếp trên trình duyệt (PWA offline) và đóng gói thành ứng dụng Windows desktop (Electron).

## Tải bản Windows Portable (.exe)

- **Tải trực tiếp bản mới nhất (`TikTok-Fieldrunners-1.0.0-Portable.exe` — ~360 MB):**
  👉 [Tải TikTok Fieldrunners Windows Portable (.exe)](https://github.com/giabao9196-a11y/tiktok-fieldrunners/releases/latest/download/TikTok-Fieldrunners-1.0.0-Portable.exe)
- **Trang Releases (xem ghi chú phát hành & tệp đính kèm):**
  👉 [Xem GitHub Releases](https://github.com/giabao9196-a11y/tiktok-fieldrunners/releases/latest)

**Cách chơi bản Portable:**
1. Tải file `TikTok-Fieldrunners-1.0.0-Portable.exe` về máy — **không cần cài đặt** (không cần Node.js hay trình duyệt phụ trợ).
2. Bấm đúp để mở game ngay (`F11` để bật/tắt toàn màn hình).
3. *Lưu ý Windows SmartScreen:* Do file chưa ký chứng chỉ thương mại (unsigned), nếu Windows hiện cảnh báo bảo vệ, bấm **More info** → **Run anyway** để chạy.

> *(Nếu repository đang ở chế độ **Private**, chỉ chủ sở hữu hoặc thành viên được mời mới tải được qua các link trên — hãy chuyển sang **Public** trong Settings nếu muốn chia sẻ công khai cho bạn bè.)*

## Tính năng nổi bật

- **Cơ chế chuẩn Fieldrunners:** Đặt trụ tự do trên lưới `18×11` để kéo dài đường đi; thuật toán tìm đường BFS cập nhật đường chạy theo thời gian thực và tự động chặn thao tác bịt kín lối đi hay nhốt kín quân địch.
- **3 Chiến trường phong cách Fieldrunners:**
  - **Sân Cỏ Cổ Điển:** Thảo nguyên 1 làn chính, tự do xếp mê cung ngoằn ngoèo.
  - **Ngã Tư Live:** Sa mạc 2 làn giao nhau (ngang + dọc).
  - **Sân Khấu PK:** Đấu trường festival 2 làn song song kèm 6 tường `PK` cố định.
- **4 Trụ quà TikTok tiến hoá 3 cấp (1 → 2 → 3 nòng xoay + đổi quà & bệ 3D):**
  - **Hoa Hồng** → *Bó Hoa Hồng* → *Gấu Hoa Hồng* (bắn nhanh, chỉ bộ)
  - **Kem Ốc Quế** → *Kem Tuyết* → *Bông Tuyết Băng* (làm chậm, cấp 3 nổ lan băng)
  - **Pháo Hoa** → *Tên Lửa Pháo Hoa* → *Pháo Hoa Dubai* (nổ lan AoE, bắn Bộ + Bay)
  - **Ngân Hà** → *Liên Sao Interstellar* → *Siêu Vũ Trụ+* (giật sét sát thương cao, cấp 3 sét lan)
- **8 Chủng quân & Boss quà TikTok nổi tiếng:** `Heo Hồng`, `Chó Corgi`, `Gấu Trúc`, `Siêu Xe`, `Đĩa Bay UFO` (bay thẳng xuyên mê cung), `Cá Voi Bay` (bay hạng nặng), `Sư Tử` (Boss Wave 10, 20), `TikTok Universe` (Mega Boss Wave 30).
- **3 Độ khó & Hệ thống hoàn chỉnh:** `Dễ` / `Thường` / `Khó`, **cốt truyện dẫn nhập theo từng màn chơi**, 30 wave thiết kế sẵn + chế độ **Vô tận**, đổi mục tiêu từng trụ (`Gần đích` / `Máu cao` / `Máu thấp`), tự động gọi wave, nhạc nền Synth Live + SFX, lưu kỷ lục & lịch sử đấu, và **Tuỳ chỉnh Ảnh** tự thay hình PNG/JPG cho từng nhân vật hoặc trụ.

## Phím tắt trong trận

- `1` – `4`: Chọn nhanh trụ để xây (`Esc` hoặc chuột phải để huỷ)
- `U`: Nâng cấp trụ đang chọn
- `S` / `Delete`: Bán trụ đang chọn (+70% Xu)
- `Space`: Tạm dừng / Tiếp tục
- `Enter` / `N`: Gọi Wave tiếp theo
- `F11` *(bản Electron)*: Bật / tắt toàn màn hình

## Cách chạy & đóng gói

### 1. Chơi trực tiếp trên trình duyệt (hoặc PWA)
Mở file `index.html` trực tiếp, hoặc chạy static server tại thư mục dự án:

```bash
python -m http.server 8080
```

### 2. Chạy bản Desktop (Electron)
```bash
npm install
npm start
```

### 3. Đóng gói file Windows Portable (`.exe`)
```bash
npm run build:win
```
File `.exe` sau khi build nằm tại `dist/TikTok Fieldrunners 1.0.0.exe`.
