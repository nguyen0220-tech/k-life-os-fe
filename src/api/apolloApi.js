// src/api/apolloApi.js
import {
  ApolloClient,
  InMemoryCache,
  HttpLink,
  from,
  Observable,
  ApolloLink,
  ServerError,
  CombinedGraphQLErrors,
} from "@apollo/client";
import { ErrorLink } from "@apollo/client/link/error";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const httpLink = new HttpLink({
  uri: `${BASE_URL}/graphql`,
});

// 1. Middleware: đính kèm Access Token vào mọi request
const authMiddleware = new ApolloLink((operation, forward) => {
  const token = localStorage.getItem("accessToken");

  console.log(
    `%c[AuthMiddleware] → Gửi operation "${operation.operationName || "anonymous"}" | Token: ${
      token ? token.slice(0, 15) + "..." : "KHÔNG CÓ"
    }`,
    "color: #2196F3",
  );

  operation.setContext(({ headers = {} }) => ({
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : "",
    },
  }));

  return forward(operation);
});

// Biến cờ + hàng đợi để tránh gọi refresh nhiều lần song song
// khi có nhiều request 401 cùng lúc
let isRefreshing = false;
let pendingRequests = [];

const resolvePendingRequests = (newToken) => {
  console.log(
    `%c[TokenRefresh] 📬 Giải phóng ${pendingRequests.length} request đang chờ với token mới`,
    "color: #9C27B0",
  );
  pendingRequests.forEach((callback) => callback(newToken));
  pendingRequests = [];
};

// Hàm gọi API /api/auth/refresh để lấy Access Token mới
const callRefreshTokenAPI = async () => {
  console.time("[TokenRefresh] Thời gian refresh");
  console.log(
    "%c[TokenRefresh] 🚀 Bắt đầu gọi POST /api/auth/refresh ...",
    "color: #FF9800; font-weight: bold",
  );

  try {
    const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });

    console.log(
      `[TokenRefresh] ← Response status: ${response.status} ${response.statusText}`,
    );

    const result = await response.json();
    console.log("[TokenRefresh] ← Response body:", result);

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Refresh token đã hết hạn hoặc không hợp lệ",
      );
    }

    console.log(
      `%c[TokenRefresh] ✅ Thành công! Access Token mới: ${result.data.accessToken.slice(
        0,
        15,
      )}...`,
      "color: #4CAF50; font-weight: bold",
    );

    return result.data.accessToken;
  } catch (err) {
    console.error("[TokenRefresh] ❌ Lỗi trong quá trình refresh:", err);
    throw err;
  } finally {
    console.timeEnd("[TokenRefresh] Thời gian refresh");
  }
};

