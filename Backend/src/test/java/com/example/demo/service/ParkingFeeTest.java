package com.example.demo.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

/** Phí gửi xe tính theo tháng (US05, US14): làm tròn lên theo chu kỳ 30 ngày. */
class ParkingFeeTest {

    private static final LocalDate START = LocalDate.of(2026, 12, 21);

    @Test
    void anyRentalIsChargedAtLeastOneMonth() {
        assertThat(BillService.parkingMonths(START, START)).isEqualTo(1);
        assertThat(BillService.parkingMonths(START, START.plusDays(1))).isEqualTo(1);
        assertThat(BillService.parkingMonths(START, START.plusDays(30))).isEqualTo(1);
    }

    @Test
    void partialMonthsAreRoundedUp() {
        assertThat(BillService.parkingMonths(START, START.plusDays(31))).isEqualTo(2);
        assertThat(BillService.parkingMonths(START, START.plusDays(90))).isEqualTo(3);
    }
}
