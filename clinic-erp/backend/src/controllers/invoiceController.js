const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/invoices?patientId=&status=
async function list(req, res, next) {
  try {
    const { patientId, status } = req.query;
    const clauses = [];
    const params = [];
    if (patientId) { params.push(patientId); clauses.push(`i.patient_id = $${params.length}`); }
    if (status) { params.push(status); clauses.push(`i.status = $${params.length}`); }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

    const result = await db.query(
      `SELECT i.*, p.first_name AS patient_first_name, p.last_name AS patient_last_name
       FROM invoices i
       JOIN patients p ON p.id = i.patient_id
       ${where}
       ORDER BY i.issued_date DESC
       LIMIT 200`,
      params
    );
    res.json({ invoices: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/invoices/:id  (with items + payments)
async function getById(req, res, next) {
  try {
    const invoiceResult = await db.query('SELECT * FROM invoices WHERE id = $1', [req.params.id]);
    if (invoiceResult.rows.length === 0) return res.status(404).json({ error: 'Invoice not found.' });

    const [items, payments] = await Promise.all([
      db.query('SELECT * FROM invoice_items WHERE invoice_id = $1', [req.params.id]),
      db.query('SELECT * FROM payments WHERE invoice_id = $1 ORDER BY paid_at', [req.params.id]),
    ]);

    res.json({ invoice: invoiceResult.rows[0], items: items.rows, payments: payments.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/invoices  { patientId, appointmentId, items: [{description, quantity, unitPrice}], dueDate }
// Runs as a single DB transaction: either the invoice AND all its line items
// are saved, or none of it is - you never want a half-written bill.
async function create(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { patientId, appointmentId, items, dueDate } = req.body;
    if (!patientId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'patientId and at least one invoice item are required.' });
    }

    const total = items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);

    await client.query('BEGIN');

    const invoiceResult = await client.query(
      `INSERT INTO invoices (patient_id, appointment_id, total_amount, due_date)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [patientId, appointmentId || null, total, dueDate || null]
    );
    const invoice = invoiceResult.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO invoice_items (invoice_id, description, quantity, unit_price)
         VALUES ($1,$2,$3,$4)`,
        [invoice.id, item.description, item.quantity, item.unitPrice]
      );
    }

    await client.query('COMMIT');
    await logAction(req.user.id, 'create', 'invoices', invoice.id);
    res.status(201).json({ invoice });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// POST /api/invoices/:id/payments  { amount, method }
async function addPayment(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { amount, method } = req.body;
    if (!amount || amount <= 0 || !method) {
      return res.status(400).json({ error: 'A positive amount and a payment method are required.' });
    }

    await client.query('BEGIN');

    const invoiceResult = await client.query('SELECT * FROM invoices WHERE id = $1 FOR UPDATE', [req.params.id]);
    const invoice = invoiceResult.rows[0];
    if (!invoice) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    await client.query(
      'INSERT INTO payments (invoice_id, amount, method) VALUES ($1,$2,$3)',
      [invoice.id, amount, method]
    );

    const paidResult = await client.query(
      'SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE invoice_id = $1',
      [invoice.id]
    );
    const totalPaid = Number(paidResult.rows[0].paid);
    const newStatus = totalPaid >= Number(invoice.total_amount) ? 'paid'
      : totalPaid > 0 ? 'partially_paid' : 'unpaid';

    const updated = await client.query(
      'UPDATE invoices SET status = $1 WHERE id = $2 RETURNING *',
      [newStatus, invoice.id]
    );

    await client.query('COMMIT');
    await logAction(req.user.id, 'payment', 'invoices', invoice.id);
    res.status(201).json({ invoice: updated.rows[0], totalPaid });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// PUT /api/invoices/:id/void  (admin only — preserves the record for audit purposes)
async function voidInvoice(req, res, next) {
  try {
    const result = await db.query(
      "UPDATE invoices SET status = 'void' WHERE id = $1 RETURNING *",
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Invoice not found.' });

    await logAction(req.user.id, 'void', 'invoices', req.params.id);
    res.json({ invoice: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, addPayment, voidInvoice };