// 2. ErrorLink: bắt lỗi Unauthorized khi token hết hạn / chưa đăng nhập (Apollo Client 4 API)
const errorLink = new ErrorLink(({ error, operation, forward }) => {
  console.groupCollapsed(
    `%c[ErrorLink] ⚠️ Bắt được lỗi cho operation "${operation.operationName || "anonymous"}"`,
    "color: #F44336; font-weight: bold",
  );
  console.log("Loại lỗi:", error?.constructor?.name);
  console.log("Chi tiết lỗi:", error);
  if (ServerError.is(error)) {
    console.log("statusCode:", error.statusCode);
    console.log("bodyText:", error.bodyText);
  }
  if (CombinedGraphQLErrors.is(error)) {
    console.log("graphQLErrors:", error.errors);
  }
  console.groupEnd();

  // Bắt cả 2 trường hợp:
  //  - HTTP 401 (ServerError)
  //  - HTTP 200 nhưng body GraphQL có errors[].extensions.classification = "UNAUTHORIZED"
  const isHttp401 = ServerError.is(error) && error.statusCode === 401;
  const isGraphQLUnauthorized =
    CombinedGraphQLErrors.is(error) &&
    error.errors.some(
      (e) =>
        e.extensions?.classification === "UNAUTHORIZED" ||
        e.message === "Unauthorized",
    );

  const isUnauthorized = isHttp401 || isGraphQLUnauthorized;

  if (!isUnauthorized) {
    console.log(
      "%c[ErrorLink] ➡️ Không phải lỗi Unauthorized, bỏ qua, để lỗi đi tiếp bình thường.",
      "color: #999",
    );
    return; // để lỗi truyền tiếp bình thường
  }

  console.log(
    "%c[ErrorLink] 🛑 Unauthorized (token hết hạn hoặc chưa đăng nhập). Bắt đầu luồng refresh token...",
    "color: #E91E63; font-weight: bold",
  );

  return new Observable((observer) => {
    // Nếu đã có 1 request khác đang refresh, thì request này chỉ cần
    // xếp hàng chờ, không gọi refresh API thêm lần nữa
    if (isRefreshing) {
      console.log(
        `%c[ErrorLink] ⏳ Đang có refresh khác chạy, "${
          operation.operationName || "anonymous"
        }" xếp hàng chờ...`,
        "color: #FF9800",
      );

      pendingRequests.push((newToken) => {
        console.log(
          `[ErrorLink] 🔄 Retry "${operation.operationName || "anonymous"}" với token mới (từ hàng đợi)`,
        );
        const oldHeaders = operation.getContext().headers;
        operation.setContext({
          headers: { ...oldHeaders, authorization: `Bearer ${newToken}` },
        });
        forward(operation).subscribe({
          next: observer.next.bind(observer),
          error: observer.error.bind(observer),
          complete: observer.complete.bind(observer),
        });
      });
      return;
    }

    isRefreshing = true;
    console.log(
      "%c[ErrorLink] 🔒 Khoá isRefreshing = true, bắt đầu gọi refresh...",
      "color: #607D8B",
    );

    callRefreshTokenAPI()
      .then((newAccessToken) => {
        localStorage.setItem("accessToken", newAccessToken);
        console.log(
          "%c[ErrorLink] 💾 Đã lưu accessToken mới vào localStorage",
          "color: #4CAF50",
        );

        isRefreshing = false;
        resolvePendingRequests(newAccessToken);

        const oldHeaders = operation.getContext().headers;
        operation.setContext({
          headers: {
            ...oldHeaders,
            authorization: `Bearer ${newAccessToken}`,
          },
        });

        console.log(
          `%c[ErrorLink] 🔄 Retry lại operation "${
            operation.operationName || "anonymous"
          }" với token mới...`,
          "color: #3F51B5",
        );

        forward(operation).subscribe({
          next: (result) => {
            console.log(
              `%c[ErrorLink] ✅ Retry "${operation.operationName || "anonymous"}" thành công`,
              "color: #4CAF50",
            );
            observer.next(result);
          },
          error: (err) => {
            console.error(
              `[ErrorLink] ❌ Retry "${operation.operationName || "anonymous"}" vẫn lỗi:`,
              err,
            );
            observer.error(err);
          },
          complete: observer.complete.bind(observer),
        });
      })
      .catch((refreshError) => {
        isRefreshing = false;
        pendingRequests = []; // huỷ hết hàng đợi vì refresh đã fail

        console.error(
          "%c[ErrorLink] ❌ Refresh token thất bại:",
          "color: #F44336; font-weight: bold",
          refreshError.message,
        );
        console.log(
          "%c[ErrorLink] 🚪 Đăng xuất người dùng, chuyển hướng /login",
          "color: #F44336",
        );

        localStorage.removeItem("accessToken");
        localStorage.removeItem("username");
        // Tránh redirect lặp nếu đang ở trang login
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }

        observer.error(refreshError);
      });
  });
});

// 3. Khởi tạo Apollo Client hoàn chỉnh
export const client = new ApolloClient({
  link: from([errorLink, authMiddleware, httpLink]),
  cache: new InMemoryCache(),
});
