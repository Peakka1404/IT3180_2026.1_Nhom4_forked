package com.example.demo.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class ParkingRentalFormDto {

    @NotNull(message = "Vui lòng chọn chỗ đỗ xe")
    private String parkingLotCode;

    /** Ngày bắt đầu gửi xe (US14); để trống thì tính từ hôm nay. */
    @FutureOrPresent(message = "Ngày bắt đầu không được trước hôm nay")
    private LocalDate startDate;

    @NotNull(message = "Ngày đến hạn không được để trống")
    @Future(message = "Ngày đến hạn phải sau ngày hôm nay")
    private LocalDate endDate;

    @NotNull(message = "Vui lòng chọn biển số xe")
    private String plate;
}