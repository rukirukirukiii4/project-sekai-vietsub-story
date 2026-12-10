# ★ SEKAI STORY - Kho Lưu Trữ Event Story & Side Story Vietsub

Website tổng hợp và trình chiếu các câu chuyện (**Main Story**, **Event Story**, **Side Story**) của **Project Sekai: Colorful Stage!** bản Vietsub, xây dựng bằng **ReactJS + Vite + Tailwind CSS + SCSS**, lưu trữ dữ liệu trên **Supabase (PostgreSQL)** và đa phương tiện (ảnh + âm thanh) qua **Cloudinary Signed Upload**.

---

## ✨ Tính năng chính

### 1. Trang chủ chọn truyện (`/`)
- **Bố cục 2 cột chuẩn Game:** Cột trái hiển thị danh sách Banner tỉ lệ `5:2` kèm ruy-băng phân loại (`Main Story`, `Key Story`, `Mixed Event`, `Event Story`, `Tổng hợp`), thanh tiến độ và huy hiệu (`!` / `✓`); Cột phải trưng bày ảnh nền `16:9`, Logo Event, nút xem nhanh tóm tắt (`i`) và nút **Đọc ngay ›**.
- **Sắp xếp thông minh:** Tự động giữ 6 bộ **Main Story** ở trên cùng theo thứ tự nhóm (`Leo/need → MMJ → VBS → WxS → N25 → VS`), các Event phía dưới tự động xếp theo số `id` tăng dần (`1 → 2 → ... → 10 → 11`).
- **Nhảy nhanh theo năm:** Danh sách banner được chia theo năm; thanh chọn năm tự cập nhật khi cuộn và đưa danh sách tới đúng mốc khi bấm.
- **Tìm kiếm & Bộ lọc:** Tìm theo tên tiếng Việt / tiếng Nhật / số Event; ngăn kéo lọc nhóm nhạc (**Unit Drawer**); lọc loại truyện; đảo thứ tự phát hành / mới nhất và thống kê `%` hoàn thành tổng.
- **Màn hình chào & Nhạc nền BGM:** Welcome Splash mở khóa âm thanh đầu phiên, phát lặp lại file `.ogg` / `.mp3` của từng Event với hiệu ứng **Fade-in / Fade-out**, tự tắt nhạc khi chuyển sang trang đọc Video.

### 2. Trang xem Story (`/event/:eventId`)
- **Trình phát YouTube tích hợp:** Hỗ trợ mở trên YouTube và nút **◀ Tập trước / Tập sau ▶**.
- **Lưu tiến độ thông minh:** Tự động đánh dấu tập đã xem khi người dùng **bấm Play video**, mở trên YouTube hoặc chọn tập; làm nhạt màu nền các tập đã xem.
- **Thẻ Event & Credits từng tập:** Chuyển đổi ảnh **Chưa thức tỉnh / Đã thức tỉnh**, xem Side Story của thẻ và hiển thị **Credits** (`Trans`, `PR`, `Edit`, `Encode`, `QC`) riêng theo từng tập đang xem.

### 3. Trang Side Story & Hồ sơ nhân vật (`/side-stories`)
- **Bố cục 3 cột:** Dải avatar tròn 26 nhân vật, ảnh đứng + logo nhóm + tên Nhật dọc + chữ nền mờ chạy ngang, hiệu ứng chuyển nhân vật lướt lên/xuống theo vị trí chọn.
- **Voice đọc tên nhân vật:** Phát giọng đọc tên nhân vật (`.ogg`, phát 1 lần) khi vào trang (mặc định Hatsune Miku) và khi bấm chọn từng nhân vật.
- **Hồ sơ & Thẻ:** Thông tin chi tiết nhân vật, link bài viết Trước/Sau Anni 3, bộ lọc độ hiếm (`★★★★`, `BD`, `★★★`, `★★`, `★`), tìm kiếm tên thẻ và link Phần 1 / Phần 2.

