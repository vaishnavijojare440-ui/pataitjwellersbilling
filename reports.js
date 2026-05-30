const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// Daily sales report
router.get('/daily', auth, async (req, res) => {
    try {
        const { date } = req.query;
        const reportDate = date || new Date().toISOString().slice(0, 10);

        const result = await pool.query(
            `SELECT
        COUNT(*)::int as total_bills,
        COALESCE(SUM(grand_total), 0) as total_revenue,
        COALESCE(SUM(gst_amount), 0) as total_gst,
        COALESCE(SUM(total_discount), 0) as total_discount,
        COALESCE(SUM(total_making_charges), 0) as total_making,
        COALESCE(SUM(total_wastage_charges), 0) as total_wastage,
        COALESCE(SUM(total_stone_charges), 0) as total_stone,
        COALESCE(SUM(total_weight), 0) as total_weight,
        COALESCE(AVG(grand_total), 0) as avg_bill_value,
        COALESCE(MAX(grand_total), 0) as max_bill,
        COALESCE(MIN(grand_total), 0) as min_bill
       FROM bills
       WHERE bill_date = $1 AND status = 'completed'`,
            [reportDate]
        );

        const billTypes = await pool.query(
            `SELECT bill_type, COUNT(*)::int as count, COALESCE(SUM(grand_total), 0) as revenue
       FROM bills WHERE bill_date = $1 AND status = 'completed'
       GROUP BY bill_type ORDER BY revenue DESC`,
            [reportDate]
        );

        res.json({ ...result.rows[0], bill_types: billTypes.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to generate daily report' });
    }
});

// Monthly report
router.get('/monthly', auth, async (req, res) => {
    try {
        const { year, month } = req.query;
        const now = new Date();
        const targetYear = year || now.getFullYear();
        const targetMonth = month || (now.getMonth() + 1);

        const result = await pool.query(
            `SELECT
        COUNT(*)::int as total_bills,
        COALESCE(SUM(grand_total), 0) as total_revenue,
        COALESCE(SUM(gst_amount), 0) as total_gst,
        COALESCE(SUM(total_discount), 0) as total_discount,
        COALESCE(AVG(grand_total), 0) as avg_bill_value
       FROM bills
       WHERE EXTRACT(YEAR FROM bill_date) = $1
         AND EXTRACT(MONTH FROM bill_date) = $2
         AND status = 'completed'`,
            [targetYear, targetMonth]
        );

        // Daily breakdown
        const dailyBreakdown = await pool.query(
            `SELECT bill_date, COUNT(*)::int as bills, COALESCE(SUM(grand_total), 0) as revenue
       FROM bills
       WHERE EXTRACT(YEAR FROM bill_date) = $1
         AND EXTRACT(MONTH FROM bill_date) = $2
         AND status = 'completed'
       GROUP BY bill_date ORDER BY bill_date`,
            [targetYear, targetMonth]
        );

        res.json({ ...result.rows[0], daily_breakdown: dailyBreakdown.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to generate monthly report' });
    }
});

// GST report
router.get('/gst', auth, async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        const start = start_date || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
        const end = end_date || new Date().toISOString().slice(0, 10);

        const result = await pool.query(
            `SELECT
        COUNT(*)::int as total_bills,
        COALESCE(SUM(grand_total), 0) as total_turnover,
        COALESCE(SUM(subtotal), 0) as taxable_value,
        COALESCE(SUM(gst_amount), 0) as total_gst
       FROM bills
       WHERE bill_date BETWEEN $1 AND $2 AND status = 'completed'`,
            [start, end]
        );

        const billsForGst = await pool.query(
            `SELECT invoice_number, bill_date, customer_name, customer_gst, subtotal, gst_amount, grand_total
       FROM bills
       WHERE bill_date BETWEEN $1 AND $2 AND status = 'completed'
       ORDER BY bill_date`,
            [start, end]
        );

        res.json({ ...result.rows[0], bills: billsForGst.rows, period: { start, end } });
    } catch (err) {
        res.status(500).json({ error: 'Failed to generate GST report' });
    }
});

// Export CSV/Excel
router.get('/export', auth, async (req, res) => {
    try {
        const { start_date, end_date, format = 'json' } = req.query;
        const start = start_date || new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10);
        const end = end_date || new Date().toISOString().slice(0, 10);

        const result = await pool.query(
            `SELECT
        b.invoice_number, b.bill_date, b.customer_name, b.customer_mobile,
        b.bill_type, b.total_weight, b.total_metal_value, b.total_making_charges,
        b.total_wastage_charges, b.total_stone_charges, b.total_hallmark_charges,
        b.total_other_charges, b.total_discount, b.subtotal, b.gst_amount,
        b.grand_total, b.payment_method, b.status, u.full_name as created_by_name
       FROM bills b LEFT JOIN users u ON b.created_by = u.id
       WHERE b.bill_date BETWEEN $1 AND $2 AND b.status = 'completed'
       ORDER BY b.bill_date, b.invoice_number`,
            [start, end]
        );

        if (format === 'csv') {
            const XLSX = require('xlsx');
            const ws = XLSX.utils.json_to_sheet(result.rows);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Bills');
            const buf = XLSX.write(wb, { type: 'buffer', bookType: 'csv' });
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=bills-export-${start}-${end}.csv`);
            return res.send(buf);
        }

        res.json({ bills: result.rows, period: { start, end } });
    } catch (err) {
        res.status(500).json({ error: 'Export failed' });
    }
});

module.exports = router;