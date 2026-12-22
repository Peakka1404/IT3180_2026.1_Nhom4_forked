package com.example.demo.performance;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.entity.User;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.ApartmentType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * NFR-001: danh sách tài khoản và căn hộ phản hồi ≤ 3 giây với 10.000 bản ghi.
 * Dữ liệu lớn nên chạy trên ngữ cảnh riêng và dọn đi sau khi xong.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class ListPerformanceTest {

    private static final int ROWS = 10_000;
    private static final long LIMIT_MS = 3_000;
    // Mật khẩu "Passw0rd!x" đã băm sẵn để không phải băm 10.000 lần
    private static final String HASH = "$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5BbNb5eQ4tXz0x2XQjQ0bQ2bJ7m1e";

    @Autowired private MockMvc mockMvc;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ApartmentRepository apartmentRepository;

    private String adminToken;
    private String lastBody;

    @BeforeAll
    void seed() throws Exception {
        List<Resident> residents = new ArrayList<>();
        for (int i = 0; i < ROWS; i++) {
            Resident r = new Resident();
            r.setFullName("Cư dân thử " + i);
            r.setEmail("perf" + i + "@bluemoon.test");
            r.setPhone(String.format("09%08d", i));
            r.setApartmentNumbers(new HashSet<>(Set.of(String.format("P%05d", i))));
            residents.add(r);
        }
        residents = residentRepository.saveAll(residents);

        List<User> users = new ArrayList<>();
        List<Apartment> apartments = new ArrayList<>();
        for (int i = 0; i < ROWS; i++) {
            User u = new User();
            u.setName("perf" + i);
            u.setPassword(HASH);
            u.setResidentId(residents.get(i).getId());
            users.add(u);

            Apartment a = new Apartment();
            a.setApartmentNumber(String.format("P%05d", i));
            a.setRoomNumber("2");
            a.setFloor(6 + i % 24);
            a.setArea(70.0);
            a.setType(ApartmentType.STANDARD);
            a.setStatus(ApartmentStatus.OCCUPIED);
            a.setResidentIds(new HashSet<>(Set.of(residents.get(i).getId())));
            apartments.add(a);
        }
        userRepository.saveAll(users);
        apartmentRepository.saveAll(apartments);

        adminToken = "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"admin\",\"password\":\"1234567890\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().trim();
    }

    private long timeGet(String path) throws Exception {
        // lần đầu để nạp lớp/kết nối, đo lần thứ hai
        mockMvc.perform(get(path).header("Authorization", adminToken)).andExpect(status().isOk());
        long start = System.nanoTime();
        MvcResult result = mockMvc.perform(get(path).header("Authorization", adminToken))
                .andExpect(status().isOk()).andReturn();
        lastBody = result.getResponse().getContentAsString();
        return (System.nanoTime() - start) / 1_000_000;
    }

    @Test
    void accountListWithTenThousandRowsIsFast() throws Exception {
        long start = System.nanoTime();
        MvcResult result = mockMvc.perform(get("/api/admin/users").header("Authorization", adminToken))
                .andExpect(status().isOk()).andReturn();
        long ms = (System.nanoTime() - start) / 1_000_000;
        assertThat(result.getResponse().getContentAsString()).contains("Cư dân thử 9999");
        assertThat(ms).as("GET /api/admin/users với %d tài khoản mất %d ms", ROWS, ms).isLessThan(LIMIT_MS);
    }

    @Test
    void apartmentListWithTenThousandRowsIsFast() throws Exception {
        long ms = timeGet("/api/apartments/list");
        assertThat(lastBody).contains("P09999").contains("Cư dân thử 9999");
        assertThat(ms).as("GET /api/apartments/list với %d căn hộ mất %d ms", ROWS, ms).isLessThan(LIMIT_MS);
    }

    @Test
    void apartmentFilterWithTenThousandRowsIsFast() throws Exception {
        long ms = timeGet("/api/apartments/filter?floors=6|7|8");
        assertThat(lastBody).contains("P00000");
        assertThat(ms).as("lọc căn hộ trên %d bản ghi mất %d ms", ROWS, ms).isLessThan(LIMIT_MS);
    }
}
