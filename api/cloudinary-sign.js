import crypto from "node:crypto";

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function getAuthenticatedUser(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return { ok: false, status: 401, message: "Bạn cần đăng nhập để tải file." };
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return { ok: false, status: 500, message: "Thiếu cấu hình Supabase." };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) {
    return { ok: false, status: 401, message: "Phiên đăng nhập không hợp lệ." };
  }
  const user = await userRes.json();

  const profileRes = await fetch(
    `${supabaseUrl}/rest/v1/profiles?id=eq.${user.id}&select=role`,
    {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const profiles = profileRes.ok ? await profileRes.json() : [];

  return {
    ok: true,
    user,
    role: profiles?.[0]?.role || "guest",
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  try {
    const auth = await getAuthenticatedUser(req);
    if (!auth.ok) {
      return sendJson(res, auth.status, { error: auth.message });
    }

    const cloudName =
      process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return sendJson(res, 500, {
        error: "Thiếu cấu hình CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET.",
      });
    }

    const body = await readJsonBody(req);
    const scope = body.scope === "admin" ? "admin" : "avatar";
    const timestamp = String(Math.floor(Date.now() / 1000));

    let paramsToSign = {};

    if (scope === "admin") {
      if (auth.role !== "admin") {
        return sendJson(res, 403, { error: "Chỉ Admin mới có quyền tải vào thư mục này." });
      }
      const folder = String(body.folder || "").trim();
      if (!folder.startsWith("web_sekai/")) {
        return sendJson(res, 400, { error: "Thư mục không hợp lệ." });
      }
      paramsToSign = {
        asset_folder: folder,
        timestamp,
      };
    } else {
      // Khóa cứng thư mục và tên file theo đúng user.id (tự ghi đè avatar cũ)
      paramsToSign = {
        asset_folder: "web_sekai/user_avatars",
        invalidate: "true",
        overwrite: "true",
        public_id: `avatar_${auth.user.id}`,
        timestamp,
      };
    }

    // Ký chữ ký SHA-1 chuẩn Cloudinary
    const sortedKeys = Object.keys(paramsToSign).sort();
    const stringToSign =
      sortedKeys.map((k) => `${k}=${paramsToSign[k]}`).join("&") + apiSecret;
    const signature = crypto
      .createHash("sha1")
      .update(stringToSign)
      .digest("hex");

    return sendJson(res, 200, {
      cloudName,
      apiKey,
      signature,
      params: paramsToSign,
    });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || "Lỗi tạo chữ ký." });
  }
}