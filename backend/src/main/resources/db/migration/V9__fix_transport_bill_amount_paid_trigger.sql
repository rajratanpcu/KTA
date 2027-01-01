-- Ensure update_transport_bill_balance() updates amount_paid in addition to balance_due and status.
CREATE OR REPLACE FUNCTION update_transport_bill_balance()
RETURNS TRIGGER AS $$
DECLARE
    affected_bill_id BIGINT;
    total_allocated NUMERIC(12, 2);
BEGIN
    affected_bill_id := COALESCE(NEW.bill_id, OLD.bill_id);

    SELECT COALESCE(SUM(allocated_amount), 0)
      INTO total_allocated
      FROM transport_payment_allocations
     WHERE bill_id = affected_bill_id;

    UPDATE transport_bills
       SET amount_paid = total_allocated,
           balance_due = total_amount - total_allocated,
           status = CASE
               WHEN total_amount <= total_allocated THEN 'PAID'
               WHEN total_allocated > 0 THEN 'PARTIALLY_PAID'
               WHEN status IN ('PAID', 'PARTIALLY_PAID') THEN 'PENDING'
               ELSE status
           END
     WHERE id = affected_bill_id;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Backfill any existing transport bills whose amount_paid is out of sync with allocations.
UPDATE transport_bills tb
   SET amount_paid = COALESCE(alloc.total_allocated, 0),
       balance_due = tb.total_amount - COALESCE(alloc.total_allocated, 0),
       status = CASE
           WHEN tb.total_amount <= COALESCE(alloc.total_allocated, 0) THEN 'PAID'
           WHEN COALESCE(alloc.total_allocated, 0) > 0 THEN 'PARTIALLY_PAID'
           WHEN tb.status IN ('PAID', 'PARTIALLY_PAID') THEN 'PENDING'
           ELSE tb.status
       END
  FROM (
      SELECT b.id AS bill_id, COALESCE(SUM(a.allocated_amount), 0) AS total_allocated
        FROM transport_bills b
   LEFT JOIN transport_payment_allocations a ON a.bill_id = b.id
    GROUP BY b.id
  ) alloc
 WHERE tb.id = alloc.bill_id;
