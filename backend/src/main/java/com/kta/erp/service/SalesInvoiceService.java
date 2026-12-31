package com.kta.erp.service;

import com.kta.erp.dto.CreateInvoiceRequest;
import com.kta.erp.dto.CreateLineItemRequest;
import com.kta.erp.entity.Customer;
import com.kta.erp.entity.InvoiceLineItem;
import com.kta.erp.entity.Product;
import com.kta.erp.entity.SalesInvoice;
import com.kta.erp.repository.CustomerRepository;
import com.kta.erp.repository.InvoiceLineItemRepository;
import com.kta.erp.repository.ProductRepository;
import com.kta.erp.repository.SalesInvoiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SalesInvoiceService {

    private final SalesInvoiceRepository salesInvoiceRepository;
    private final InvoiceLineItemRepository invoiceLineItemRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;

    public Page<SalesInvoice> getAllInvoices(int page, int size) {
        return salesInvoiceRepository.findAll(
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "invoiceDate", "id")));
    }

    public Optional<SalesInvoice> getInvoiceById(Long id) {
        return salesInvoiceRepository.findById(id);
    }

    public Optional<SalesInvoice> getInvoiceByNumber(String invoiceNumber) {
        return salesInvoiceRepository.findByInvoiceNumber(invoiceNumber);
    }

    public List<InvoiceLineItem> getInvoiceItems(Long id) {
        return invoiceLineItemRepository.findByInvoiceId(id);
    }

    @Transactional
    public SalesInvoice createInvoice(CreateInvoiceRequest request) {
        SalesInvoice invoice = new SalesInvoice();

        // 1. Invoice Number
        String invNumber = request.getInvoiceNumber();
        if (invNumber == null || invNumber.trim().isEmpty()) {
            long count = salesInvoiceRepository.count() + 1;
            invNumber = "INV-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-" + String.format("%04d", count);
        }
        invoice.setInvoiceNumber(invNumber.trim());

        // 2. Invoice Date
        invoice.setInvoiceDate(request.getInvoiceDate() != null ? request.getInvoiceDate() : LocalDate.now());
        invoice.setCustomerName(request.getCustomerName().trim());

        // 3. Customer Linking
        Customer matchedCustomer = null;
        if (request.getCustomerId() != null) {
            matchedCustomer = customerRepository.findById(request.getCustomerId()).orElse(null);
        }
        if (matchedCustomer == null) {
            matchedCustomer = customerRepository.findFirstByNameIgnoreCase(request.getCustomerName().trim()).orElse(null);
        }
        if (matchedCustomer != null) {
            invoice.setCustomer(matchedCustomer);
        }

        // 4. Financials Calculation
        BigDecimal lineItemsSum = BigDecimal.ZERO;
        List<CreateLineItemRequest> items = request.getItems() != null ? request.getItems() : new ArrayList<>();
        for (CreateLineItemRequest itemReq : items) {
            BigDecimal qty = itemReq.getQuantity() != null ? itemReq.getQuantity() : BigDecimal.ONE;
            BigDecimal price = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.ZERO;
            BigDecimal itemTotal = itemReq.getLineTotal() != null ? itemReq.getLineTotal() : qty.multiply(price);
            lineItemsSum = lineItemsSum.add(itemTotal);
        }

        BigDecimal total = request.getTotalAmount() != null && request.getTotalAmount().compareTo(BigDecimal.ZERO) > 0
                ? request.getTotalAmount()
                : (lineItemsSum.compareTo(BigDecimal.ZERO) > 0 ? lineItemsSum : BigDecimal.ZERO);
        BigDecimal paid = request.getPaidAmount() != null ? request.getPaidAmount() : BigDecimal.ZERO;
        BigDecimal balance = total.subtract(paid);
        if (balance.compareTo(BigDecimal.ZERO) < 0) balance = BigDecimal.ZERO;

        invoice.setTotalAmount(total);
        invoice.setPaidAmount(paid);
        invoice.setBalanceDue(balance);

        // 5. Payment Status & Mode
        String status = request.getPaymentStatus();
        if (status == null || status.trim().isEmpty()) {
            if (balance.compareTo(BigDecimal.ZERO) == 0 && total.compareTo(BigDecimal.ZERO) > 0) {
                status = "Paid";
            } else if (paid.compareTo(BigDecimal.ZERO) > 0) {
                status = "Partially Paid";
            } else {
                status = "Unpaid";
            }
        }
        invoice.setPaymentStatus(status);
        invoice.setPaymentMode(request.getPaymentMode() != null ? request.getPaymentMode() : "Cash");
        invoice.setNotes(request.getNotes());

        SalesInvoice savedInvoice = salesInvoiceRepository.save(invoice);

        // 6. Save Line Items
        int lineNumber = 1;
        for (CreateLineItemRequest itemReq : items) {
            InvoiceLineItem line = new InvoiceLineItem();
            line.setInvoice(savedInvoice);
            line.setInvoiceNumber(savedInvoice.getInvoiceNumber());
            line.setLineNumber(lineNumber++);
            line.setItemDate(savedInvoice.getInvoiceDate());
            line.setCustomerName(savedInvoice.getCustomerName());
            line.setItemName(itemReq.getItemName());
            line.setCategory(itemReq.getCategory());
            line.setQuantity(itemReq.getQuantity() != null ? itemReq.getQuantity() : BigDecimal.ONE);
            line.setUnit(itemReq.getUnit() != null ? itemReq.getUnit() : "PCS");
            line.setUnitPrice(itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.ZERO);
            line.setDiscount(itemReq.getDiscount() != null ? itemReq.getDiscount() : BigDecimal.ZERO);
            line.setTax(itemReq.getTax() != null ? itemReq.getTax() : BigDecimal.ZERO);

            BigDecimal lineTotal = itemReq.getLineTotal() != null
                    ? itemReq.getLineTotal()
                    : line.getQuantity().multiply(line.getUnitPrice());
            line.setLineTotal(lineTotal);

            if (itemReq.getProductId() != null) {
                productRepository.findById(itemReq.getProductId()).ifPresent(line::setProduct);
            } else {
                productRepository.findFirstByNameIgnoreCase(itemReq.getItemName()).ifPresent(line::setProduct);
            }

            invoiceLineItemRepository.save(line);
        }

        // 7. Update Customer Balance if applicable
        if (matchedCustomer != null && balance.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal currentBal = matchedCustomer.getBalance() != null ? matchedCustomer.getBalance() : BigDecimal.ZERO;
            matchedCustomer.setBalance(currentBal.add(balance));
            customerRepository.save(matchedCustomer);
        }

        return savedInvoice;
    }

    @Transactional
    public SalesInvoice updateInvoice(Long id, CreateInvoiceRequest request) {
        SalesInvoice invoice = salesInvoiceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Invoice not found with id: " + id));

        if (request.getCustomerName() != null && !request.getCustomerName().trim().isEmpty()) {
            invoice.setCustomerName(request.getCustomerName().trim());
        }
        if (request.getInvoiceDate() != null) {
            invoice.setInvoiceDate(request.getInvoiceDate());
        }
        if (request.getTotalAmount() != null) {
            invoice.setTotalAmount(request.getTotalAmount());
        }
        if (request.getPaidAmount() != null) {
            invoice.setPaidAmount(request.getPaidAmount());
        }
        if (request.getBalanceDue() != null) {
            invoice.setBalanceDue(request.getBalanceDue());
        } else if (request.getTotalAmount() != null && request.getPaidAmount() != null) {
            invoice.setBalanceDue(request.getTotalAmount().subtract(request.getPaidAmount()));
        }
        if (request.getPaymentStatus() != null) {
            invoice.setPaymentStatus(request.getPaymentStatus());
        }
        if (request.getPaymentMode() != null) {
            invoice.setPaymentMode(request.getPaymentMode());
        }
        if (request.getNotes() != null) {
            invoice.setNotes(request.getNotes());
        }

        return salesInvoiceRepository.save(invoice);
    }

    @Transactional
    public void deleteInvoice(Long id) {
        SalesInvoice invoice = salesInvoiceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Invoice not found with id: " + id));
        List<InvoiceLineItem> items = invoiceLineItemRepository.findByInvoiceId(id);
        invoiceLineItemRepository.deleteAll(items);
        salesInvoiceRepository.delete(invoice);
    }
}