### 4. Tài khoản Google, Trang cá nhân, Thông báo & Admin
- **Đăng nhập Google (`signInWithIdToken`):** Dùng Google Identity Services trực tiếp trên web, đồng bộ tiến độ đọc lên Cloud (chế độ Khách dùng `localStorage`).
- **Trang cá nhân (`/profile`):** Tùy chỉnh ảnh bìa từ 1 trong 26 nhân vật (màu nền & màu nhấn toàn trang tự đổi theo nhân vật bìa), tải ảnh đại diện kèm **trình cắt ảnh (Crop & Zoom)** qua **Signed Upload**, chọn avatar 26 nhân vật, chỉnh sửa thông tin cá nhân và xem biểu đồ thống kê tiến độ đọc theo từng nhóm nhạc.
- **Thông báo Realtime (`🔔`):** Nhận thông báo ngay lập tức khi Admin đăng Story mới hoặc cập nhật tập mới.
- **Trang Quản Trị (`/admin`):** Bảo vệ bằng phân quyền `admin` (kiểm tra cả React Route lẫn RLS trên Supabase), gồm 3 tab: **Kho Cloudinary** (tải từng đợt 20 ảnh thumbnail siêu nhẹ + cuộn tự tải thêm), **Tạo Story mới**, và **Side Story & Voice**.

---

## 📁 Cấu trúc thư mục

```text
project-sekai-vietsub-story/
├── api/
│   ├── cloudinary-assets.js         # API lấy danh sách & xóa file Cloudinary (Admin)
│   └── cloudinary-sign.js           # API cấp chữ ký Signed Upload cho Avatar & Admin
├── public/
│   ├── unit_logo/                   # Logo các nhóm nhạc
│   └── muci.png                     # Favicon tab trình duyệt
├── supabase/
│   └── schema.sql                   # Toàn bộ SQL khởi tạo 6 bảng, Triggers, RLS & RPC
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── story/               # Các form con của StoryBuilder
│   │   │   ├── CloudinaryImageField.jsx
│   │   │   ├── CloudinaryManager.jsx
│   │   │   ├── SideStoryBuilder.jsx
│   │   │   └── StoryBuilder.jsx
│   │   ├── common/                  # AdminRoute, AuthModal, ErrorBoundary, Footer, Header, NotificationBell, ScrollToTopButton, WelcomeSplash
│   │   ├── home/                    # HomeToolbar, StoryBannerList, StoryShowcase, UnitFilterDrawer, StoryInfoModal
│   │   ├── profile/                 # ProfileHeaderCard, ProfileInfoPanel, ProfileStatsPanel, ProfilePickersModal
│   │   ├── reader/                  # ChapterList, GachaCardItem, VideoPlayer
│   ├── constants/                   # units.js, storyFilters.js
│   ├── contexts/                    # AuthContext.jsx, BgmContext.jsx, DataContext.jsx, NotificationContext.jsx
│   ├── data/                        # characters.json, events.json, siteConfig.json
│   ├── hooks/                       # useLocalStorage.js
│   ├── lib/                         # cloudinary.js, supabase.js
│   ├── pages/                       # AdminPage.jsx, HomePage.jsx, NotFoundPage.jsx, ProfilePage.jsx, ReaderPage.jsx, SideStoryPage.jsx
│   ├── styles/                      # _variables.scss, main.scss
│   ├── utils/                       # helpers.js
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

### Phạm vi dữ liệu mẫu hiện tại

Các file JSON dự phòng hiện có 9 story (6 Main Story và 3 Event Story), 26 nhân vật và 2 Side Story. Đây là dữ liệu khởi đầu; nội dung đầy đủ cần được bổ sung trong JSON hoặc quản lý qua trang `/admin` sau khi khởi tạo Supabase.

---

## 🗄️ Kiến trúc Database Supabase (6 bảng + 1 RPC)

Chi tiết câu lệnh khởi tạo nằm đầy đủ trong **`supabase/schema.sql`**:
1. **`profiles`:** `id`, `email`, `display_name`, `avatar_url`, `role` (`admin`/`guest`, bảo vệ bằng Trigger `protect_profile_role`), `cover_char_id`, `bio`, `title_badge`, `favorite_unit`, `oshi_char_id`, `game_id`.
2. **`reading_progress`:** Lưu tiến độ `(user_id, event_id, ep_index)`.
3. **`events`:** Thông tin Story, `bgm`, `bgm_title`, và `jsonb` cho `credits`, `chapters`, `cards`.
4. **`characters`:** 26 nhân vật, `voice_url` và `profile` (`jsonb`).
5. **`side_stories`:** Tách riêng từng thẻ Side Story nối `character_id` → `characters(id)`.
6. **`notifications` + RPC `broadcast_story_notification`:** Lưu thông báo cá nhân & cho phép Admin gửi thông báo Story/tập mới tới toàn bộ thành viên.

---

## 🚀 Hướng dẫn cài đặt & chạy dự án

### 1. Yêu cầu môi trường
- **Node.js:** Yêu cầu phiên bản **`>= 20.19.0`** hoặc **`>= 22.12.0`** (theo yêu cầu của Vite trong dự án).
- Tài khoản **Supabase**, **Cloudinary**, và **Google Cloud Console**.

### 2. Cài đặt & Cấu hình (Bắt buộc)

```bash
git clone <link-repository-cua-ban>
cd project-sekai-vietsub-story
npm install
```

Tạo file **`.env.local`** ở thư mục gốc dự án. Hai biến **`VITE_SUPABASE_URL`** và **`VITE_SUPABASE_PUBLISHABLE_KEY`** là **BẮT BUỘC** để ứng dụng khởi chạy:

```env
# Supabase (Bắt buộc)
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxx

