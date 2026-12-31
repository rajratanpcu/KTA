package com.kta.erp.service;

import com.kta.erp.dto.CustomerRequest;
import com.kta.erp.dto.CustomerResponse;
import com.kta.erp.entity.Customer;
import com.kta.erp.repository.CustomerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CustomerServiceTest {

    @Mock
    private CustomerRepository customerRepository;

    @InjectMocks
    private CustomerService customerService;

    private Customer testCustomer;

    @BeforeEach
    void setUp() {
        testCustomer = new Customer();
        testCustomer.setId(1L);
        testCustomer.setCode("CUST-101");
        testCustomer.setName("Rajiv tent house");
        testCustomer.setCity("Hajipur");
        testCustomer.setState("Bihar");
        testCustomer.setAddress("Station Road");
        testCustomer.setPincode("844101");
        testCustomer.setBalance(new BigDecimal("45000.00"));
        testCustomer.setActive(true);
    }

    @Test
    @DisplayName("Create customer persists record successfully")
    void testCreateCustomer() {
        CustomerRequest req = new CustomerRequest();
        req.setCode("CUST-101");
        req.setName("Rajiv tent house");
        req.setCity("Hajipur");
        req.setState("Bihar");
        req.setAddress("Station Road");
        req.setPincode("844101");
        req.setBalance(new BigDecimal("45000.00"));

        when(customerRepository.existsByCode("CUST-101")).thenReturn(false);
        when(customerRepository.save(any(Customer.class))).thenAnswer(invocation -> {
            Customer c = invocation.getArgument(0);
            c.setId(1L);
            return c;
        });

        CustomerResponse res = customerService.createCustomer(req);

        assertNotNull(res);
        assertEquals("CUST-101", res.getCode());
        assertEquals("Rajiv tent house", res.getName());
        verify(customerRepository, times(1)).save(any(Customer.class));
    }

    @Test
    @DisplayName("Create customer with duplicate code throws exception")
    void testCreateCustomerDuplicateCode() {
        CustomerRequest req = new CustomerRequest();
        req.setCode("CUST-101");
        req.setName("Duplicate Tent");

        when(customerRepository.existsByCode("CUST-101")).thenReturn(true);

        assertThrows(RuntimeException.class, () -> customerService.createCustomer(req));
        verify(customerRepository, never()).save(any(Customer.class));
    }

    @Test
    @DisplayName("Get customer by ID returns mapped response")
    void testGetCustomerById() {
        when(customerRepository.findById(1L)).thenReturn(Optional.of(testCustomer));

        CustomerResponse res = customerService.getCustomerById(1L);

        assertNotNull(res);
        assertEquals("Rajiv tent house", res.getName());
        assertEquals(new BigDecimal("45000.00"), res.getBalance());
    }
}
