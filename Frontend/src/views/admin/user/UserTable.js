import {
  Flex,
  Box,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Icon,
  Tr,
  Input,
  useColorModeValue,
  Button,
  useDisclosure,
  Checkbox,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Spinner,
} from '@chakra-ui/react';
import * as React from 'react';
import { 
  FiPlus, 
  FiFilter, 
  FiCheckSquare, 
  FiXSquare, 
  FiUserCheck, 
  FiUserX, 
  FiTrash2, 
  FiBell, 
  FiDownload 
} from 'react-icons/fi';
import { useToast } from '@chakra-ui/react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import axios from 'axios';
// Custom components
import Card from 'components/card/Card';
import Menu from 'components/menu/TableMenu';
import { IconButton } from '@chakra-ui/react';
import { MdCancel, MdCheckCircle } from 'react-icons/md';
import UserModal from './UserModal';
import UserFilterModal from './FilterModal';
import NotificationModal from './NotifModal';
import columnsIcon from './IconButton';
import { useLanguage } from 'contexts/LanguageContext';

const columnHelper = createColumnHelper();
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

const activateAccount = async (globalId, toast, tr) => {
  try {
      const token = localStorage.getItem('token');
      if (!token) {
          console.log('Authentication failed: No token found!');
          return;
      }

      const response = await axios.post(
          `${API_BASE_URL}/api/admin/users/activate/${globalId}`,
          {},
          {
              headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
              },
          },
      );

      if (response.status === 200) {
          toast({
              title: tr('Kích hoạt tài khoản thành công!', 'Account activated!'),
              description: tr(`Tài khoản có ID: ${globalId} đã được kích hoạt thành công.`, `Account with ID: ${globalId} has been successfully activated.`),
              status: 'success',
              duration: 2000,
              isClosable: true,
          });
      }
  } catch (error) {
      console.error('Error activating account:', error);
      toast({
          title: tr('Kích hoạt thất bại!', 'Activation failed!'),
          description: tr('Đã xảy ra lỗi khi kích hoạt tài khoản.', 'An error occurred while activating the account.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
      });
  }
};

const deactivateAccount = async (globalId, toast, tr) => {
  try {
      const token = localStorage.getItem('token');
      if (!token) {
          console.log('Authentication failed: No token found!');
          return;
      }

      const response = await axios.post(
          `${API_BASE_URL}/api/admin/users/deactivate/${globalId}`,
          {},
          {
              headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
              },
          },
      );

      if (response.status === 200) {
          toast({
              title: tr('Vô hiệu hóa tài khoản thành công!', 'Account deactivated!'),
              description: tr(`Tài khoản có ID: ${globalId} đã được vô hiệu hóa thành công.`, `Account with ID: ${globalId} has been successfully deactivated.`),
              status: 'success',
              duration: 2000,
              isClosable: true,
          });
      }
  } catch (error) {
      console.error('Error deactivating account:', error);
      toast({
          title: tr('Vô hiệu hóa thất bại!', 'Deactivation failed!'),
          description: tr('Đã xảy ra lỗi khi vô hiệu hóa tài khoản.', 'An error occurred while deactivating the account.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
      });
  }
};

