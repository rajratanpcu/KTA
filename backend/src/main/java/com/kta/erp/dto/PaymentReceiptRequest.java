package com.kta.erp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class PaymentReceiptRequest {
    private String voucherNumber;
    private LocalDate voucherDate;
    private String voucherType; // 'Payment In (Receipt)', 'Payment Out'

    @NotBlank(message = "Party name is required")
    private String partyName;

    private Long customerId;
    private Long supplierId;

    @NotNull(message = "Amount is required")
    private BigDecimal amount;

    private String paymentMode;
    private String notes;
    private String invoiceNumber;
}
