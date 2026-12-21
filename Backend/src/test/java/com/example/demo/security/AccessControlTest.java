package com.example.demo.security;

import com.example.demo.dto.UserDTO;
import com.example.demo.entity.User;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm tra phân quyền theo User Story: cư dân không dùng được chức năng quản trị (US23),
 * tài khoản tự đăng ký phải chờ Ban quản lý duyệt.
 */
@SpringBootTest
@AutoConfigureMockMvc
class AccessControlTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    private String login(String name, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().trim();
    }

    @Test
    void residentCannotUseAdminEndpoints() throws Exception {
        String token = "Bearer " + login("cudan01", "Cudan01@123");

        mockMvc.perform(get("/admin/home").header("Authorization", token)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/apartments/list").header("Authorization", token)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/invoices/list").header("Authorization", token)).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/invoices/999999").header("Authorization", token)).andExpect(status().isForbidden());
    }

    @Test
    void adminUserListDoesNotExposePasswordHashes() throws Exception {
        String token = "Bearer " + login("admin", "1234567890");

        mockMvc.perform(get("/admin/home").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("$2a$"))));
    }

    @Test
    void selfRegisteredAccountWaitsForApproval() throws Exception {
        UserDTO dto = new UserDTO();
        dto.setName("chouyet01");
        dto.setPassword("Choduyet@123");
        dto.setFullName("Người Chờ Duyệt");
        dto.setEmail("choduyet01@example.com");
        dto.setPhone("0912345678");
        dto.setAge(30L);
        dto.setApartmentNumbers(Set.of());
        userService.registerResident(dto);

        User saved = userRepository.findByName("chouyet01");
        assertThat(saved.isActivation()).isFalse();
        assertThat(saved.isAwaitingApproval()).isTrue();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"chouyet01\",\"password\":\"Choduyet@123\"}"))
                .andExpect(status().isForbidden())
                .andExpect(content().string(containsString("chờ Ban quản lý duyệt")));

        // Sai mật khẩu thì không tiết lộ trạng thái tài khoản
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"chouyet01\",\"password\":\"SaiMatKhau@1\"}"))
                .andExpect(status().isUnauthorized());

        assertThat(userService.activateUser(saved.getId())).isTrue();
        assertThat(userRepository.findByName("chouyet01").isAwaitingApproval()).isFalse();
        login("chouyet01", "Choduyet@123");
    }
}
