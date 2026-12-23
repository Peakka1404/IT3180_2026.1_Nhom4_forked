package com.example.demo.service;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.demo.entity.ApartmentFeeUnit;
import com.example.demo.repository.ApartmentFeeUnitRepository;

@Service
public class ApartmentFeeUnitService {

    @Autowired
    private ApartmentFeeUnitRepository feeUnitRepository;
    
    public ApartmentFeeUnit getFeeUnit() {
        Optional<ApartmentFeeUnit> feeUnitOpt = feeUnitRepository.findById(1L);
        
        if (feeUnitOpt.isPresent()) {
            ApartmentFeeUnit feeUnit = feeUnitOpt.get();
            if (feeUnit.getMotorbikeParkingFeeByMonth() == null
                    || feeUnit.getMotorbikeParkingFeeByHour() == null
                    || feeUnit.getCarParkingFeeByMonth() == null
                    || feeUnit.getCarParkingFeeByHour() == null) {
                fillMissingParkingFees(feeUnit);
                feeUnit = feeUnitRepository.save(feeUnit);
            }
            return feeUnit;
        }
        
        // Tạo đơn giá mặc định nếu chưa có
        ApartmentFeeUnit defaultUnit = new ApartmentFeeUnit();
        defaultUnit.setId(1L);
        defaultUnit.setApartmentPricePerM2(300000L);
        defaultUnit.setServiceFeePerM2(15000L);
        // Phí gửi xe tháng theo đề bài (RAW-030): xe máy 70.000đ, ô tô 1.200.000đ
        defaultUnit.setMotorbikeParkingFeeByMonth(70000L);
        defaultUnit.setMotorbikeParkingFeeByHour(5000L);
        defaultUnit.setCarParkingFeeByMonth(1200000L);
        defaultUnit.setCarParkingFeeByHour(15000L);
        defaultUnit.setWaterFeePerM3(15000L);
        defaultUnit.setElectricityFeePerKWh(3500L);
        feeUnitRepository.save(defaultUnit);
        
        return defaultUnit;
    }
    
    public ApartmentFeeUnit saveFeeUnit(ApartmentFeeUnit feeUnit) {
        fillMissingParkingFees(feeUnit);
        return feeUnitRepository.save(feeUnit);
    }

    private static void fillMissingParkingFees(ApartmentFeeUnit feeUnit) {
        if (feeUnit.getMotorbikeParkingFeeByMonth() == null) {
            feeUnit.setMotorbikeParkingFeeByMonth(0L);
        }
        if (feeUnit.getMotorbikeParkingFeeByHour() == null) {
            feeUnit.setMotorbikeParkingFeeByHour(0L);
        }
        if (feeUnit.getCarParkingFeeByMonth() == null) {
            feeUnit.setCarParkingFeeByMonth(0L);
        }
        if (feeUnit.getCarParkingFeeByHour() == null) {
            feeUnit.setCarParkingFeeByHour(0L);
        }
    }

    public Optional<ApartmentFeeUnit> findById(long l) {
        return feeUnitRepository.findById(l);
    }
}