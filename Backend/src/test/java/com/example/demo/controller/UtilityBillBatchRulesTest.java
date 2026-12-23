package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillType;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Quy tắc tạo khoản thu điện nước hàng loạt: số liệu hợp lệ, không tạo trùng trong tháng, làm tròn tiền. */
class UtilityBillBatchRulesTest {

    @Test
    void negativeOrNonNumericUsageIsReportedNotSkipped() {
        List<String> errors = new ArrayList<>();
        assertThat(UtilityBillBatchController.parseUsage("", "0601", "điện", errors)).isEqualTo(0.0);
        assertThat(UtilityBillBatchController.parseUsage("12,5", "0601", "nước", errors)).isEqualTo(12.5);
        assertThat(UtilityBillBatchController.parseUsage("-3", "0601", "điện", errors)).isNull();
        assertThat(UtilityBillBatchController.parseUsage("abc", "0603", "nước", errors)).isNull();
        assertThat(errors).hasSize(2);
        assertThat(errors.get(0)).contains("0601").contains("âm");
    }

    @Test
    void sameApartmentTypeAndMonthIsADuplicate() {
        Bill old = new Bill();
        old.setApartmentNumber("0601");
        old.setBillType(BillType.ELECTRICITY);
        old.setCreatedAt(LocalDateTime.of(2026, 12, 5, 9, 0));
        List<Bill> existing = List.of(old);
        LocalDate dec = LocalDate.of(2026, 12, 23);

        assertThat(UtilityBillBatchController.alreadyBilled(existing, "0601", BillType.ELECTRICITY, dec)).isTrue();
        assertThat(UtilityBillBatchController.alreadyBilled(existing, "0601", BillType.WATER, dec)).isFalse();
        assertThat(UtilityBillBatchController.alreadyBilled(existing, "0603", BillType.ELECTRICITY, dec)).isFalse();
        assertThat(UtilityBillBatchController.alreadyBilled(existing, "0601", BillType.ELECTRICITY, LocalDate.of(2027, 1, 2))).isFalse();
    }

    @Test
    void amountsAreRoundedToWholeDong() {
        assertThat(UtilityBillBatchController.roundVnd(12.5, 3500L)).isEqualTo(43750.0);
        assertThat(UtilityBillBatchController.roundVnd(0.333, 3500L)).isEqualTo(1166.0);
    }
}
