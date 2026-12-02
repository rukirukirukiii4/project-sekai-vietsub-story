# ★ SEKAI STORY - Kho Lưu Trữ Event Story & Side Story Vietsub

Website tổng hợp và trình chiếu các câu chuyện (**Main Story**, **Event Story**, **Side Story**) của **Project Sekai: Colorful Stage!** bản Vietsub, được xây dựng bằng **ReactJS + Tailwind CSS + SCSS**, đồng bộ dữ liệu thời gian thực qua **Supabase (PostgreSQL)** và lưu trữ đa phương tiện trên **Cloudinary**.

---

## ✨ Tính năng chính

### 1. Trang chủ chọn truyện phong cách Game (`/`)
- **Giao diện Stage 2 cột:** Cột trái hiển thị danh sách Banner tỉ lệ `5:2` kèm ruy-băng phân loại (`★ Main Story`, `✦ Key Story`, `❖ Mixed Event`, `♪ Event Story`, `◈ Tổng hợp`), thanh tiến độ và huy hiệu trạng thái (`!` / `✓`); Cột phải trưng bày ảnh nền `16:9`, Logo Event, thông số tập/thẻ/tiến độ, nút xem nhanh tóm tắt (`i`) và nút **Đọc ngay ›**.
- **Sắp xếp thông minh:** Tự động giữ 6 bộ **Main Story** ở đầu theo đúng thứ tự nhóm (`Leo/need → MMJ → VBS → WxS → N25 → VS`), toàn bộ **Event** phía dưới tự động xếp tăng dần theo giá trị số của `id` (`1 → 2 → 3 → ... → 10 → 11`).
- **Tìm kiếm & Bộ lọc:** Tìm kiếm theo tên tiếng Việt / tiếng Nhật / số Event; ngăn kéo lọc theo nhóm nhạc (**Unit Drawer**); lọc theo loại truyện (`Key Story`, `Main Story`, `Event Story`, `Mixed Event`, `Chưa đọc xong`); đảo thứ tự phát hành / mới nhất và thanh HUD thống kê `%` hoàn thành tổng.
- **Nhạc nền BGM theo Event & Welcome Splash:**
  - Màn hình chào kiểu Web Game (*"♪ Chạm bất kỳ đâu để vào SEKAI"*) giúp mở khóa âm thanh trình duyệt ngay từ cú chạm đầu tiên.
  - Tự động phát lặp lại (`loop`) file `.ogg` / `.mp3` của từng Event với hiệu ứng **Fade-in / Fade-out**, nút bật/tắt & thanh chỉnh âm lượng, tự động tắt nhạc ngay khi chuyển sang trang đọc Video.

### 2. Trang xem Story (`/event/:eventId`)
- **Trình phát YouTube tích hợp:** Xem video Vietsub trực tiếp, hỗ trợ mở trên YouTube và nút chuyển nhanh **◀ Tập trước / Tập sau ▶**.
- **Theo dõi tiến độ tự động:** Tự động đánh dấu tập đã xem khi mở hoặc chọn tập, hiển thị thanh tiến độ `%` và làm nhạt màu nền các tập đã xem.
- **Thẻ Event & Credits:** Xem danh sách thẻ nhân vật kèm Event (chuyển đổi ảnh **Chưa thức tỉnh / Đã thức tỉnh**, xem Side Story của thẻ) và hiển thị **Credits** đội ngũ thực hiện (`Trans`, `PR`, `Edit`, `Encode`, `QC`).

### 3. Trang Side Story & Hồ sơ nhân vật (`/side-stories`)
- **Bố cục 3 cột chuẩn Game:** Dải avatar tròn 26 nhân vật, ảnh đứng nhân vật kèm logo nhóm + tên Nhật dọc + chữ nền mờ chạy ngang từ trái sang, hiệu ứng chuyển cảnh lướt lên/xuống theo hướng chọn nhân vật.
- **Voice đọc tên nhân vật:** Tự động phát giọng đọc tên nhân vật (`.ogg`, phát 1 lần) khi vào trang (mặc định **Hatsune Miku**) và mỗi lần bấm chọn nhân vật, kèm nút `🔊 Nghe tên`.
- **Hồ sơ & Side Story:** Thẻ thông tin cá nhân thu gọn/mở rộng, link bài viết Giới thiệu bản thân Trước/Sau Anni 3, bộ lọc độ hiếm (`★★★★`, `🎂 BD`, `★★★`, `★★`, `★`), tìm kiếm tên thẻ và link Phần 1 / Phần 2 tới nhóm Facebook.

