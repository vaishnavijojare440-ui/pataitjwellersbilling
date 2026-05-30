const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// Get all bills (paginated)
router.get('/', auth, async (req, res) => {
    try {
        const { page = 1, limit = 20, search, start_date, end_date, bill_type, status } = req.query;
        const offset = (page - 1) * limit;

        let query = `
      SELECT b.*, u.full_name as created_by_name
      FROM bills b
      LEFT JOIN users u ON b.created_by = u.id
      WHERE 1=1
    `;
        const params = [];
        let paramCount = 0;

        if (search) {
            paramCount++;
            query += ` AND (b.invoice_number ILIKE $${paramCount} OR b.customer_name ILIKE $${paramCount} OR b.customer_mobile ILIKE $${paramCount})`;
            params.push(`%${search}%`);
        }
        if (start_date) {
            paramCount++;
            query += ` AND b.bill_date >= $${paramCount}`;
            params.push(start_date);
        }
        if (end_date) {
            paramCount++;
            query += ` AND b.bill_date <= $${paramCount}`;
            params.push(end_date);
        }
        if (bill_type) {
            paramCount++;
            query += ` AND b.bill_type = $${paramCount}`;
            params.push(bill_type);
        }
        if (status) {
            paramCount++;
            query += ` AND b.status = $${paramCount}`;
            params.push(status);
        }

        // Count
        const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) FROM');
        const countResult = await pool.query(countQuery, params);
        const total = parseInt(countResult.rows[0].count);

        // Paginate
        paramCount++;
        query += ` ORDER BY b.created_at DESC LIMIT $${paramCount}`;
        params.push(limit);
        paramCount++;
        query += ` OFFSET $${paramCount}`;
        params.push(offset);

        const result = await pool.query(query, params);
        res.json({
            bills: result.rows,
            pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
        });
    } catch (err) {
        console.error('Fetch bills error:', err);
        res.status(500).json({ error: 'Failed to fetch bills' });
    }
});

