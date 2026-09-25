// components/jwt.js
// Giải mã phần payload của JWT (base64url) để đọc các claim như role, userId, username...

export function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length < 2) return null;

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );

    const decoded = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );

    return JSON.parse(decoded);
  } catch (err) {
    console.error("JWT decode 실패:", err);
    return null;
  }
}

// Helper tiện dùng ở nhiều nơi (ProtectedRoute, Header, v.v.)
export function getRoleFromToken(token) {
  const payload = decodeJwtPayload(token);
  return payload?.role || null;
}