### 4. Tài khoản Google, Phân quyền & Trang Quản Trị (`/admin`)
- **Đăng nhập Google trực tiếp (`signInWithIdToken`):** Dùng Google Identity Services ngay trên trang web (không chuyển hướng qua domain `supabase.co`), đồng bộ tiến độ đọc theo từng tài khoản lên Cloud (chế độ Khách chưa đăng nhập vẫn lưu tạm bằng `localStorage`).
- **Phân quyền `Admin` / `Guest`:** Người dùng mới mặc định là `guest`; chỉ tài khoản có `role = 'admin'` trong bảng `profiles` mới truy cập được `/admin` và ghi dữ liệu lên Database.
- **Trang Quản Trị `/admin` gồm 3 Tab:**
  1. **🖼️ Kho Cloudinary:** Kéo-thả upload, xem trước ảnh / nghe thử âm thanh, copy link và xóa file trực tiếp theo 7 thư mục (`banner_images`, `bg_image`, `cards`, `event_logo`, `stamp`, `bgm`, `bgm/character_name`) qua API bảo mật `api/cloudinary-assets.js`.
  2. **📝 Tạo & Sửa Story:** Nhập thông tin Event, upload/chọn nhạc BGM `.ogg` trực tiếp, điền Credits, thêm nhiều Chapter & Card (tối thiểu 1), bấm **Hoàn tất** để lưu thẳng lên Supabase; hỗ trợ chọn sửa/xóa Event đã đăng.
  3. **🃏 Side Story & Voice:** Upload/gắn Voice `.ogg` cho từng nhân vật và thêm/sửa/xóa các thẻ Side Story.

---

## 🛠️ Công nghệ sử dụng

- **Frontend:** ReactJS 18, Vite, React Router DOM
- **Styling:** Tailwind CSS v3 + SCSS (Dart Sass)
- **Backend / Serverless:** Vercel Serverless Functions (`api/cloudinary-assets.js`) + Vite dev middleware
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security + Google ID Token Auth)
- **Media CDN:** Cloudinary (ảnh tự động nén WebP/AVIF với `f_auto,q_auto`, âm thanh `.ogg`)

---

## 📁 Cấu trúc thư mục

```text
project-sekai-vietsub-story/
├── api/
│   └── cloudinary-assets.js         # API bảo mật kiểm tra Admin & gọi Cloudinary Admin API
├── public/
│   ├── unit_logo/                   # Logo các nhóm nhạc (ln.png, mmj.png, vbs.png, wxs.png, niigo.png...)
│   ├── favicon.svg                  # Icon tab trình duyệt
│   └── ...                          # (Tùy chọn) ảnh tĩnh dùng nội bộ
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── SideStoryBuilder.jsx # Form gắn Voice nhân vật & Thêm/Sửa/Xóa Side Story
│   │   │   └── StoryBuilder.jsx     # Form Tạo/Sửa Event Story, BGM, Credits, Chapters, Cards
│   │   ├── common/
│   │   │   ├── AdminRoute.jsx       # Bảo vệ route chỉ cho phép tài khoản role = 'admin'
│   │   │   ├── AuthModal.jsx        # Popup đăng nhập Google & thông tin tài khoản
│   │   │   ├── Footer.jsx           # Chân trang + thống kê số Story & tập Vietsub
│   │   │   ├── Header.jsx           # Thanh điều hướng, Dark Mode, nút User & nút Kho data
│   │   │   └── WelcomeSplash.jsx    # Màn hình chào mở khóa âm thanh đầu phiên
│   │   └── reader/
│   │       ├── ChapterList.jsx      # Danh sách tập, thanh tiến độ & làm nhạt tập đã xem
│   │       ├── GachaCardItem.jsx    # Thẻ Event + toggle thức tỉnh + nút Side Story
│   │       └── VideoPlayer.jsx      # Khung YouTube Embed & nút Tập trước / Tập sau
│   ├── constants/
│   │   └── units.js                 # Cấu hình tên, mã màu & logo các Unit
│   ├── contexts/
│   │   ├── AuthContext.jsx          # Quản lý Google Login, Role (Admin/Guest) & reading_progress
│   │   ├── BgmContext.jsx           # Bộ phát BGM (loop, fade-in/out) & Voice nhân vật
│   │   └── DataContext.jsx          # Tải & đồng bộ dữ liệu events, characters, side_stories từ Supabase
│   ├── data/
│   │   ├── characters.json          # Dữ liệu gốc / fallback của 26 nhân vật
│   │   ├── events.json              # Dữ liệu gốc / fallback của các Event
│   │   └── siteConfig.json          # Cấu hình tên web, link YouTube & Facebook
│   ├── hooks/
│   │   └── useLocalStorage.js       # Custom Hook lưu Theme, âm lượng & tiến độ Khách
│   ├── lib/
│   │   └── supabase.js              # Khởi tạo Supabase Client
│   ├── pages/
│   │   ├── AdminPage.jsx            # Trang Quản Trị 3 Tab (/admin)
│   │   ├── HomePage.jsx             # Trang chủ Stage 2 cột (/)
│   │   ├── ReaderPage.jsx           # Trang xem Story & Credits (/event/:eventId)
│   │   └── SideStoryPage.jsx        # Trang Side Story & Profile 26 nhân vật (/side-stories)
│   ├── styles/
│   │   ├── _variables.scss          # Biến màu động Light/Dark Mode & Sekai Stage
│   │   └── main.scss                # Tailwind directives, pattern nền & animations
│   ├── utils/
│   │   └── helpers.js               # Xử lý YouTube ID, nén URL Cloudinary, Audio URL, Accent color
│   ├── App.jsx                      # Cấu hình Providers & Routing
│   └── main.jsx                     # Entry point
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json                      # Rewrite SPA (tránh lỗi 404 khi F5) & giữ nguyên /api/*
└── vite.config.js                   # Tích hợp middleware chạy /api/cloudinary-assets trên localhost
```

