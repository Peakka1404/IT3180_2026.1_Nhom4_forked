package com.example.demo.controller;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.ApartmentType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.service.ApartmentService;
import com.example.demo.service.ResidentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Arrays;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/apartments")
public class ApartmentAPIController {

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private ApartmentService apartmentService;
    @Autowired
    private ResidentService residentService;

    @GetMapping("/list")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public List<Map<String, Object>> getAllApartments() {
        // Một truy vấn cho toàn bộ danh sách (NFR-001): mỗi dòng là một cặp căn hộ – cư dân
        Map<Long, Map<String, Object>> byId = new LinkedHashMap<>();
        Map<Long, List<String>> names = new HashMap<>();
        for (Object[] row : apartmentRepository.findAllListRows()) {
            Long id = (Long) row[0];
            byId.computeIfAbsent(id, k -> {
                Map<String, Object> dto = new HashMap<>();
                dto.put("id", id);
                dto.put("apartmentNumber", row[1]);
                dto.put("roomNumber", row[2]);
                dto.put("floor", row[3]);
                dto.put("area", row[4]);
                dto.put("status", row[5] == null ? null : ((Enum<?>) row[5]).name());
                dto.put("type", row[6] == null ? null : ((Enum<?>) row[6]).name());
                return dto;
            });
            List<String> list = names.computeIfAbsent(id, k -> new ArrayList<>());
            if (row[7] != null) {
                list.add((String) row[7]);
            }
        }
        byId.forEach((id, dto) -> dto.put("residentName", String.join(", ", names.get(id))));
        return new ArrayList<>(byId.values());
    }

    @GetMapping("/filter")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public List<Map<String, Object>> filterApartments(
            @RequestParam(value = "apartmentNumber", required = false) String apartmentNumber,
            @RequestParam(value = "roomNumber", required = false) String roomNumber,
            @RequestParam(value = "floors", required = false) String floor,
            @RequestParam(value = "minArea", required = false) Double minArea,
            @RequestParam(value = "maxArea", required = false) Double maxArea,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "type", required = false) String type,
            @RequestParam(value = "filterLogic", defaultValue = "AND") String filterLogic) {

        Map<String, Object> filterParams = new HashMap<>();

        if (apartmentNumber != null && !apartmentNumber.isEmpty()) {
            filterParams.put("apartmentNumber", apartmentNumber);
        }

        if (roomNumber != null && !roomNumber.isEmpty()) {
            filterParams.put("roomNumber", roomNumber);
        }

        if (floor != null && !floor.isEmpty()) {
            filterParams.put("floors", parseMultipleValues(floor));
        }

        if (minArea != null) {
            filterParams.put("minArea", minArea);
        }

        if (maxArea != null) {
            filterParams.put("maxArea", maxArea);
        }

        if (status != null && !status.isEmpty()) {
            List<ApartmentStatus> statusList = parseStatusValues(status);
            if (!statusList.isEmpty()) {
                filterParams.put("status", statusList);
            }
        }

        if (type != null && !type.isEmpty()) {
            List<ApartmentType> typeList = parseTypeValues(type);
            filterParams.put("type", typeList);
        }

        filterParams.put("filterLogic", filterLogic);

        return toDtos(apartmentService.filterApartments(filterParams));
    }

    private List<Integer> parseMultipleValues(String values) {
        if (values == null || values.isEmpty()) {
            return new ArrayList<>();
        }

        return Arrays.stream(values.split("\\|"))
                .filter(s -> !s.isEmpty())
                .map(s -> {
                    try {
                        return Integer.parseInt(s.trim());
                    } catch (NumberFormatException e) {
                        return null;
                    }
                })
                .filter(value -> value != null)
                .collect(Collectors.toList());
    }

    private List<ApartmentStatus> parseStatusValues(String status) {
        if (status == null || status.isEmpty()) {
            return new ArrayList<>();
        }

        return Arrays.stream(status.split("\\|"))
                .filter(s -> !s.isEmpty())
                .map(s -> {
                    try {
                        return ApartmentStatus.valueOf(s.trim());
                    } catch (IllegalArgumentException e) {
                        return null;
                    }
                })
                .filter(value -> value != null)
                .collect(Collectors.toList());
    }

    private List<ApartmentType> parseTypeValues(String types) {
        if (types == null || types.isEmpty()) {
            return new ArrayList<>();
        }

        return Arrays.stream(types.split("\\|"))
                .filter(s -> !s.isEmpty())
                .map(s -> {
                    try {
                        return ApartmentType.valueOf(s.trim());
                    } catch (IllegalArgumentException e) {
                        return null;
                    }
                })
                .filter(value -> value != null)
                .collect(Collectors.toList());
    }

    /** Chuyển danh sách căn hộ sang DTO, nạp tên cư dân của tất cả căn hộ bằng một truy vấn (NFR-001). */
    private List<Map<String, Object>> toDtos(List<Apartment> apartments) {
        List<Long> residentIds = apartments.stream()
                .filter(a -> a.getResidentIds() != null)
                .flatMap(a -> a.getResidentIds().stream())
                .distinct()
                .collect(Collectors.toList());
        Map<Long, String> names = residentIds.isEmpty() ? Map.of()
                : residentService.findAllById(residentIds).stream()
                    .collect(Collectors.toMap(Resident::getId,
                            r -> r.getFullName() == null ? "" : r.getFullName(), (a, b) -> a));
        return apartments.stream().map(a -> convertToDto(a, names)).collect(Collectors.toList());
    }

    private Map<String, Object> convertToDto(Apartment apartment, Map<Long, String> residentNames) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("id", apartment.getId());
        dto.put("apartmentNumber", apartment.getApartmentNumber());
        dto.put("roomNumber", apartment.getRoomNumber());
        dto.put("floor", apartment.getFloor());
        dto.put("area", apartment.getArea());
        dto.put("status", apartment.getStatus().name());
        dto.put("type", apartment.getType().name());
        List<String> residentName = new ArrayList<>();
        if (apartment.getResidentIds() != null && !apartment.getResidentIds().isEmpty()) {
            for (Long id : apartment.getResidentIds()) {
                String name = residentNames.get(id);
                if (name != null) {
                    residentName.add(name);
                }
            }
        }
        String residentNameStr = String.join(", ", residentName);
        dto.put("residentName", residentNameStr);

        return dto;
    }

    @GetMapping("/floors")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public List<Integer> getAvailableFloors() {
        return apartmentService.getAllApartments().stream()
                .map(Apartment::getFloor)
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }

    @PostMapping("/batch-update-status")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<?> batchUpdateStatus(@RequestBody Map<String, Object> request) {
        try {
            @SuppressWarnings("unchecked")
            List<Long> ids = (List<Long>) request.get("ids");
            String status = (String) request.get("status");

            if (ids == null || ids.isEmpty()) {
                return ResponseEntity.badRequest().body("Danh sách ID căn hộ không được trống");
            }

            if (status == null || status.isEmpty()) {
                return ResponseEntity.badRequest().body("Trạng thái không được trống");
            }

            ApartmentStatus apartmentStatus;
            try {
                apartmentStatus = ApartmentStatus.valueOf(status);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body("Trạng thái không hợp lệ");
            }

            List<Apartment> apartments = apartmentService.findAllById(ids);
            for (Apartment apartment : apartments) {
                apartment.setStatus(apartmentStatus);
            }

            apartmentService.save(apartments);

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Đã cập nhật trạng thái cho " + apartments.size() + " căn hộ",
                "updatedCount", apartments.size()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Lỗi khi cập nhật trạng thái: " + e.getMessage());
        }
    }
} 
