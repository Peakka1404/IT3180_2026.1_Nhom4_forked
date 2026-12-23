package com.example.demo.service;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Bill;
import com.example.demo.entity.Resident;
import com.example.demo.enums.BillType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.BillRepository;
import com.example.demo.repository.ResidentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Khoản phí tự sinh khi cư dân đầu tiên vào căn hộ: không tạo khoản 0đ, thông báo ghi loại phí ngay sau "Khoản thu". */
class ApartmentBillTest {

    @Mock private BillRepository billRepository;
    @Mock private ApartmentRepository apartmentRepository;
    @Mock private ResidentRepository residentRepository;
    @Mock private NotificationService notificationService;
    @Mock private SepayQrService sepayQrService;
    @Mock private ApartmentFeeUnitService apartmentFeeUnitService;
    @InjectMocks private BillService billService;

    private Apartment apartment;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        apartment = new Apartment();
        apartment.setApartmentNumber("1003");
        apartment.setArea(82.4);
        apartment.setBillIds(new HashSet<>());
        apartment.setResidentIds(new HashSet<>(Set.of(5L)));

        Resident resident = new Resident();
        resident.setId(5L);
        when(apartmentRepository.findByApartmentNumber("1003")).thenReturn(apartment);
        when(residentRepository.findAllById(any())).thenReturn(List.of(resident));
    }

    @Test
    void zeroOrMissingPriceCreatesNoBillAndNoNotification() {
        billService.saveApartmentBill(apartment, "Phí thuê căn hộ ", 0L);
        billService.saveApartmentBill(apartment, "Phí thuê căn hộ ", null);
        apartment.setArea(0.0);
        billService.saveApartmentBill(apartment, "Phí dịch vụ căn hộ ", 10000L);

        verify(billRepository, never()).save(any());
        verify(notificationService, never()).createNotification(any(), any(), any(), any());
    }

    @Test
    void positivePriceCreatesBillAndNotifiesWithTypeFirst() {
        billService.saveApartmentBill(apartment, "Phí dịch vụ căn hộ ", 10000L);

        ArgumentCaptor<String> message = ArgumentCaptor.forClass(String.class);
        verify(notificationService).createNotification(eq(5L), message.capture(),
                eq("Bill: Phí dịch vụ căn hộ 1003"), any());
        assertThat(message.getValue())
                .startsWith("Khoản thu phí cố định mới cho căn hộ 1003. Số tiền: 824.000 VNĐ. Hạn thanh toán: ")
                .doesNotContain("(");
    }

    @Test
    void billNamePutsTheTypeRightAfterKhoanThu() {
        Bill bill = new Bill();
        assertThat(BillService.billName(bill)).isEqualTo("Khoản thu");
        bill.setBillType(BillType.SERVICE_COST);
        assertThat(BillService.billName(bill)).isEqualTo("Khoản thu phí dịch vụ");
        bill.setBillType(BillType.OTHER);
        assertThat(BillService.billName(bill)).isEqualTo("Khoản thu khác");
    }
}