---

## 🗄️ Kiến trúc Database Supabase (Hybrid Design)

Hệ thống sử dụng **5 bảng chính** trong schema `public` (kèm RLS bảo mật: công khai cho khách xem, chỉ `admin` được sửa nội dung, và mỗi user chỉ sửa được tiến độ đọc của chính mình):

1. **`profiles`:** Lưu `id` (UUID từ `auth.users`), `email`, `display_name`, `avatar_url`, `role` (`'admin'` hoặc `'guest'`, mặc định `'guest'` qua Trigger `on_auth_user_created`).
2. **`reading_progress`:** Lưu `user_id`, `event_id`, `ep_index`, `watched_at` (ràng buộc `unique (user_id, event_id, ep_index)`).
3. **`events`:** Lưu thông tin Event (`id`, `number`, `title`, `jp_title`, `unit`, `type`, `key_story`, `date`, `banner`, `bg_image`, `logo`, `bgm`, `bgm_title`, `summary`, `sort_order`) và dùng `jsonb` cho `chapters`, `cards`, `credits`.
4. **`characters`:** Lưu 26 nhân vật cố định (`id`, `name`, `jp_name`, `en_name`, `unit`, `color`, `avatar`, `portrait`, `voice_url`, `sort_order`) và `profile` (`jsonb`).
5. **`side_stories`:** Tách riêng từng thẻ Side Story (`id`, `character_id` tham chiếu `characters(id)`, `title`, `rarity`, `icon`, `part1_url`, `part2_url`, `sort_order`).

---

## 🚀 Hướng dẫn cài đặt & chạy dự án (Local Setup)

