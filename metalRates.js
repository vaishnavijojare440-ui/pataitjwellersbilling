const router = require('express').Router();
const pool = require('../db/pool');
const { auth, adminOnly } = require('../middleware/auth');

// Get today's rates
router.get('/', auth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM metal_rates WHERE rate_date = CURRENT_DATE ORDER BY metal_type, purity`
        );
        // If no rates for today, return latest available
        if (result.rows.length === 0) {
            const latest = await pool.query(
                `SELECT DISTINCT ON (metal_type, purity) * FROM metal_rates ORDER BY metal_type, purity, rate_date DESC`
            );
            return res.json(latest.rows);
        }
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch rates' });
    }
});

// Get rate history
router.get('/history', auth, async (req, res) => {
    try {
        const { metal_type, days = 30 } = req.query;
        let query = 'SELECT * FROM metal_rates WHERE rate_date >= CURRENT_DATE - INTERVAL \'1 day\' * $1';
        const params = [days];

        if (metal_type) {
            query += ' AND metal_type = $2';
            params.push(metal_type);
        }
        query += ' ORDER BY rate_date DESC, purity';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch rate history' });
    }
});

// Set new rates
router.post('/', auth, adminOnly, async (req, res) => {
    const client = await pool.connect();
    try {
        const { rates } = req.body; // [{ metal_type, purity, rate_per_gram }]
        await client.query('BEGIN');

        const results = [];
        for (const rate of rates) {
            const result = await client.query(
                `INSERT INTO metal_rates (metal_type, purity, rate_per_gram, rate_date, created_by)
         VALUES ($1,$2,$3,CURRENT_DATE,$4)
         ON CONFLICT (metal_type, purity, rate_date) DO UPDATE SET rate_per_gram = $3
         RETURNING *`,
                [rate.metal_type, rate.purity, rate.rate_per_gram, req.user.id]
            );
            results.push(result.rows[0]);
        }

        await client.query('COMMIT');
        res.status(201).json(results);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Failed to set rates' });
    } finally {
        client.release();
    }
});

module.exports = router;