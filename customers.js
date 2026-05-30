const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// Get all customers
router.get('/', auth, async (req, res) => {
    try {
        const { search, page = 1, limit = 50 } = req.query;
        const offset = (page - 1) * limit;

        let query = 'SELECT * FROM customers WHERE 1=1';
        const params = [];
        let paramCount = 0;

        if (search) {
            paramCount++;
            query += ` AND (full_name ILIKE $${paramCount} OR mobile ILIKE $${paramCount} OR email ILIKE $${paramCount})`;
            params.push(`%${search}%`);
        }

        const countResult = await pool.query(query.replace('SELECT *', 'SELECT COUNT(*)'), params);
        const total = parseInt(countResult.rows[0].count);

        paramCount++;
        query += ` ORDER BY created_at DESC LIMIT $${paramCount}`;
        params.push(limit);
        paramCount++;
        query += ` OFFSET $${paramCount}`;
        params.push(offset);

        const result = await pool.query(query, params);
        res.json({
            customers: result.rows,
            pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
        });
    } catch (err) {
        console.error('Fetch customers error:', err);
        res.status(500).json({ error: 'Failed to fetch customers' });
    }
});

// Search customers (quick search for billing)
router.get('/search', auth, async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.length < 2) {
            return res.json([]);
        }
        const result = await pool.query(
            `SELECT id, full_name, mobile, email, address, city FROM customers
       WHERE full_name ILIKE $1 OR mobile ILIKE $1
       ORDER BY full_name LIMIT 10`,
            [`%${q}%`]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Search failed' });
    }
});

// Get single customer with bill history
router.get('/:id', auth, async (req, res) => {
    try {
        const customerResult = await pool.query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
        if (customerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Customer not found' });
        }

        const billsResult = await pool.query(
            `SELECT id, invoice_number, bill_date, bill_type, grand_total, payment_method, status
       FROM bills WHERE customer_id = $1 AND status = 'completed'
       ORDER BY bill_date DESC LIMIT 50`,
            [req.params.id]
        );

        res.json({ ...customerResult.rows[0], bills: billsResult.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch customer' });
    }
});

// Create customer
router.post('/', auth, async (req, res) => {
    try {
        const { full_name, mobile, alternate_mobile, email, address, city, state, pincode, gst_number, notes } = req.body;

        if (!full_name || !mobile) {
            return res.status(400).json({ error: 'Name and mobile are required' });
        }

        const result = await pool.query(
            `INSERT INTO customers (full_name, mobile, alternate_mobile, email, address, city, state, pincode, gst_number, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
            [full_name, mobile, alternate_mobile, email, address, city, state, pincode, gst_number, notes]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(400).json({ error: 'Customer with this mobile number already exists' });
        }
        res.status(500).json({ error: 'Failed to create customer' });
    }
});

// Update customer
router.put('/:id', auth, async (req, res) => {
    try {
        const { full_name, mobile, alternate_mobile, email, address, city, state, pincode, gst_number, notes } = req.body;
        const result = await pool.query(
            `UPDATE customers SET full_name=$1, mobile=$2, alternate_mobile=$3, email=$4, address=$5,
       city=$6, state=$7, pincode=$8, gst_number=$9, notes=$10
       WHERE id=$11 RETURNING *`,
            [full_name, mobile, alternate_mobile, email, address, city, state, pincode, gst_number, notes, req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update customer' });
    }
});

// Delete customer (soft - deactivate)
router.delete('/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin only' });
        }
        const result = await pool.query('DELETE FROM customers WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json({ message: 'Customer deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete customer' });
    }
});

module.exports = router;