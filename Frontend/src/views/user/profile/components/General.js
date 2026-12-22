// Chakra imports
import { SimpleGrid, Text, useColorModeValue, Button, useDisclosure } from "@chakra-ui/react";
// Custom components
import Card from "components/card/Card.js";
import React from "react";
import {useEffect, useState} from "react";
import { useToast } from '@chakra-ui/react';
import Information from "views/admin/profile/components/Information";
import ChangePassModal from "./ChangePassModal";
import { useLanguage } from "contexts/LanguageContext";
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;
// Assets
export default function GeneralInformation(props) {
  const { ...rest } = props;
  const { tr } = useLanguage();
  const toast = useToast(); // 🔹 Hook để hiển thị thông báo
  const [error, setError] = React.useState('');
  const [mode, setMode] = React.useState('');
  const { isOpen, onOpen, onClose } = useDisclosure(); // Điều khiển modal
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
  // Chakra Color Mode

  const [user, setUser] = useState({});

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        console.log('Đang fetch');
        const token = localStorage.getItem("token");
        const response = await fetch(`${API_BASE_URL}/api/user/home`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });
        if (!response.ok) {
          console.error("Failed to fetch user data:", response.status);
          return;
        }
        const rawData = await response.json();
        console.log('rawData = ', rawData);
        setUser(rawData?.resident || rawData?.user || {});
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();
  }, []);

  const handleSubmit = async (formData) => {
    try {
          // Lấy token từ local storage
    const token = localStorage.getItem("token");
    if (!token) {
      setError([tr("Không tìm thấy mã xác thực", "No authentication token found")]);
      return;
    }
      // Gửi yêu cầu GET để lấy userId
      const responseGet = await fetch(`${API_BASE_URL}/api/user/change-password`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      
      if (!responseGet.ok) {
        throw new Error("Failed to fetch userId");
      }
      
      const dataGet = await responseGet.json();
      
      // Thêm userId vào formData
      const updatedFormData = { ...formData, userId: dataGet.userId };
      console.log("updatedFormData = ", updatedFormData)
      
      try {
        const responsePost = await fetch(`${API_BASE_URL}/api/user/change-password`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(updatedFormData)
        });
      
        // Đọc response body một lần
        const responseData = await responsePost.json();
        console.log("Response Data:", responseData);
      
        // Kiểm tra nếu request không thành công
        if (!responsePost.ok) {
          setError(
            Array.isArray(responseData.error)
              ? responseData.error
              : [responseData.error || tr("Có lỗi xảy ra!", "An error occurred!")]
          );
          return;
        }
        onClose();
      
        // Xử lý khi đổi mật khẩu thành công
        console.log("Password changed successfully:", responseData.message);
        toast({
          title: tr('Đổi mật khẩu thành công!', 'Password Changed Successfully!'),
          status: 'success',
          duration: 4000,
          isClosable: true,
      });
      } catch (error) {
        console.error("Lỗi khi gọi API:", error);
        setError([tr("Lỗi kết nối đến máy chủ!", "Server connection error!")]);
      }
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      setError([tr("Đã xảy ra lỗi không mong muốn", "An unexpected error occurred")]);
    }
  };
  



  const textColorPrimary = useColorModeValue("secondaryGray.900", "white");
  const textColorSecondary = "gray.400";
  const cardShadow = useColorModeValue(
    "0px 18px 40px rgba(112, 144, 176, 0.12)",
    "unset"
  );
  return (
    <Card mb={{ base: "0px", "2xl": "20px" }} {...rest}>
      <Text
        color={textColorPrimary}
        fontWeight='bold'
        fontSize='2xl'
        mt='10px'
        mb='4px'>
        {tr("Thông tin của bạn", "Your Information")}
      </Text>
      <Text color={textColorSecondary} fontSize='md' me='26px' mb='40px'>
        {tr("Từ nhóm SE04", "From SE04 Team")}
      </Text>
      <SimpleGrid columns='2' gap='20px'>
          <Information boxShadow={cardShadow} title={tr('Họ và tên', 'Full Name')} value={user?.fullName || 'N/A'} />
          <Information boxShadow={cardShadow} title={tr('Email', 'Email')} value={user?.email || 'N/A'} />
          <Information boxShadow={cardShadow} title={tr('Số điện thoại', 'Phone')} value={user?.phone || 'N/A'} />
          <Information boxShadow={cardShadow} title={tr('Tuổi', 'Age')} value={user?.age || 'N/A'} />
          <Button
                  gridColumn="1 / -1"
                  w="100%"
                  h="auto"
                  minH="40px"
                  whiteSpace="normal"
                  variant="darkBrand"
                  color="white"
                  fontSize="sm"
                  fontWeight="500"
                  borderRadius="10px"
                  px="15px"
                  py="8px"
                  onClick={() => {
                    onOpen();
                    setMode('create');
                  }}
                >
                  {tr("Đổi mật khẩu", "Change password")}
                </Button>
      </SimpleGrid>
              <ChangePassModal
                isOpen={isOpen}
                onClose={onClose}
                userData={newUser}
                mode={mode}
                onSubmit={handleSubmit}
                error={error}
              />
    </Card>
  );
}
