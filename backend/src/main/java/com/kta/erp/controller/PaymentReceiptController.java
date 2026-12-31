package com.kta.erp.controller;

import com.kta.erp.dto.PaymentReceiptRequest;
import com.kta.erp.entity.PaymentReceipt;
import com.kta.erp.service.PaymentReceiptService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PaymentReceiptController {

    private final PaymentReceiptService paymentReceiptService;

    @GetMapping
    public ResponseEntity<List<PaymentReceipt>> getAllPayments(
            @RequestParam(required = false) String partyName) {
        if (partyName != null && !partyName.trim().isEmpty()) {
            return ResponseEntity.ok(paymentReceiptService.getPaymentsByParty(partyName.trim()));
        }
        return ResponseEntity.ok(paymentReceiptService.getAllPayments());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaymentReceipt> getPaymentById(@PathVariable Long id) {
        return paymentReceiptService.getPaymentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<PaymentReceipt> createPayment(@Valid @RequestBody PaymentReceiptRequest request) {
        PaymentReceipt created = paymentReceiptService.createPayment(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePayment(@PathVariable Long id) {
        paymentReceiptService.deletePayment(id);
        return ResponseEntity.noContent().build();
    }
}
