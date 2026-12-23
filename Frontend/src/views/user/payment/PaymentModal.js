import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  Flex,
  Box,
  Text,
  useColorModeValue,
  Image,
  Spinner,
  IconButton,
  useToast,
} from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import { CopyIcon } from '@chakra-ui/icons';
import axios from 'axios';
import { useLanguage } from 'contexts/LanguageContext';
import { billTypeLabel } from 'utils/billType';
import { formatDate, formatMoney } from 'utils/vnFormat';

const PaymentModal = ({ isOpen, onClose, id, onPaid }) => {
  const { tr } = useLanguage();
  const toast = useToast();
  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const [qrData, setQrData] = useState({ qrCodeUrl: '', referenceCode: '' });
  const [billData, setBillData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // Tài khoản nhận tiền lấy từ cấu hình SePay ở backend (không gõ cứng)
  const [bank, setBank] = useState({ configured: false, bank: '', accountNumber: '', accountName: '' });

  const fetchQrCode = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication failed: No token found!');
      }

      const [qrResponse, billResponse, bankResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/qrcode/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_BASE_URL}/api/bills/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_BASE_URL}/api/qrcode/bank-info`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => ({ data: { configured: false } })),
      ]);
      setBank(bankResponse.data || { configured: false });

      setQrData({
        qrCodeUrl: qrResponse.data.qrCodeUrl || '',
        referenceCode: qrResponse.data.referenceCode || '',
      });
      setBillData(billResponse.data);
      setError('');
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(tr('Không thể tải dữ liệu. Vui lòng thử lại.', 'Failed to load data. Please try again.'));
      setQrData({ qrCodeUrl: '', referenceCode: '' });
      setBillData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !id) return;
    fetchQrCode();
  }, [isOpen, id]);

  // Chờ SePay báo tiền về: kiểm tra trạng thái khoản thu mỗi 5 giây khi cửa sổ đang mở
  useEffect(() => {
    if (!isOpen || !id || !billData || billData.status === 'PAID') return undefined;
    const timer = setInterval(async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${API_BASE_URL}/api/bills/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.status === 'PAID') {
          clearInterval(timer);
          setBillData(res.data);
          toast({
            title: tr('Thanh toán thành công!', 'Payment received!'),
            description: tr('Hệ thống đã nhận được tiền cho khoản thu này.', 'The payment for this bill has been received.'),
            status: 'success',
            duration: 4000,
            isClosable: true,
          });
          if (onPaid) onPaid(id);
          onClose();
        }
      } catch (e) {
        // Bỏ qua lỗi mạng tạm thời, lần sau thử lại
      }
    }, 5000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, id, billData]);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = qrData.qrCodeUrl;
    link.download = `payment-qr-${qrData.referenceCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="3xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <Text fontSize="lg" fontWeight="700" color={textColor}>
            {tr('Mã QR Thanh toán', 'Payment QR Code')}
          </Text>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Flex direction="column" align="center" gap="20px">
            {error ? (
              <Text fontSize="sm" fontWeight="500" color="red.500">
                {error}
              </Text>
            ) : (
              <>
                {isLoading ? (
                  <Spinner
                    size="xl"
                    color={textColor}
                    thickness="4px"
                    speed="0.65s"
                  />
                ) : (
                  <>
                    {billData && (
                      <Box textAlign="center" w="100%">
                        <Text
                          fontSize="md"
                          fontWeight="700"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Bạn đang thanh toán cho khoản thu sau:', 'You are paying for the following bill:')}
                        </Text>
                        <Text fontSize="sm" color={textColor}>
                          {tr('Căn hộ:', 'Apartment:')} {billData.apartmentNumber}
                        </Text>
                        <Text fontSize="sm" color={textColor}>
                          {tr('Loại phí:', 'Bill Type:')} {billTypeLabel(billData.billType, tr)}
                        </Text>
                        <Text fontSize="sm" color={textColor}>
                          {tr('Số tiền:', 'Amount:')} {formatMoney(billData.amount)} ₫
                        </Text>
                        <Text fontSize="sm" color={textColor}>
                          {tr('Hạn thanh toán:', 'Due Date:')} {formatDate(billData.dueDate)}
                        </Text>
                        <Text fontSize="sm" color={textColor}>
                          {tr('Mô tả:', 'Description:')} {billData.description}
                        </Text>
                      </Box>
                    )}
                    {bank.configured && qrData.qrCodeUrl ? (
                      <Box>
                        <Image
                          src={qrData.qrCodeUrl}
                          alt={tr('Mã QR Thanh toán', 'Payment QR Code')}
                          boxSize="200px"
                          objectFit="contain"
                          borderRadius="10px"
                        />
                      </Box>
                    ) : (
                      <Text fontSize="sm" fontWeight="500" color={textColor}>
                        {tr('Không có mã QR khả dụng', 'No QR code available')}
                      </Text>
                    )}
                    {qrData.referenceCode && (
                      <Box textAlign="center">
                        <Text
                          fontSize="sm"
                          fontWeight="700"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Mã tham chiếu:', 'Reference Code:')} {qrData.referenceCode}
                        </Text>
                        <Text fontSize="xs" color="gray.500" mb="8px">
                          {tr('Cửa sổ sẽ tự cập nhật khi hệ thống nhận được tiền.', 'This window updates automatically once the payment arrives.')}
                        </Text>
                        <Text
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          maxW="400px"
                        >
                          {tr(
                            'Quét mã QR ở trên bằng ứng dụng ngân hàng để thanh toán. Vui lòng giữ nguyên mã tham chiếu trong nội dung chuyển khoản để xác minh.',
                            'Scan the QR code above with your banking app to make the payment. Please include the reference code in your transaction for verification.'
                          )}
                        </Text>
                      </Box>
                    )}
                    <Box textAlign="left" w="100%">
                      <Text
                        fontSize="md"
                        fontWeight="700"
                        color={textColor}
                        mb="8px"
                      >
                        {tr('Người dùng có thể chuyển khoản theo thông tin sau:', 'You can also transfer manually using the details below:')}
                      </Text>
                      {bank.configured ? (
                        <>
                          <Text fontSize="sm" color={textColor}>
                            {tr('Ngân hàng:', 'Bank:')} {bank.bank}
                          </Text>
                          <Flex align="center">
                            <Text fontSize="sm" color={textColor}>
                              {tr('Số tài khoản:', 'Account Number:')} {bank.accountNumber}
                            </Text>
                            <IconButton
                              aria-label={tr('Sao chép số tài khoản', 'Copy account number')}
                              icon={<CopyIcon />}
                              size="xs"
                              ml="8px"
                              onClick={() => copyToClipboard(bank.accountNumber)}
                            />
                          </Flex>
                          <Text fontSize="sm" color={textColor}>
                            {tr('Chủ tài khoản:', 'Account Holder:')} {bank.accountName}
                          </Text>
                        </>
                      ) : (
                        <Text fontSize="sm" fontWeight="600" color="orange.500">
                          {tr(
                            'Ban quản lý chưa cấu hình tài khoản nhận tiền. Vui lòng nộp tại văn phòng Ban quản lý.',
                            'The management board has not set up a receiving bank account yet. Please pay at the management office.'
                          )}
                        </Text>
                      )}
                      <Flex align="center">
                        <Text fontSize="sm" color={textColor}>
                          {tr('Số tiền:', 'Amount:')} {formatMoney(billData?.amount)} ₫
                        </Text>
                        <IconButton
                          aria-label={tr('Sao chép số tiền', 'Copy amount')}
                          icon={<CopyIcon />}
                          size="xs"
                          ml="8px"
                          onClick={() =>
                            copyToClipboard(
                              billData?.amount.toString() || '50',
                            )
                          }
                        />
                      </Flex>
                      <Flex align="center">
                        <Text fontSize="sm" color={textColor}>
                          {tr('Nội dung chuyển khoản:', 'Transfer Content:')}{' '}
                          {qrData.referenceCode
                            ? `${qrData.referenceCode} ${billData?.description || ''}`
                            : tr('Mã tham chiếu + Mô tả', 'Reference Code + Description')}
                        </Text>
                        <IconButton
                          aria-label={tr('Sao chép nội dung chuyển khoản', 'Copy transfer content')}
                          icon={<CopyIcon />}
                          size="xs"
                          ml="8px"
                          onClick={() =>
                            copyToClipboard(
                              qrData.referenceCode
                                ? `${qrData.referenceCode} ${billData?.description || ''}`
                                : 'Reference Code + Description',
                            )
                          }
                        />
                      </Flex>
                    </Box>
                  </>
                )}
              </>
            )}
          </Flex>
        </ModalBody>
        <ModalFooter>
          {qrData.qrCodeUrl && (
            <>
              <Button
                variant="darkBrand"
                color="white"
                fontSize="sm"
                fontWeight="500"
                borderRadius="10px"
                px="15px"
                py="5px"
                onClick={fetchQrCode}
                isLoading={isLoading}
                mr="8px"
              >
                {tr('Tạo lại mã QR', 'Regenerate QR Code')}
              </Button>
              <Button
                variant="darkBrand"
                color="white"
                fontSize="sm"
                fontWeight="500"
                borderRadius="10px"
                px="15px"
                py="5px"
                onClick={handleDownload}
                isDisabled={isLoading || !qrData.qrCodeUrl}
                mr="8px"
              >
                {tr('Tải mã QR', 'Download QR Code')}
              </Button>
            </>
          )}
          <Button
            variant="whiteBrand"
            color="dark"
            fontSize="sm"
            fontWeight="500"
            borderRadius="10px"
            px="15px"
            py="5px"
            onClick={onClose}
          >
            {tr('Đóng', 'Close')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default PaymentModal;