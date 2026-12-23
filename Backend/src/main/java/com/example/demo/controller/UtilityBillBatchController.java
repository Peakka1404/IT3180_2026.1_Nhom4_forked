package com.example.demo.controller;

import com.example.demo.entity.*;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/utility-bills")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class UtilityBillBatchController {

    @Autowired
    private ApartmentService apartmentService;

    @Autowired
    private BillService billService;

    @Autowired
    private ApartmentFeeUnitService feeUnitService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private SepayQrService sepayQrService;


    @GetMapping
    public ResponseEntity<Map<String, Object>> getUtilityBillsData() {
        List<Apartment> apartments = apartmentService.getAllApartments();
        
        apartments.removeIf(apartment -> apartment.getStatus() == null || apartment.getStatus().name().equals("VACANT"));

        ApartmentFeeUnit feeUnit = feeUnitService.getFeeUnit();

        LocalDate now = LocalDate.now();
        
        Map<String, Object> response = new HashMap<>();
        response.put("apartments", apartments);
        response.put("waterFeePerM3", feeUnit.getWaterFeePerM3());
        response.put("electricityFeePerKWh", feeUnit.getElectricityFeePerKWh());
        response.put("currentMonth", now.getMonthValue());
        response.put("currentYear", now.getYear());
        response.put("defaultDueDate", now.plusDays(5));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateUtilityBills(
            @RequestBody Map<String, Object> requestData) {
        try {
            @SuppressWarnings("unchecked")
            Map<String, String> formData = (Map<String, String>) requestData.get("formData");
            LocalDate dueDate = LocalDate.parse((String) requestData.get("dueDate"));

            ApartmentFeeUnit feeUnit = feeUnitService.getFeeUnit();
            
            Long waterFeePerM3 = feeUnit.getWaterFeePerM3();
            Long electricityFeePerKWh = feeUnit.getElectricityFeePerKWh();
            
            // Kiểm tra toàn bộ số liệu trước: có ô sai thì không tạo khoản nào
            List<String> errors = new ArrayList<>();
            Map<String, double[]> usage = new java.util.TreeMap<>();
            for (String key : formData.keySet()) {
                if (!key.startsWith("electricity_")) continue;
                String apartmentNumber = key.substring("electricity_".length());
                Double electricity = parseUsage(formData.get(key), apartmentNumber, "điện", errors);
                Double water = parseUsage(formData.get("water_" + apartmentNumber), apartmentNumber, "nước", errors);
                if (electricity != null && water != null) {
                    usage.put(apartmentNumber, new double[]{electricity, water});
                }
            }
            if (!errors.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "status", "error",
                        "message", "Số liệu không hợp lệ, chưa tạo khoản thu nào: " + String.join("; ", errors),
                        "errors", errors));
            }

            LocalDate today = LocalDate.now();
            List<Bill> existing = billService.getAllBills();
            List<Bill> newBills = new ArrayList<>();
            List<String> skipped = new ArrayList<>();

            for (Map.Entry<String, double[]> entry : usage.entrySet()) {
                String apartmentNumber = entry.getKey();
                double electricity = entry.getValue()[0];
                double water = entry.getValue()[1];
                addUtilityBill(newBills, skipped, existing, apartmentNumber, BillType.ELECTRICITY, electricity,
                        electricityFeePerKWh, "Tiền điện", "kWh", today, dueDate);
                addUtilityBill(newBills, skipped, existing, apartmentNumber, BillType.WATER, water,
                        waterFeePerM3, "Tiền nước", "m³", today, dueDate);
            }

            newBills = billService.saveAll(newBills);
            for (Bill bill : newBills) {
                // generateQrCodeUrl tự gán mã tham chiếu cho khoản thu và trả về đường dẫn ảnh QR
                bill.setQrCodeUrl(sepayQrService.generateQrCodeUrl(bill, true));
                billService.save(bill);
            }
            for (Bill bill : newBills) {
                Apartment apartment = apartmentService.findByApartmentNumber(bill.getApartmentNumber());
                if (apartment != null) {
                    apartment.getBillIds().add(bill.getId());
                    apartmentService.save(apartment);
                    if (apartment.getResidentIds() != null) {
                        for (Long residentId : apartment.getResidentIds()) {
                            notificationService.createNotification(
                                    residentId,
                                    String.format(com.example.demo.util.VnFormat.VN, "Khoản thu %s. Số tiền: %,.0f VNĐ.", noticeName(bill), bill.getAmount()),
                                    "Bill: " + bill.getDescription(),
                                    "/bills/" + bill.getId() + "/payment"
                            );
                        }
                    }
                }
            }
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", skipped.isEmpty()
                    ? String.format("Đã tạo %d khoản thu điện nước và gửi thông báo cho cư dân!", newBills.size())
                    : String.format("Đã tạo %d khoản thu điện nước. Bỏ qua %d khoản đã tạo trong tháng này: %s",
                            newBills.size(), skipped.size(), String.join(", ", skipped)));
            response.put("skipped", skipped);
            response.put("status", "success");
            response.put("billsCount", newBills.size());
            response.put("bills", newBills);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("message", "Lỗi khi tạo khoản thu: " + e.getMessage());
            error.put("status", "error");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
        }
    }

    /** Đọc lượng tiêu thụ: để trống = 0; số âm hoặc không phải số thì ghi lỗi. */
    static Double parseUsage(String raw, String apartmentNumber, String kind, List<String> errors) {
        if (raw == null || raw.isBlank()) return 0.0;
        try {
            double value = Double.parseDouble(raw.trim().replace(',', '.'));
            if (value < 0 || Double.isNaN(value) || Double.isInfinite(value)) {
                errors.add("Căn " + apartmentNumber + ": lượng " + kind + " không được âm (" + raw + ")");
                return null;
            }
            return value;
        } catch (NumberFormatException e) {
            errors.add("Căn " + apartmentNumber + ": lượng " + kind + " không phải số (" + raw + ")");
            return null;
        }
    }

    /** Mô tả trong thông báo: "Tiền điện tháng …" -> "tiền điện tháng …", đứng sau chữ "Khoản thu". */
    static String noticeName(Bill bill) {
        String d = bill.getDescription();
        return d.substring(0, 1).toLowerCase() + d.substring(1);
    }

    /** Khoản điện/nước của căn hộ đã được tạo trong cùng tháng chưa (chống tạo trùng khi bấm lại). */
    static boolean alreadyBilled(List<Bill> existing, String apartmentNumber, BillType type, LocalDate month) {
        for (Bill b : existing) {
            if (b.getBillType() != type || !apartmentNumber.equals(b.getApartmentNumber())) continue;
            LocalDateTime created = b.getCreatedAt();
            if (created != null && created.getYear() == month.getYear() && created.getMonthValue() == month.getMonthValue()) {
                return true;
            }
            String d = b.getDescription() == null ? "" : b.getDescription();
            if (d.contains("tháng " + month.getMonthValue() + "/" + month.getYear())
                    || d.contains("tháng " + month.getMonthValue() + " " + month.getYear())) {
                return true;
            }
        }
        return false;
    }

    /** Số tiền làm tròn tới đồng. */
    static double roundVnd(double usage, Long unitPrice) {
        return Math.round(usage * (unitPrice == null ? 0 : unitPrice));
    }

    private void addUtilityBill(List<Bill> newBills, List<String> skipped, List<Bill> existing, String apartmentNumber,
                                BillType type, double usage, Long unitPrice, String label, String unit,
                                LocalDate today, LocalDate dueDate) {
        // Không dùng, hoặc đơn giá đang là 0: không tạo khoản thu 0đ
        if (usage <= 0 || roundVnd(usage, unitPrice) <= 0) return;
        if (alreadyBilled(existing, apartmentNumber, type, today)) {
            skipped.add(label.toLowerCase() + " căn " + apartmentNumber);
            return;
        }
        Bill bill = new Bill();
        bill.setApartmentNumber(apartmentNumber);
        bill.setBillType(type);
        bill.setAmount(roundVnd(usage, unitPrice));
        bill.setStatus(BillStatus.UNPAID);
        bill.setDueDate(dueDate);
        String amountText = usage == Math.rint(usage) ? String.valueOf((long) usage)
                : String.format(com.example.demo.util.VnFormat.VN, "%.2f", usage);
        bill.setDescription(String.format("%s tháng %d/%d căn %s (%s %s)", label,
                today.getMonthValue(), today.getYear(), apartmentNumber, amountText, unit));
        bill.setCreatedAt(LocalDateTime.now());
        newBills.add(bill);
    }
} 