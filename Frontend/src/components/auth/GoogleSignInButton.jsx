import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Icon, Text, useToast } from '@chakra-ui/react';
import { FcGoogle } from 'react-icons/fc';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { useLanguage } from 'contexts/LanguageContext';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;
const GSI_SRC = 'https://accounts.google.com/gsi/client';

// Tải thư viện Google Identity Services một lần cho cả ứng dụng
let gsiPromise;
const loadGoogleScript = () => {
  if (window.google && window.google.accounts && window.google.accounts.id) {
    return Promise.resolve();
  }
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gsiPromise = undefined;
        reject(new Error('Không tải được thư viện đăng nhập Google'));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
};

/**
 * Nút "Đăng nhập với Google".
 * - mode="signin": đăng nhập vào tài khoản BlueMoon có cùng email, rồi chuyển trang theo vai trò.
 * - mode="signup": chỉ lấy email và họ tên từ Google để điền sẵn vào form đăng ký (onProfile).
 * Client ID lấy từ backend (GET /api/auth/google/client-id), nên chỉ cần cấu hình GOOGLE_CLIENT_ID ở backend.
 */
export default function GoogleSignInButton({ mode = 'signin', onProfile }) {
  const { tr, language } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const buttonRef = useRef(null);
  // Giữ hàm onProfile mới nhất mà không làm vẽ lại nút Google mỗi lần form render
  const onProfileRef = useRef(onProfile);
  useEffect(() => {
    onProfileRef.current = onProfile;
  }, [onProfile]);
  const [clientId, setClientId] = useState(null); // null: đang tải, '': chưa cấu hình
  const [loadError, setLoadError] = useState('');

  const handleCredential = useCallback(
    async (response) => {
      const credential = response && response.credential;
      if (!credential) return;

      if (mode === 'signup') {
        try {
          const profile = jwtDecode(credential);
          if (onProfileRef.current) {
            onProfileRef.current({ email: profile.email || '', name: profile.name || '' });
          }
          toast({
            title: tr('Đã lấy thông tin từ Google', 'Filled in from Google'),
            description: tr('Hãy điền các mục còn lại rồi bấm Đăng ký.', 'Fill in the remaining fields, then sign up.'),
            status: 'info',
            duration: 3000,
            isClosable: true,
          });
        } catch (e) {
          toast({ title: tr('Không đọc được thông tin Google', 'Could not read Google profile'), status: 'error', isClosable: true });
        }
        return;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential }),
        });
        const raw = await res.text();
        if (!res.ok) {
          let message = raw;
          try {
            message = JSON.parse(raw).message || raw;
          } catch (e) {
            // phản hồi không phải JSON: giữ nguyên chữ
          }
          throw new Error(message || tr('Đăng nhập Google thất bại', 'Google sign-in failed'));
        }
        const token = raw.trim();
        localStorage.setItem('token', token);
        const payload = jwtDecode(token);
        toast({
          title: tr('Đăng nhập thành công!', 'Login successful!'),
          status: 'success',
          duration: 1500,
          isClosable: true,
        });
        if (payload.role === 'ROLE_ADMIN') {
          navigate('/admin/data-tables');
        } else {
          navigate('/user/profile');
        }
      } catch (err) {
        toast({
          title: tr('Không đăng nhập được bằng Google', 'Google sign-in failed'),
          description: err.message,
          status: 'error',
          duration: 6000,
          isClosable: true,
        });
      }
    },
    [mode, navigate, toast, tr],
  );

  // Lấy Client ID từ backend
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/api/auth/google/client-id`)
      .then((res) => (res.ok ? res.json() : { enabled: false, clientId: '' }))
      .then((data) => {
        if (!cancelled) setClientId(data && data.enabled ? data.clientId : '');
      })
      .catch(() => {
        if (!cancelled) setClientId('');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Vẽ nút chính chủ của Google khi đã có Client ID
  useEffect(() => {
    if (!clientId) return undefined;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return;
        window.google.accounts.id.initialize({ client_id: clientId, callback: handleCredential });
        buttonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: mode === 'signup' ? 'signup_with' : 'signin_with',
          locale: language === 'en' ? 'en' : 'vi',
          width: Math.min(buttonRef.current.offsetWidth || 360, 400),
        });
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, handleCredential, mode, language]);

  if (clientId === '' || loadError) {
    return (
      <Box mb="26px">
        <Button
          w="100%"
          fontSize="sm"
          py="15px"
          h="50px"
          borderRadius="16px"
          isDisabled
          leftIcon={<Icon as={FcGoogle} w="20px" h="20px" />}
        >
          {mode === 'signup'
            ? tr('Đăng ký với Google', 'Sign up with Google')
            : tr('Đăng nhập với Google', 'Sign in with Google')}
        </Button>
        <Text mt="6px" fontSize="xs" color="gray.500">
          {loadError ||
            tr(
              'Đăng nhập Google chưa được cấu hình (thiếu GOOGLE_CLIENT_ID ở backend).',
              'Google sign-in is not configured (GOOGLE_CLIENT_ID missing on the backend).',
            )}
        </Text>
      </Box>
    );
  }

  return <Box ref={buttonRef} mb="26px" minH="44px" w="100%" display="flex" justifyContent="center" />;
}
