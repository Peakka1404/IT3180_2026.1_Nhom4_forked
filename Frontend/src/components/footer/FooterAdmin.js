/*eslint-disable*/
import React from "react";
import {
  Flex,
  Link,
  List,
  ListItem,
  Text,
  Button,
  useColorMode,
  useColorModeValue,
} from "@chakra-ui/react";
import { useLanguage } from "contexts/LanguageContext";

export default function Footer() {
  const textColor = useColorModeValue("gray.400", "white");
  const { toggleColorMode } = useColorMode();
  const { t } = useLanguage();
  return (
    <Flex
      zIndex='3'
      flexDirection={{
        base: "column",
        xl: "row",
      }}
      alignItems={{
        base: "center",
        xl: "start",
      }}
      justifyContent='space-between'
      px={{ base: "30px", md: "50px" }}
      pb='30px'>
      <Text
        color={textColor}
        textAlign={{
          base: "center",
          xl: "start",
        }}
        mb={{ base: "20px", xl: "0px" }}>
        {" "}
        &copy; {1900 + new Date().getYear()}
        <Text as='span' fontWeight='500' ms='4px'>
          {t('footer.rights')}
          <Link
            mx='3px'
            color={textColor}
            href='https://github.com/khanhngcbn/IT3180_2026.1_Nhom4'
            target='_blank'
            fontWeight='700'>
            {t('footer.team')}
          </Link>
        </Text>
      </Text>
      <List display='flex'>
        <ListItem
          me={{
            base: "20px",
            md: "44px",
          }}>
          <Link
            fontWeight='500'
            color={textColor}
            href='https://github.com/khanhngcbn/IT3180_2026.1_Nhom4/issues'>
            {t('footer.support')}
          </Link>
        </ListItem>
        <ListItem
          me={{
            base: "20px",
            md: "44px",
          }}>
          <Link
            fontWeight='500'
            color={textColor}
            href='https://github.com/khanhngcbn/IT3180_2026.1_Nhom4#readme'>
            {t('footer.license')}
          </Link>
        </ListItem>
        <ListItem
          me={{
            base: "20px",
            md: "44px",
          }}>
          <Link
            fontWeight='500'
            color={textColor}
            href='https://github.com/khanhngcbn/IT3180_2026.1_Nhom4'>
            {t('footer.terms')}
          </Link>
        </ListItem>
      </List>
    </Flex>
  );
}
