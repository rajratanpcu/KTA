package com.kta.erp.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class CreateInvoiceRequest {
    private String invoiceNumber;
    private LocalDate invoiceDate;

    @NotBlank(message = "Customer name is required")
    private String customerName;

    private Long customerId;
    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal balanceDue;
    private String paymentStatus;
    private String paymentMode;
    private String notes;
    private List<CreateLineItemRequest> items;
}
