package com.kta.erp.service;

import com.kta.erp.dto.CreateInvoiceRequest;
import com.kta.erp.dto.CreateLineItemRequest;
import com.kta.erp.entity.Customer;
import com.kta.erp.entity.SalesInvoice;
import com.kta.erp.repository.CustomerRepository;
import com.kta.erp.repository.InvoiceLineItemRepository;
import com.kta.erp.repository.ProductRepository;
import com.kta.erp.repository.SalesInvoiceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SalesInvoiceServiceTest {

    @Mock
    private SalesInvoiceRepository salesInvoiceRepository;

    @Mock
    private InvoiceLineItemRepository invoiceLineItemRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private SalesInvoiceService salesInvoiceService;

    private Customer testCustomer;

    @BeforeEach
    void setUp() {
        testCustomer = new Customer();
        testCustomer.setId(10L);
        testCustomer.setName("Raja tent house");
        testCustomer.setBalance(new BigDecimal("10000.00"));
    }

    @Test
    @DisplayName("Create invoice persists header, items, and adjusts customer balance")
    void testCreateInvoice() {
        CreateInvoiceRequest req = new CreateInvoiceRequest();
        req.setCustomerName("Raja tent house");
        req.setInvoiceDate(LocalDate.of(2024, 5, 10));
        req.setTotalAmount(new BigDecimal("50000.00"));
        req.setPaidAmount(new BigDecimal("20000.00"));
        req.setPaymentMode("Cash");

        List<CreateLineItemRequest> items = new ArrayList<>();
        CreateLineItemRequest item1 = new CreateLineItemRequest();
        item1.setItemName("Waterproof Shamiana 60x90");
        item1.setQuantity(new BigDecimal("2"));
        item1.setUnitPrice(new BigDecimal("25000.00"));
        item1.setLineTotal(new BigDecimal("50000.00"));
        items.add(item1);
        req.setItems(items);

        when(customerRepository.findFirstByNameIgnoreCase("Raja tent house")).thenReturn(Optional.of(testCustomer));
        when(salesInvoiceRepository.count()).thenReturn(100L);
        when(salesInvoiceRepository.save(any(SalesInvoice.class))).thenAnswer(invocation -> {
            SalesInvoice inv = invocation.getArgument(0);
            inv.setId(1L);
            return inv;
        });

        SalesInvoice saved = salesInvoiceService.createInvoice(req);

        assertNotNull(saved);
        assertEquals("Raja tent house", saved.getCustomerName());
        assertEquals(new BigDecimal("50000.00"), saved.getTotalAmount());
        assertEquals(new BigDecimal("20000.00"), saved.getPaidAmount());
        assertEquals(new BigDecimal("30000.00"), saved.getBalanceDue());
        assertEquals("Partially Paid", saved.getPaymentStatus());

        // Verify line item persisted
        verify(invoiceLineItemRepository, times(1)).save(any());

        // Verify customer receivable balance updated (10,000 + 30,000 = 40,000)
        assertEquals(new BigDecimal("40000.00"), testCustomer.getBalance());
        verify(customerRepository, times(1)).save(testCustomer);
    }
}
