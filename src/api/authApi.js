// src/api/authApi.js

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
export async function login(username, password) {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-ID": getDeviceId(),
    },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "로그인에 실패했습니다.");
  }

  return result;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
export const API_ORIGIN = new URL(
  API_BASE_URL || window.location.origin,
  window.location.origin,
).origin;

const GOOGLE_AUTH_URL = `${API_BASE_URL}/oauth2/authorization/google`;

export function openGoogleLoginPopup() {
  const width = 480;
  const height = 640;
  const left = window.screenX + (window.outerWidth - width) / 2;
  const top = window.screenY + (window.outerHeight - height) / 2;

  return window.open(
    GOOGLE_AUTH_URL,
    "google-login",
    `width=${width},height=${height},left=${left},top=${top}`,
  );
}

export async function register(data) {
  const response = await fetch(`${BASE_URL}/api/auth/registry`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "회원가입에 실패했습니다.");
  }

  return result;
}

export const CHECK_EXISTING_TYPE = {
  username: "USERNAME",
  email: "EMAIL",
  phone: "PHONE",
};

export async function checkExisting(type, info) {
  const response = await fetch(`${BASE_URL}/api/auth/exists`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ type, info }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "중복 확인에 실패했습니다.");
  }

  // exist: true = 이미 사용중, false = 사용 가능
  return {
    available: !result.data.exist,
    message: result.message,
  };
}

export async function logout() {
  try {
    await fetch(`${BASE_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch (err) {
    console.error("로그아웃 API 호출 실패:", err);
  } finally {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("username");
    localStorage.removeItem("fullName");
  }
}

function getDeviceId() {
  let deviceId = localStorage.getItem("deviceId");
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem("deviceId", deviceId);
  }
  return deviceId;
}

export async function accountVerify(code) {
  const response = await fetch(
    `${BASE_URL}/api/auth/account-verification?code=${encodeURIComponent(code)}`,
    {
      method: "POST",
    },
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "계정 인증에 실패했습니다.");
  }

  return result;
}

export async function findAccount(email) {
  const response = await fetch(
    `${BASE_URL}/api/auth/find-username/request?email=${encodeURIComponent(email)}`,
    { method: "POST" },
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "계정을 찾을 수 없습니다.");
  }

  return result;
}

export async function verifyFindUsernameOtp(email, otp) {
  const response = await fetch(`${BASE_URL}/api/auth/find-username/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, otp }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "인증번호가 올바르지 않습니다.");
  }

  return result;
}

// find-password/request 는 @RequestBody FindPasswordRequest { username, email } 로 받습니다.
export async function requestFindPassword(username, email) {
  const response = await fetch(`${BASE_URL}/api/auth/find-password/request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, email }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "인증번호 발송에 실패했습니다.");
  }

  return result;
}

// 성공 시 result.data 에 비밀번호 재설정용 resetToken이 담겨서 옵니다.
export async function verifyFindPasswordOtp(email, otp) {
  const response = await fetch(`${BASE_URL}/api/auth/find-password/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, otp }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "인증번호가 올바르지 않습니다.");
  }

  return result;
}

export async function resetPassword(
  resetToken,
  newPassword,
  newPasswordConfirm,
) {
  const response = await fetch(`${BASE_URL}/api/auth/find-password/reset`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ resetToken, newPassword, newPasswordConfirm }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "비밀번호 재설정에 실패했습니다.");
  }

  return result;
}