// Get single bill with items
router.get('/:id', auth, async (req, res) => {
    try {
        const billResult = await pool.query(
            `SELECT b.*, u.full_name as created_by_name
       FROM bills b LEFT JOIN users u ON b.created_by = u.id
       WHERE b.id = $1`,
            [req.params.id]
        );
        if (billResult.rows.length === 0) {
            return res.status(404).json({ error: 'Bill not found' });
        }

        const itemsResult = await pool.query(
            'SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY serial_no',
            [req.params.id]
        );

        res.json({ ...billResult.rows[0], items: itemsResult.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch bill' });
    }
});

// Get bill by invoice number
router.get('/invoice/:invoiceNumber', auth, async (req, res) => {
    try {
        const billResult = await pool.query(
            `SELECT b.*, u.full_name as created_by_name
       FROM bills b LEFT JOIN users u ON b.created_by = u.id
       WHERE b.invoice_number = $1`,
            [req.params.invoiceNumber]
        );
        if (billResult.rows.length === 0) {
            return res.status(404).json({ error: 'Bill not found' });
        }

        const itemsResult = await pool.query(
            'SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY serial_no',
            [billResult.rows[0].id]
        );

        res.json({ ...billResult.rows[0], items: itemsResult.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch bill' });
    }
});

// Generate next invoice number
router.get('/next/invoice-number', auth, async (req, res) => {
    try {
        const settings = await pool.query('SELECT invoice_prefix FROM shop_settings LIMIT 1');
        const prefix = settings.rows[0]?.invoice_prefix || 'JB';
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const count = await pool.query(
            'SELECT COUNT(*) FROM bills WHERE bill_date = CURRENT_DATE'
        );
        const nextNum = parseInt(count.rows[0].count) + 1;
        res.json({ invoice_number: `${prefix}-${dateStr}-${String(nextNum).padStart(4, '0')}` });
    } catch (err) {
        res.status(500).json({ error: 'Failed to generate invoice number' });
    }
});

// Create bill
router.post('/', auth, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { invoice_number, customer_id, customer_name, customer_mobile, customer_address,
            customer_gst, bill_type, items, payment_method, amount_paid, notes, gst_percentage = 3,
            total_discount = 0, total_stone_charges = 0, total_hallmark_charges = 0,
            total_other_charges = 0, total_wastage_charges = 0, total_making_charges = 0 } = req.body;

        // Calculate totals
        let totalWeight = 0, totalMetalValue = 0, totalMakingCharges = 0;
        let totalWastageCharges = 0, totalStoneCharges = 0, totalHallmarkCharges = 0;
        let totalOtherCharges = 0;

        const now = new Date();
        const billTime = now.toTimeString().slice(0, 8);

        // Insert bill
        const billResult = await client.query(`
      INSERT INTO bills (
        invoice_number, bill_date, bill_time, customer_id, customer_name, customer_mobile,
        customer_address, customer_gst, bill_type, payment_method, amount_paid, notes,
        gst_percentage, total_discount, total_stone_charges, total_hallmark_charges,
        total_other_charges, total_wastage_charges, total_making_charges,
        created_by, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,'completed') RETURNING *`,
            [invoice_number, now.toISOString().slice(0, 10), billTime, customer_id || null,
                customer_name, customer_mobile, customer_address, customer_gst, bill_type || 'mixed',
                payment_method || 'cash', amount_paid || 0, notes, gst_percentage,
                total_discount, total_stone_charges, total_hallmark_charges, total_other_charges,
                total_wastage_charges, total_making_charges, req.user.id]
        );

        const billId = billResult.rows[0].id;

        // Insert items
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const metalValue = parseFloat(item.weight) * parseFloat(item.metal_rate);
            const wastageWeight = parseFloat(item.weight) * (parseFloat(item.wastage_percentage || 0) / 100);
            const wastageCharges = wastageWeight * parseFloat(item.metal_rate);
            const itemDiscount = parseFloat(item.discount || 0);
            const makingCharges = parseFloat(item.making_charges || 0);
            const stoneCharges = parseFloat(item.stone_charges || 0);
            const hallmarkCharges = parseFloat(item.hallmark_charges || 0);
            const otherCharges = parseFloat(item.other_charges || 0);
            const itemTotal = metalValue + makingCharges + wastageCharges + stoneCharges + hallmarkCharges + otherCharges - itemDiscount;

            totalWeight += parseFloat(item.weight);
            totalMetalValue += metalValue;
            totalMakingCharges += makingCharges;
            totalWastageCharges += wastageCharges;
            totalStoneCharges += stoneCharges;
            totalHallmarkCharges += hallmarkCharges;
            totalOtherCharges += otherCharges;

            await client.query(`
        INSERT INTO bill_items (
          bill_id, serial_no, product_name, product_code, category, hsn_code,
          weight, purity, metal_rate, metal_value,
          making_charges, making_charges_type, making_charges_rate,
          wastage_percentage, wastage_weight, wastage_charges,
          stone_charges, hallmark_charges, other_charges,
          discount, item_total
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
                [billId, i + 1, item.product_name, item.product_code || null, item.category, item.hsn_code || '7113',
                    item.weight, item.purity || null, item.metal_rate, metalValue,
                    makingCharges, item.making_charges_type || 'fixed', item.making_charges_rate || 0,
                    item.wastage_percentage || 0, wastageWeight, wastageCharges,
                    stoneCharges, hallmarkCharges, otherCharges,
                    itemDiscount, itemTotal]
            );
        }

        // Calculate grand total
        const subtotal = totalMetalValue + totalMakingCharges + totalWastageCharges +
            totalStoneCharges + totalHallmarkCharges + totalOtherCharges - parseFloat(total_discount);
        const gstAmount = subtotal * (parseFloat(gst_percentage) / 100);
        const grandTotal = subtotal + gstAmount;
        const balanceDue = grandTotal - parseFloat(amount_paid || 0);

        // Update bill with calculated totals
        await client.query(`
      UPDATE bills SET
        total_weight = $1, total_metal_value = $2, total_making_charges = $3,
        total_wastage_charges = $4, total_stone_charges = $5, total_hallmark_charges = $6,
        total_other_charges = $7, subtotal = $8, gst_amount = $9, grand_total = $10,
        net_payable = $10, balance_due = $11
      WHERE id = $12`,
            [totalWeight, totalMetalValue, totalMakingCharges, totalWastageCharges, totalStoneCharges,
                totalHallmarkCharges, totalOtherCharges, subtotal, gstAmount, grandTotal, balanceDue, billId]
        );

        await client.query('COMMIT');

        // Return complete bill
        const finalBill = await pool.query(
            `SELECT b.*, u.full_name as created_by_name FROM bills b
       LEFT JOIN users u ON b.created_by = u.id WHERE b.id = $1`,
            [billId]
        );
        const itemsResult = await pool.query('SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY serial_no', [billId]);

        res.status(201).json({ ...finalBill.rows[0], items: itemsResult.rows });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Create bill error:', err);
        res.status(500).json({ error: 'Failed to create bill' });
    } finally {
        client.release();
    }
});

// Cancel bill
router.put('/:id/cancel', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin only' });
        }
        const result = await pool.query(
            "UPDATE bills SET status = 'cancelled' WHERE id = $1 RETURNING *",
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Bill not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Failed to cancel bill' });
    }
});

// Dashboard stats
router.get('/stats/dashboard', auth, async (req, res) => {
    try {
        const today = new Date().toISOString().slice(0, 10);

        const [todayStats, monthStats, recentBills, typeBreakdown] = await Promise.all([
            pool.query(`SELECT
        COUNT(*)::int as total_bills,
        COALESCE(SUM(grand_total), 0) as total_revenue,
        COALESCE(AVG(grand_total), 0) as avg_bill_value,
        COALESCE(SUM(gst_amount), 0) as total_gst
        FROM bills WHERE bill_date = $1 AND status = 'completed'`, [today]),
            pool.query(`SELECT
        COUNT(*)::int as total_bills,
        COALESCE(SUM(grand_total), 0) as total_revenue
        FROM bills
        WHERE DATE_TRUNC('month', bill_date) = DATE_TRUNC('month', CURRENT_DATE)
        AND status = 'completed'`),
            pool.query(`SELECT b.*, u.full_name as created_by_name
        FROM bills b LEFT JOIN users u ON b.created_by = u.id
        WHERE b.status = 'completed'
        ORDER BY b.created_at DESC LIMIT 10`),
            pool.query(`SELECT
        COALESCE(bill_type, 'unknown') as type,
        COUNT(*)::int as count,
        COALESCE(SUM(grand_total), 0) as revenue
        FROM bills WHERE bill_date = $1 AND status = 'completed'
        GROUP BY bill_type`, [today]),
        ]);

        res.json({
            today: todayStats.rows[0],
            month: monthStats.rows[0],
            recent_bills: recentBills.rows,
            type_breakdown: typeBreakdown.rows,
        });
    } catch (err) {
        console.error('Dashboard stats error:', err);
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
});

module.exports = router;