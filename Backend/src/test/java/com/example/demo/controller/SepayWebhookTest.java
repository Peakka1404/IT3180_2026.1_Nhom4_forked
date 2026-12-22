package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.BillRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Đối soát tự động qua webhook SePay (US11): chỉ ghi nhận khi khớp mã tham chiếu và số tiền, không ghi trùng. */
@SpringBootTest
@AutoConfigureMockMvc
class SepayWebhookTest {

    // Trùng với sepay.api.token trong src/test/resources/application.properties
    private static final String AUTH = "Apikey test-token";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private BillRepository billRepository;

    private Bill unpaidBill(String code, double amount) {
        Bill bill = new Bill();
        bill.setApartmentNumber("KHONG-TON-TAI");
        bill.setBillType(BillType.SERVICE_COST);
        bill.setAmount(amount);
        bill.setDueDate(LocalDate.now().plusDays(7));
        bill.setDescription("Phí dịch vụ thử nghiệm");
        bill.setStatus(BillStatus.UNPAID);
        bill.setPaymentReferenceCode(code);
        return billRepository.save(bill);
    }

    private String payload(String id, double amount, String content) {
        return String.format("{\"id\":\"%s\",\"gateway\":\"MBBank\",\"transferType\":\"in\","
                + "\"transferAmount\":%s,\"content\":\"%s\",\"description\":\"\"}", id, amount, content);
    }

    @Test
    void rejectsRequestsWithoutTheApiKey() throws Exception {
        mockMvc.perform(post("/api/webhook/sepay").contentType(MediaType.APPLICATION_JSON)
                        .content(payload("1", 1000, "RF1")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/webhook/sepay").header("Authorization", "Apikey sai-khoa")
                        .contentType(MediaType.APPLICATION_JSON).content(payload("1", 1000, "RF1")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void marksTheBillPaidOnceWhenCodeAndAmountMatch() throws Exception {
        Bill bill = unpaidBill("RF90120261223101500", 350000);

        // Ngân hàng thường viết hoa, bỏ dấu và dính liền nội dung
        mockMvc.perform(post("/api/webhook/sepay").header("Authorization", AUTH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload("TX-1", 350000, "MBVCB.123 RF90120261223101500PHI DICH VU")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Bill payment processed"));

        Bill paid = billRepository.findById(bill.getId()).orElseThrow();
        assertThat(paid.getStatus()).isEqualTo(BillStatus.PAID);
        assertThat(paid.getTransactionId()).isEqualTo("TX-1");

        // SePay gửi lại cùng giao dịch: không ghi nhận lần nữa
        mockMvc.perform(post("/api/webhook/sepay").header("Authorization", AUTH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload("TX-1", 350000, "RF90120261223101500")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Bill already paid"));
        assertThat(billRepository.findById(bill.getId()).orElseThrow().getTransactionId()).isEqualTo("TX-1");
    }

    @Test
    void keepsTheBillUnpaidWhenTheAmountDiffers() throws Exception {
        Bill bill = unpaidBill("RF90220261223101500", 350000);

        mockMvc.perform(post("/api/webhook/sepay").header("Authorization", AUTH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload("TX-2", 300000, "RF90220261223101500")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Amount does not match"));

        Bill after = billRepository.findById(bill.getId()).orElseThrow();
        assertThat(after.getStatus()).isEqualTo(BillStatus.UNPAID);
        assertThat(after.getPaymentError()).contains("không khớp");
    }

    @Test
    void ignoresOutgoingAndUnknownTransfers() throws Exception {
        mockMvc.perform(post("/api/webhook/sepay").header("Authorization", AUTH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload("TX-3", 100000, "chuyen tien an trua")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("No matching reference code"));
        mockMvc.perform(post("/api/webhook/sepay").header("Authorization", AUTH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"TX-4\",\"transferType\":\"out\",\"transferAmount\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Not an incoming transaction"));
    }
}
