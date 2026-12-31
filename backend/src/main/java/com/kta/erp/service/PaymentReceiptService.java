package com.kta.erp.service;

import com.kta.erp.dto.PaymentReceiptRequest;
import com.kta.erp.entity.Customer;
import com.kta.erp.entity.PaymentReceipt;
import com.kta.erp.entity.SalesInvoice;
import com.kta.erp.entity.Supplier;
import com.kta.erp.repository.CustomerRepository;
import com.kta.erp.repository.PaymentReceiptRepository;
import com.kta.erp.repository.SalesInvoiceRepository;
import com.kta.erp.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PaymentReceiptService {

    private final PaymentReceiptRepository paymentReceiptRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final SalesInvoiceRepository salesInvoiceRepository;

    public List<PaymentReceipt> getAllPayments() {
        return paymentReceiptRepository.findAllByOrderByVoucherDateDesc();
    }

    public Optional<PaymentReceipt> getPaymentById(Long id) {
        return paymentReceiptRepository.findById(id);
    }

    public List<PaymentReceipt> getPaymentsByParty(String partyName) {
        return paymentReceiptRepository.findByPartyName(partyName);
    }

    @Transactional
    public PaymentReceipt createPayment(PaymentReceiptRequest request) {
        PaymentReceipt receipt = new PaymentReceipt();

        // 1. Voucher Number
        String vNum = request.getVoucherNumber();
        if (vNum == null || vNum.trim().isEmpty()) {
            long count = paymentReceiptRepository.count() + 1;
            vNum = "PAY-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-" + String.format("%04d", count);
        }
        receipt.setVoucherNumber(vNum.trim());

        // 2. Dates & Metadata
        receipt.setVoucherDate(request.getVoucherDate() != null ? request.getVoucherDate() : LocalDate.now());
        receipt.setPartyName(request.getPartyName().trim());

        String vType = request.getVoucherType();
        if (vType == null || vType.trim().isEmpty()) {
            vType = "Payment In (Receipt)";
        }
        receipt.setVoucherType(vType);

        BigDecimal amount = request.getAmount() != null ? request.getAmount() : BigDecimal.ZERO;
        receipt.setAmount(amount);
        receipt.setPaymentMode(request.getPaymentMode() != null ? request.getPaymentMode() : "Cash");
        receipt.setNotes(request.getNotes());

        // 3. Link Customer or Supplier
        boolean isPaymentIn = vType.toLowerCase().contains("in") || vType.toLowerCase().contains("receipt");

        if (isPaymentIn) {
            Customer customer = null;
            if (request.getCustomerId() != null) {
                customer = customerRepository.findById(request.getCustomerId()).orElse(null);
            }
            if (customer == null) {
                customer = customerRepository.findFirstByNameIgnoreCase(request.getPartyName().trim()).orElse(null);
            }
            if (customer != null) {
                receipt.setCustomer(customer);
                // Reduce customer receivable balance
                BigDecimal currentBal = customer.getBalance() != null ? customer.getBalance() : BigDecimal.ZERO;
                customer.setBalance(currentBal.subtract(amount));
                customerRepository.save(customer);
            }
        } else {
            Supplier supplier = null;
            if (request.getSupplierId() != null) {
                supplier = supplierRepository.findById(request.getSupplierId()).orElse(null);
            }
            if (supplier == null) {
                supplier = supplierRepository.findFirstByNameIgnoreCase(request.getPartyName().trim()).orElse(null);
            }
            if (supplier != null) {
                receipt.setSupplier(supplier);
                // Reduce supplier payable balance
                BigDecimal currentBal = supplier.getBalance() != null ? supplier.getBalance() : BigDecimal.ZERO;
                supplier.setBalance(currentBal.subtract(amount));
                supplierRepository.save(supplier);
            }
        }

        // 4. Update SalesInvoice if invoiceNumber provided
        if (request.getInvoiceNumber() != null && !request.getInvoiceNumber().trim().isEmpty()) {
            Optional<SalesInvoice> optInv = salesInvoiceRepository.findByInvoiceNumber(request.getInvoiceNumber().trim());
            if (optInv.isPresent()) {
                SalesInvoice inv = optInv.get();
                BigDecimal currentPaid = inv.getPaidAmount() != null ? inv.getPaidAmount() : BigDecimal.ZERO;
                BigDecimal newPaid = currentPaid.add(amount);
                inv.setPaidAmount(newPaid);

                BigDecimal total = inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO;
                BigDecimal newDue = total.subtract(newPaid);
                if (newDue.compareTo(BigDecimal.ZERO) <= 0) {
                    inv.setBalanceDue(BigDecimal.ZERO);
                    inv.setPaymentStatus("Paid");
                } else {
                    inv.setBalanceDue(newDue);
                    inv.setPaymentStatus("Partially Paid");
                }
                salesInvoiceRepository.save(inv);
            }
        }

        return paymentReceiptRepository.save(receipt);
    }

    @Transactional
    public void deletePayment(Long id) {
        PaymentReceipt receipt = paymentReceiptRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Payment receipt not found with id: " + id));

        // Revert customer balance if customer was linked
        if (receipt.getCustomer() != null && receipt.getAmount() != null) {
            Customer c = receipt.getCustomer();
            BigDecimal currentBal = c.getBalance() != null ? c.getBalance() : BigDecimal.ZERO;
            c.setBalance(currentBal.add(receipt.getAmount()));
            customerRepository.save(c);
        }

        paymentReceiptRepository.delete(receipt);
    }
}
