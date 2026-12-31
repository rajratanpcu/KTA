package com.kta.erp.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class CreateLineItemRequest {
    @NotBlank(message = "Item name is required")
    private String itemName;

    private Long productId;
    private String category;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal unitPrice;
    private BigDecimal discount;
    private BigDecimal tax;
    private BigDecimal lineTotal;
}
