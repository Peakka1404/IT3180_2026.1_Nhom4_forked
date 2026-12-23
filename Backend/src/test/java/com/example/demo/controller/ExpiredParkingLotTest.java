package com.example.demo.controller;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.ParkingLot;
import com.example.demo.entity.ParkingRental;
import com.example.demo.enums.ParkingLotStatus;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ParkingLotRepository;
import com.example.demo.repository.ParkingRentalRepository;
import com.example.demo.service.ParkingService;
import com.example.demo.util.AppClock;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US14: chỗ đỗ hết hạn thuê phải trống trở lại và thuê lại được. */
@SpringBootTest
@AutoConfigureMockMvc
class ExpiredParkingLotTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ParkingService parkingService;
    @Autowired private ParkingLotRepository parkingLotRepository;
    @Autowired private ParkingRentalRepository parkingRentalRepository;
    @Autowired private ApartmentRepository apartmentRepository;

    private void rented(String lotCode, LocalDate end) {
        Apartment apartment = apartmentRepository.findByApartmentNumber("A0012");
        ParkingLot lot = parkingLotRepository.findByLotCode(lotCode).orElseThrow();
        lot.setStatus(ParkingLotStatus.RENTED);
        lot.setPlate("29A-00001");
        lot = parkingLotRepository.save(lot);
        ParkingRental rental = new ParkingRental();
        rental.setApartment(apartment);
        rental.setParkingLot(lot);
        rental.setStartDate(end.minusDays(30));
        rental.setEndDate(end);
        parkingRentalRepository.save(rental);
    }

    private ParkingLot lot(String lotCode) {
        return parkingLotRepository.findByLotCode(lotCode).orElseThrow();
    }

    @Test
    void onlyExpiredLotsAreReleased() {
        rented("C94", AppClock.today());
        rented("C95", AppClock.today().plusDays(1));

        assertThat(parkingService.getAvailableParkingLots())
                .extracting(ParkingLot::getLotCode).contains("C94").doesNotContain("C95");

        assertThat(lot("C94").getStatus()).isEqualTo(ParkingLotStatus.AVAILABLE);
        assertThat(lot("C94").getPlate()).isEmpty();
        assertThat(lot("C95").getStatus()).isEqualTo(ParkingLotStatus.RENTED);
        assertThat(lot("C95").getPlate()).isEqualTo("29A-00001");
    }

    @Test
    void expiredLotCanBeRentedAgainAndShowsTheNewRental() throws Exception {
        rented("C96", AppClock.today().minusDays(5));
        String token = "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"admin\",\"password\":\"1234567890\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString().trim();
        LocalDate start = AppClock.today().plusDays(1);
        String body = "{\"parkingLotCode\":\"C96\",\"plate\":\"30A-99999\",\"startDate\":\"" + start
                + "\",\"endDate\":\"" + start.plusDays(30) + "\"}";

        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0023")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/parking-rentals/new/view/C96").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentNumber").value("A0023"))
                .andExpect(jsonPath("$.licensePlate").value("30A-99999"))
                .andExpect(jsonPath("$.endDate").value(start.plusDays(30).toString()));

        // Còn hạn thì vẫn không thuê chồng được
        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }
}
