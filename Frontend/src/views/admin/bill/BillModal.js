import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalCloseButton,
    Button,
    FormControl,
    FormLabel,
    Input,
    Flex,
    Box,
    Text,
    Select,
    useColorModeValue,
  } from '@chakra-ui/react';
  import { useState, useEffect } from 'react';
  import { WarningIcon } from '@chakra-ui/icons'; 
  import api from 'services/apiConfig';
  import { useLanguage } from 'contexts/LanguageContext';

  // Các loại khoản thu (khớp enum BillType ở backend)
  const BILL_TYPES = [
    { value: 'FIXED_COST', labelVi: 'Phí cố định', labelEn: 'FIXED_COST - Fixed Cost' },
    { value: 'SERVICE_COST', labelVi: 'Phí dịch vụ', labelEn: 'SERVICE_COST - Service Cost' },
    { value: 'ELECTRICITY', labelVi: 'Tiền điện', labelEn: 'ELECTRICITY - Electricity' },
    { value: 'WATER', labelVi: 'Tiền nước', labelEn: 'WATER - Water' },
    { value: 'OTHER', labelVi: 'Khoản thu khác', labelEn: 'OTHER - Other' },
  ];

  // Ngày hôm nay theo giờ máy, dạng yyyy-MM-dd (dùng cho ô chọn hạn đóng)
  const todayIso = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  
  const BillModal = ({ isOpen, onClose, mode, userData, onSubmit, error }) => {
    const { tr } = useLanguage();
    const brandStars = useColorModeValue('brand.500', 'brand.400');
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const [formData, setFormData] = useState({
      ...(mode !== 'non' ? { apartmentNumber: '' } : {}), 
      ...(mode !== 'non' ? { billType: 'FIXED_COST' } : {}), 
      ...(mode !== 'non' ? { description: '' } : {}), 
      ...(mode !== 'non' ? { amount: '' } : {}), 
      ...(mode !== 'non' ? { dueDate: '' } : {}), 
    });
    useEffect(() => {
      console.log("userData in useEffect:", userData); // Kiểm tra dữ liệu truyền vào
      if (mode === 'edit' || mode === 'view') {
        setFormData(userData);
      } else {
        setFormData({
            ...(mode !== 'non' ? { apartmentNumber: '' } : {}), 
            ...(mode !== 'non' ? { billType: 'FIXED_COST' } : {}), 
            ...(mode !== 'non' ? { description: '' } : {}), 
            ...(mode !== 'non' ? { amount: '' } : {}), 
            ...(mode !== 'non' ? { dueDate: '' } : {}), 
        });
      }
    }, [mode, userData]);
  
    const [apartmentNumbers, setApartmentNumbers] = useState([]);

    useEffect(() => {
      if (!isOpen || mode === 'view') return;
      api
        .get('/apartments/list')
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          setApartmentNumbers(list.map((a) => a.apartmentNumber).filter(Boolean).sort());
        })
        .catch(() => setApartmentNumbers([]));
    }, [isOpen, mode]);

    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
    };
  
    return (
      <Modal isOpen={isOpen} onClose={onClose} size="5xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            {mode === 'create'
              ? tr('Tạo khoản thu', 'Create Bill')
              : mode === 'edit'
                ? tr('Chỉnh sửa khoản thu', 'Edit Bill')
                : tr('Chi tiết khoản thu', 'Bill Details')}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Flex direction="row" w="100%" gap="20px">
              <Box flex="1">
                <FormControl>
                  {mode !== 'non' && (
                    <>
                      <FormLabel
                        display="flex"
                        ms="4px"
                        fontSize="sm"
                        fontWeight="500"
                        color={textColor}
                        mb="8px"
                      >
                        {tr('Số căn hộ', 'Apartment Number')}<Text color={brandStars}>*</Text>
                      </FormLabel>
                      <Input
                        type="text"
                        name="apartmentNumber"
                        placeholder={tr('VD: A0001', 'e.g., A0001')}
                        list="bill-apartment-options"
                        autoComplete="off"
                        isRequired={true}
                        variant="auth"
                        fontSize="sm"
                        ms={{ base: '0px', md: '0px' }}
                        mb="24px"
                        fontWeight="500"
                        size="lg"
                        value={formData.apartmentNumber}
                        onChange={handleChange}
                        isReadOnly={mode === 'view'}
                      />
                      <datalist id="bill-apartment-options">
                        {apartmentNumbers.map((number) => (
                          <option key={number} value={number} />
                        ))}
                      </datalist>
                    </>
                  )}
  
                  {mode !== 'view' && (
                    <>
                    <FormLabel
                      display="flex"
                      ms="4px"
                      fontSize="sm"
                      fontWeight="500"
                      color={textColor}
                      mb="8px"
                    >
                      {tr('Loại khoản thu', 'Bill Type')}<Text color={brandStars}>*</Text>
                    </FormLabel>
                    <Select
                      name="billType"
                      isRequired={true}
                      variant="auth"
                      fontSize="sm"
                      ms={{ base: '0px', md: '0px' }}
                      mb="24px"
                      fontWeight="500"
                      size="lg"
                      value={formData.billType}
                      onChange={handleChange}
                      isReadOnly={mode === 'view'}
                    >
                      {BILL_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {tr(type.labelVi, type.labelEn)}
                        </option>
                      ))}
                    </Select>
                    </>
                  )}

