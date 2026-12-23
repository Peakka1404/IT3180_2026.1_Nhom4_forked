package com.example.demo.service;

import com.example.demo.entity.Bill;
import com.example.demo.entity.Apartment;
import com.example.demo.entity.ParkingLot;
import com.example.demo.entity.ParkingRental;
import com.example.demo.entity.Resident;
import com.example.demo.enums.ParkingLotStatus;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ParkingLotRepository;
import com.example.demo.repository.ParkingRentalRepository;

import com.example.demo.repository.ResidentRepository;
import com.example.demo.util.AppClock;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ParkingService {
    @Autowired
    private ParkingLotRepository parkingLotRepository;
    @Autowired
    private ParkingRentalRepository parkingRentalRepository;
    @Autowired
    private NotificationService notificationService;
    @Autowired
    private ResidentRepository residentRepository;
    @Autowired
    private BillService billService;

    /**
     * Trả các chỗ đã hết hạn thuê về trạng thái trống để cư dân khác thuê được.
     * Chạy mỗi đêm, và chạy lại khi xem hoặc thuê chỗ đỗ phòng khi máy chủ tắt đúng lúc nửa đêm.
     */
    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void releaseExpiredLots() {
        List<ParkingLot> expiredLots = parkingLotRepository.findRentedLotsWithoutActiveRental(
                ParkingLotStatus.RENTED, AppClock.today());
        for (ParkingLot lot : expiredLots) {
            lot.setStatus(ParkingLotStatus.AVAILABLE);
            lot.setPlate("");
        }
        parkingLotRepository.saveAll(expiredLots);
    }

    // Lấy danh sách các chỗ đỗ xe có sẵn (chưa bị thuê hoặc hết hạn)
    @Transactional
    public List<ParkingLot> getAvailableParkingLots() {
        releaseExpiredLots();

        // Lấy tất cả các chỗ đỗ xe
        List<ParkingLot> allParkingLots = parkingLotRepository.findAll();

        // Lấy danh sách các giao dịch thuê chỗ đỗ xe có ngày hết hạn sau ngày hiện tại
        List<ParkingRental> activeRentals = parkingRentalRepository.findByEndDateAfter(AppClock.today());

        // Lấy danh sách các ParkingLot đã được thuê và chưa hết hạn
        Set<Long> rentedLotIds = activeRentals.stream()
                .filter(rental -> rental.getParkingLot() != null)
                .map(rental -> rental.getParkingLot().getId())
                .collect(Collectors.toSet());

        // Trả về các chỗ đỗ xe chưa bị thuê hoặc đã hết hạn
        return allParkingLots.stream()
                .filter(parkingLot -> !rentedLotIds.contains(parkingLot.getId()))
                .collect(Collectors.toList());
    }
    public ParkingLot getParkingLotByLotCode(String lotCode) {
        return parkingLotRepository.findByLotCode(lotCode)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chỗ đỗ xe với mã: " + lotCode));
    }
    

    // Lấy thông tin một chỗ đỗ xe theo ID
    public ParkingLot getParkingLotById(Long id) {
        return parkingLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chỗ đỗ xe với ID: " + id));
    }

    // Tạo mới một giao dịch thuê chỗ đỗ xe
    public ParkingRental rentParkingLot(ParkingLot parkingLot, LocalDate endDate) {
        // Tạo đối tượng ParkingRental mới
        ParkingRental rental = new ParkingRental();
        rental.setParkingLot(parkingLot);
        rental.setStartDate(LocalDate.now());
        rental.setEndDate(endDate);

        // Lưu giao dịch thuê
        return parkingRentalRepository.save(rental);
    }
    
    // Các lượt thuê của một chỗ, lượt mới nhất đứng đầu
    public List<ParkingRental> getRentalByParkingLotId(Long Id) {
        return parkingRentalRepository.findByParkingLotIdOrderByEndDateDescIdDesc(Id);
    }

    @Transactional
    public void save(ParkingRental rental) {
        if (rental.getParkingLot() != null) {
            parkingLotRepository.save(rental.getParkingLot());
        }
        parkingRentalRepository.save(rental);

        Bill bill = billService.saveParkingBill(rental);

        Apartment apartment = rental.getApartment();
        if (apartment == null || apartment.getResidentIds() == null || apartment.getResidentIds().isEmpty()) {
            return;
        }

        List<Resident> residents = residentRepository.findAllById(apartment.getResidentIds());

        java.time.format.DateTimeFormatter vn = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String notificationMessage = String.format(com.example.demo.util.VnFormat.VN, 
                "Phí gửi xe mới cho căn hộ %s: chỗ %s (%s) từ %s đến %s. Số tiền: %,.0f VNĐ. Hạn thanh toán: %s",
                apartment.getApartmentNumber(),
                rental.getParkingLot().getLotCode(),
                switch (rental.getParkingLot().getType()) {
                    case CAR -> "ô tô";
                    case MOTORBIKE -> "xe máy";
                },
                rental.getStartDate().format(vn),
                rental.getEndDate().format(vn),
                bill.getAmount(),
                bill.getDueDate().format(vn)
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

    public List<ParkingLot> getAllParkingLots(){
        return parkingLotRepository.findAll();
    };

    public void saveParkingLot(ParkingLot parkingLot){
        parkingLotRepository.save(parkingLot);
    };

    public Set<ParkingRental> findByApartmentId(Long apartmentId) {
        return parkingRentalRepository.findByApartmentId(apartmentId);
    };
}