package com.example.demo.enums;

public enum BillType {
    FIXED_COST("phí cố định"),
    SERVICE_COST("phí dịch vụ"),
    CONTRIBUTION("đóng góp"),
    ELECTRICITY("tiền điện"),
    WATER("tiền nước"),
    OTHER("khác");

    /** Tên tiếng Việt, đứng sau chữ "Khoản thu" trong thông báo gửi cư dân. */
    private final String labelVi;

    BillType(String labelVi) {
        this.labelVi = labelVi;
    }

    public String getLabelVi() {
        return labelVi;
    }
}