{mode === 'view' && (
                    <>
                    <FormLabel
                        display="flex"
                        ms="4px"
                        fontSize="sm"
                        fontWeight="500"
                        color={textColor}
                        mb="8px"
                      >
                        {tr('Loại khoản thu', 'Bill Type')}<Text color={brandStars}>*</Text>
                      </FormLabel>
                      <Input
                        name="billType"
                        isRequired={true}
                        variant="auth"
                        fontSize="sm"
                        ms={{ base: '0px', md: '0px' }}
                        mb="24px"
                        fontWeight="500"
                        size="lg"
                        value={formData.billType}
                        onChange={handleChange}
                        isReadOnly={mode === 'view'}
                      />
                    </>
                  )}

                     {mode !== 'non' && (
                    <>
                      <FormLabel
                        display="flex"
                        ms="4px"
                        fontSize="sm"
                        fontWeight="500"
                        color={textColor}
                        mb="8px"
                      >
                        {tr('Hạn thanh toán', 'Due Date')}<Text color={brandStars}>*</Text>
                      </FormLabel>
                      <Input
                        type={mode === 'view' ? 'text' : 'date'}
                        min={mode === 'create' ? todayIso() : undefined}
                        name="dueDate"
                        isRequired={true}
                        variant="auth"
                        fontSize="sm"
                        ms={{ base: '0px', md: '0px' }}
                        mb="24px"
                        fontWeight="500"
                        size="lg"
                        value={formData.dueDate}
                        onChange={handleChange}
                        isReadOnly={mode === 'view'}
                      />
                    </>
                  )}
  
                </FormControl>
              </Box>
  
              <Box flex="1">
                <FormControl>
                  <FormLabel
                    display="flex"
                    ms="4px"
                    fontSize="sm"
                    fontWeight="500"
                    color={textColor}
                    mb="8px"
                  >
                    {tr('Mô tả', 'Description')}<Text color={brandStars}>*</Text>
                  </FormLabel>
                  <Input
                    name="description"
                    isRequired={true}
                    variant="auth"
                    fontSize="sm"
                    ms={{ base: '0px', md: '0px' }}
                    mb="24px"
                    fontWeight="500"
                    size="lg"
                    value={formData.description}
                    onChange={handleChange}
                    isReadOnly={mode === 'view'}
                  />
  
                  <FormLabel
                    display="flex"
                    ms="4px"
                    fontSize="sm"
                    fontWeight="500"
                    color={textColor}
                    mb="8px"
                  >
                    {tr('Số tiền (VNĐ)', 'Amount (VND)')}<Text color={brandStars}>*</Text>
                  </FormLabel>
                  <Input
                    type={mode === 'view' ? 'text' : 'number'}
                    min={1}
                    placeholder={tr('VD: 150000', 'e.g., 150000')}
                    name="amount"
                    isRequired={true}
                    variant="auth"
                    fontSize="sm"
                    ms={{ base: '0px', md: '0px' }}
                    mb="24px"
                    fontWeight="500"
                    size="lg"
                    value={formData.amount}
                    onChange={handleChange}
                    isReadOnly={mode === 'view'}
                  />

                  {error && (
                    <Box ms="4px" mb="8px">
                      {error.map((errMsg, index) => (
                        <Text
                          key={index}
                          fontSize="sm"
                          fontWeight="bold"
                          color="red.500"
                          display="flex"
                          alignItems="center"
                        >
                          <WarningIcon boxSize={4} color="red.500" mr={2} />{' '}
                          {/* Icon cảnh báo */}
                          {errMsg}
                        </Text>
                      ))}
                    </Box>
                  )}
                </FormControl>
              </Box>
            </Flex>
          </ModalBody>
  
          <ModalFooter>
            {mode !== 'view' && (
              <Button
                variant="darkBrand"
                color="white"
                fontSize="sm"
                fontWeight="500"
                borderRadius="10px"
                px="15px"
                py="5px"
                onClick={() => onSubmit(formData)}
              >
                {tr('Lưu', 'Save')}
              </Button>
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
  
  export default BillModal;
  