const router = require('express').Router();
const pool = require('../db/pool');
const { auth, adminOnly } = require('../middleware/auth');

// Get shop settings
router.get('/', auth, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM shop_settings LIMIT 1');
        res.json(result.rows[0] || {});
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});

// Update shop settings
router.put('/', auth, adminOnly, async (req, res) => {
    try {
        const { shop_name, shop_address, shop_phone, shop_email, gst_number, logo_url,
            invoice_prefix, invoice_start_number, currency_symbol } = req.body;

        const result = await pool.query(
            `UPDATE shop_settings SET
        shop_name = COALESCE($1, shop_name),
        shop_address = COALESCE($2, shop_address),
        shop_phone = COALESCE($3, shop_phone),
        shop_email = COALESCE($4, shop_email),
        gst_number = COALESCE($5, gst_number),
        logo_url = COALESCE($6, logo_url),
        invoice_prefix = COALESCE($7, invoice_prefix),
        invoice_start_number = COALESCE($8, invoice_start_number),
        currency_symbol = COALESCE($9, currency_symbol)
       WHERE id = (SELECT id FROM shop_settings LIMIT 1)
       RETURNING *`,
            [shop_name, shop_address, shop_phone, shop_email, gst_number, logo_url,
                invoice_prefix, invoice_start_number, currency_symbol]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update settings' });
    }
});

module.exports = router;