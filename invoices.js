const router = require('express').Router();
const PDFDocument = require('pdfkit');
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// Generate PDF invoice
router.get('/:id/pdf', auth, async (req, res) => {
    try {
        // Fetch bill with items
        const billResult = await pool.query(
            `SELECT b.*, u.full_name as created_by_name
       FROM bills b LEFT JOIN users u ON b.created_by = u.id WHERE b.id = $1`,
            [req.params.id]
        );
        if (billResult.rows.length === 0) {
            return res.status(404).json({ error: 'Bill not found' });
        }

        const itemsResult = await pool.query(
            'SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY serial_no',
            [req.params.id]
        );

        const settings = await pool.query('SELECT * FROM shop_settings LIMIT 1');
        const bill = billResult.rows[0];
        const shopSettings = settings.rows[0] || {};

        // Create PDF
        const doc = new PDFDocument({
            size: 'A4',
            margin: 40,
            bufferPages: true,
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=invoice-${bill.invoice_number}.pdf`);
        doc.pipe(res);

        // Colors
        const goldColor = '#B8860B';
        const darkColor = '#1a1a1a';

        // Header border
        doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).stroke(goldColor);

        // Shop name
        doc.fontSize(24).font('Helvetica-Bold').fillColor(goldColor)
            .text(shopSettings.shop_name || 'JewelBill Pro', { align: 'center' });
        doc.fontSize(9).font('Helvetica').fillColor('#666')
            .text(shopSettings.shop_address || '', { align: 'center' });
        if (shopSettings.gst_number) {
            doc.fontSize(9).text(`GSTIN: ${shopSettings.gst_number}`, { align: 'center' });
        }
        if (shopSettings.shop_phone) {
            doc.fontSize(9).text(`Phone: ${shopSettings.shop_phone}`, { align: 'center' });
        }

        doc.moveDown(0.5);

        // Gold line separator
        doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke(goldColor);

        doc.moveDown(0.5);

        // Invoice title
        doc.fontSize(16).font('Helvetica-Bold').fillColor(darkColor)
            .text('TAX INVOICE', { align: 'center' });
        doc.moveDown(0.3);

        // Invoice details - left side
        const leftX = 40;
        const rightX = 320;
        let yPos = doc.y;

        doc.fontSize(9).font('Helvetica-Bold').fillColor(darkColor);
        doc.text('Invoice No:', leftX, yPos);
        doc.text('Date:', leftX, yPos + 14);
        doc.text('Payment:', leftX, yPos + 28);

        doc.font('Helvetica').fillColor('#333');
        doc.text(bill.invoice_number, leftX + 70, yPos);
        doc.text(new Date(bill.bill_date).toLocaleDateString('en-IN'), leftX + 70, yPos + 14);
        doc.text((bill.payment_method || 'Cash').toUpperCase(), leftX + 70, yPos + 28);

        // Customer details - right side
        if (bill.customer_name || bill.customer_mobile) {
            doc.font('Helvetica-Bold').fillColor(darkColor);
            doc.text('Bill To:', rightX, yPos);
            doc.font('Helvetica').fillColor('#333');
            let custY = yPos + 14;
            if (bill.customer_name) {
                doc.text(bill.customer_name, rightX, custY);
                custY += 14;
            }
            if (bill.customer_mobile) {
                doc.text(`Mobile: ${bill.customer_mobile}`, rightX, custY);
                custY += 14;
            }
            if (bill.customer_gst) {
                doc.text(`GSTIN: ${bill.customer_gst}`, rightX, custY);
                custY += 14;
            }
            if (bill.customer_address) {
                doc.text(bill.customer_address, rightX, custY, { width: 220 });
            }
        }

        doc.moveDown(2);

        // Items table
        const tableTop = doc.y;
        const tableWidth = doc.page.width - 80;
        const colWidths = [20, 150, 45, 45, 50, 50, 55, 80];
        const colHeaders = ['#', 'Product', 'Wt(g)', 'Purity', 'Rate/g', 'Making', 'Wastage', 'Total'];

        // Table header
        doc.fontSize(8).font('Helvetica-Bold').fillColor('#fff');
        doc.rect(leftX, tableTop, tableWidth, 18).fill(goldColor);

        let colX = leftX + 3;
        colHeaders.forEach((header, i) => {
            doc.fillColor('#fff').text(header, colX, tableTop + 4, { width: colWidths[i], align: 'center' });
            colX += colWidths[i];
        });

        // Table rows
        let rowY = tableTop + 18;
        doc.fontSize(8).font('Helvetica').fillColor('#333');

        for (const item of itemsResult.rows) {
            // Alternate row background
            if (itemsResult.rows.indexOf(item) % 2 === 0) {
                doc.rect(leftX, rowY, tableWidth, 16).fill('#fdf6e3');
            }

            colX = leftX + 3;
            const rowData = [
                String(item.serial_no),
                item.product_name,
                parseFloat(item.weight).toFixed(3),
                item.purity || '-',
                parseInt(item.metal_rate).toLocaleString('en-IN'),
                parseInt(item.making_charges).toLocaleString('en-IN'),
                parseInt(item.wastage_charges).toLocaleString('en-IN'),
                parseInt(item.item_total).toLocaleString('en-IN'),
            ];

            rowData.forEach((data, i) => {
                doc.fillColor('#333').text(data, colX, rowY + 2, {
                    width: colWidths[i],
                    align: i === 1 ? 'left' : 'center',
                });
                colX += colWidths[i];
            });
            rowY += 16;
        }

        // Line
        doc.moveTo(leftX, rowY + 5).lineTo(leftX + tableWidth, rowY + 5).stroke(goldColor);
        rowY += 10;

        // Totals section
        const totalsX = leftX + tableWidth - 220;
        const addTotalRow = (label, value, bold = false) => {
            if (bold) {
                doc.fontSize(9).font('Helvetica-Bold').fillColor(darkColor);
            } else {
                doc.fontSize(8).font('Helvetica').fillColor('#555');
            }
            doc.text(label, totalsX, rowY, { width: 120, align: 'right' });
            doc.text(value, totalsX + 125, rowY, { width: 95, align: 'right' });
            rowY += 14;
        };

        addTotalRow('Metal Value:', `₹ ${parseInt(bill.total_metal_value).toLocaleString('en-IN')}`);
        addTotalRow('Making Charges:', `₹ ${parseInt(bill.total_making_charges).toLocaleString('en-IN')}`);
        addTotalRow('Wastage Charges:', `₹ ${parseInt(bill.total_wastage_charges).toLocaleString('en-IN')}`);
        addTotalRow('Stone Charges:', `₹ ${parseInt(bill.total_stone_charges).toLocaleString('en-IN')}`);
        addTotalRow('Hallmark Charges:', `₹ ${parseInt(bill.total_hallmark_charges).toLocaleString('en-IN')}`);
        addTotalRow('Other Charges:', `₹ ${parseInt(bill.total_other_charges).toLocaleString('en-IN')}`);
        addTotalRow('Discount:', `- ₹ ${parseInt(bill.total_discount).toLocaleString('en-IN')}`);
        addTotalRow('Subtotal:', `₹ ${parseInt(bill.subtotal).toLocaleString('en-IN')}`);
        addTotalRow(`GST (${bill.gst_percentage}%):`, `₹ ${parseInt(bill.gst_amount).toLocaleString('en-IN')}`);

        doc.moveTo(totalsX, rowY).lineTo(leftX + tableWidth, rowY).stroke(goldColor);
        rowY += 3;

        addTotalRow('GRAND TOTAL:', `₹ ${parseInt(bill.grand_total).toLocaleString('en-IN')}`, true);

        // Amount in words
        doc.fontSize(8).font('Helvetica').fillColor('#666');
        doc.text(`Amount in words: ${numberToWords(bill.grand_total)} only`, leftX, rowY + 10);

        // Footer
        doc.moveDown(2);
        doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke(goldColor);

        doc.fontSize(8).font('Helvetica').fillColor('#666');
        doc.text('This is a computer-generated invoice. No signature required.', { align: 'center' });
        doc.text('Thank you for your business!', { align: 'center' });
        doc.text(`Generated by: ${bill.created_by_name || 'System'} | ${new Date(bill.created_at).toLocaleString('en-IN')}`, { align: 'center' });

        doc.end();
    } catch (err) {
        console.error('PDF generation error:', err);
        res.status(500).json({ error: 'Failed to generate PDF' });
    }
});

// Number to words helper
function numberToWords(num) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
        'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convertHundreds = (n) => {
        if (n < 20) return ones[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
        return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertHundreds(n % 100) : '');
    };

    if (num === 0) return 'Zero';
    const rupees = Math.floor(num);
    const paise = Math.round((num - rupees) * 100);

    let result = '';
    if (rupees >= 10000000) {
        result += convertHundreds(Math.floor(rupees / 10000000)) + ' Crore ';
        num = rupees % 10000000;
    }
    if (rupees >= 100000) {
        result += convertHundreds(Math.floor((rupees % 10000000) / 100000)) + ' Lakh ';
    }
    if (rupees >= 1000) {
        result += convertHundreds(Math.floor((rupees % 100000) / 1000)) + ' Thousand ';
    }
    result += convertHundreds(rupees % 1000);
    result += ' Rupees';

    if (paise > 0) {
        result += ' and ' + convertHundreds(paise) + ' Paise';
    }

    return result;
}

module.exports = router;