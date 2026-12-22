package com.example.demo.controller;

import com.example.demo.security.CurrentUserAccess;
import com.example.demo.service.BillService;
import com.example.demo.service.InvoiceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.demo.repository.BillRepository;
import com.example.demo.service.SepayQrService;

@RestController
@RequestMapping("/api/qrcode")
public class SepayQrController {

    @Autowired
    private SepayQrService sepayQrService;

    @Autowired
    private BillRepository billRepository;
    @Autowired
    private BillService billService;
    @Autowired
    private InvoiceService invoiceService;

    @Autowired
    private CurrentUserAccess access;

    @Autowired
    private com.example.demo.config.SepayConfig sepayConfig;

    /** Tài khoản nhận tiền đang cấu hình (biến môi trường SEPAY_*), để giao diện hiển thị đúng. */
    @GetMapping("/bank-info")
    public java.util.Map<String, Object> bankInfo() {
        String number = sepayConfig.getAccountNumber();
        boolean configured = number != null && !number.isBlank();
        return java.util.Map.of(
                "configured", configured,
                "bank", configured ? sepayConfig.getAccountBank() : "",
                "accountNumber", configured ? number : "",
                "accountName", configured ? sepayConfig.getAccountName() : "");
    }

    @GetMapping("/{billId}")
    public ResponseEntity<?> getQrCodeUrl(@PathVariable Long billId) {
        return billService.findById(billId)
            .<ResponseEntity<?>>map(bill -> {
                if (!access.canAccessApartment(bill.getApartmentNumber())) {
                    return ResponseEntity.status(403).build();
                }
                String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, false);
                // Lưu mã tham chiếu và QR để webhook SePay đối soát được
                bill.setQrCodeUrl(qrCodeUrl);
                billService.save(bill);
                return ResponseEntity.ok().body(new QrCodeResponse(qrCodeUrl, bill.getPaymentReferenceCode()));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/regenerate/{billId}")
    public ResponseEntity<?> regenerateQrCode(@PathVariable Long billId) {
        return billService.findById(billId)
            .<ResponseEntity<?>>map(bill -> {
                if (!access.canAccessApartment(bill.getApartmentNumber())) {
                    return ResponseEntity.status(403).build();
                }
                String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, true);
                // Lưu mã tham chiếu và QR để webhook SePay đối soát được
                bill.setQrCodeUrl(qrCodeUrl);
                billService.save(bill);
                return ResponseEntity.ok().body(new QrCodeResponse(qrCodeUrl, bill.getPaymentReferenceCode()));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/invoice/regenerate/{invoiceId}")
    public ResponseEntity<?> regenerateInvoiceQrCode(@PathVariable Long invoiceId) {
        return invoiceService.findById(invoiceId)
            .<ResponseEntity<?>>map(invoice -> {
                if (!access.canAccessApartment(invoice.getApartmentNumber())) {
                    return ResponseEntity.status(403).build();
                }
                String qrCodeUrl = sepayQrService.generateQrCodeUrl(invoice, true);
                // Lưu mã tham chiếu và QR để webhook SePay đối soát được
                invoice.setQrCodeUrl(qrCodeUrl);
                invoiceService.save(invoice);
                return ResponseEntity.ok().body(new QrCodeResponse(qrCodeUrl, invoice.getPaymentReferenceCode()));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/invoice/{invoiceId}")
    public ResponseEntity<?> getInvoiceQrCodeUrl(@PathVariable Long invoiceId) {
        return invoiceService.findById(invoiceId)
            .<ResponseEntity<?>>map(invoice -> {
                if (!access.canAccessApartment(invoice.getApartmentNumber())) {
                    return ResponseEntity.status(403).build();
                }
                String qrCodeUrl = sepayQrService.generateQrCodeUrl(invoice, false);
                // Lưu mã tham chiếu và QR để webhook SePay đối soát được
                invoice.setQrCodeUrl(qrCodeUrl);
                invoiceService.save(invoice);
                return ResponseEntity.ok().body(new QrCodeResponse(qrCodeUrl, invoice.getPaymentReferenceCode()));
            })
            .orElse(ResponseEntity.notFound().build());
    }

//
//    @GetMapping("/regenerate/godMode")
//    public void regenerateQrAllCode() {
//        billService.regenerateAllQrCode();
//        invoiceService.regenerateAllQrCode();
//    }

    // Cập nhật response class:
    public static class QrCodeResponse {
        private String qrCodeUrl;
        private String referenceCode;

        public QrCodeResponse(String qrCodeUrl, String referenceCode) {
            this.qrCodeUrl = qrCodeUrl;
            this.referenceCode = referenceCode;
        }

        public String getQrCodeUrl() {
            return qrCodeUrl;
        }

        public void setQrCodeUrl(String qrCodeUrl) {
            this.qrCodeUrl = qrCodeUrl;
        }

        public String getReferenceCode() {
            return referenceCode;
        }

        public void setReferenceCode(String referenceCode) {
            this.referenceCode = referenceCode;
        }
    }
}