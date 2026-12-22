import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@chakra-ui/react";

// Trang chủ của từng vai trò: người dùng vào nhầm khu vực sẽ được đưa về đây
const HOME_BY_ROLE = {
  ROLE_ADMIN: "/admin/data-tables",
  ROLE_USER: "/user/profile",
};

/**
 * Chặn trang khi chưa đăng nhập / phiên hết hạn.
 * Nếu truyền requiredRole, chỉ hiển thị khi token đúng vai trò đó
 * (US23: cư dân không vào được trang quản trị).
 */
const AuthGuard = ({ children, requiredRole }) => {
  const navigate = useNavigate();
  const toast = useToast();

  const token = localStorage.getItem("token");
  const payload = decodeToken(token);
  const expired = !payload || isTokenExpired(payload);
  const wrongRole = !expired && requiredRole && payload.role !== requiredRole;

  useEffect(() => {
    const checkAuth = () => {
      const current = decodeToken(localStorage.getItem("token"));
      if (!current || isTokenExpired(current)) {
        toast({
          title: "Your login session is outdated!",
          description: "Please login again!",
          status: "warning",
          duration: 3000,
          isClosable: true,
        });
        navigate("/auth/sign-in", { replace: true });
        return;
      }
      if (requiredRole && current.role !== requiredRole) {
        navigate(HOME_BY_ROLE[current.role] || "/auth/sign-in", { replace: true });
      }
    };

    checkAuth();
    const interval = setInterval(checkAuth, 60000); // Kiểm tra mỗi phút
    return () => clearInterval(interval); // Cleanup khi unmount
  }, [navigate, toast, requiredRole]);

  // Không render trang (và không gọi API của trang) khi chưa đủ quyền
  if (expired || wrongRole) return null;
  return children;
};

export default AuthGuard;

const decodeToken = (token) => {
  if (!token) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch (e) {
    return null; // Token không hợp lệ
  }
};

// 🔹 Hàm kiểm tra token hết hạn
const isTokenExpired = (payload) => !payload.exp || payload.exp * 1000 < Date.now();