### 1. Yêu cầu môi trường
- **Node.js** phiên bản `18.x` hoặc `20.x+` (khuyên dùng LTS tại [nodejs.org](https://nodejs.org/)).
- Tài khoản **Supabase**, **Cloudinary**, và **Google Cloud Console** (nếu tự dựng mới hoàn toàn).

### 2. Cài đặt mã nguồn

```bash
# Bước 1: Clone dự án về máy
git clone <link-repository-cua-ban>
cd project-sekai-vietsub-story

# Bước 2: Cài đặt thư viện
npm install
```

### 3. Cấu hình biến môi trường (`.env.local`)
Tạo file **`.env.local`** ở thư mục gốc dự án (ngang hàng `package.json`) với đầy đủ 8 biến sau:

```env
# Supabase
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxx

# Google OAuth Client ID (dùng cho nút đăng nhập Google trực tiếp)
VITE_GOOGLE_CLIENT_ID=1234567890-xxxxxxxxxxxxxxxx.apps.googleusercontent.com

# Cloudinary Frontend (Upload Unsigned)
VITE_CLOUDINARY_CLOUD_NAME=ten_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=sekai_admin_upload

# Cloudinary Backend (KHÔNG thêm tiền tố VITE_ để bảo mật trên Server/Vercel)
CLOUDINARY_CLOUD_NAME=ten_cloud_name
CLOUDINARY_API_KEY=api_key_cua_ban
CLOUDINARY_API_SECRET=api_secret_cua_ban
```

### 4. Thiết lập dịch vụ bên ngoài (Khi dựng mới từ đầu)
- **Supabase:**
  - Chạy SQL tạo các bảng `profiles` (+ Trigger tạo user mới), `reading_progress`, `events`, `characters`, `side_stories` và các chính sách RLS (`grant select ... to anon, authenticated`).
  - Vào **Authentication → Sign In / Providers → Google**, bật và điền Google Client ID.
  - Vào **Authentication → URL Configuration**, thêm `http://localhost:5173/**` và link Vercel vào **Redirect URLs**.
  - Đăng nhập thử 1 lần rồi vào **Table Editor → `profiles`**, đổi `role` của bạn từ `guest` thành `admin`.
- **Google Cloud Console (`Google Auth Platform`):**
  - Chuyển **Audience** sang trạng thái **In production** (*Publish App*) để mọi tài khoản Google đều đăng nhập được.
  - Trong **Clients (Web application)** → **Authorized JavaScript origins**, thêm `http://localhost`, `http://localhost:5173` và domain Vercel (`https://ten-web.vercel.app`).
- **Cloudinary:**
  - Tạo thư mục gốc `web_sekai` cùng các thư mục con: `banner_images`, `bg_image`, `cards`, `event_logo`, `stamp`, `bgm`, `bgm/character_name`, `side_story/ava`, `side_story/pfp`.
  - Tạo Upload Preset tên `sekai_admin_upload` ở chế độ **Unsigned**.

### 5. Chạy dự án trên máy

```bash
# Chạy môi trường Development (tự chạy kèm API /api/cloudinary-assets)
npm run dev

# Đóng gói bản Production vào thư mục dist/
npm run build

# Xem trước bản Production
npm run preview
```

---

## ☁️ Hướng dẫn Deploy lên Vercel

1. Đẩy code lên nhánh `main` của GitHub.
2. Tạo Project trên [vercel.com](https://vercel.com/) kết nối với repo GitHub (Framework Preset: **Vite**).
3. Vào **Settings → Environment Variables** trên Vercel, nhập đầy đủ **8 biến môi trường** giống hệt file `.env.local` (không bọc dấu ngoặc kép `"`).
4. Đảm bảo file **`vercel.json`** ở thư mục gốc giữ nguyên cấu hình rewrite để không bị lỗi 404 khi F5 và không chặn `/api/*`:
   ```json
   {
     "rewrites": [
       { "source": "/((?!api/).*)", "destination": "/index.html" }
     ]
   }
   ```
5. Sau lần deploy đầu tiên có link `https://...vercel.app`, nhớ cập nhật link đó vào **Google Cloud (`Authorized JavaScript origins`)** và **Supabase (`Site URL` & `Redirect URLs`)**.

---

## 📖 Hướng dẫn sử dụng & quản trị

### Dành cho người xem
- **Trang chủ:** Chạm màn hình chào để vào SEKAI và nghe nhạc nền theo từng Event; tìm kiếm, lọc theo nhóm nhạc/loại truyện, bấm **i** xem tóm tắt hoặc **Đọc ngay ›** để xem video (nhạc nền tự tắt).
- **Trang đọc:** Bấm chọn từng tập để xem và tự động lưu tiến độ (nếu đăng nhập Google sẽ đồng bộ xuyên suốt điện thoại & máy tính).
- **Side Story:** Bấm **🃏 Side Story** để xem hồ sơ 26 nhân vật, nghe giọng đọc tên nhân vật và mở link Side Story trong nhóm Facebook.

### Dành cho Admin (`/admin`)
- Đăng nhập bằng tài khoản có `role = 'admin'`, bấm nút **Kho data / Kho ảnh** trên Header để vào `/admin`:
  - **Lần đầu khởi tạo DB:** Bấm nút **`🚀 Đồng bộ JSON lên Supabase`** để đẩy toàn bộ dữ liệu từ `events.json` và `characters.json` lên Cloud.
  - **Tab Kho Cloudinary:** Kéo thả upload ảnh/nhạc `.ogg` vào đúng thư mục và copy link (hoặc xóa file thừa).
  - **Tab Tạo Story mới:** Tạo Event mới (kèm upload nhạc `.ogg`, Credits, Chapters, Cards) hoặc bấm **✏️ Sửa** các Event cũ và lưu trực tiếp lên web.
  - **Tab Side Story:** Chọn nhân vật để upload/gắn Voice `.ogg` đọc tên nhân vật và thêm/sửa/xóa từng thẻ Side Story.