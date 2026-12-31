package com.kta.erp.service;

import com.kta.erp.dto.PaymentReceiptRequest;
import com.kta.erp.entity.Customer;
import com.kta.erp.entity.PaymentReceipt;
import com.kta.erp.entity.SalesInvoice;
import com.kta.erp.repository.CustomerRepository;
import com.kta.erp.repository.PaymentReceiptRepository;
import com.kta.erp.repository.SalesInvoiceRepository;
import com.kta.erp.repository.SupplierRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentReceiptServiceTest {

    @Mock
    private PaymentReceiptRepository paymentReceiptRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private SupplierRepository supplierRepository;

    @Mock
    private SalesInvoiceRepository salesInvoiceRepository;

    @InjectMocks
    private PaymentReceiptService paymentReceiptService;

    private Customer testCustomer;
    private SalesInvoice testInvoice;

    @BeforeEach
    void setUp() {
        testCustomer = new Customer();
        testCustomer.setId(5L);
        testCustomer.setName("Bajrang Tent & Light House");
        testCustomer.setBalance(new BigDecimal("50000.00"));

        testInvoice = new SalesInvoice();
        testInvoice.setId(20L);
        testInvoice.setInvoiceNumber("INV-2024-001");
        testInvoice.setTotalAmount(new BigDecimal("50000.00"));
        testInvoice.setPaidAmount(new BigDecimal("20000.00"));
        testInvoice.setBalanceDue(new BigDecimal("30000.00"));
        testInvoice.setPaymentStatus("Partially Paid");
    }

    @Test
    @DisplayName("Create payment receipt reduces customer balance and updates invoice status")
    void testCreatePaymentReceipt() {
        PaymentReceiptRequest req = new PaymentReceiptRequest();
        req.setPartyName("Bajrang Tent & Light House");
        req.setAmount(new BigDecimal("30000.00"));
        req.setVoucherType("Payment In (Receipt)");
        req.setPaymentMode("Bank Transfer");
        req.setInvoiceNumber("INV-2024-001");

        when(paymentReceiptRepository.count()).thenReturn(50L);
        when(customerRepository.findFirstByNameIgnoreCase("Bajrang Tent & Light House")).thenReturn(Optional.of(testCustomer));
        when(salesInvoiceRepository.findByInvoiceNumber("INV-2024-001")).thenReturn(Optional.of(testInvoice));
        when(paymentReceiptRepository.save(any(PaymentReceipt.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PaymentReceipt saved = paymentReceiptService.createPayment(req);

        assertNotNull(saved);
        assertEquals("Bajrang Tent & Light House", saved.getPartyName());
        assertEquals(new BigDecimal("30000.00"), saved.getAmount());

        // Verify customer balance reduced: 50,000 - 30,000 = 20,000
        assertEquals(new BigDecimal("20000.00"), testCustomer.getBalance());
        verify(customerRepository, times(1)).save(testCustomer);

        // Verify invoice balance cleared: 30,000 paid now, total paid 50,000, due 0 -> Paid
        assertEquals(new BigDecimal("50000.00"), testInvoice.getPaidAmount());
        assertEquals(BigDecimal.ZERO, testInvoice.getBalanceDue());
        assertEquals("Paid", testInvoice.getPaymentStatus());
        verify(salesInvoiceRepository, times(1)).save(testInvoice);
    }
}
