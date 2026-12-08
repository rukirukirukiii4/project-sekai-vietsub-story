import { supabase } from "./supabase";

// Cache danh sách file theo từng folder trên Cloudinary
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

export async function uploadToCloudinary(file, folder) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Thiếu VITE_CLOUDINARY_CLOUD_NAME hoặc VITE_CLOUDINARY_UPLOAD_PRESET trong .env!"
    );
  }

  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", uploadPreset);
  if (folder) fd.append("asset_folder", folder);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    { method: "POST", body: fd }
  );
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data?.error?.message || `Lỗi upload ${file.name}`);
  }

  const normalized = {
    asset_id: data.asset_id,
    public_id: data.public_id,
    resource_type: data.resource_type || "image",
    display_name: data.display_name || data.original_filename || file.name,
    format: data.format,
    width: data.width,
    height: data.height,
    duration: data.duration || null,
    bytes: data.bytes,
    secure_url: data.secure_url,
    created_at: data.created_at,
  };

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