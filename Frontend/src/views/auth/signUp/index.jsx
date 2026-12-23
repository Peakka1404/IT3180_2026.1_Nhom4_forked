/* eslint-disable */
/*!
  _   _  ___  ____  ___ ________  _   _   _   _ ___   
 | | | |/ _ \|  _ \|_ _|__  / _ \| \ | | | | | |_ _| 
 | |_| | | | | |_) || |  / / | | |  \| | | | | || | 
 |  _  | |_| |  _ < | | / /| |_| | |\  | | |_| || |
 |_| |_|\___/|_| \_\___/____\___/|_| \_|  \___/|___|
                                                                                                                                                                                                                                                                                                                                       
=========================================================
* Horizon UI - v1.1.0
=========================================================

* Product Page: http://www.horizon-ui.com/
* Copyright 2023 Horizon UI (http://www.horizon-ui.com/)

* Designed and Coded by Simmmple

=========================================================

* The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

*/

import React, { useState, useEffect } from 'react';
import { useToast } from '@chakra-ui/react';
import { NavLink } from 'react-router-dom';
import { useNavigate } from 'react-router-dom'; // Thêm import này
import { jwtDecode } from 'jwt-decode';
import { WarningIcon } from "@chakra-ui/icons"; // Nhúng icon từ Chakra UI
// Chakra imports
import {
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  Icon,
  Input,
  InputGroup,
  InputRightElement,
  Text,
  useColorModeValue,
  Select,
} from '@chakra-ui/react';
// Custom components
import { HSeparator } from 'components/separator/Separator';
import GoogleSignInButton from 'components/auth/GoogleSignInButton';
import DefaultAuth from 'layouts/auth/Default';
// Assets
import illustration from 'assets/img/auth/auth.png';
import { MdOutlineRemoveRedEye } from 'react-icons/md';
import { RiEyeCloseLine } from 'react-icons/ri';
import { useLanguage } from 'contexts/LanguageContext';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

