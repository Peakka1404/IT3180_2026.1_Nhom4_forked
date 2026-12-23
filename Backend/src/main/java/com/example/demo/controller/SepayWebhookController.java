package com.example.demo.controller;

import com.example.demo.config.SepayConfig;
import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.service.BillService;
import com.example.demo.service.InvoiceService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Nhận webhook giao dịch từ SePay và đối soát tự động (US11).
 * <ul>
 *   <li>Chỉ chấp nhận request có header {@code Authorization: Apikey <SEPAY_API_TOKEN>}.</li>
 *   <li>Chỉ ghi nhận tiền vào, khi khớp mã tham chiếu (RF… cho khoản thu, INV… cho hóa đơn tổng hợp) và đúng số tiền.</li>
 *   <li>Không ghi nhận trùng: giao dịch đã xử lý hoặc khoản đã thanh toán thì bỏ qua.</li>
 *   <li>Trả 200 cho mọi giao dịch đã đọc được (kể cả không khớp) để SePay không gửi lại liên tục.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/webhook")
public class SepayWebhookController {

    private static final Logger log = LoggerFactory.getLogger(SepayWebhookController.class);

    // Mã tham chiếu do hệ thống sinh: RF/INV + id + yyyyMMddHHmmss (chỉ gồm chữ số)
    private static final Pattern BILL_CODE = Pattern.compile("RF\\d{6,}");
    private static final Pattern INVOICE_CODE = Pattern.compile("INV\\d{6,}");

    private final ObjectMapper mapper = new ObjectMapper();

    @Autowired
    private BillService billService;

    @Autowired
    private InvoiceService invoiceService;

    @Autowired
    private SepayConfig sepayConfig;

    @PostMapping("/sepay")
    public ResponseEntity<?> handleSepayWebhook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody String payload) {

        if (!validApiKey(authHeader)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Invalid API Key"));
        }

        JsonNode data;
        try {
            data = mapper.readTree(payload);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Invalid JSON"));
        }

        String transactionId = data.path("id").asText("");
        String transferType = data.path("transferType").asText("");
        double amount = data.path("transferAmount").asDouble(0);
        // SePay đặt nội dung chuyển khoản ở "content"; một số ngân hàng chỉ có ở "description" hoặc "code"
        String text = String.join(" ",
                data.path("code").asText(""), data.path("content").asText(""), data.path("description").asText(""))
                .toUpperCase(Locale.ROOT);

        if (!"in".equalsIgnoreCase(transferType)) {
            return ok("Not an incoming transaction");
        }

        String billCode = find(BILL_CODE, text);
        if (billCode != null) {
            return handleBill(billCode, amount, transactionId);
        }

        String invoiceCode = find(INVOICE_CODE, text);
        if (invoiceCode != null) {
            boolean processed = invoiceService.processPaymentWebhook(invoiceCode, amount, transactionId);
            if (!processed) {
                invoiceService.notifyPaymentMismatch(invoiceCode, amount, transactionId);
            }
            return processed ? ok("Invoice payment processed")
                    : ok("Invoice not found or amount does not match");
        }

        log.info("SePay: giao dịch {} không có mã tham chiếu của hệ thống", transactionId);
        return ok("No matching reference code");
    }

    private ResponseEntity<?> handleBill(String code, double amount, String transactionId) {
        List<Bill> bills = billService.findByPaymentReferenceCode(code);
        if (bills == null || bills.isEmpty()) {
            log.warn("SePay: không tìm thấy khoản thu có mã {}", code);
            return ok("Bill not found");
        }
        Bill bill = bills.get(0);

        if (bill.getStatus() == BillStatus.PAID) {
            return ok("Bill already paid");
        }
        if (bill.getAmount() == null || Math.abs(bill.getAmount() - amount) >= 0.5) {
            bill.setPaymentError(String.format(com.example.demo.util.VnFormat.VN, "Chuyển khoản %,.0f VNĐ không khớp số tiền %,.0f VNĐ (giao dịch %s)",
                    amount, bill.getAmount() == null ? 0 : bill.getAmount(), transactionId));
            billService.save(bill);
            billService.sendPaymentMismatchNotice(bill, amount, transactionId);
            return ok("Amount does not match");
        }

        bill.setStatus(BillStatus.PAID);
        bill.setPaymentError(null);
        bill.setTransactionId(transactionId);
        bill.setLastCheckTime(LocalDateTime.now());
        billService.save(bill);
        billService.sendPaymentConfirmation(bill);
        return ok("Bill payment processed");
    }

    private boolean validApiKey(String authHeader) {
        String expected = sepayConfig.getApiToken();
        if (expected == null || expected.isBlank() || authHeader == null) {
            return false;
        }
        String prefix = "apikey ";
        if (!authHeader.toLowerCase(Locale.ROOT).startsWith(prefix)) {
            return false;
        }
        String provided = authHeader.substring(prefix.length()).trim();
        return MessageDigest.isEqual(provided.getBytes(StandardCharsets.UTF_8),
                expected.trim().getBytes(StandardCharsets.UTF_8));
    }

    private static String find(Pattern pattern, String text) {
        Matcher m = pattern.matcher(text);
        return m.find() ? m.group() : null;
    }

    private static ResponseEntity<?> ok(String message) {
        return ResponseEntity.ok(Map.of("success", true, "message", message));
    }
}
