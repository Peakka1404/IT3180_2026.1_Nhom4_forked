package com.example.demo.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.demo.entity.ApartmentFeeUnit;
import com.example.demo.repository.ApartmentFeeUnitRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ApartmentFeeUnitServiceTest {

    @Mock
    private ApartmentFeeUnitRepository feeUnitRepository;

    @InjectMocks
    private ApartmentFeeUnitService feeUnitService;

    @Test
    void getFeeUnit_createsDefaultWhenMissing() {
        when(feeUnitRepository.findById(1L)).thenReturn(Optional.empty());
        when(feeUnitRepository.save(any(ApartmentFeeUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ApartmentFeeUnit result = feeUnitService.getFeeUnit();

        assertNotNull(result);
        assertEquals(1L, result.getId());
        assertEquals(300000L, result.getApartmentPricePerM2());
        assertEquals(15000L, result.getServiceFeePerM2());
        assertEquals(15000L, result.getWaterFeePerM3());
        assertEquals(3500L, result.getElectricityFeePerKWh());
        assertEquals(70000L, result.getMotorbikeParkingFeeByMonth());
        assertEquals(5000L, result.getMotorbikeParkingFeeByHour());
        assertEquals(1200000L, result.getCarParkingFeeByMonth());
        assertEquals(15000L, result.getCarParkingFeeByHour());
        verify(feeUnitRepository).save(any(ApartmentFeeUnit.class));
    }

    @Test
    void getFeeUnit_fillsNullParkingFeesOnLegacyRecord() {
        ApartmentFeeUnit legacy = new ApartmentFeeUnit();
        legacy.setId(1L);
        legacy.setApartmentPricePerM2(250000L);
        legacy.setMotorbikeParkingFeeByMonth(null);
        legacy.setMotorbikeParkingFeeByHour(null);
        legacy.setCarParkingFeeByMonth(null);
        legacy.setCarParkingFeeByHour(null);

        when(feeUnitRepository.findById(1L)).thenReturn(Optional.of(legacy));
        when(feeUnitRepository.save(any(ApartmentFeeUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ApartmentFeeUnit result = feeUnitService.getFeeUnit();

        assertEquals(0L, result.getMotorbikeParkingFeeByMonth());
        assertEquals(0L, result.getMotorbikeParkingFeeByHour());
        assertEquals(0L, result.getCarParkingFeeByMonth());
        assertEquals(0L, result.getCarParkingFeeByHour());
        verify(feeUnitRepository).save(legacy);
    }

    @Test
    void getFeeUnit_returnsExistingRecordWithoutSavingWhenComplete() {
        ApartmentFeeUnit existing = new ApartmentFeeUnit();
        existing.setId(1L);
        existing.setMotorbikeParkingFeeByMonth(100000L);
        existing.setMotorbikeParkingFeeByHour(5000L);
        existing.setCarParkingFeeByMonth(1500000L);
        existing.setCarParkingFeeByHour(15000L);

        when(feeUnitRepository.findById(1L)).thenReturn(Optional.of(existing));

        ApartmentFeeUnit result = feeUnitService.getFeeUnit();

        assertEquals(100000L, result.getMotorbikeParkingFeeByMonth());
        assertEquals(5000L, result.getMotorbikeParkingFeeByHour());
        assertEquals(1500000L, result.getCarParkingFeeByMonth());
        assertEquals(15000L, result.getCarParkingFeeByHour());
        verify(feeUnitRepository, never()).save(any());
    }

    @Test
    void saveFeeUnit_defaultsNullParkingFeesBeforeSaving() {
        ApartmentFeeUnit unit = new ApartmentFeeUnit();
        unit.setId(1L);
        unit.setMotorbikeParkingFeeByMonth(null);
        unit.setMotorbikeParkingFeeByHour(null);
        unit.setCarParkingFeeByMonth(null);
        unit.setCarParkingFeeByHour(null);

        when(feeUnitRepository.save(any(ApartmentFeeUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ApartmentFeeUnit saved = feeUnitService.saveFeeUnit(unit);

        assertEquals(0L, saved.getMotorbikeParkingFeeByMonth());
        assertEquals(0L, saved.getMotorbikeParkingFeeByHour());
        assertEquals(0L, saved.getCarParkingFeeByMonth());
        assertEquals(0L, saved.getCarParkingFeeByHour());
        verify(feeUnitRepository).save(unit);
    }
}
