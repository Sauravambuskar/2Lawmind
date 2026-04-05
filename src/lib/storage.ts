import { supabase } from "@/integrations/supabase/client";

const BUCKET = "legal-files";
const SUPABASE_URL = "https://wfwlfpnrwbqlajqxrxci.supabase.co";

/**
 * Extract the storage file path from either a full public URL or a relative path.
 */
export function extractFilePath(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http")) {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const idx = pathOrUrl.indexOf(marker);
    if (idx !== -1) {
      return decodeURIComponent(pathOrUrl.substring(idx + marker.length));
    }
    const signedMarker = `/storage/v1/object/sign/${BUCKET}/`;
    const sIdx = pathOrUrl.indexOf(signedMarker);
    if (sIdx !== -1) {
      const raw = pathOrUrl.substring(sIdx + signedMarker.length);
      return decodeURIComponent(raw.split("?")[0]);
    }
  }
  return pathOrUrl;
}

/**
 * Get a signed URL for a file in the legal-files bucket.
 * Handles both raw file paths and legacy public URLs.
 * Returns null on failure.
 */
export async function getSignedFileUrl(pathOrUrl: string): Promise<string | null> {
  if (!pathOrUrl) return null;
  const filePath = extractFilePath(pathOrUrl);
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 3600); // 1 hour
  if (error) {
    console.error("Failed to create signed URL:", error.message);
    return null;
  }
  return data.signedUrl;
}
