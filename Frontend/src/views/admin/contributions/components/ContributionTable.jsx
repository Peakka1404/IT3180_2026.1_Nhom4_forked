import React, { useMemo, useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useColorModeValue,
  Badge,
  IconButton,
  Tooltip,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  useDisclosure,
  useToast,
  Spinner,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatGroup,
  Progress,
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
} from '@chakra-ui/react';
import { MdEdit, MdDelete, MdMoreVert, MdDone, MdRefresh, MdInfo, MdPictureAsPdf, MdFileDownload } from 'react-icons/md';
import { FaFileExcel } from 'react-icons/fa';

import { closeContribution, cancelContribution, reactivateContribution, getContributionById, downloadContribution } from '../services/contributionService';
import EditContributionModal from './EditContributionModal';
import DeleteConfirmationModal from './DeleteConfirmationModal';
import { useLanguage } from 'contexts/LanguageContext';
import { formatDate, formatMoney } from 'utils/vnFormat';

// Temporary replacement for date-fns
const format = (date, formatString, options = {}) => {
  return formatDate(date);
};

const ContributionTable = ({ contributions = [], onRefresh, isLoading = false }) => {
  const { tr, language } = useLanguage();
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const borderColor = useColorModeValue('gray.200', 'whiteAlpha.100');
  const bgTable = useColorModeValue('white', 'navy.700');
  const bgTableHeader = useColorModeValue('gray.50', 'whiteAlpha.100');
  const subtleBg = useColorModeValue('gray.50', 'navy.700');
  const toast = useToast();
  
  const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
  const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
  const { isOpen: isDetailOpen, onOpen: onDetailOpen, onClose: onDetailClose } = useDisclosure();
  
  const [selectedContribution, setSelectedContribution] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [contributionDetail, setContributionDetail] = useState(null);

  const handleEditClick = (contribution) => {
    setSelectedContribution(contribution);
    onEditOpen();
  };

  const handleDeleteClick = (contribution) => {
    setSelectedContribution(contribution);
    onDeleteOpen();
  };

  const handleDetailClick = async (contribution) => {
    setSelectedContribution(contribution);
    setDetailLoading(true);
    try {
      const detail = await getContributionById(contribution.id);
      setContributionDetail(detail);
      onDetailOpen();
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Không thể tải chi tiết khoản đóng góp', 'Failed to load contribution details'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseContribution = async (id) => {
    try {
      await closeContribution(id);
      onRefresh();
      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Đã đóng khoản đóng góp thành công', 'Contribution closed successfully'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: error.response?.data?.message || tr('Không thể đóng khoản đóng góp', 'Failed to close contribution'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleCancelContribution = async (id) => {
    try {
      await cancelContribution(id);
      onRefresh();
      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Đã hủy khoản đóng góp thành công', 'Contribution canceled successfully'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: error.response?.data?.message || tr('Không thể hủy khoản đóng góp', 'Failed to cancel contribution'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleReactivateContribution = async (id) => {
    try {
      await reactivateContribution(id);
      onRefresh();
      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Đã mở lại khoản đóng góp thành công', 'Contribution reactivated successfully'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: error.response?.data?.message || tr('Không thể mở lại khoản đóng góp', 'Failed to reactivate contribution'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US');
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'ACTIVE':
        return tr('Đang mở', 'Active');
      case 'CLOSED':
        return tr('Đã đóng', 'Closed');
      case 'CANCELED':
        return tr('Đã hủy', 'Canceled');
      default:
        return status;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE':
        return 'green';
      case 'CLOSED':
        return 'orange';
      case 'CANCELED':
        return 'red';
      default:
        return 'gray';
    }
  };

  const columns = useMemo(
    () => [
      {
        Header: tr('TÊN KHOẢN ĐÓNG GÓP', 'NAME'),
        accessor: 'title',
      },
      {
        Header: tr('LOẠI', 'TYPE'),
        accessor: 'contributionTypeName',
      },
      {
        Header: tr('MÔ TẢ', 'DESCRIPTION'),
        accessor: 'description',
      },
      {
        Header: tr('MỤC TIÊU', 'TARGET'),
        accessor: 'targetAmount',
        Cell: ({ value }) => value ? `${formatMoney(value)} VNĐ` : tr('Không giới hạn', 'Unlimited'),
      },
      {
        Header: tr('ĐÃ THU', 'COLLECTED'),
        accessor: 'totalAmount',
        Cell: ({ value }) => `${value ? formatMoney(value) : 0} VNĐ`,
      },
      {
        Header: tr('NGÀY BẮT ĐẦU', 'START DATE'),
        accessor: 'startDate',
        Cell: ({ value }) => formatDate(value),
      },
      {
        Header: tr('NGÀY KẾT THÚC', 'END DATE'),
        accessor: 'endDate',
        Cell: ({ value }) => value ? formatDate(value) : tr('Không giới hạn', 'Unlimited'),
      },
      {
        Header: tr('TRẠNG THÁI', 'STATUS'),
        accessor: 'status',
        Cell: ({ value }) => (
          <Badge
            colorScheme={value === 'ACTIVE' ? 'green' : 'gray'}
            borderRadius="full"
            px="3"
            py="1"
          >
            {value === 'ACTIVE' ? tr('Đang mở', 'Open') : tr('Đã đóng', 'Closed')}
          </Badge>
        ),
      },
    ],
    [tr, language]
  );

  const renderContent = () => {
    if (isLoading) {
      return (
        <Flex justify="center" align="center" width="100%" py={10}>
          <Spinner size="xl" color="blue.500" />
        </Flex>
      );
    }

    return (
      <Box
        bg={bgTable}
        boxShadow="0px 2px 5.5px rgba(0, 0, 0, 0.02)"
        borderRadius="16px"
        overflow="hidden"
      >
        <Box overflowX="auto">
          <Table variant="simple" color="gray.500" mb="0">
            <Thead bg={bgTableHeader}>
              <Tr>
                {columns.map((column, index) => (
                  <Th
                    key={index}
                    pe="10px"
                    borderColor={borderColor}
                    color="gray.400"
                  >
                    {column.Header}
                  </Th>
                ))}
                <Th borderColor={borderColor} color="gray.400">
                  {tr('THAO TÁC', 'ACTIONS')}
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {contributions.length > 0 ? (
                contributions.map((row, index) => (
                  <Tr key={index}>
                    {columns.map((column, columnIndex) => (
                      <Td
                        key={columnIndex}
                        fontSize={{ sm: '14px' }}
                        borderColor={borderColor}
                        minW={{ sm: '150px', md: '200px', lg: 'auto' }}
                      >
                        {column.Cell ? (
                          column.Cell({ value: row[column.accessor.split('.')[0]] })
                        ) : (
                          column.accessor.includes('.') ? (
                            row[column.accessor.split('.')[0]]?.[column.accessor.split('.')[1]]
                          ) : (
                            row[column.accessor]
                          )
                        )}
                      </Td>
                    ))}
                    <Td borderColor={borderColor}>
                      <Menu placement="bottom-end">
                        <MenuButton
                          as={IconButton}
                          icon={<MdMoreVert />}
                          variant="ghost"
                          size="sm"
                        />
                        <MenuList minW="150px">
                          <MenuItem 
                            icon={<MdInfo />} 
                            onClick={() => handleDetailClick(row)}
                          >
                            {tr('Xem chi tiết', 'View Details')}
                          </MenuItem>
                          <MenuItem 
                            icon={<MdEdit />} 
                            onClick={() => handleEditClick(row)}
                          >
                            {tr('Chỉnh sửa', 'Edit')}
                          </MenuItem>
                          {row.status === 'ACTIVE' && (
                            <MenuItem 
                              icon={<MdDone />} 
                              onClick={() => handleCloseContribution(row.id)}
                            >
                              {tr('Đóng', 'Close')}
                            </MenuItem>
                          )}
                          {row.status === 'CLOSED' && (
                            <MenuItem 
                              icon={<MdRefresh />} 
                              onClick={() => handleReactivateContribution(row.id)}
                            >
                              {tr('Mở lại', 'Reactivate')}
                            </MenuItem>
                          )}
                          <MenuItem 
                            icon={<MdDelete />} 
                            onClick={() => handleDeleteClick(row)}
                            color="red.500"
                          >
                            {tr('Hủy bỏ', 'Cancel')}
                          </MenuItem>
                          <MenuItem 
                            icon={<MdPictureAsPdf />}
                            onClick={() => downloadContribution(row.id, 'PDF')}
                          >
                            {tr('Xuất ra PDF', 'Export to PDF')}
                          </MenuItem>
                          <MenuItem 
                            icon={<FaFileExcel />}
                            onClick={() => downloadContribution(row.id, 'EXCEL')}
                          >
                            {tr('Xuất ra Excel', 'Export to Excel')}
                          </MenuItem>
                        </MenuList>
                      </Menu>
                    </Td>
                  </Tr>
                ))
              ) : (
                <Tr>
                  <Td colSpan={columns.length + 1} textAlign="center">
                    <Text fontSize="lg" py={4}>
                      {tr('Chưa có dữ liệu đóng góp', 'No contribution data available')}
                    </Text>
                  </Td>
                </Tr>
              )}
            </Tbody>
          </Table>
        </Box>
      </Box>
    );
  };

  return (
    <>
      {renderContent()}

      {selectedContribution && (
        <>
          <EditContributionModal
            isOpen={isEditOpen}
            onClose={onEditClose}
            contribution={selectedContribution}
            onRefresh={onRefresh}
          />

          <DeleteConfirmationModal
            isOpen={isDeleteOpen}
            onClose={onDeleteClose}
            onConfirm={() => {
              handleCancelContribution(selectedContribution.id);
              onDeleteClose();
            }}
            title={tr('Hủy khoản đóng góp', 'Cancel Contribution')}
            message={tr(
              `Bạn có chắc chắn muốn hủy khoản đóng góp "${selectedContribution.title}"? Hành động này không thể hoàn tác.`,
              `Are you sure you want to cancel the contribution "${selectedContribution.title}"? This action cannot be undone.`
            )}
          />
        </>
      )}

      {/* Detail Modal */}
      <Modal isOpen={isDetailOpen} onClose={onDetailClose} size="xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{tr('Chi tiết khoản đóng góp', 'Contribution Details')}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {detailLoading ? (
              <Flex justify="center" py={10}>
                <Spinner size="xl" color="brand.500" />
              </Flex>
            ) : contributionDetail ? (
              <Box>
                <Text fontSize="lg" fontWeight="bold" mb={4}>{contributionDetail.title}</Text>
                <Text mb={4}>{contributionDetail.description}</Text>
                
                <StatGroup mb={6} bg={subtleBg} p={4} borderRadius="md">
                  <Stat>
                    <StatLabel>{tr('Người tham gia', 'Participants')}</StatLabel>
                    <StatNumber>{contributionDetail.participants || 0}</StatNumber>
                    <StatHelpText>{tr('Cư dân đóng góp', 'People contributing')}</StatHelpText>
                  </Stat>
                  
                  <Stat>
                    <StatLabel>{tr('Số tiền', 'Amount')}</StatLabel>
                    <StatNumber>{formatCurrency(contributionDetail.collectedAmount || 0)}</StatNumber>
                    <StatHelpText>{tr('trên', 'of')} {formatCurrency(contributionDetail.targetAmount || 0)}</StatHelpText>
                  </Stat>
                  
                  <Stat>
                    <StatLabel>{tr('Lượt đóng góp', 'Contributions')}</StatLabel>
                    <StatNumber>{contributionDetail.contributionCount || 0}</StatNumber>
                    <StatHelpText>{contributionDetail.pendingCount || 0} {tr('đang chờ', 'pending')}</StatHelpText>
                  </Stat>
                </StatGroup>
                
                <Box mb={4}>
                  <Text fontWeight="medium" mb={2}>{tr('Tiến độ', 'Progress')}</Text>
                  <Progress 
                    value={(contributionDetail.collectedAmount / contributionDetail.targetAmount) * 100 || 0} 
                    colorScheme="green" 
                    size="sm" 
                    borderRadius="md" 
                  />
                  <Flex justify="space-between" mt={1}>
                    <Text fontSize="sm">{formatCurrency(contributionDetail.collectedAmount || 0)}</Text>
                    <Text fontSize="sm">{formatCurrency(contributionDetail.targetAmount || 0)}</Text>
                  </Flex>
                </Box>
                
                <Box>
                  <Text fontWeight="medium" mb={2}>{tr('Thời gian', 'Time Frame')}</Text>
                  <Flex justify="space-between" bg={subtleBg} p={3} borderRadius="md">
                    <Box>
                      <Text fontSize="sm" color="gray.500">{tr('Ngày bắt đầu', 'Start Date')}</Text>
                      <Text>{formatDate(contributionDetail.startDate)}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="sm" color="gray.500">{tr('Ngày kết thúc', 'End Date')}</Text>
                      <Text>{formatDate(contributionDetail.endDate)}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="sm" color="gray.500">{tr('Trạng thái', 'Status')}</Text>
                      <Badge colorScheme={getStatusColor(contributionDetail.status)}>
                        {getStatusLabel(contributionDetail.status)}
                      </Badge>
                    </Box>
                  </Flex>
                </Box>
              </Box>
            ) : (
              <Text>{tr('Không có thông tin chi tiết khoản đóng góp', 'No contribution details available')}</Text>
            )}
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="brand" mr={3} onClick={onDetailClose}>
              {tr('Đóng', 'Close')}
            </Button>
            <Button variant="outline" leftIcon={<MdFileDownload />}>
              {tr('Xuất chi tiết', 'Export Details')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default ContributionTable; 