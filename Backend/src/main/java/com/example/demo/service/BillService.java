package com.example.demo.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

import com.example.demo.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.BillDTO;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.BillRepository;
import com.example.demo.repository.ResidentRepository;

@Service
public class BillService {
    @Autowired
    private BillRepository billRepository;
    @Autowired
    private ApartmentRepository apartmentRepository;
    @Autowired
    private NotificationService notificationService;
    @Autowired
    private ResidentRepository residentRepository;
    @Autowired
    private SepayQrService sepayQrService;
    @Autowired
    private ApartmentFeeUnitService apartmentFeeUnitService;

    public List<Bill> getAllBills() {
        return billRepository.findAll();
    }
    public Bill getBillById(Long id) {
        return billRepository.findById(id).orElse(null);
    }
    public Bill save(Bill bill) { return billRepository.save(bill); }
    public void deleteBillById(Long id) { billRepository.deleteById(id); }

    public List<Bill> filterBills(Map<String, Object> filterParams) {
        String filterLogic = (String) filterParams.getOrDefault("filterLogic", "AND");
        
        String apartmentNumber = (String) filterParams.get("apartmentNumber");
        String description = (String) filterParams.get("description");
        Double minAmount = (Double) filterParams.get("minAmount");
        Double maxAmount = (Double) filterParams.get("maxAmount");
        List<BillType> billTypes = (List<BillType>) filterParams.get("billType");
        LocalDate fromDueDate = (LocalDate) filterParams.get("fromDueDate");
        LocalDate toDueDate = (LocalDate) filterParams.get("toDueDate");
        List<BillStatus> statuses = (List<BillStatus>) filterParams.get("status");
        List<Integer> floors = (List<Integer>) filterParams.get("floors");

        if ("OR".equalsIgnoreCase(filterLogic)) {
            Set<Bill> results = new HashSet<>();
            
            if (apartmentNumber != null && !apartmentNumber.isEmpty()) {
                results.addAll(billRepository.findByApartmentNumberContainingIgnoreCase(apartmentNumber));
            }
            
            if (description != null && !description.isEmpty()) {
                results.addAll(billRepository.findByDescriptionContainingIgnoreCase(description));
            }
            
            if (minAmount != null) {
                results.addAll(billRepository.findByAmountGreaterThanEqual(minAmount));
            }
            
            if (maxAmount != null) {
                results.addAll(billRepository.findByAmountLessThanEqual(maxAmount));
            }
            
            if (billTypes != null && !billTypes.isEmpty()) {
                results.addAll(billRepository.findByBillTypeIn(billTypes));
            }
            
            if (fromDueDate != null) {
                results.addAll(billRepository.findByDueDateGreaterThanEqual(fromDueDate));
            }
            
            if (toDueDate != null) {
                results.addAll(billRepository.findByDueDateLessThanEqual(toDueDate));
            }
            
            if (statuses != null && !statuses.isEmpty()) {
                results.addAll(billRepository.findByStatusIn(statuses));
            }
            
            if (floors != null && !floors.isEmpty()) {
                List<String> apartmentNumbersByFloors = apartmentRepository.findByFloorIn(floors).stream()
                    .map(Apartment::getApartmentNumber)
                    .collect(Collectors.toList());
                
                if (!apartmentNumbersByFloors.isEmpty()) {
                    results.addAll(billRepository.findAll().stream()
                        .filter(bill -> apartmentNumbersByFloors.contains(bill.getApartmentNumber()))
                        .collect(Collectors.toList()));
                }
            }
            
            return new ArrayList<>(results);
        } else {
            Specification<Bill> spec = null;
            
            if (apartmentNumber != null && !apartmentNumber.isEmpty()) {
                Specification<Bill> apartmentNumberSpec = (root, query, cb) ->
                    cb.like(cb.lower(root.get("apartmentNumber")), "%" + apartmentNumber.toLowerCase() + "%");
                spec = spec == null ? apartmentNumberSpec : spec.and(apartmentNumberSpec);
            }
            
            if (description != null && !description.isEmpty()) {
                Specification<Bill> descriptionSpec = (root, query, cb) ->
                    cb.like(cb.lower(root.get("description")), "%" + description.toLowerCase() + "%");
                spec = spec == null ? descriptionSpec : spec.and(descriptionSpec);
            }
            
            if (minAmount != null) {
                Specification<Bill> minAmountSpec = (root, query, cb) ->
                    cb.greaterThanOrEqualTo(root.get("amount"), minAmount);
                spec = spec == null ? minAmountSpec : spec.and(minAmountSpec);
            }
            
            if (maxAmount != null) {
                Specification<Bill> maxAmountSpec = (root, query, cb) ->
                    cb.lessThanOrEqualTo(root.get("amount"), maxAmount);
                spec = spec == null ? maxAmountSpec : spec.and(maxAmountSpec);
            }
            
            if (billTypes != null && !billTypes.isEmpty()) {
                Specification<Bill> billTypeSpec = (root, query, cb) ->
                    root.get("billType").in(billTypes);
                spec = spec == null ? billTypeSpec : spec.and(billTypeSpec);
            }
            
            if (fromDueDate != null) {
                Specification<Bill> fromDueDateSpec = (root, query, cb) ->
                    cb.greaterThanOrEqualTo(root.get("dueDate"), fromDueDate);
                spec = spec == null ? fromDueDateSpec : spec.and(fromDueDateSpec);
            }
            
            if (toDueDate != null) {
                Specification<Bill> toDueDateSpec = (root, query, cb) ->
                    cb.lessThanOrEqualTo(root.get("dueDate"), toDueDate);
                spec = spec == null ? toDueDateSpec : spec.and(toDueDateSpec);
            }
            
            if (statuses != null && !statuses.isEmpty()) {
                Specification<Bill> statusSpec = (root, query, cb) ->
                    root.get("status").in(statuses);
                spec = spec == null ? statusSpec : spec.and(statusSpec);
            }
            
            if (floors != null && !floors.isEmpty()) {
                List<String> apartmentNumbersByFloors = apartmentRepository.findByFloorIn(floors).stream()
                    .map(Apartment::getApartmentNumber)
                    .collect(Collectors.toList());
                
                if (!apartmentNumbersByFloors.isEmpty()) {
                    Specification<Bill> floorSpec = (root, query, cb) ->
                        root.get("apartmentNumber").in(apartmentNumbersByFloors);
                    spec = spec == null ? floorSpec : spec.and(floorSpec);
                } else {
                    return new ArrayList<>();
                }
            }
            
            return spec == null ? billRepository.findAll() : billRepository.findAll(spec);
        }
    }