const batchActivateAccounts = async (ids, toast, refreshData, tableData, tr) => {
  try {
      const token = localStorage.getItem('token');
      if (!token) {
          console.log('Authentication failed: No token found!');
          return false;
      }

      const filteredIds = ids.filter(id => {
          const user = tableData.find(user => user.id === id);
          return user && user.name !== 'admin';
      });

      if (filteredIds.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng hợp lệ!', 'No valid users selected!'),
              description: tr('Không thể kích hoạt tài khoản quản trị viên.', 'Cannot activate admin account.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return false;
      }

      const response = await axios.post(
          `${API_BASE_URL}/api/admin/users/batch/activate`,
          { ids: filteredIds },
          {
              headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
              },
          },
      );

      if (response.status === 200) {
          toast({
              title: tr('Kích hoạt tài khoản thành công!', 'Accounts activated!'),
              description: tr(`${filteredIds.length} tài khoản đã được kích hoạt thành công.`, `${filteredIds.length} accounts have been successfully activated.`),
              status: 'success',
              duration: 2000,
              isClosable: true,
          });
          refreshData();
          return true;
      }
  } catch (error) {
      console.error('Error batch activating accounts:', error);
      toast({
          title: tr('Kích hoạt hàng loạt thất bại!', 'Batch activation failed!'),
          description: tr('Đã xảy ra lỗi khi kích hoạt các tài khoản.', 'An error occurred while activating the accounts.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
      });
      return false;
  }
};

const batchDeactivateAccounts = async (ids, toast, refreshData, tableData, tr) => {
  try {
      const token = localStorage.getItem('token');
      if (!token) {
          console.log('Authentication failed: No token found!');
          return false;
      }

      const filteredIds = ids.filter(id => {
          const user = tableData.find(user => user.id === id);
          return user && user.name !== 'admin';
      });

      if (filteredIds.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng hợp lệ!', 'No valid users selected!'),
              description: tr('Không thể vô hiệu hóa tài khoản quản trị viên.', 'Cannot deactivate admin account.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return false;
      }

      const response = await axios.post(
          `${API_BASE_URL}/api/admin/users/batch/deactivate`,
          { ids: filteredIds },
          {
              headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
              },
          },
      );

      if (response.status === 200) {
          const { deactivatedCount = 0, failedIds = [] } = response.data || {};
          toast({
              title: tr('Vô hiệu hóa tài khoản thành công!', 'Accounts deactivated!'),
              description: failedIds.length > 0
                  ? tr(
                      `Đã vô hiệu hóa ${deactivatedCount} tài khoản, bỏ qua ${failedIds.length} tài khoản (được bảo vệ hoặc không tìm thấy).`,
                      `${deactivatedCount} accounts deactivated, ${failedIds.length} skipped (protected or not found).`
                    )
                  : tr(
                      `${deactivatedCount} tài khoản đã được vô hiệu hóa thành công.`,
                      `${deactivatedCount} accounts have been successfully deactivated.`
                    ),
              status: failedIds.length > 0 ? 'warning' : 'success',
              duration: 3000,
              isClosable: true,
          });
          refreshData();
          return true;
      }
  } catch (error) {
      console.error('Error batch deactivating accounts:', error);
      toast({
          title: tr('Vô hiệu hóa hàng loạt thất bại!', 'Batch deactivation failed!'),
          description: tr('Đã xảy ra lỗi khi vô hiệu hóa các tài khoản.', 'An error occurred while deactivating the accounts.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
      });
      return false;
  }
};

const batchDeleteAccounts = async (ids, toast, refreshData, tableData, tr) => {
  try {
      const token = localStorage.getItem('token');
      if (!token) {
          console.log('Authentication failed: No token found!');
          return false;
      }

      const filteredIds = ids.filter(id => {
          const user = tableData.find(user => user.id === id);
          return user && user.name !== 'admin';
      });

      if (filteredIds.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng hợp lệ!', 'No valid users selected!'),
              description: tr('Không thể xóa tài khoản quản trị viên.', 'Cannot delete admin account.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return false;
      }

      const response = await axios.post(
          `${API_BASE_URL}/api/admin/users/batch/delete`,
          { ids: filteredIds },
          {
              headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
              },
          },
      );

      if (response.status === 200) {
          toast({
              title: tr('Xóa tài khoản thành công!', 'Accounts deleted!'),
              description: tr(`${filteredIds.length} tài khoản đã được xóa thành công.`, `${filteredIds.length} accounts have been successfully deleted.`),
              status: 'success',
              duration: 2000,
              isClosable: true,
          });
          refreshData();
          return true;
      }
  } catch (error) {
      console.error('Error batch deleting accounts:', error);
      toast({
          title: tr('Xóa hàng loạt thất bại!', 'Batch deletion failed!'),
          description: tr('Đã xảy ra lỗi khi xóa các tài khoản.', 'An error occurred while deleting the accounts.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
      });
      return false;
  }
};

const exportToExcel = async (toast, tr) => {
  try {
      const token = localStorage.getItem('token');
      if (!token) {
          console.log('Authentication failed: No token found!');
          return;
      }

      const response = await axios.get(`${API_BASE_URL}/api/export/users`, {
          headers: {
              Authorization: `Bearer ${token}`,
          },
          responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'users.xlsx');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
          title: tr('Xuất dữ liệu thành công!', 'Export successful!'),
          description: tr('Danh sách người dùng đã được xuất ra tệp Excel.', 'Users have been exported to Excel.'),
          status: 'success',
          duration: 2000,
          isClosable: true,
      });
  } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast({
          title: tr('Xuất dữ liệu thất bại!', 'Export failed!'),
          description: tr('Đã xảy ra lỗi khi xuất dữ liệu ra Excel.', 'An error occurred while exporting to Excel.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
      });
  }
};

const toggleStatus = (id, accessor, setOriginalData, setData, tableData, toast, tr) => {
  const user = tableData.find(user => user.id === id);
  if (user && user.name === 'admin') {
      toast({
          title: tr('Thao tác bị chặn!', 'Action blocked!'),
          description: tr('Không thể thay đổi trạng thái tài khoản quản trị viên.', 'Cannot modify admin account status.'),
          status: 'warning',
          duration: 2000,
          isClosable: true,
      });
      return;
  }

  setOriginalData((prevData) =>
      prevData.map((item) =>
          item.id === id ? { ...item, [accessor]: !item[accessor] } : item,
      ),
  );

  setData((prevData) =>
      prevData.map((item) =>
          item.id === id ? { ...item, [accessor]: !item[accessor] } : item,
      ),
  );
};

const generateColumns = (
  columnsConfig,
  textColor,
  setData,
  setOriginalData,
  toggleStatus,
  toast,
  handleEdit,
  handleView,
  formData,
  selectedRows,
  setSelectedRows,
  tableData,
  tr,
  language,
) => {
  const translateResidentStatus = (val) => {
    switch (val) {
      case 'THUONGTRU':
        return tr('Thường trú', 'THUONGTRU');
      case 'TAMTRU':
        return tr('Tạm trú', 'TAMTRU');
      case 'TAMVANG':
        return tr('Tạm vắng', 'TAMVANG');
      default:
        return val;
    }
  };
  const translateRole = (val) => {
    switch (val) {
      case 'ADMIN':
        return tr('Quản trị viên', 'ADMIN');
      case 'USER':
        return tr('Người dùng', 'USER');
      default:
        return val;
    }
  };
  return [
      columnHelper.display({
          id: 'select',
          header: () => (
              <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">
                  {tr('Chọn', 'Select')}
              </Text>
          ),
          cell: ({ row }) => {
              const isAdmin = row.original.name === 'admin';
              // Defensive check to ensure selectedRows is an array
              const safeSelectedRows = Array.isArray(selectedRows) ? selectedRows : [];
              return (
                  <Checkbox
                      isChecked={safeSelectedRows.includes(row.original.id)}
                      onChange={() => {
                          if (isAdmin) {
                              toast({
                                  title: tr('Không thể chọn!', 'Selection blocked!'),
                                  description: tr('Không thể chọn tài khoản quản trị viên.', 'Cannot select admin account.'),
                                  status: 'warning',
                                  duration: 2000,
                                  isClosable: true,
                              });
                              return;
                          }
                          setSelectedRows((prev) => {
                              // Ensure prev is an array
                              const safePrev = Array.isArray(prev) ? prev : [];
                              return safePrev.includes(row.original.id)
                                  ? safePrev.filter((id) => id !== row.original.id)
                                  : [...safePrev, row.original.id];
                          });
                      }}
                      isDisabled={isAdmin}
                  />
              );
          },
      }),
      ...columnsConfig.map(({ Header, HeaderVi, accessor }) =>
          columnHelper.accessor(accessor, {
              id: accessor,
              header: () => (
                  <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">
                      {language === 'vi' && HeaderVi ? HeaderVi : Header}
                  </Text>
              ),
              cell: (info) => {
                  const row = info.row.original;
                  const cellValue = info.getValue();
                  const isAdmin = row.name === 'admin';

                  if (typeof cellValue === 'boolean') {
                      // Tài khoản cư dân tự đăng ký, chưa được duyệt
                      const pending = !cellValue && row.pendingApproval;
                      const statusLabel = cellValue
                          ? tr('Đã kích hoạt', 'Activated')
                          : pending
                              ? tr('Chờ duyệt', 'Pending approval')
                              : tr('Chưa kích hoạt', 'Unactivated');
                      return (
                          <Flex
                              align="center"
                              cursor={isAdmin ? 'not-allowed' : 'pointer'}
                              onClick={() => {
                                  if (isAdmin) {
                                      toast({
                                          title: tr('Thao tác bị chặn!', 'Action blocked!'),
                                          description: tr('Không thể thay đổi trạng thái tài khoản quản trị viên.', 'Cannot modify admin account status.'),
                                          status: 'warning',
                                          duration: 2000,
                                          isClosable: true,
                                      });
                                      return;
                                  }
                                  if (cellValue) {
                                      deactivateAccount(row.id, toast, tr);
                                  } else {
                                      activateAccount(row.id, toast, tr);
                                  }
                                  toggleStatus(row.id, accessor, setOriginalData, setData, tableData, toast, tr);
                              }}
                          >
                              <IconButton
                                  aria-label={statusLabel}
                                  icon={
                                      <Icon
                                          w="24px"
                                          h="24px"
                                          me="5px"
                                          color={cellValue ? 'green.500' : pending ? 'orange.400' : 'red.500'}
                                          as={cellValue ? MdCheckCircle : MdCancel}
                                      />
                                  }
                                  size="sm"
                                  variant="ghost"
                                  mr="8px"
                                  isDisabled={isAdmin}
                              />
                              <Text color={textColor} fontSize="sm" fontWeight="700">
                                  {statusLabel}
                              </Text>
                          </Flex>
                      );
                  }

                  let displayValue = cellValue;
                  if (accessor === 'status') displayValue = translateResidentStatus(cellValue);
                  if (accessor === 'role') displayValue = translateRole(cellValue);

                  return (
                      <Text color={textColor} fontSize="sm" fontWeight="700">
                          {displayValue}
                      </Text>
                  );
              },
          }),
      ),
      ...columnsIcon({ setData, toast, handleEdit, handleView, formData, tableData }),
  ];
};

export default function ColumnTable({ tableData, columnsConfig, refreshData }) {
  const { tr, language } = useLanguage();
  const [sorting, setSorting] = React.useState([]);
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const borderColor = useColorModeValue('gray.200', 'whiteAlpha.100');
  const toast = useToast();
  const [data, setData] = React.useState([]);
  const [originalData, setOriginalData] = React.useState([]);
  const [error, setError] = React.useState([]);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [isVisible, setIsVisible] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(true);
  const rowsPerPage = 5;
  const [idEdit, setIdEdit] = React.useState(0);
  const [mode, setMode] = React.useState('');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { isOpen: isFilterOpen, onOpen: onFilterOpen, onClose: onFilterClose } = useDisclosure();
  const [newUser, setNewUser] = React.useState({
      name: '',
      password: '',
      role: '',
      fullName: '',
      age: '',
      phone: '',
      email: '',
      status: '',
      apartmentNumbers: '',
  });
  const [selectedRows, setSelectedRows] = React.useState([]);
  const [isAllSelected, setIsAllSelected] = React.useState(false);
  const {
      isOpen: isActivateModalOpen,
      onOpen: onActivateModalOpen,
      onClose: onActivateModalClose,
  } = useDisclosure();
  const {
      isOpen: isDeactivateModalOpen,
      onOpen: onDeactivateModalOpen,
      onClose: onDeactivateModalClose,
  } = useDisclosure();
  const {
      isOpen: isDeleteModalOpen,
      onOpen: onDeleteModalOpen,
      onClose: onDeleteModalClose,
  } = useDisclosure();
  const {
      isOpen: isNotifyModalOpen,
      onOpen: onNotifyModalOpen,
      onClose: onNotifyModalClose,
  } = useDisclosure();
  const {
      isOpen: isNotificationModalOpen,
      onOpen: onNotificationModalOpen,
      onClose: onNotificationModalClose,
  } = useDisclosure();
  const [searchTerm, setSearchTerm] = React.useState('');

  // Debounce search term to prevent excessive filtering
  const debounce = (func, wait) => {
      let timeout;
      return (...args) => {
          clearTimeout(timeout);
          timeout = setTimeout(() => func(...args), wait);
      };
  };

  React.useEffect(() => {
      setIsLoading(true);
      if (Array.isArray(tableData) && tableData.length > 0) {
          setOriginalData(tableData);
          setData(tableData);
          setIsLoading(false);
      } else {
          console.warn('tableData is not an array or is empty, showing loading state');
          setIsLoading(true);
      }
  }, [tableData]);

  const handleFilterSuccess = (newData) => {
      setOriginalData(newData);
      setData(newData);
      setCurrentPage(1);
      setIsLoading(false);
  };

  const submitUserData = async (
      url,
      method,
      formData,
      expectedResponse,
      successTitle,
  ) => {
      setError([]);
      console.log(
          `${method === 'POST' ? 'Saving' : 'Editing'} user:`,
          JSON.stringify(formData),
      );

      const token = localStorage.getItem('token');

      try {
          const response = await fetch(url, {
              method,
              headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(formData),
          });

          const rawData = await response.text();
          console.log('Raw response:', rawData);

          if (response.status === 200) {
              toast({
                  title: successTitle,
                  status: 'success',
                  duration: 2000,
                  isClosable: true,
              });
              refreshData();
              onClose();
              return true;
          }

          let data;
          try {
              data = JSON.parse(rawData);
          } catch (jsonError) {
              data = { message: rawData };
          }

          if (!response.ok) {
              const errorMessages =
                  data && typeof data === 'object'
                      ? Object.values(data)
                      : [tr('Thao tác thất bại', 'Operation failed')];
              setError(errorMessages);
              return false;
          }
          return false;
      } catch (err) {
          console.error('Fetch Error:', err);
          let errorMessage = tr('Lỗi máy chủ, vui lòng thử lại sau.', 'Error in server, please try later.');
          if (
              err.message.includes('Failed to fetch') ||
              err.message.includes('NetworkError')
          ) {
              errorMessage = tr('Lỗi máy chủ, vui lòng thử lại sau.', 'Error in server, please try later.');
          } else {
              errorMessage = err.message;
          }

          if (errorMessage.includes(' | ')) {
              setError(errorMessage.split(' | '));
          } else {
              setError([errorMessage]);
          }
          return false;
      }
  };

  const handleSubmit = async (formData) => {
      const formattedData = {
          ...formData,
          apartmentNumbers: formData.apartmentNumbers
              ? formData.apartmentNumbers
                  .split(',')
                  .map((num) => num.trim())
                  .filter((num) => num)
              : null,
      };
      console.log('form = ', formattedData);
      if (mode === 'create') {
          return await submitUserData(
              `${API_BASE_URL}/api/admin/users/add`,
              'POST',
              formattedData,
              'User created successfully',
              tr('Tạo tài khoản thành công!', 'Creation Successful!'),
          );
      } else if (mode === 'edit') {
          if (formattedData.name === 'admin') {
              toast({
                  title: tr('Thao tác bị chặn!', 'Action blocked!'),
                  description: tr('Không thể chỉnh sửa tài khoản quản trị viên.', 'Cannot edit admin account.'),
                  status: 'warning',
                  duration: 2000,
                  isClosable: true,
              });
              return false;
          }
          return await submitUserData(
              `${API_BASE_URL}/api/admin/users/edit/${idEdit}`,
              'POST',
              formattedData,
              'User updated successfully',
              tr('Cập nhật thành công!', 'Updating Successful!'),
          );
      }
      return false;
  };

  const handleView = async (id) => {
      try {
          const token = localStorage.getItem('token');
          const response = await fetch(
              `${API_BASE_URL}/api/admin/users/resident-info/${id}`,
              {
                  method: 'GET',
                  headers: {
                      Authorization: `Bearer ${token}`,
                      'Content-Type': 'application/json',
                  },
              },
          );
          const rawData = await response.text();
          console.log('rawData from view = ', rawData);
          let data = JSON.parse(rawData);
          setNewUser({ ...data, status: data.status });
          setMode('view');
          onOpen();
      } catch (error) {
          console.error('Error viewing user:', error);
          toast({
              title: tr('Thất bại!', 'Failed!'),
              description: tr('Đã xảy ra lỗi khi xem thông tin người dùng.', 'An error occurred while viewing the user.'),
              status: 'error',
              duration: 2000,
              isClosable: true,
          });
      }
  };

  const handleEdit = async (id) => {
      try {
          const token = localStorage.getItem('token');
          const response = await fetch(
              `${API_BASE_URL}/api/admin/users/edit/${id}`,
              {
                  method: 'GET',
                  headers: {
                      Authorization: `Bearer ${token}`,
                      'Content-Type': 'application/json',
                  },
              },
          );
          const rawData = await response.json();
          console.log('rawData = ', rawData);
          let data = rawData.resident;
          if (data.name === 'admin') {
              toast({
                  title: tr('Thao tác bị chặn!', 'Action blocked!'),
                  description: tr('Không thể chỉnh sửa tài khoản quản trị viên.', 'Cannot edit admin account.'),
                  status: 'warning',
                  duration: 2000,
                  isClosable: true,
              });
              return;
          }
          setNewUser({ ...data, status: data.status });
          setMode('edit');
          setIdEdit(id);
          onOpen();
      } catch (error) {
          console.error('Error editing user:', error);
          toast({
              title: tr('Thất bại!', 'Failed!'),
              description: tr('Đã xảy ra lỗi khi chỉnh sửa người dùng.', 'An error occurred while editing the user.'),
              status: 'error',
              duration: 2000,
              isClosable: true,
          });
      }
  };

  // Debounced search handler
  const debouncedSetSearch = React.useCallback(
      debounce((value) => {
          setSearchTerm(value);
          setCurrentPage(1);
      }, 300),
      [],
  );

  React.useEffect(() => {
      setIsLoading(true);
      if (Array.isArray(tableData)) {
          setOriginalData(tableData);
          setData(tableData);
          setIsLoading(false);
      } else {
          console.warn('tableData is not an array, skipping update');
          setIsLoading(false);
      }
  }, [tableData]);

  const toggleStatusHandler = (id, accessor) =>
      toggleStatus(id, accessor, setOriginalData, setData, tableData, toast, tr);

  const handleToggleSelectAll = () => {
      if (isAllSelected) {
          setSelectedRows([]);
          setIsAllSelected(false);
      } else {
          const validRows = data.filter(row => row.name !== 'admin').map(row => row.id);
          setSelectedRows(validRows);
          setIsAllSelected(true);
          if (data.some(row => row.name === 'admin')) {
              toast({
                  title: tr('Giới hạn chọn!', 'Selection limited!'),
                  description: tr('Không thể chọn tài khoản quản trị viên.', 'Admin account cannot be selected.'),
                  status: 'warning',
                  duration: 2000,
                  isClosable: true,
              });
          }
      }
  };

  const handleBatchActivate = async () => {
      if (selectedRows.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng nào!', 'No users selected!'),
              description: tr('Vui lòng chọn ít nhất một người dùng để kích hoạt.', 'Please select at least one user to activate.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return;
      }
      onActivateModalOpen();
  };

  const confirmBatchActivate = async () => {
      const success = await batchActivateAccounts(selectedRows, toast, refreshData, tableData, tr);
      if (success) {
          setSelectedRows([]);
          onActivateModalClose();
      }
  };

  const handleBatchDeactivate = async () => {
      if (selectedRows.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng nào!', 'No users selected!'),
              description: tr('Vui lòng chọn ít nhất một người dùng để vô hiệu hóa.', 'Please select at least one user to deactivate.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return;
      }
      onDeactivateModalOpen();
  };

  const confirmBatchDeactivate = async () => {
      const success = await batchDeactivateAccounts(selectedRows, toast, refreshData, tableData, tr);
      if (success) {
          setSelectedRows([]);
          onDeactivateModalClose();
      }
  };

  const handleBatchDelete = async () => {
      if (selectedRows.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng nào!', 'No users selected!'),
              description: tr('Vui lòng chọn ít nhất một người dùng để xóa.', 'Please select at least one user to delete.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return;
      }
      onDeleteModalOpen();
  };

  const confirmBatchDelete = async () => {
      const success = await batchDeleteAccounts(selectedRows, toast, refreshData, tableData, tr);
      if (success) {
          setSelectedRows([]);
          onDeleteModalClose();
      }
  };

  const handleBatchNotify = async () => {
      if (selectedRows.length === 0) {
          toast({
              title: tr('Chưa chọn người dùng nào!', 'No users selected!'),
              description: tr('Vui lòng chọn ít nhất một người dùng để gửi thông báo.', 'Please select at least one user to notify.'),
              status: 'warning',
              duration: 2000,
              isClosable: true,
          });
          return;
      }
      onNotifyModalOpen();
  };

  const handleConfirmNotify = () => {
      localStorage.setItem('ids', JSON.stringify(selectedRows));
      onNotifyModalClose();
      onNotificationModalOpen();
  };

  const columns = generateColumns(
      columnsConfig,
      textColor,
      setData,
      setOriginalData,
      toggleStatusHandler,
      toast,
      handleEdit,
      handleView,
      newUser,
      selectedRows,
      setSelectedRows,
      tableData,
      tr,
      language,
  );

  const filteredData = React.useMemo(() => {
      if (searchTerm.trim() === '') {
          return originalData;
      }
      return originalData.filter((item) =>
          Object.values(item).some((value) =>
              String(value).toLowerCase().includes(searchTerm.toLowerCase()),
          ),
      );
  }, [searchTerm, originalData]);

  const table = useReactTable({
      data: filteredData,
      columns,
      state: { sorting },
      onSortingChange: setSorting,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
  });

  const totalPages = Math.ceil(table.getRowModel().rows.length / rowsPerPage);
  const paginatedRows = table
      .getRowModel()
      .rows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
      <Card
          flexDirection="column"
          w="100%"
          px="0px"
          overflowX="auto"
      >
          <Flex px="25px" mb="8px" justifyContent="space-between" align="center">
              <Text
                  color={textColor}
                  fontSize="22px"
                  fontWeight="700"
                  lineHeight="100%"
              >
                  {tr('Danh sách tài khoản người dùng', 'User Account Table')}
              </Text>
              <Flex align="center" gap="10px">
                  <Text
                      color={textColor}
                      fontSize="17px"
                      fontWeight="700"
                      lineHeight="100%"
                      mr="8px"
                  >
                      {tr('Xuất dữ liệu', 'Export to')}
                  </Text>
                  <Menu />
              </Flex>
          </Flex>

          <Flex px="25px" mb="12px" justifyContent="space-between" align="center">
              <Flex align="center" gap="8px" flexWrap="wrap">
                  <Button
                      leftIcon={<FiPlus />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={() => {
                          onOpen();
                          setMode('create');
                          setNewUser({
                              name: '',
                              password: '',
                              role: '',
                              fullName: '',
                              age: '',
                              phone: '',
                              email: '',
                              status: '',
                              apartmentNumbers: '',
                          });
                      }}
                  >
                      {tr('Tạo tài khoản', 'New Account')}
                  </Button>
                  <Button
                      leftIcon={<FiFilter />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={onFilterOpen}
                  >
                      {tr('Bộ lọc', 'Filter')}
                  </Button>
                  <Button
                      leftIcon={isAllSelected ? <FiXSquare /> : <FiCheckSquare />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={handleToggleSelectAll}
                  >
                      {isAllSelected ? tr('Bỏ chọn tất cả', 'Deselect All') : tr('Chọn tất cả', 'Select All')}
                  </Button>
                  <Button
                      leftIcon={<FiUserCheck />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={handleBatchActivate}
                  >
                      {tr('Kích hoạt', 'Activate')}
                  </Button>
                  <Button
                      leftIcon={<FiUserX />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={handleBatchDeactivate}
                  >
                      {tr('Vô hiệu hóa', 'Deactivate')}
                  </Button>
                  <Button
                      leftIcon={<FiTrash2 />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={handleBatchDelete}
                  >
                      {tr('Xóa', 'Delete')}
                  </Button>
                  <Button
                      leftIcon={<FiBell />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={handleBatchNotify}
                  >
                      {tr('Thông báo', 'Notify')}
                  </Button>
                  <Button
                      leftIcon={<FiDownload />}
                      variant="darkBrand"
                      color="white"
                      fontSize="sm"
                      fontWeight="500"
                      borderRadius="10px"
                      px="15px"
                      py="5px"
                      onClick={() => exportToExcel(toast, tr)}
                  >
                      {tr('Xuất Excel', 'Export')}
                  </Button>
              </Flex>
              <Box w={{ base: '100%', md: '300px' }}>
                  <Input
                      placeholder={tr('Tìm kiếm theo tên đăng nhập...', 'Search by username...')}
                      onChange={(e) => debouncedSetSearch(e.target.value)}
                      size="sm"
                      bg="whiteAlpha.800"
                      borderRadius="8px"
                      _placeholder={{ color: 'gray.500' }}
                  />
              </Box>
          </Flex>

          {isVisible && (
              <>
                  {isLoading || !tableData || tableData.length === 0 ? (
                      <Flex justify="center" align="center" py="20px">
                          <Spinner
                              thickness="4px"
                              speed="0.65s"
                              emptyColor="gray.200"
                              color="blue.500"
                              size="xl"
                          />
                      </Flex>
                  ) : (
                      <>
                          <Table variant="simple" color="gray.500" mb="24px" mt="12px">
                              <Thead>
                                  {table.getHeaderGroups().map((headerGroup) => (
                                      <Tr key={headerGroup.id}>
                                          {headerGroup.headers.map((header) => (
                                              <Th
                                                  key={header.id}
                                                  pe="10px"
                                                  borderColor={borderColor}
                                                  cursor="pointer"
                                                  onClick={header.column.getToggleSortingHandler()}
                                              >
                                                  <Flex
                                                      justifyContent="space-between"
                                                      align="center"
                                                      fontSize={{ sm: '10px', lg: '12px' }}
                                                      color="gray.400"
                                                  >
                                                      {flexRender(
                                                          header.column.columnDef.header,
                                                          header.getContext(),
                                                      )}
                                                  </Flex>
                                              </Th>
                                          ))}
                                      </Tr>
                                  ))}
                              </Thead>
                              <Tbody>
                                  {paginatedRows.map((row) => (
                                      <Tr key={row.id}>
                                          {row.getVisibleCells().map((cell) => (
                                              <Td
                                                  key={cell.id}
                                                  fontSize={{ sm: '14px' }}
                                                  minW={{ sm: '150px', md: '200px', lg: 'auto' }}
                                                  borderColor="transparent"
                                              >
                                                  {flexRender(
                                                      cell.column.columnDef.cell,
                                                      cell.getContext(),
                                                  )}
                                              </Td>
                                          ))}
                                      </Tr>
                                  ))}
                              </Tbody>
                          </Table>
                          <Flex justifyContent="center" mt={4} mb={4}>
                              <Button
                                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                  isDisabled={currentPage === 1}
                                  mr={2}
                                  size="sm"
                                  variant="outline"
                              >
                                  {tr('Trước', 'Previous')}
                              </Button>
                              {[...Array(totalPages)].map((_, index) => (
                                  <Button
                                      key={index + 1}
                                      onClick={() => setCurrentPage(index + 1)}
                                      variant={currentPage === index + 1 ? 'solid' : 'outline'}
                                      mx={1}
                                      size="sm"
                                  >
                                      {index + 1}
                                  </Button>
                              ))}
                              <Button
                                  onClick={() =>
                                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                                  }
                                  isDisabled={currentPage === totalPages}
                                  ml={2}
                                  size="sm"
                                  variant="outline"
                              >
                                  {tr('Sau', 'Next')}
                              </Button>
                          </Flex>
                      </>
                  )}
              </>
          )}

          <UserModal
              isOpen={isOpen}
              onClose={onClose}
              userData={newUser}
              mode={mode}
              onSubmit={handleSubmit}
              error={error}
          />

          <UserFilterModal
              isOpen={isFilterOpen}
              onClose={onFilterClose}
              onFilterSuccess={handleFilterSuccess}
          />

          <Modal isOpen={isActivateModalOpen} onClose={onActivateModalClose}>
              <ModalOverlay />
              <ModalContent>
                  <ModalHeader>{tr('Xác nhận kích hoạt', 'Confirm Activation')}</ModalHeader>
                  <ModalCloseButton />
                  <ModalBody>
                      {tr(
                        `Bạn có chắc chắn muốn kích hoạt ${selectedRows.length} người dùng không?`,
                        `Are you sure you want to activate ${selectedRows.length} users?`
                      )}
                  </ModalBody>
                  <ModalFooter>
                      <Button variant="ghost" mr={3} onClick={onActivateModalClose}>
                          {tr('Hủy', 'Cancel')}
                      </Button>
                      <Button
                          bg="gray.700"
                          color="white"
                          onClick={confirmBatchActivate}
                      >
                          {tr('Kích hoạt', 'Activate')}
                      </Button>
                  </ModalFooter>
              </ModalContent>
          </Modal>

          <Modal isOpen={isDeactivateModalOpen} onClose={onDeactivateModalClose}>
              <ModalOverlay />
              <ModalContent>
                  <ModalHeader>{tr('Xác nhận vô hiệu hóa', 'Confirm Deactivation')}</ModalHeader>
                  <ModalCloseButton />
                  <ModalBody>
                      {tr(
                        `Bạn có chắc chắn muốn vô hiệu hóa ${selectedRows.length} người dùng không? Các tài khoản bị vô hiệu hóa sẽ không thể đăng nhập và sẽ bị gỡ khỏi căn hộ.`,
                        `Are you sure you want to deactivate ${selectedRows.length} users? Deactivated accounts cannot sign in and are removed from their apartments.`
                      )}
                  </ModalBody>
                  <ModalFooter>
                      <Button variant="ghost" mr={3} onClick={onDeactivateModalClose}>
                          {tr('Hủy', 'Cancel')}
                      </Button>
                      <Button
                          bg="gray.700"
                          color="white"
                          onClick={confirmBatchDeactivate}
                      >
                          {tr('Vô hiệu hóa', 'Deactivate')}
                      </Button>
                  </ModalFooter>
              </ModalContent>
          </Modal>

          <Modal isOpen={isDeleteModalOpen} onClose={onDeleteModalClose}>
              <ModalOverlay />
              <ModalContent>
                  <ModalHeader>{tr('Xác nhận xóa', 'Confirm Deletion')}</ModalHeader>
                  <ModalCloseButton />
                  <ModalBody>
                      {tr(
                        `Bạn có chắc chắn muốn xóa ${selectedRows.length} người dùng không?`,
                        `Are you sure you want to delete ${selectedRows.length} users?`
                      )}
                  </ModalBody>
                  <ModalFooter>
                      <Button variant="ghost" mr={3} onClick={onDeleteModalClose}>
                          {tr('Hủy', 'Cancel')}
                      </Button>
                      <Button
                          bg="gray.700"
                          color="white"
                          onClick={confirmBatchDelete}
                      >
                          {tr('Xóa', 'Delete')}
                      </Button>
                  </ModalFooter>
              </ModalContent>
          </Modal>

          <Modal isOpen={isNotifyModalOpen} onClose={onNotifyModalClose}>
              <ModalOverlay />
              <ModalContent>
                  <ModalHeader>{tr('Xác nhận gửi thông báo', 'Confirm Notification')}</ModalHeader>
                  <ModalCloseButton />
                  <ModalBody>
                      {tr(
                        `Bạn có chắc chắn muốn gửi thông báo đến ${selectedRows.length} người dùng không?`,
                        `Are you sure you want to send notifications to ${selectedRows.length} users?`
                      )}
                  </ModalBody>
                  <ModalFooter>
                      <Button variant="ghost" mr={3} onClick={onNotifyModalClose}>
                          {tr('Hủy', 'Cancel')}
                      </Button>
                      <Button
                          bg="gray.700"
                          color="white"
                          onClick={handleConfirmNotify}
                      >
                          {tr('Gửi thông báo', 'Notify')}
                      </Button>
                  </ModalFooter>
              </ModalContent>
          </Modal>

          <NotificationModal
              isOpen={isNotificationModalOpen}
              onClose={() => {
                  onNotificationModalClose();
                  setSelectedRows([]);
              }}
              tableData={tableData}
          />
      </Card>
  );
}