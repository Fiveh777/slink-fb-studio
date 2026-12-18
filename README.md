# Slink FB Studio

Hệ thống **upload ảnh → tự sinh Caption & Hashtags → tự sinh Link Vercel** có ảnh preview riêng (`og:image`) cho từng bài Facebook và tự động chuyển hướng sang link direct Slink (`https://adsgateway.net/WRMP8`).

## Chạy thử trên máy cá nhân (Local)
```bash
npm start
```
Mở trình duyệt vào `http://localhost:3000`.

## Đưa lên Vercel (miễn phí, chạy online 24/7)
1. Đẩy thư mục này lên 1 repo **GitHub**.
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo vừa tạo → bấm **Deploy**.
3. **Bật lưu ảnh miễn phí (1 click):** Trong Vercel Dashboard của project đó → chọn tab **Storage** → bấm **Create Database** → chọn **Blob** → bấm **Create & Connect** → vào tab **Deployments** bấm **Redeploy**.
4. *(Tùy chọn)* Muốn AI tự nhìn ảnh viết caption tiếng Anh chuẩn từng chi tiết: thêm biến môi trường `GEMINI_API_KEY` trong **Settings → Environment Variables** của Vercel (hoặc nhập trực tiếp trong nút **⚙️ Cài đặt** trên web).