    @Transactional
    public void saveBill(BillDTO billDTO) {
        Bill bill = new Bill();
        bill.setApartmentNumber(billDTO.getApartmentNumber());
        bill.setAmount(billDTO.getAmount());
        bill.setBillType(billDTO.getBillType());
        bill.setDueDate(billDTO.getDueDate());
        bill.setDescription(billDTO.getDescription());
        bill.setStatus(BillStatus.UNPAID);
        
        billRepository.save(bill);

        bill.setPaymentReferenceCode(sepayQrService.generateReferenceCode(bill));
        try {
            String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, false);
            bill.setQrCodeUrl(qrCodeUrl);
            billRepository.save(bill);
        } catch (Exception e) {
            bill.setPaymentError("Lỗi tạo mã QR: " + e.getMessage());
            billRepository.save(bill);
        }

        sendBillNotification(bill);

        Apartment apartment = apartmentRepository.findByApartmentNumber(billDTO.getApartmentNumber());
        if (apartment != null) {
            Set<Long> billIds = apartment.getBillIds();
            if (billIds == null) {
                billIds = new HashSet<>();
            }
            billIds.add(bill.getId());
            apartment.setBillIds(billIds);
            apartmentRepository.save(apartment);
        }
    }

    /** Số tháng gửi xe tính tiền: làm tròn lên theo chu kỳ 30 ngày, tối thiểu 1 tháng. */
    static long parkingMonths(LocalDate start, LocalDate end) {
        long days = Math.max(1, ChronoUnit.DAYS.between(start, end));
        return (days + 29) / 30;
    }

    /**
     * Tạo khoản phí gửi xe khi cư dân thuê chỗ đỗ (US14): đơn giá theo tháng (US05) × số tháng thuê,
     * hạn nộp 7 ngày kể từ ngày thuê (không muộn hơn ngày kết thúc).
     */
    public Bill saveParkingBill(ParkingRental rental) {
        Bill bill = new Bill();
        bill.setApartmentNumber(rental.getApartment().getApartmentNumber());
        bill.setBillType(BillType.SERVICE_COST);
        LocalDate due = rental.getStartDate().plusDays(7);
        if (rental.getEndDate() != null && rental.getEndDate().isBefore(due)) {
            due = rental.getEndDate();
        }
        bill.setDueDate(due);
        String vehicle = switch (rental.getParkingLot().getType()) {
            case CAR -> "ô tô";
            case MOTORBIKE -> "xe máy";
        };
        DateTimeFormatter vn = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        bill.setDescription("Phí gửi xe " + vehicle + " chỗ " + rental.getParkingLot().getLotCode()
                + " từ " + rental.getStartDate().format(vn) + " đến " + rental.getEndDate().format(vn));
        bill.setStatus(BillStatus.UNPAID);

        long months = parkingMonths(rental.getStartDate(), rental.getEndDate());

        ApartmentFeeUnit apartmentFeeUnit = apartmentFeeUnitService.getFeeUnit();
        Long rateObj = switch (rental.getParkingLot().getType()) {
            case CAR -> apartmentFeeUnit.getCarParkingFeeByMonth();
            case MOTORBIKE -> apartmentFeeUnit.getMotorbikeParkingFeeByMonth();
        };
        long monthlyRate = rateObj != null ? rateObj : 0L;

        double fee = (double) monthlyRate * months;
        bill.setAmount(fee);

        billRepository.save(bill);

        bill.setPaymentReferenceCode(sepayQrService.generateReferenceCode(bill));
        try {
            String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, false);
            bill.setQrCodeUrl(qrCodeUrl);
            billRepository.save(bill);
        } catch (Exception e) {
            bill.setPaymentError("Lỗi tạo mã QR: " + e.getMessage());
            billRepository.save(bill);
        }

        // Thông báo phí gửi xe do ParkingService gửi (gộp với xác nhận thuê chỗ)

        Apartment apartment = apartmentRepository.findByApartmentNumber(rental.getApartment().getApartmentNumber());
        if (apartment != null) {
            Set<Long> billIds = apartment.getBillIds();
            if (billIds == null) {
                billIds = new HashSet<>();
            }
            billIds.add(bill.getId());
            apartment.setBillIds(billIds);
            apartmentRepository.save(apartment);
        }
        return bill;
    }

    public void saveApartmentBill(Apartment apartment, String message, Long fee) {
        // Đơn giá chưa thiết lập (0) hoặc căn hộ chưa có diện tích: không tạo khoản thu 0đ
        if (fee == null || fee <= 0 || apartment.getArea() == null || apartment.getArea() <= 0) {
            return;
        }

        Bill bill = new Bill();

        bill.setApartmentNumber(apartment.getApartmentNumber());
        bill.setBillType(BillType.FIXED_COST);

        LocalDate thisday = LocalDate.now();
        LocalDate dueDate = thisday.plusDays(10);
        bill.setDueDate(dueDate);

        bill.setDescription(message + apartment.getApartmentNumber());
        bill.setStatus(BillStatus.UNPAID);
        bill.setAmount((double) apartment.getArea() * fee);
        billRepository.save(bill);

        bill.setPaymentReferenceCode(sepayQrService.generateReferenceCode(bill));
        try {
            String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, false);
            bill.setQrCodeUrl(qrCodeUrl);
            billRepository.save(bill);
        } catch (Exception e) {
            bill.setPaymentError("Lỗi tạo mã QR: " + e.getMessage());
            billRepository.save(bill);
        }

        sendBillNotification(bill);

        // Gán bill vào căn hộ
        if (apartment != null) {
            Set<Long> billIds = apartment.getBillIds();
            if (billIds == null) {
                billIds = new HashSet<>();
            }
            billIds.add(bill.getId());
            apartment.setBillIds(billIds);
            apartmentRepository.save(apartment);
        }
    }

    @Transactional
    public void updateBill(Bill bill) {
        billRepository.updateBill(bill.getId(), bill.getApartmentNumber(), bill.getBillType(), bill.getAmount(), bill.getDueDate(), bill.getDescription(), bill.getStatus());
    }

    @Transactional
    public void deleteBill(Long id) {
        Bill bill = billRepository.findById(id).orElse(null);
        if (bill != null) {
            Apartment apartment = apartmentRepository.findByApartmentNumber(bill.getApartmentNumber());
            if (apartment != null) {
                Set<Long> billIds = apartment.getBillIds();
                if (billIds != null) {
                    billIds.remove(bill.getId());
                    apartment.setBillIds(billIds);
                    apartmentRepository.save(apartment);
                }
            }
            billRepository.deleteById(id);
        }
    }

    public Set<Bill> findByIdIn(Set<Long> billIds) {
        return billRepository.findByIdIn(billIds);
    }
    public Optional<Bill> findById(Long id) {
        return billRepository.findById(id);
    }

    /** Tên khoản thu dùng trong thông báo, VD "Khoản thu phí cố định". */
    static String billName(Bill bill) {
        return bill.getBillType() == null ? "Khoản thu" : "Khoản thu " + bill.getBillType().getLabelVi();
    }

    private void sendBillNotification(Bill bill) {
        Apartment apartment = apartmentRepository.findByApartmentNumber(bill.getApartmentNumber());
        if (apartment == null || apartment.getResidentIds() == null || apartment.getResidentIds().isEmpty()) {
            return;
        }

        List<Resident> residents = residentRepository.findAllById(apartment.getResidentIds());

        String notificationMessage = String.format(com.example.demo.util.VnFormat.VN, 
                "%s mới cho căn hộ %s. Số tiền: %,.0f VNĐ. Hạn thanh toán: %s",
                billName(bill),
                bill.getApartmentNumber(),
                bill.getAmount(),
                bill.getDueDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))
        );

        for (Resident resident : residents) {
            notificationService.createNotification(
                    resident.getId(),
                    notificationMessage,
                    "Bill: " + bill.getDescription(),
                    "/bills/" + bill.getId() + "/payment"
            );
        }
    }

    @Scheduled(cron = "0 0 8 * * ?")
    @Transactional
    public void sendPaymentReminders() {
        LocalDate today = LocalDate.now();
        LocalDate reminderDate = today.plusDays(5);

        List<Bill> billsWithDueDateApproaching = billRepository.findBillsWithDueDateApproaching(reminderDate, BillStatus.UNPAID);

        for (Bill bill : billsWithDueDateApproaching) {
            Apartment apartment = apartmentRepository.findByApartmentNumber(bill.getApartmentNumber());
            if (apartment == null || apartment.getResidentIds() == null || apartment.getResidentIds().isEmpty()) {
                continue;
            }

            Set<Long> residentIds = apartment.getResidentIds();
            String reminderMessage = String.format(com.example.demo.util.VnFormat.VN, 
                    "NHẮC NHỞ THANH TOÁN: %s cho căn hộ %s sắp đến hạn. " +
                    "Số tiền: %,.0f VNĐ. Hạn thanh toán: %s. Vui lòng thanh toán đúng hạn!",
                    billName(bill),
                    bill.getApartmentNumber(),
                    bill.getAmount(),
                    bill.getDueDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))
            );

            for (Long residentId : residentIds) {
                notificationService.createNotification(residentId, reminderMessage,
                        "Bill: " + bill.getDescription(), "/bills/" + bill.getId() + "/payment");
            }
        }
    }

    @Transactional
    public Bill regenerateQrCode(Long billId) {
        Bill bill = billRepository.findById(billId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy hóa đơn"));

        if (bill.isPaid()) {
            throw new RuntimeException("Hóa đơn đã được thanh toán, không thể tạo lại mã QR");
        }

        try {
            bill.setPaymentReferenceCode(sepayQrService.generateReferenceCode(bill));
            String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, false);
            bill.setQrCodeUrl(qrCodeUrl);
            bill.setPaymentError(null);
            billRepository.save(bill);
        } catch (Exception e) {
            bill.setPaymentError("Lỗi tạo mã QR: " + e.getMessage());
            billRepository.save(bill);
            throw new RuntimeException("Không thể tạo mã QR: " + e.getMessage());
        }

        return bill;
    }

    public void regenerateAllQrCode() {
        List<Bill> bills = billRepository.findAll();
        for (Bill bill : bills) {
            String qrCodeUrl = sepayQrService.generateQrCodeUrl(bill, false);
            bill.setQrCodeUrl(qrCodeUrl);
            billRepository.save(bill);
        }
    }

    public void sendPaymentConfirmation(Bill bill) {
        Apartment apartment = apartmentRepository.findByApartmentNumber(bill.getApartmentNumber());
        if (apartment == null || apartment.getResidentIds() == null || apartment.getResidentIds().isEmpty()) {
            return;
        }

        List<Resident> residents = residentRepository.findAllById(apartment.getResidentIds());

        String notificationMessage = String.format(com.example.demo.util.VnFormat.VN, 
                "Thanh toán thành công! %s cho căn hộ %s đã được thanh toán. Số tiền: %,.0f VNĐ.",
                billName(bill),
                bill.getApartmentNumber(),
                bill.getAmount()
        );

        for (Resident resident : residents) {
            notificationService.createNotification(
                    resident.getId(),
                    notificationMessage,
                    "Bill: " + bill.getDescription(),
                    "/user/apartment-detail"
            );
        }
    }

    /**
     * Cư dân chuyển khoản thiếu, thừa hoặc sai số tiền: khoản thu giữ trạng thái chưa thanh toán,
     * cư dân và Ban quản lý đều được báo để đối chiếu, hoàn tiền hoặc thu bù (xác nhận thủ công khi đủ).
     */
    public void sendPaymentMismatchNotice(Bill bill, double received, String transactionId) {
        Apartment apartment = apartmentRepository.findByApartmentNumber(bill.getApartmentNumber());
        double due = bill.getAmount() == null ? 0 : bill.getAmount();
        String message = String.format(com.example.demo.util.VnFormat.VN,
                "CHƯA THANH TOÁN ĐỦ: %s căn hộ %s nhận được %,.0f VNĐ, số phải nộp là %,.0f VNĐ, %s %,.0f VNĐ. "
                        + "Mã giao dịch %s. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù.",
                billName(bill),
                bill.getApartmentNumber(), received, due,
                received < due ? "thiếu" : "thừa", Math.abs(due - received),
                transactionId == null || transactionId.isBlank() ? "không rõ" : transactionId);
        notificationService.notifyResidentsAndAdmins(
                apartment == null ? null : apartment.getResidentIds(), message,
                "Bill: " + bill.getDescription(), "/bills/" + bill.getId() + "/payment", "/admin/bill");
    }

    @Transactional
    public Bill confirmPayment(Long billId, String username, boolean isAdmin) {
        if (!isAdmin) {
            throw new RuntimeException("Chỉ admin mới có quyền xác nhận thanh toán thủ công");
        }
        
        Bill bill = billRepository.findById(billId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy khoản thu"));
        
        if (bill.isPaid()) {
            throw new RuntimeException("Khoản thu đã được thanh toán");
        }
        
        bill.setStatus(BillStatus.PAID);
        billRepository.save(bill);
        // US18: cư dân nhận thông báo "thanh toán thành công" cả khi nộp tiền mặt
        sendPaymentConfirmation(bill);

        System.out.println("Admin " + username + " đã xác nhận thanh toán cho khoản thu ID: " + billId);
        
        return bill;
    }
    
    public List<Bill> findByApartmentNumberAndStatus(String apartmentNumber, BillStatus billStatus) {
        return billRepository.findByApartmentNumberAndStatus(apartmentNumber, billStatus);
    }

    public List<Bill> findAllById(List<Long> billIds) {
        return billRepository.findAllById(billIds);
    }

    public List<Bill> findByPaymentReferenceCode(String billReferenceCode) {
        return billRepository.findByPaymentReferenceCode(billReferenceCode);
    }

    public List<Bill> saveAll(List<Bill> bills) {
        return billRepository.saveAll(bills);
    }
}