package com.example.demo.repository;

import com.example.demo.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Danh sách tài khoản kèm hồ sơ cư dân và số căn hộ trong MỘT truy vấn (NFR-001).
     * Mỗi dòng: id, name, role, activation, pendingApproval, fullName, email, phone, age, status, apartmentNumber.
     */
    @Query("SELECT u.id, u.name, u.role, u.activation, u.pendingApproval, r.fullName, r.email, r.phone, r.age, r.status, apt "
            + "FROM User u LEFT JOIN Resident r ON r.id = u.residentId LEFT JOIN r.apartmentNumbers apt ORDER BY u.id")
    List<Object[]> findAllListRows();
    User findByName(String name);
    User findByResidentId(Long residentId);
    boolean existsByName(String name);
    List<User> findByRole(String role);
    List<User> findAllByResidentIdIn(List<Long> residentIds);
    List<User> findByActivation(Boolean activation);
}
