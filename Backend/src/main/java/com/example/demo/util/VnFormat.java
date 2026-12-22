package com.example.demo.util;

import java.util.Locale;

/** Định dạng hiển thị cho người dùng Việt Nam, không phụ thuộc ngôn ngữ mặc định của máy chủ. */
public final class VnFormat {

    /** Locale tiếng Việt: số tiền dạng 1.200.000 (dấu chấm phân cách hàng nghìn). */
    public static final Locale VN = Locale.forLanguageTag("vi-VN");

    private VnFormat() {
    }
}
