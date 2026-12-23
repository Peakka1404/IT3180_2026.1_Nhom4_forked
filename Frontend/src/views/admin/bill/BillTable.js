import { formatDate, formatMoney } from 'utils/vnFormat';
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
    Spinner,
    Checkbox,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    Select,
  } from '@chakra-ui/react';
  import * as React from 'react';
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
  import { FiPlus, FiFilter, FiDownload, FiCheckSquare, FiXSquare, FiEdit } from 'react-icons/fi';
  import BillModal from './BillModal';
  import BillFilterModal from './FilterModal'; // Assumed to exist, similar to ApartmentFilterModal
  import columnsBillIcon from './IconButton';
  import UserListModal from './UserListModal';
  import { useLanguage } from 'contexts/LanguageContext';
  
  const columnHelper = createColumnHelper();
  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;
  
  const activateAccount = async (globalId, toast, tr) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('Authentication failed: No token found!');
      }
  
      const response = await axios.post(
        `${API_BASE_URL}/admin/activate/${globalId}`,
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
  
  const toggleStatus = (id, accessor, setOriginalData, setData) => {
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
    toggleStatus,
    toast,
    handleEdit,
    handleView,
    selectedRows,
    setSelectedRows,
    tr,
    language,
  ) => {
    const translateBillStatus = (val) => {
      switch (val) {
        case 'PAID':
          return tr('Đã thanh toán', 'PAID');
        case 'UNPAID':
          return tr('Chưa thanh toán', 'UNPAID');
        case 'OVERDUE':
          return tr('Quá hạn', 'OVERDUE');
        default:
          return val;
      }
    };
    const translateBillType = (val) => {
      switch (val) {
        case 'FIXED_COST':
          return tr('Phí cố định', 'FIXED_COST');
        case 'SERVICE_COST':
          return tr('Phí dịch vụ', 'SERVICE_COST');
        case 'CONTRIBUTION':
          return tr('Đóng góp', 'CONTRIBUTION');
        case 'ELECTRICITY':
          return tr('Tiền điện', 'ELECTRICITY');
        case 'WATER':
          return tr('Tiền nước', 'WATER');
        case 'OTHER':
          return tr('Khác', 'OTHER');
        default:
          return val;
      }
    };
    return [
      {
        id: 'select',
        header: () => (
          <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">
            {tr('Chọn', 'Select')}
          </Text>
        ),
        cell: ({ row }) => (
          <Checkbox
            isChecked={selectedRows.includes(row.original.id)}
            onChange={(e) => {
              if (e.target.checked) {
                setSelectedRows([...selectedRows, row.original.id]);
              } else {
                setSelectedRows(selectedRows.filter((id) => id !== row.original.id));
              }
            }}
          />
        ),
      },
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
  
            if (typeof cellValue === 'boolean') {
              return (
                <Flex
                  align="center"
                  cursor="pointer"
                  onClick={() => {
                    toggleStatus(row.id, accessor);
                    activateAccount(row.id, toast, tr);
                  }}
                >
                  <IconButton
                    aria-label={cellValue ? tr('Đã kích hoạt', 'Activated') : tr('Chưa kích hoạt', 'Unactivated')}
                    icon={
                      <Icon
                        w="24px"
                        h="24px"
                        me="5px"
                        color={cellValue ? 'green.500' : 'red.500'}
                        as={cellValue ? MdCheckCircle : MdCancel}
                      />
                    }
                    size="sm"
                    variant="ghost"
                    mr="8px"
                  />
                  <Text color={textColor} fontSize="sm" fontWeight="700">
                    {cellValue ? tr('Đã kích hoạt', 'Activated') : tr('Chưa kích hoạt', 'Unactivated')}
                  </Text>
                </Flex>
              );
            }
  
            let displayValue = cellValue;
            if (accessor === 'status') displayValue = translateBillStatus(cellValue);
            if (accessor === 'billType') displayValue = translateBillType(cellValue);
            if (accessor === 'dueDate' || accessor === 'createdAt') displayValue = formatDate(cellValue);
            if (accessor === 'amount') displayValue = formatMoney(cellValue);

            return (
              <Text color={textColor} fontSize="sm" fontWeight="700">
                {displayValue}
              </Text>
            );
          },
        }),
      ),
      ...columnsBillIcon({ setData, toast, handleEdit, handleView }),
    ];
  };
  
  export default function ColumnTable({ tableData, columnsConfig, refreshData }) {
    const { tr, language } = useLanguage();
    const [userList, setUserList] = React.useState([]);
    const [isUserListOpen, setUserListOpen] = React.useState(false);
    const [sorting, setSorting] = React.useState([]);
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const borderColor = useColorModeValue('gray.200', 'whiteAlpha.100');
    const toast = useToast();
    const [data, setData] = React.useState([]);
    const [originalData, setOriginalData] = React.useState([]);
    const [error, setError] = React.useState('');
    const [currentPage, setCurrentPage] = React.useState(1);
    const [isVisible, setIsVisible] = React.useState(true);
    const [isLoading, setIsLoading] = React.useState(true);
    const rowsPerPage = 5;
    const [idEdit, setIdEdit] = React.useState(0);
    const [mode, setMode] = React.useState('');
    const { isOpen, onOpen, onClose } = useDisclosure();
    const { isOpen: isFilterOpen, onOpen: onFilterOpen, onClose: onFilterClose } = useDisclosure();
    const { isOpen: isStatusModalOpen, onOpen: onStatusModalOpen, onClose: onStatusModalClose } = useDisclosure();
    const [selectedRows, setSelectedRows] = React.useState([]);
    const [selectedStatus, setSelectedStatus] = React.useState('');
    const [searchTerm, setSearchTerm] = React.useState('');
    const [isAllSelected, setIsAllSelected] = React.useState(false);
  
    const [newUser, setNewUser] = React.useState({
      name: '',
      password: '',
      role: '',
      fullName: '',
      age: '',
      gender: '',
      phone: '',
      email: '',
      apartmentId: '',
    });
  
    // Debounce search term
    const debounce = (func, wait) => {
      let timeout;
      return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
      };
    };
  
    const handleFilterSuccess = (newData) => {
      setOriginalData(newData);
      setData(newData);
      setCurrentPage(1);
      setIsLoading(false);
    };

    const handleExport = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('Authentication failed: No token found!');
        }

        const response = await fetch(`${API_BASE_URL}/api/admin/export/bills`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to export bills');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'bills.xlsx';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        toast({
          title: tr('Xuất dữ liệu thành công!', 'Export Successful!'),
          description: tr('Dữ liệu khoản thu đã được xuất ra tệp Excel.', 'The bill data has been exported to an Excel file.'),
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
      } catch (error) {
        console.error('Error exporting bills:', error);
        toast({
          title: tr('Xuất dữ liệu thất bại!', 'Export Failed!'),
          description: tr('Đã xảy ra lỗi khi xuất dữ liệu khoản thu.', 'An error occurred while exporting the bill data.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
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
        `${method === 'POST' ? 'Saving' : 'Editing'} bill:`,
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
  
        if (rawData === expectedResponse) {
          toast({
            title: successTitle,
            status: 'success',
            duration: 2000,
            isClosable: true,
          });
  
          refreshData();
          onClose();
          return;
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
              : [tr('Thao tác khoản thu thất bại', 'Bill operation failed')];
          setError(errorMessages);
          return;
        }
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
      }
    };
  
    const handleSubmit = async (formData) => {
      setIsLoading(true);
      if (mode === 'create') {
        await submitUserData(
          `${API_BASE_URL}/api/admin/bills`,
          'POST',
          formData,
          'Bill added successfully',
          tr('Tạo khoản thu thành công!', 'Creation Successful!'),
        );
      } else if (mode === 'edit') {
        await submitUserData(
          `${API_BASE_URL}/api/admin/bills/edit/${idEdit}`,
          'PUT',
          formData,
          'Bill updated successfully',
          tr('Cập nhật khoản thu thành công!', 'Updating Successful!'),
        );
      }
      setIsLoading(false);
    };
  
    const handleView = async (id) => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `${API_BASE_URL}/api/admin/bills/${id}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );
        const rawData = await response.text();
        console.log('rawData = ', rawData);
        let data = JSON.parse(rawData);
        setNewUser(data);
        setMode('view');
        onOpen();
      } catch (error) {
        console.error('Error viewing bill:', error);
        toast({
          title: tr('Thất bại!', 'Failed!'),
          description: tr('Đã xảy ra lỗi khi xem khoản thu.', 'An error occurred while viewing the bill.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    };
  
    const handleEdit = async (id) => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `${API_BASE_URL}/api/admin/bills/${id}`,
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
        setNewUser(rawData);
        setMode('edit');
        setIdEdit(id);
        onOpen();
      } catch (error) {
        console.error('Error editing bill:', error);
        toast({
          title: tr('Thất bại!', 'Failed!'),
          description: tr('Đã xảy ra lỗi khi tải thông tin khoản thu.', 'An error occurred while editing the bill.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    };
  
    const handleToggleSelectAll = () => {
      if (isAllSelected) {
        setSelectedRows([]);
        setIsAllSelected(false);
      } else {
        setSelectedRows(data.map((item) => item.id));
        setIsAllSelected(true);
      }
    };
  
    const handleSetStatus = async () => {
      if (!selectedRows.length) {
        toast({
          title: tr('Chưa chọn khoản thu nào!', 'No bills selected!'),
          description: tr('Vui lòng chọn ít nhất một khoản thu để cập nhật trạng thái.', 'Please select at least one bill to update status.'),
          status: 'warning',
          duration: 2000,
          isClosable: true,
        });
        return;
      }
      onStatusModalOpen();
    };
  
    const handleStatusSubmit = async () => {
      if (!selectedStatus) {
        toast({
          title: tr('Chưa chọn trạng thái!', 'No status selected!'),
          description: tr('Vui lòng chọn trạng thái cần cập nhật.', 'Please select a status to update.'),
          status: 'warning',
          duration: 2000,
          isClosable: true,
        });
        return;
      }
  
      setIsLoading(true);
      try {
        const token = localStorage.getItem('token');
        const response = await axios.post(
          `${API_BASE_URL}/api/bills/batch-update-status`,
          {
            ids: selectedRows,
            status: selectedStatus,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );
  
        if (response.status === 200) {
          toast({
            title: tr('Cập nhật trạng thái thành công!', 'Status Updated!'),
            description: tr(
              `Đã cập nhật trạng thái cho ${selectedRows.length} khoản thu thành ${selectedStatus}.`,
              `Status for ${selectedRows.length} bills updated to ${selectedStatus}.`
            ),
            status: 'success',
            duration: 2000,
            isClosable: true,
          });
  
          setData((prevData) =>
            prevData.map((item) =>
              selectedRows.includes(item.id) ? { ...item, status: selectedStatus } : item,
            ),
          );
          setOriginalData((prevData) =>
            prevData.map((item) =>
              selectedRows.includes(item.id) ? { ...item, status: selectedStatus } : item,
            ),
          );
          setSelectedRows([]);
          onStatusModalClose();
          refreshData();
        }
      } catch (error) {
        console.error('Error updating status:', error);
        toast({
          title: tr('Cập nhật thất bại!', 'Update Failed!'),
          description: tr('Đã xảy ra lỗi khi cập nhật trạng thái.', 'An error occurred while updating the status.'),
          status: 'error',
          duration: 2000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    };
  
    // Debounced search handler
    const debouncedSetSearchTerm = React.useCallback(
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
      toggleStatus(id, accessor, setOriginalData, setData);
  
    const columns = React.useMemo(
      () =>
        generateColumns(
          columnsConfig,
          textColor,
          setData,
          toggleStatusHandler,
          toast,
          handleEdit,
          handleView,
          selectedRows,
          setSelectedRows,
          tr,
          language,
        ),
      [columnsConfig, textColor, selectedRows, tr, language],
    );
  
    // Lọc theo ô tìm kiếm: nội dung, số căn hộ, loại khoản thu hoặc trạng thái
    const filteredData = React.useMemo(() => {
      const keyword = searchTerm.trim().toLowerCase();
      if (!keyword) return data;
      return data.filter((bill) =>
        [bill.description, bill.apartmentNumber, bill.billType, bill.status]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword)),
      );
    }, [data, searchTerm]);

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
  
    const maxPageNumbers = 5;
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + maxPageNumbers - 1);
    const pageNumbers = [];
    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }
  
    return (
      <Card
        flexDirection="column"
        w="100%"
        px="0px"
        overflowX="auto"
      >
        <Flex px="25px" mb="8px" justifyContent="space-between" align="center">
          <Flex align="center">
            <Text
              color={textColor}
              fontSize="22px"
              fontWeight="700"
              lineHeight="100%"
              mr="12px"
            >
              {tr('Danh sách khoản thu', 'Bill Table')}
            </Text>
          </Flex>
          <Flex align="center">
            <Text
              color={textColor}
              fontSize="17px"
              fontWeight="700"
              lineHeight="100%"
              mr="12px"
            >
              {tr('Xuất dữ liệu', 'Export to')}
            </Text>
            <Menu />
          </Flex>
        </Flex>
        <Flex px="25px" mb="8px" justifyContent="space-between" align="center">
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
                  gender: '',
                  phone: '',
                  email: '',
                  apartmentId: '',
                });
              }}
            >
              {tr('Tạo khoản thu', 'New Bill')}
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
              leftIcon={<FiDownload />}
              variant="darkBrand"
              color="white"
              fontSize="sm"
              fontWeight="500"
              borderRadius="10px"
              px="15px"
              py="5px"
              onClick={handleExport}
            >
              {tr('Xuất Excel', 'Export')}
            </Button>
          </Flex>
          <Box w={{ base: '100%', md: '300px' }}>
            <Input
              placeholder={tr('Tìm kiếm theo mô tả, căn hộ, loại...', 'Search by description, apartment, type...')}
              onChange={(e) => debouncedSetSearchTerm(e.target.value)}
              size="md"
              bg="whiteAlpha.800"
              borderRadius="8px"
              _placeholder={{ color: 'gray.500' }}
            />
          </Box>
        </Flex>
  
        {isVisible && (
          <>
            {isLoading || !tableData || tableData.length === 0 ? (
              <Flex
                justify="center"
                align="center"
                py="20px"
                minH="200px"
                flexDirection="column"
                gap="4"
              >
                <Spinner
                  thickness="4px"
                  speed="0.65s"
                  emptyColor="gray.200"
                  color="blue.500"
                  size="xl"
                />
                <Text color={textColor} fontSize="md">
                  {tr('Đang tải dữ liệu khoản thu...', 'Loading bill data...')}
                </Text>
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
                    variant="outline"
                    size="sm"
                  >
                    {tr('Trước', 'Previous')}
                  </Button>
                  {pageNumbers.map((page) => (
                    <Button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      variant={currentPage === page ? 'solid' : 'outline'}
                      mx={1}
                      size="sm"
                    >
                      {page}
                    </Button>
                  ))}
                  <Button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    isDisabled={currentPage === totalPages}
                    ml={2}
                    variant="outline"
                    size="sm"
                  >
                    {tr('Sau', 'Next')}
                  </Button>
                </Flex>
              </>
            )}
          </>
        )}
  
        <BillModal
          isOpen={isOpen}
          onClose={onClose}
          userData={newUser}
          mode={mode}
          onSubmit={handleSubmit}
          error={error}
        />
        <UserListModal
          isOpen={isUserListOpen}
          onClose={() => setUserListOpen(false)}
          users={userList}
        />
        <BillFilterModal
          isOpen={isFilterOpen}
          onClose={onFilterClose}
          onFilterSuccess={handleFilterSuccess}
        />
        <Modal isOpen={isStatusModalOpen} onClose={onStatusModalClose}>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>{tr('Cập nhật trạng thái khoản thu', 'Setup Bill Status')}</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <Text mb={4}>
                {tr(
                  `Bạn đang cập nhật trạng thái cho ${selectedRows.length} khoản thu.`,
                  `You are setting up status for ${selectedRows.length} bill(s).`
                )}
              </Text>
              <Select
                placeholder={tr('Chọn trạng thái', 'Select status')}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="PAID">{tr('Đã thanh toán', 'PAID')}</option>
                <option value="UNPAID">{tr('Chưa thanh toán', 'UNPAID')}</option>
              </Select>
            </ModalBody>
            <ModalFooter>
              <Button
                variant="darkBrand"
                color="white"
                fontSize="sm"
                fontWeight="500"
                borderRadius="10px"
                px="15px"
                py="5px"
                mr={3}
                onClick={handleStatusSubmit}
              >
                {tr('Xác nhận', 'Submit')}
              </Button>
              <Button variant="ghost" onClick={onStatusModalClose}>
                {tr('Hủy', 'Cancel')}
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Card>
    );
  }