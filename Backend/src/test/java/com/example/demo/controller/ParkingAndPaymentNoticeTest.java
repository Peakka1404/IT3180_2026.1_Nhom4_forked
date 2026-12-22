package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.entity.Notification;
import com.example.demo.entity.ParkingLot;
import com.example.demo.entity.ParkingRental;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.enums.ParkingLotStatus;
import com.example.demo.repository.BillRepository;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.repository.ParkingLotRepository;
import com.example.demo.repository.ParkingRentalRepository;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US14 (ngày bắt đầu thuê chỗ đỗ) và US18 (thông báo khi xác nhận thu tiền mặt). */
@SpringBootTest
@AutoConfigureMockMvc
class ParkingAndPaymentNoticeTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ParkingLotRepository parkingLotRepository;
    @Autowired private ParkingRentalRepository parkingRentalRepository;
    @Autowired private BillRepository billRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ResidentRepository residentRepository;

    private String login(String name, String password) throws Exception {
        return "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString().trim();
    }

    private ParkingLot freeLot() {
        return parkingLotRepository.findAll().stream()
                .filter(l -> l.getStatus() == ParkingLotStatus.AVAILABLE)
                .findFirst().orElseThrow();
    }

    @Test
    void residentChoosesTheRentalStartDate() throws Exception {
        String token = login("cudan01", "Cudan01@123");
        ParkingLot lot = freeLot();
        LocalDate start = LocalDate.now().plusDays(3);
        LocalDate end = start.plusDays(40);

        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parkingLotCode\":\"" + lot.getLotCode() + "\",\"plate\":\"29A-11111\","
                                + "\"startDate\":\"" + start + "\",\"endDate\":\"" + end + "\"}"))
                .andExpect(status().isOk());

        ParkingRental rental = parkingRentalRepository.findByParkingLotId(lot.getId()).get(0);
        assertThat(rental.getStartDate()).isEqualTo(start);
        assertThat(rental.getEndDate()).isEqualTo(end);
    }

    @Test
    void rentalRejectsPastStartOrEndBeforeStart() throws Exception {
        String token = login("cudan01", "Cudan01@123");
        ParkingLot lot = freeLot();
        LocalDate today = LocalDate.now();

        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parkingLotCode\":\"" + lot.getLotCode() + "\",\"plate\":\"29A-22222\","
                                + "\"startDate\":\"" + today.minusDays(1) + "\",\"endDate\":\"" + today.plusDays(30) + "\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parkingLotCode\":\"" + lot.getLotCode() + "\",\"plate\":\"29A-22222\","
                                + "\"startDate\":\"" + today.plusDays(10) + "\",\"endDate\":\"" + today.plusDays(5) + "\"}"))
                .andExpect(status().isBadRequest());
        assertThat(parkingLotRepository.findById(lot.getId()).orElseThrow().getStatus())
                .isEqualTo(ParkingLotStatus.AVAILABLE);
    }

    @Test
    void cashConfirmationNotifiesTheResident() throws Exception {
        Bill bill = new Bill();
        bill.setApartmentNumber("A0012");
        bill.setBillType(BillType.SERVICE_COST);
        bill.setAmount(123000.0);
        bill.setDueDate(LocalDate.now().plusDays(10));
        bill.setDescription("Phí dịch vụ nộp tiền mặt");
        bill.setStatus(BillStatus.UNPAID);
        bill = billRepository.save(bill);

        mockMvc.perform(post("/api/admin/bills/" + bill.getId() + "/confirm-payment")
                        .header("Authorization", login("admin", "1234567890")))
                .andExpect(status().isOk());

        Long residentId = userRepository.findByName("cudan01").getResidentId();
        List<Notification> notes = notificationRepository.findByResidentOrderByCreatedAtDesc(
                residentRepository.findById(residentId).orElseThrow());
        assertThat(notes).anyMatch(n -> n.getMessage().startsWith("Thanh toán thành công!")
                && n.getMessage().contains("123.000"));
    }
}
