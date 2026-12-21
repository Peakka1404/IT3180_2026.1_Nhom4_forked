import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Avatar,
  Button,
  Flex,
  Icon,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Text,
  useColorModeValue,
  useColorMode,
} from '@chakra-ui/react';
import { jwtDecode } from 'jwt-decode';
import { FaTrash, FaCheckCircle, FaCheck } from 'react-icons/fa';
import { CgSpinner } from 'react-icons/cg';
// Custom Components
import { SearchBar } from 'components/navbar/searchBar/SearchBar';
import { SidebarResponsive } from 'components/sidebar/Sidebar';
import { VietnamFlag, UkFlag } from 'components/icons/FlagIcons';
import PropTypes from 'prop-types';
// Assets
import { MdNotificationsNone } from 'react-icons/md';
import { IoMdMoon, IoMdSunny } from 'react-icons/io';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@chakra-ui/react';
import routes from 'routes';
import { useLanguage } from 'contexts/LanguageContext';
import { notificationText } from 'utils/notificationText';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

export default function HeaderLinks(props) {
  const { secondary } = props;
  const { colorMode, toggleColorMode } = useColorMode();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const toast = useToast();

  // Chakra Color Mode
  const navbarIcon = useColorModeValue('gray.400', 'white');
  let menuBg = useColorModeValue('white', 'navy.800');
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const textColorBrand = useColorModeValue('brand.700', 'brand.400');
  const borderColor = useColorModeValue('#E6ECFA', 'rgba(135, 140, 189, 0.3)');
  const ethBg = useColorModeValue('secondaryGray.300', 'navy.900');
  const shadow = useColorModeValue(
    '14px 17px 40px 4px rgba(112, 144, 176, 0.18)',
    '14px 17px 40px 4px rgba(112, 144, 176, 0.06)',
  );
  const unreadNotifBg = useColorModeValue('gray.100', 'navy.700');
  const notifHoverBg = useColorModeValue('gray.50', 'whiteAlpha.200');
  const readNotifTextColor = useColorModeValue('gray.600', 'gray.300');
  const notifDateColor = useColorModeValue('gray.500', 'gray.400');
  const activeLangBg = useColorModeValue('gray.100', 'whiteAlpha.200');

  // Extract current user info from JWT token
  const { currentUser, userRole } = useMemo(() => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const decoded = jwtDecode(token);
        const username =
          decoded.sub || decoded.username || decoded.name || '';
        const role =
          decoded.role || decoded?.authorities?.[0]?.authority || null;
        return { currentUser: username, userRole: role };
      }
    } catch (error) {
      console.error('Invalid token:', error);
    }
    return { currentUser: '', userRole: null };
  }, []);

  const displayName = currentUser || t('navbar.guest');

  // Notification state
  const [notifications, setNotifications] = useState({
    unreadNotifications: [],
    readNotifications: [],
    unreadCount: 0,
  });
  const [deletingIds, setDeletingIds] = useState({});
  const [markAllStatus, setMarkAllStatus] = useState('idle');

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/notifications/check`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();

      // Check for new notifications
      const newUnread = data.unreadNotifications.filter(
        (newNotif) =>
          !notifications.unreadNotifications.some(
            (oldNotif) => oldNotif.id === newNotif.id,
          ),
      );
      if (newUnread.length > 0) {
        toast({
          title: t('navbar.newNotifications', { count: newUnread.length }),
          status: 'info',
          duration: 3000,
          isClosable: true,
        });
      }

      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }, [notifications.unreadNotifications, toast, t]);

  // Initial fetch and polling
  useEffect(() => {
    fetchNotifications();

    // Poll every 3 minutes (180,000 ms)
    const interval = setInterval(fetchNotifications, 180000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Handle mark all read
  const handleMarkAllRead = async () => {
    setMarkAllStatus('processing');
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      await fetch(`${API_BASE_URL}/api/notifications/mark-as-read`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Update UI: Move all unread to read
      setNotifications((prev) => ({
        unreadNotifications: [],
        readNotifications: [
          ...prev.unreadNotifications,
          ...prev.readNotifications,
        ],
        unreadCount: 0,
      }));

      setMarkAllStatus('success');
      toast({
        title: t('navbar.markedAllRead'),
        status: 'success',
        duration: 2000,
        isClosable: true,
      });

      setTimeout(() => {
        setMarkAllStatus('idle');
      }, 2000);
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      setMarkAllStatus('idle');
      toast({
        title: t('navbar.markAllReadError'),
        status: 'error',
        duration: 2000,
        isClosable: true,
      });
    }
  };

  // Handle delete notification
  const handleDeleteNotification = async (id, event) => {
    event.stopPropagation();
    setDeletingIds((prev) => ({ ...prev, [id]: 'deleting' }));

    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(
        `${API_BASE_URL}/api/notifications/delete/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) throw new Error('Failed to delete notification');

      setDeletingIds((prev) => ({ ...prev, [id]: 'success' }));
      setTimeout(() => {
        setNotifications((prev) => ({
          unreadNotifications: prev.unreadNotifications.filter(
            (n) => n.id !== id,
          ),
          readNotifications: prev.readNotifications.filter((n) => n.id !== id),
          unreadCount: prev.unreadNotifications.some((n) => n.id === id)
            ? prev.unreadCount - 1
            : prev.unreadCount,
        }));
        setDeletingIds((prev) => {
          const newState = { ...prev };
          delete newState[id];
          return newState;
        });
      }, 1000);

      toast({
        title: t('navbar.notificationDeleted'),
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting notification:', error);
      setDeletingIds((prev) => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
      toast({
        title: t('navbar.notificationDeleteError'),
        status: 'error',
        duration: 2000,
        isClosable: true,
      });
    }
  };

  const handleNotificationClick = async (notification, event) => {
    event.stopPropagation();

    const { id, linkHeader, linkAPI } = notification;
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/notifications/mark-as-read/${id}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) throw new Error('Failed to mark notification as read');

      setNotifications((prev) => {
        const notif = prev.unreadNotifications.find((n) => n.id === id);
        if (!notif) return prev;
        return {
          unreadNotifications: prev.unreadNotifications.filter(
            (n) => n.id !== id,
          ),
          readNotifications: [
            ...prev.readNotifications,
            { ...notif, read: true },
          ],
          unreadCount: prev.unreadCount - 1,
        };
      });

      if (linkHeader && linkAPI) {
        toast({
          title: t('navbar.redirectingTo', { target: linkHeader }),
          status: 'info',
          duration: 2000,
          isClosable: true,
        });

        setTimeout(() => {
          navigate(linkAPI);
        }, 2000);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      toast({
        title: t('navbar.notificationReadError'),
        status: 'error',
        duration: 2000,
        isClosable: true,
      });

      if (linkHeader && linkAPI) {
        toast({
          title: t('navbar.redirectingTo', { target: linkHeader }),
          status: 'info',
          duration: 2000,
          isClosable: true,
        });

        setTimeout(() => {
          navigate(linkAPI);
        }, 2000);
      }
    }
  };

  const handleProfileClick = () => {
    if (userRole === 'ROLE_ADMIN') {
      navigate('/admin/profile');
    } else {
      navigate('/user/profile-user');
    }
  };

  const handleLogout = async () => {
    try {
      toast({
        title: t('navbar.logoutSuccess'),
        description: t('navbar.logoutRedirect'),
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
      setTimeout(() => {
        const savedLang = localStorage.getItem('app_language');
        localStorage.clear();
        if (savedLang) {
          localStorage.setItem('app_language', savedLang);
        }
        navigate('/auth/sign-in');
      }, 2000);
    } catch (error) {
      console.error('Logout Error:', error);
    }
  };

  return (
    <Flex
      w={{ sm: '100%', md: 'auto' }}
      alignItems="center"
      flexDirection="row"
      bg={menuBg}
      flexWrap={secondary ? { base: 'wrap', md: 'nowrap' } : 'unset'}
      p="10px"
      borderRadius="30px"
      boxShadow={shadow}
    >
      <SearchBar
        mb={() => {
          if (secondary) {
            return { base: '10px', md: 'unset' };
          }
          return 'unset';
        }}
        me="10px"
        borderRadius="30px"
      />
      <Flex
        bg={ethBg}
        display={secondary ? 'flex' : 'none'}
        borderRadius="30px"
        ms="auto"
        p="6px"
        align="center"
        me="6px"
      ></Flex>
      <SidebarResponsive routes={routes} />
      <Menu>
        <MenuButton
          p="0px"
          position="relative"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          h="24px"
          lineHeight="0"
        >
          <Icon
            as={MdNotificationsNone}
            color={navbarIcon}
            w="18px"
            h="18px"
            me="10px"
          />
          {notifications.unreadCount > 0 && (
            <Flex
              position="absolute"
              top="-3px"
              right="4px"
              bg="red.500"
              borderRadius="full"
              w="16px"
              h="16px"
              align="center"
              justify="center"
            >
              <Text fontSize="xs" color="white">
                {notifications.unreadCount}
              </Text>
            </Flex>
          )}
        </MenuButton>
        <MenuList
          boxShadow={shadow}
          p="20px"
          borderRadius="20px"
          bg={menuBg}
          border="none"
          mt="22px"
          me={{ base: '30px', md: 'unset' }}
          minW={{ base: 'unset', md: '400px', xl: '450px' }}
          maxW={{ base: '360px', md: 'unset' }}
        >
          <Flex w="100%" mb="20px" justify="space-between" align="center">
            <Text fontSize="md" fontWeight="600" color={textColor}>
              {t('navbar.notifications')}
            </Text>
            {notifications.unreadCount > 0 && (
              <Flex align="center" onClick={handleMarkAllRead} cursor="pointer">
                <Text
                  fontSize="sm"
                  fontWeight="500"
                  color={textColorBrand}
                  mr="8px"
                >
                  {t('navbar.markAllRead')}
                </Text>
                <Icon
                  as={
                    markAllStatus === 'processing'
                      ? CgSpinner
                      : markAllStatus === 'success'
                      ? FaCheckCircle
                      : null
                  }
                  color={markAllStatus === 'success' ? 'green.500' : 'gray.500'}
                  w="16px"
                  h="16px"
                  animation={
                    markAllStatus === 'processing'
                      ? 'spin 1s linear infinite'
                      : undefined
                  }
                />
              </Flex>
            )}
          </Flex>
          <Flex flexDirection="column" maxH="300px" overflowY="auto">
            {notifications.unreadNotifications.length === 0 &&
              notifications.readNotifications.length === 0 && (
                <Text fontSize="sm" color="gray.500">
                  {t('navbar.noNotifications')}
                </Text>
              )}
            {notifications.unreadNotifications.map((notification) => (
              <MenuItem
                key={notification.id}
                _hover={{ bg: notifHoverBg }}
                _focus={{ bg: notifHoverBg }}
                px="14px"
                py="8px"
                borderRadius="8px"
                mb="5px"
                bg={unreadNotifBg}
                position="relative"
                onClick={(e) => handleNotificationClick(notification, e)}
              >
                <Flex direction="column" pr="24px">
                  <Text fontSize="sm" fontWeight="600" color={textColor}>
                    {notificationText(notification.message, language)}
                  </Text>
                  <Text fontSize="xs" color={notifDateColor}>
                    {new Date(notification.createdAt).toLocaleString()}
                  </Text>
                </Flex>
                <Icon
                  as={
                    deletingIds[notification.id] === 'deleting'
                      ? CgSpinner
                      : deletingIds[notification.id] === 'success'
                      ? FaCheckCircle
                      : FaTrash
                  }
                  color={
                    deletingIds[notification.id] === 'success'
                      ? 'green.500'
                      : 'gray.500'
                  }
                  w="16px"
                  h="16px"
                  position="absolute"
                  right="14px"
                  top="50%"
                  transform="translateY(-50%)"
                  cursor="pointer"
                  onClick={(e) => handleDeleteNotification(notification.id, e)}
                  animation={
                    deletingIds[notification.id] === 'deleting'
                      ? 'spin 1s linear infinite'
                      : undefined
                  }
                />
              </MenuItem>
            ))}
            {notifications.readNotifications.map((notification) => (
              <MenuItem
                key={notification.id}
                _hover={{ bg: notifHoverBg }}
                _focus={{ bg: notifHoverBg }}
                bg="transparent"
                px="14px"
                py="8px"
                borderRadius="8px"
                mb="5px"
                position="relative"
                onClick={(e) => handleNotificationClick(notification, e)}
              >
                <Flex direction="column" pr="24px">
                  <Text fontSize="sm" color={readNotifTextColor}>
                    {notificationText(notification.message, language)}
                  </Text>
                  <Text fontSize="xs" color={notifDateColor}>
                    {new Date(notification.createdAt).toLocaleString()}
                  </Text>
                </Flex>
                <Icon
                  as={
                    deletingIds[notification.id] === 'deleting'
                      ? CgSpinner
                      : deletingIds[notification.id] === 'success'
                      ? FaCheckCircle
                      : FaTrash
                  }
                  color={
                    deletingIds[notification.id] === 'success'
                      ? 'green.500'
                      : 'gray.500'
                  }
                  w="16px"
                  h="16px"
                  position="absolute"
                  right="14px"
                  top="50%"
                  transform="translateY(-50%)"
                  cursor="pointer"
                  onClick={(e) => handleDeleteNotification(notification.id, e)}
                  animation={
                    deletingIds[notification.id] === 'deleting'
                      ? 'spin 1s linear infinite'
                      : undefined
                  }
                />
              </MenuItem>
            ))}
          </Flex>
        </MenuList>
      </Menu>

      {/* Language Switcher Menu (replaces Horizon Info menu) */}
      <Menu>
        <MenuButton
          p="0px"
          me="10px"
          h="24px"
          lineHeight="0"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          aria-label={t('navbar.language')}
        >
          {language === 'vi' ? (
            <VietnamFlag h="14px" w="21px" />
          ) : (
            <UkFlag h="14px" w="21px" />
          )}
        </MenuButton>
        <MenuList
          boxShadow={shadow}
          p="0px"
          mt="22px"
          me={{ base: '30px', md: 'unset' }}
          borderRadius="20px"
          bg={menuBg}
          border="none"
          minW="200px"
        >
          <Flex w="100%" mb="0px">
            <Text
              ps="20px"
              pt="16px"
              pb="10px"
              w="100%"
              borderBottom="1px solid"
              borderColor={borderColor}
              fontSize="sm"
              fontWeight="700"
              color={textColor}
            >
              {t('navbar.language')}
            </Text>
          </Flex>
          <Flex flexDirection="column" p="10px">
            <MenuItem
              _hover={{ bg: notifHoverBg }}
              _focus={{ bg: notifHoverBg }}
              bg={language === 'vi' ? activeLangBg : 'transparent'}
              borderRadius="8px"
              px="14px"
              py="8px"
              mb="4px"
              onClick={() => setLanguage('vi')}
            >
              <Flex w="100%" align="center" justify="space-between">
                <Flex align="center">
                  <VietnamFlag h="16px" w="24px" me="10px" />
                  <Text
                    fontSize="sm"
                    fontWeight={language === 'vi' ? '700' : '500'}
                    color={textColor}
                  >
                    Tiếng Việt
                  </Text>
                </Flex>
                {language === 'vi' && (
                  <Icon as={FaCheck} w="12px" h="12px" color={textColorBrand} />
                )}
              </Flex>
            </MenuItem>
            <MenuItem
              _hover={{ bg: notifHoverBg }}
              _focus={{ bg: notifHoverBg }}
              bg={language === 'en' ? activeLangBg : 'transparent'}
              borderRadius="8px"
              px="14px"
              py="8px"
              onClick={() => setLanguage('en')}
            >
              <Flex w="100%" align="center" justify="space-between">
                <Flex align="center">
                  <UkFlag h="16px" w="24px" me="10px" />
                  <Text
                    fontSize="sm"
                    fontWeight={language === 'en' ? '700' : '500'}
                    color={textColor}
                  >
                    English
                  </Text>
                </Flex>
                {language === 'en' && (
                  <Icon as={FaCheck} w="12px" h="12px" color={textColorBrand} />
                )}
              </Flex>
            </MenuItem>
          </Flex>
        </MenuList>
      </Menu>

      <Button
        variant="no-hover"
        bg="transparent"
        p="0px"
        minW="unset"
        minH="unset"
        h="24px"
        w="max-content"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        onClick={toggleColorMode}
      >
        <Icon
          me="10px"
          h="18px"
          w="18px"
          color={navbarIcon}
          as={colorMode === 'light' ? IoMdMoon : IoMdSunny}
        />
      </Button>
      <Menu>
        <MenuButton p="0px">
          <Avatar
            _hover={{ cursor: 'pointer' }}
            color="white"
            name={displayName}
            bg="#11047A"
            size="sm"
            w="40px"
            h="40px"
          />
        </MenuButton>
        <MenuList
          boxShadow={shadow}
          p="0px"
          mt="10px"
          borderRadius="20px"
          bg={menuBg}
          border="none"
        >
          <Flex w="100%" mb="0px">
            <Text
              ps="20px"
              pt="16px"
              pb="10px"
              w="100%"
              borderBottom="1px solid"
              borderColor={borderColor}
              fontSize="sm"
              fontWeight="700"
              color={textColor}
            >
              👋 {displayName}
            </Text>
          </Flex>
          <Flex flexDirection="column" p="10px">
            <MenuItem
              _hover={{ bg: notifHoverBg }}
              _focus={{ bg: notifHoverBg }}
              borderRadius="8px"
              px="14px"
              onClick={handleProfileClick}
            >
              <Text fontSize="sm">{t('navbar.profileSettings')}</Text>
            </MenuItem>
            <MenuItem
              _hover={{ bg: notifHoverBg }}
              _focus={{ bg: notifHoverBg }}
              borderRadius="8px"
              px="14px"
            >
              <Text fontSize="sm">{t('navbar.newsletterSettings')}</Text>
            </MenuItem>
            <MenuItem
              _hover={{ bg: notifHoverBg }}
              _focus={{ bg: notifHoverBg }}
              color="red.400"
              borderRadius="8px"
              px="14px"
              onClick={handleLogout}
            >
              <Text fontSize="sm">{t('navbar.logout')}</Text>
            </MenuItem>
          </Flex>
        </MenuList>
      </Menu>
    </Flex>
  );
}

HeaderLinks.propTypes = {
  variant: PropTypes.string,
  fixed: PropTypes.bool,
  secondary: PropTypes.bool,
  onOpen: PropTypes.func,
};

// Add CSS for spinning animation
const styles = `
  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;

// Inject styles
const styleSheet = document.createElement('style');
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);