function SignUp() {
  // Chakra color mode
  const navigate = useNavigate(); // 🔹 Phải khai báo useNavigate() ở đây
  const toast = useToast(); // 🔹 Hook để hiển thị thông báo
  const { tr } = useLanguage();
  const textColor = useColorModeValue('navy.700', 'white');
  const textColorSecondary = 'gray.400';
  const textColorDetails = useColorModeValue('navy.700', 'secondaryGray.600');
  const textColorBrand = useColorModeValue('brand.500', 'white');
  const brandStars = useColorModeValue('brand.500', 'brand.400');
  const [show, setShow] = React.useState(false);
  const handleClick = () => setShow(!show);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [apartmentNumber, setApartmentNumber] = useState('');
  const [apartmentOptions, setApartmentOptions] = useState([]);

  // Danh sách số căn hộ để cư dân chọn căn hộ của mình
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/auth/apartment-numbers`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setApartmentOptions(Array.isArray(data) ? data : []))
      .catch(() => setApartmentOptions([]));
  }, []);
  const [name, setName] = useState('');
  const [gender, setGender] = useState(''); // Thêm dòng này
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSignUp = async () => {
    // Reset lỗi ban đầu, đặt error là mảng rỗng
    setError([]);
  
    // Kiểm tra name và password có giá trị không
    if (!name.trim() || !password.trim()) {
      setError([tr('Tên đăng nhập và mật khẩu không được để trống.', 'Username and password must not be empty.')]);
      return;
    }
    if (!apartmentNumber) {
      setError([tr('Vui lòng chọn căn hộ bạn đang ở.', 'Please select your apartment.')]);
      return;
    }
  
    const requestBody = {
      fullName,
      email,
      phone,
      age,
      gender,
      name,
      password,
    };

  
  
    try {
      const formattedData = {
        ...requestBody,
        apartmentNumbers: [apartmentNumber],
    };
    console.log(
      'Sending JSON to backend:',
      JSON.stringify(formattedData, null, 2)
    );
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formattedData),
        credentials: 'include', // 🔥 QUAN TRỌNG: Đảm bảo gửi session cookie
      });
    
      const rawData = await response.json(); // Parse JSON từ backend
      console.log('Response:', rawData);

      // Nếu đăng ký thành công, chuyển hướng
      if (rawData.message === 'User saved to session successfully!') {

      const resendResponse = await fetch(`${API_BASE_URL}/api/auth/resend-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include', // Đảm bảo session được gửi đi
      });
      toast({
        title: tr('Đăng ký thành công!', 'Registration Successful!'),
        description: tr('Đang gửi mã OTP...', 'Sending OTP...'),
        status: 'success',
        duration: 4000,
        isClosable: true,
    });

  
      const resendData = await resendResponse.json();
      console.log('Resend OTP Response:', resendData);
  
        const savedLang = localStorage.getItem('app_language');
        localStorage.clear();
        if (savedLang) localStorage.setItem('app_language', savedLang);
        setTimeout(() => {
          navigate('/auth/verify');
        }, 2000);
    
        return;
      }else{
        const errorMessages =
        rawData && typeof rawData === 'object' && rawData.errors
          ? Object.values(rawData.errors) // Extract all error messages
          : [tr('Xác thực thất bại', 'Verification failed')];
          setError(errorMessages); // Store errors as an array for UI mapping
          return; // Exit without throwing to avoid duplicate error logs
      }
  
    } catch (err) {
      console.error('Fetch Error:', err);
    
      let errorMessage = tr('Lỗi máy chủ, vui lòng thử lại sau.', 'Error in server, please try later.');
    
      // Kiểm tra lỗi do kết nối không thành công
      if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        errorMessage = tr('Lỗi máy chủ, vui lòng thử lại sau.', 'Error in server, please try later.');
      } else {
        errorMessage = err.message;
      }
    
      // Nếu errorMessage chứa dấu " | ", tách thành mảng
      if (errorMessage.includes(' | ')) {
        setError(errorMessage.split(' | '));
      } else {
        setError([errorMessage]);
      }
    }
  };
  
  return (
    <DefaultAuth illustrationBackground={illustration} image={illustration}>
      <Flex
        maxW={{ base: '100%', md: 'max-content' }}
        w="100%"
        mx={{ base: 'auto', lg: '0px' }}
        me="auto"
        h="100%"
        alignItems="start"
        justifyContent="center"
        mb={{ base: '30px', md: '60px' }}
        px={{ base: '25px', md: '0px' }}
        mt={{ base: '20px', md: '4vh' }}
        flexDirection="column"
      >
        <Box me="auto">
          <Heading color={textColor} fontSize="36px" mb="10px">
            {tr('Đăng ký', 'Sign Up')}
          </Heading>
          <Text
            mb="36px"
            ms="4px"
            color={textColorSecondary}
            fontWeight="400"
            fontSize="md"
          >
            {tr('Nhập thông tin của bạn để đăng ký tài khoản!', 'Enter your information to sign up!')}
          </Text>
        </Box>
        <Flex
          zIndex="2"
          direction="column"
          w={{ base: '100%', md: '670px' }}
          maxW="100%"
          background="transparent"
          borderRadius="15px"
          mx={{ base: 'auto', lg: 'unset' }}
          me="auto"
          mb={{ base: '20px', md: 'auto' }}
        >
          <GoogleSignInButton
            mode="signup"
            onProfile={({ email: googleEmail, name: googleName }) => {
              if (googleEmail) setEmail(googleEmail);
              if (googleName) setFullName(googleName);
            }}
          />
          <Flex align="center" mb="25px">
            <HSeparator />
            <Text color="gray.400" mx="14px">
              {tr('hoặc', 'or')}
            </Text>
            <HSeparator />
          </Flex>
          <Flex direction="row" w="100%" gap="20px">
            <Box flex="1">
              <FormControl>
                <FormLabel htmlFor="signup-username"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  {tr('Tên đăng nhập', 'Username')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <Input id="signup-username"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  type="text"
                  autoComplete="username"
                  placeholder={tr('Tên đăng nhập', 'username')}
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={name} // Thêm dòng này để liên kết state với input
                  onChange={(e) => setName(e.target.value)}
                />
                <FormLabel htmlFor="signup-password"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  display="flex"
                >
                  {tr('Mật khẩu', 'Password')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <InputGroup size="md">
                  <Input id="signup-password"
                    isRequired={true}
                    fontSize="sm"
                    placeholder={tr('Tối thiểu 8 ký tự', 'Min. 8 characters')}
                    mb="24px"
                    size="lg"
                    type={show ? 'text' : 'password'}
                    variant="auth"
                    value={password} // Thêm dòng này để liên kết state với input
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <InputRightElement
                    display="flex"
                    alignItems="center"
                    mt="4px"
                  >
                    <Icon
                      color={textColorSecondary}
                      _hover={{ cursor: 'pointer' }}
                      as={show ? RiEyeCloseLine : MdOutlineRemoveRedEye}
                      onClick={handleClick}
                    />
                  </InputRightElement>
                </InputGroup>
                <FormLabel htmlFor="signup-email"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  Email<Text color={brandStars}>*</Text>
                </FormLabel>
                <Input id="signup-email"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  type="email"
                  placeholder="nguyenvana@gmail.com"
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={email} // Thêm dòng này để liên kết state với input
                  onChange={(e) => setEmail(e.target.value)}
                />
                <FormLabel htmlFor="signup-phone"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  {tr('Số điện thoại', 'Phone')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <Input id="signup-phone"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  type="tel"
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={phone} // Thêm dòng này để liên kết state với input
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Flex justifyContent="space-between" align="center" mb="24px">
                  <FormControl display="flex" alignItems="center">
                    <Checkbox
                      id="remember-login"
                      colorScheme="brandScheme"
                      me="10px"
                    />
                    <Text fontSize="sm" color={textColor}>
                      {tr('Tôi đồng ý với ', 'I agree to the ')}
                      <Text
                        as="span"
                        fontWeight="bold"
                        color={textColorBrand}
                        cursor="pointer"
                        _hover={{ textDecoration: 'underline' }}
                        onClick={() =>
                          console.log('Clicked Terms and Conditions')
                        }
                      >
                        {tr('Điều khoản và Điều kiện', 'Terms and Conditions')}
                      </Text>
                    </Text>
                  </FormControl>
                </Flex>
                <Button
                  fontSize="sm"
                  variant="brand"
                  fontWeight="500"
                  w="100%"
                  h="50"
                  mb="24px"
                  onClick={handleSignUp}
                >
                  {tr('Đăng ký', 'Sign Up')}
                </Button>
              </FormControl>
            </Box>
            {/* Cột 2 */}
            <Box flex="1">
              <FormControl>
              <FormLabel htmlFor="signup-fullname"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  {tr('Họ và tên', 'Full name')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <Input id="signup-fullname"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  type="text"
                  placeholder="Nguyen Van A"
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={fullName} // Thêm dòng này để liên kết state với input
                  onChange={(e) => setFullName(e.target.value)}
                />

                <FormLabel htmlFor="signup-age"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  {tr('Tuổi', 'Age')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <Input id="signup-age"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  type="text"
                  inputMode="numeric"
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={age} // Thêm dòng này để liên kết state với input
                  onChange={(e) => setAge(e.target.value)}
                />

                <FormLabel htmlFor="signup-gender"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  {tr('Giới tính', 'Gender')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <Select id="signup-gender"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  placeholder={tr('Chọn giới tính', 'Select Gender')}
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={gender} // Thêm dòng này để liên kết state với input
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="male">{tr('Nam', 'Male')}</option>
                  <option value="female">{tr('Nữ', 'Female')}</option>
                </Select>

                <FormLabel htmlFor="signup-apartment"
                  display="flex"
                  ms="4px"
                  fontSize="sm"
                  fontWeight="500"
                  color={textColor}
                  mb="8px"
                >
                  {tr('Căn hộ', 'Apartment')}<Text color={brandStars}>*</Text>
                </FormLabel>
                <Select id="signup-apartment"
                  isRequired={true}
                  variant="auth"
                  fontSize="sm"
                  ms={{ base: '0px', md: '0px' }}
                  placeholder={tr('Chọn số căn hộ', 'Select apartment number')}
                  mb="24px"
                  fontWeight="500"
                  size="lg"
                  value={apartmentNumber}
                  onChange={(e) => setApartmentNumber(e.target.value)}
                >
                  {apartmentOptions.map((number) => (
                    <option key={number} value={number}>{number}</option>
                  ))}
                </Select>
{error && (
  <Box ms="4px" mb="8px">
    {error.map((errMsg, index) => (
      <Text key={index} fontSize="sm" fontWeight="bold" color="red.500" display="flex" alignItems="center">
        <WarningIcon boxSize={4} color="red.500" mr={2} /> {/* Icon cảnh báo */}
        {errMsg}
      </Text>
    ))}
  </Box>
)}
              </FormControl>
            </Box>
          </Flex>
        </Flex>
      </Flex>
    </DefaultAuth>
  );
}

export default SignUp;
