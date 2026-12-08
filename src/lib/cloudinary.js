import { supabase } from "./supabase";

const folderCache = {};

async function getSupabaseToken() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token || "";
}

export function getCachedFolder(folder) {
  return folderCache[folder] || null;
}

export async function fetchCloudinaryFolder(
  folder,
  { force = false, cursor = "" } = {}
) {
  if (!force && !cursor && folderCache[folder]) {
    return folderCache[folder];
  }

  const token = await getSupabaseToken();
  let url = `/api/cloudinary-assets?folder=${encodeURIComponent(folder)}`;
  if (cursor) url += `&next_cursor=${encodeURIComponent(cursor)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Không tải được danh sách từ Cloudinary.");
  }

  const incoming = data.resources || [];
  const nextState = {
    items: cursor
      ? [...(folderCache[folder]?.items || []), ...incoming]
      : incoming,
    nextCursor: data.next_cursor || null,
  };

  folderCache[folder] = nextState;
  return nextState;
}

async function performSignedUpload(fileOrBlob, signBody, filename = "upload.webp") {
  const token = await getSupabaseToken();
  const signRes = await fetch("/api/cloudinary-sign", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(signBody),
  });

  const signData = await signRes.json();
  if (!signRes.ok) {
    throw new Error(signData.error || "Không xin được chữ ký upload.");
  }

  const fd = new FormData();
  if (fileOrBlob instanceof Blob && !(fileOrBlob instanceof File)) {
    fd.append("file", fileOrBlob, filename);
  } else {
    fd.append("file", fileOrBlob);
  }
  fd.append("api_key", signData.apiKey);
  fd.append("signature", signData.signature);

  Object.entries(signData.params).forEach(([key, val]) => {
    fd.append(key, String(val));
  });

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${signData.cloudName}/auto/upload`,
    { method: "POST", body: fd }
  );
  const data = await uploadRes.json();

  if (!uploadRes.ok) {
    throw new Error(data?.error?.message || "Upload thất bại.");
  }

  return {
    asset_id: data.asset_id,
    public_id: data.public_id,
    resource_type: data.resource_type || "image",
    display_name: data.display_name || data.original_filename || filename,
    format: data.format,
    width: data.width,
    height: data.height,
    duration: data.duration || null,
    bytes: data.bytes,
    secure_url: data.secure_url,
    created_at: data.created_at,
  };
}

// Signed Upload cho User Avatar (tự ghi đè avatar cũ của chính user)
export async function uploadUserAvatar(fileOrBlob) {
  return performSignedUpload(fileOrBlob, { scope: "avatar" }, "avatar.webp");
}

// Signed Upload cho Admin vào các thư mục web_sekai/...
export async function uploadToCloudinary(file, folder) {
  const normalized = await performSignedUpload(file, {
    scope: "admin",
    folder,
  });

  if (folder && folderCache[folder]) {
    folderCache[folder] = {
      ...folderCache[folder],
      items: [normalized, ...folderCache[folder].items],
    };
  }

  return normalized;
}

export async function deleteCloudinaryAsset(
  publicId,
  resourceType = "image",
  folder = ""
) {
  const token = await getSupabaseToken();
  const res = await fetch(
    `/api/cloudinary-assets?public_id=${encodeURIComponent(
      publicId
    )}&resource_type=${resourceType}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Xóa thất bại.");
  }

  if (folder && folderCache[folder]) {
    folderCache[folder] = {
      ...folderCache[folder],
      items: folderCache[folder].items.filter((a) => a.public_id !== publicId),
    };
  }
}