import React from "react";

// Chakra imports
import { Flex, Text, useColorModeValue } from "@chakra-ui/react";

// Custom components
import { HSeparator } from "components/separator/Separator";

export function SidebarBrand() {
  //   Chakra color mode
  let logoColor = useColorModeValue("navy.700", "white");

  return (
    <Flex align='center' direction='column'>
      <Flex align='baseline' my='32px' gap='6px'>
        <Text fontSize='26px' fontWeight='800' letterSpacing='-0.5px' color={logoColor} lineHeight='1'>
          BlueMoon
        </Text>
        <Text fontSize='14px' fontWeight='700' color='brand.500' lineHeight='1'>
          SE04
        </Text>
      </Flex>
      <HSeparator mb='20px' />
    </Flex>
  );
}

export default SidebarBrand;
