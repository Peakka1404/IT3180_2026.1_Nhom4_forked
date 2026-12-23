package com.example.demo.repository;

import com.example.demo.entity.ParkingLot;
import com.example.demo.enums.ParkingLotStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {
    boolean existsByLotCode(String lotCode);
    Optional<ParkingLot> findByLotCode(String lotCode);

    /** Chỗ còn ghi là đang thuê nhưng mọi lượt thuê đều đã hết hạn. */
    @Query("select l from ParkingLot l where l.status = :rented"
            + " and exists (select r.id from ParkingRental r where r.parkingLot = l)"
            + " and not exists (select a.id from ParkingRental a where a.parkingLot = l and a.endDate > :today)")
    List<ParkingLot> findRentedLotsWithoutActiveRental(@Param("rented") ParkingLotStatus rented,
                                                       @Param("today") LocalDate today);
}