# Google OAuth Client ID
VITE_GOOGLE_CLIENT_ID=1234567890-xxxxxxxxxxxxxxxx.apps.googleusercontent.com

# Cloudinary (Signed Upload qua Serverless API; không dùng tiền tố VITE_ cho bí mật)
CLOUDINARY_CLOUD_NAME=ten_cloud_name
CLOUDINARY_API_KEY=api_key_cua_ban
CLOUDINARY_API_SECRET=api_secret_cua_ban
```

### 3. Khởi tạo Database & Chạy Local
1. Copy toàn bộ nội dung file **`supabase/schema.sql`**, chạy trong **Supabase Dashboard → SQL Editor**.
2. Cấu hình Google Auth Provider trên Supabase + Authorized JavaScript origins trên Google Cloud Console.
3. Chạy lệnh trên máy:
   ```bash
   npm run dev      # Chạy môi trường dev (kèm API /api/cloudinary-*)
   npm run build    # Đóng gói bản production vào dist/
   npm run preview  # Xem trước bản build
   ```
   *(Lưu ý: `package.json` hiện chỉ cấu hình các script `dev`, `build`, `preview`, chưa tích hợp script `lint` hay `test` tự động).*
4. Đăng nhập lần đầu trên web, vào Supabase `profiles` đổi `role` của bạn thành `admin`, sau đó mở `/admin` bấm **Đồng bộ JSON lên Supabase** (chỉ bổ sung bản ghi còn thiếu, không ghi đè dữ liệu đã sửa).

---

## ☁️ Deploy lên Vercel
1. Đẩy code lên nhánh `main` của GitHub và kết nối repo với Vercel (Framework Preset: **Vite**).
2. Khai báo đầy đủ các biến môi trường trong `.env.local` lên **Vercel → Settings → Environment Variables**.
3. Đảm bảo domain Vercel đã được thêm vào **Google Cloud Console (`Authorized JavaScript origins`)** và **Supabase (`Site URL` & `Redirect URLs`)**.
