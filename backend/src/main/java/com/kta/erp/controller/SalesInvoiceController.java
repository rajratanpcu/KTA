package com.kta.erp.controller;

import com.kta.erp.dto.CreateInvoiceRequest;
import com.kta.erp.entity.InvoiceLineItem;
import com.kta.erp.entity.SalesInvoice;
import com.kta.erp.service.SalesInvoiceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SalesInvoiceController {

    private final SalesInvoiceService salesInvoiceService;

    @GetMapping
    public ResponseEntity<List<SalesInvoice>> getAllInvoices(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "200") int size) {
        Page<SalesInvoice> p = salesInvoiceService.getAllInvoices(page, size);
        return ResponseEntity.ok(p.getContent());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SalesInvoice> getInvoiceById(@PathVariable Long id) {
        return salesInvoiceService.getInvoiceById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/number/{invoiceNumber}")
    public ResponseEntity<SalesInvoice> getByInvoiceNumber(@PathVariable String invoiceNumber) {
        return salesInvoiceService.getInvoiceByNumber(invoiceNumber)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/items")
    public ResponseEntity<List<InvoiceLineItem>> getInvoiceItems(@PathVariable Long id) {
        return ResponseEntity.ok(salesInvoiceService.getInvoiceItems(id));
    }

    @PostMapping
    public ResponseEntity<SalesInvoice> createInvoice(@Valid @RequestBody CreateInvoiceRequest request) {
        SalesInvoice created = salesInvoiceService.createInvoice(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SalesInvoice> updateInvoice(
            @PathVariable Long id,
            @RequestBody CreateInvoiceRequest request) {
        SalesInvoice updated = salesInvoiceService.updateInvoice(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvoice(@PathVariable Long id) {
        salesInvoiceService.deleteInvoice(id);
        return ResponseEntity.noContent().build();
    }
}
