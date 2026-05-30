import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getBill, getInvoicePdfUrl } from '../utils/api';
import { Printer, Download, Share2, ArrowLeft, Gem, Phone, MapPin, FileText } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function InvoiceView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const printRef = useRef();
    const [bill, setBill] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadBill();
    }, [id]);

    const loadBill = async () => {
        try {
            const res = await getBill(id);
            setBill(res.data);
        } catch (err) {
            toast.error('Failed to load invoice');
            navigate('/bills');
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPDF = () => {
        const token = localStorage.getItem('jewelbill_token');
        const url = getInvoicePdfUrl(id);
        // Open PDF in new tab with auth via query param approach
        const a = document.createElement('a');
        a.href = `${url}?token=${token}`;
        a.target = '_blank';
        a.click();
    };

    const handleShareWhatsApp = () => {
        if (!bill) return;
        const text = `*JewelBill Pro - Invoice*\n\nInvoice: ${bill.invoice_number}\nDate: ${format(new Date(bill.bill_date), 'dd/MM/yyyy')}\nAmount: ₹ ${Number(bill.grand_total).toLocaleString('en-IN')}\n\nThank you for your business!`;
        window.open(`https://wa.me/${bill.customer_mobile || ''}?text=${encodeURIComponent(text)}`, '_blank');
    };

    const formatINR = (v) => '₹ ' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-gold-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-500">Loading invoice...</p>
                </div>
            </div>
        );
    }

    if (!bill) return null;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Actions bar */}
            <div className="flex items-center justify-between no-print">
                <button onClick={() => navigate('/bills')} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Bills</span>
                </button>

                <div className="flex gap-2">
                    <button onClick={handleShareWhatsApp} className="gold-btn-outline py-2 px-4 flex items-center gap-2 text-sm">
                        <Share2 className="w-4 h-4" />
                        <span className="hidden sm:inline">WhatsApp</span>
                    </button>
                    <button onClick={handleDownloadPDF} className="gold-btn-outline py-2 px-4 flex items-center gap-2 text-sm">
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">PDF</span>
                    </button>
                    <button onClick={handlePrint} className="gold-btn py-2 px-4 flex items-center gap-2 text-sm">
                        <Printer className="w-4 h-4" />
                        <span className="hidden sm:inline">Print</span>
                    </button>
                </div>
            </div>

            {/* Invoice */}
            <div ref={printRef} className="max-w-3xl mx-auto">
                <div className="glass-card p-6 md:p-10 print:p-6 print:bg-white print:text-black print:shadow-none print:border print:border-gray-200">
                    {/* Header */}
                    <div className="border-b-2 border-gold-600 pb-6 mb-6 print:border-black">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-gold-gradient flex items-center justify-center shadow-gold print:shadow-none print:border print:border-black">
                                    <Gem className="w-6 h-6 text-black" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold text-white font-display print:text-black">JewelBill Pro</h1>
                                    <p className="text-xs text-gray-500 print:text-gray-600">Premium Jewellery</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-2xl font-bold text-gold-400 print:text-black">TAX INVOICE</p>
                                <p className="text-xs text-gray-500 mt-1">Original Copy</p>
                            </div>
                        </div>
                    </div>

                    {/* Invoice & Customer info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500 print:text-gray-600">Invoice No:</span>
                                <span className="text-gold-400 font-mono font-semibold print:text-black">{bill.invoice_number}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500 print:text-gray-600">Date:</span>
                                <span className="text-white print:text-black">{format(new Date(bill.bill_date), 'dd MMMM yyyy')}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500 print:text-gray-600">Time:</span>
                                <span className="text-white print:text-black">{bill.bill_time}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500 print:text-gray-600">Payment:</span>
                                <span className="text-white capitalize print:text-black">{bill.payment_method}</span>
                            </div>
                        </div>

                        <div className="space-y-2 p-4 rounded-xl bg-luxury-dark/50 print:bg-gray-100 print:border print:border-gray-300">
                            <p className="text-sm font-semibold text-gold-400 mb-2 print:text-black">Bill To:</p>
                            <p className="text-white font-medium print:text-black">{bill.customer_name || 'Walk-in Customer'}</p>
                            {bill.customer_mobile && (
                                <p className="text-gray-400 text-sm flex items-center gap-1 print:text-gray-600">
                                    <Phone className="w-3 h-3" /> {bill.customer_mobile}
                                </p>
                            )}
                            {bill.customer_address && (
                                <p className="text-gray-400 text-sm flex items-center gap-1 print:text-gray-600">
                                    <MapPin className="w-3 h-3" /> {bill.customer_address}
                                </p>
                            )}
                            {bill.customer_gst && (
                                <p className="text-gray-500 text-xs print:text-gray-600">GSTIN: {bill.customer_gst}</p>
                            )}
                        </div>
                    </div>

                    {/* Items table */}
                    <div className="overflow-x-auto mb-6">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-gold-600 text-black print:bg-gray-800 print:text-white">
                                    <th className="py-2.5 px-2 text-left text-xs font-semibold">#</th>
                                    <th className="py-2.5 px-2 text-left text-xs font-semibold">Product</th>
                                    <th className="py-2.5 px-2 text-center text-xs font-semibold">Wt(g)</th>
                                    <th className="py-2.5 px-2 text-center text-xs font-semibold">Purity</th>
                                    <th className="py-2.5 px-2 text-right text-xs font-semibold">Rate/g</th>
                                    <th className="py-2.5 px-2 text-right text-xs font-semibold">Making</th>
                                    <th className="py-2.5 px-2 text-right text-xs font-semibold">Wastage</th>
                                    <th className="py-2.5 px-2 text-right text-xs font-semibold">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bill.items?.map((item, i) => (
                                    <tr key={item.id} className="border-b border-luxury-border print:border-gray-300">
                                        <td className="py-2.5 px-2 text-gray-500 text-xs">{item.serial_no}</td>
                                        <td className="py-2.5 px-2">
                                            <p className="text-white text-xs font-medium print:text-black">{item.product_name}</p>
                                            <p className="text-gray-600 text-[10px]">{item.hsn_code}</p>
                                        </td>
                                        <td className="py-2.5 px-2 text-center text-gray-300 text-xs print:text-black">{Number(item.weight).toFixed(3)}</td>
                                        <td className="py-2.5 px-2 text-center text-gray-300 text-xs print:text-black">{item.purity || '-'}</td>
                                        <td className="py-2.5 px-2 text-right text-gray-300 text-xs print:text-black">{Number(item.metal_rate).toLocaleString('en-IN')}</td>
                                        <td className="py-2.5 px-2 text-right text-gray-300 text-xs print:text-black">{formatINR(item.making_charges)}</td>
                                        <td className="py-2.5 px-2 text-right text-gray-300 text-xs print:text-black">{formatINR(item.wastage_charges)}</td>
                                        <td className="py-2.5 px-2 text-right text-white font-medium text-xs print:text-black">{formatINR(item.item_total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end mb-6">
                        <div className="w-full max-w-xs space-y-1.5 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500 print:text-gray-600">Metal Value</span>
                                <span className="text-white print:text-black">{formatINR(bill.total_metal_value)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500 print:text-gray-600">Making Charges</span>
                                <span className="text-white print:text-black">{formatINR(bill.total_making_charges)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500 print:text-gray-600">Wastage Charges</span>
                                <span className="text-white print:text-black">{formatINR(bill.total_wastage_charges)}</span>
                            </div>
                            {bill.total_stone_charges > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500 print:text-gray-600">Stone Charges</span>
                                    <span className="text-white print:text-black">{formatINR(bill.total_stone_charges)}</span>
                                </div>
                            )}
                            {bill.total_hallmark_charges > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500 print:text-gray-600">Hallmark Charges</span>
                                    <span className="text-white print:text-black">{formatINR(bill.total_hallmark_charges)}</span>
                                </div>
                            )}
                            {bill.total_other_charges > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500 print:text-gray-600">Other Charges</span>
                                    <span className="text-white print:text-black">{formatINR(bill.total_other_charges)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-gray-500 print:text-gray-600">Discount</span>
                                <span className="text-red-400 print:text-red-600">- {formatINR(bill.total_discount)}</span>
                            </div>
                            <hr className="border-luxury-border my-1 print:border-gray-300" />
                            <div className="flex justify-between">
                                <span className="text-gray-500 print:text-gray-600">Subtotal</span>
                                <span className="text-white font-medium print:text-black">{formatINR(bill.subtotal)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500 print:text-gray-600">GST ({bill.gst_percentage}%)</span>
                                <span className="text-white print:text-black">{formatINR(bill.gst_amount)}</span>
                            </div>
                            <hr className="border-gold-600 my-1 print:border-black" />
                            <div className="flex justify-between text-base font-bold">
                                <span className="text-white print:text-black">Grand Total</span>
                                <span className="text-gold-400 print:text-black">{formatINR(bill.grand_total)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500 print:text-gray-600">Total Weight</span>
                                <span className="text-gray-300 print:text-gray-600">{Number(bill.total_weight).toFixed(3)} g</span>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="border-t border-luxury-border pt-6 print:border-gray-300">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                                <p className="text-xs text-gray-500 mb-1 print:text-gray-600">Amount in Words:</p>
                                <p className="text-sm text-gray-300 capitalize print:text-black">
                                    {numberToWords(bill.grand_total)} only
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-gray-500 mb-4 print:text-gray-600">Authorized Signature</p>
                                <div className="inline-block">
                                    <div className="h-16 flex items-end justify-center">
                                        <p className="text-xs text-gray-600 border-b border-gray-600 px-8 pb-1">Digital Signature</p>
                                    </div>
                                    <p className="text-xs text-gray-500 text-center mt-1">{bill.created_by_name}</p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 text-center space-y-1">
                            <p className="text-[10px] text-gray-600 print:text-gray-500">
                                This is a computer-generated invoice. No physical signature required.
                            </p>
                            <p className="text-[10px] text-gray-600 print:text-gray-500">
                                Generated on {format(new Date(bill.created_at), 'dd/MM/yyyy hh:mm a')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function numberToWords(num) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
        'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const convert = n => {
        if (n < 20) return ones[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
        return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    };
    if (num === 0) return 'Zero';
    const rupees = Math.floor(num);
    let result = '';
    if (rupees >= 10000000) { result += convert(Math.floor(rupees / 10000000)) + ' Crore '; }
    if (rupees >= 100000) { result += convert(Math.floor((rupees % 10000000) / 100000)) + ' Lakh '; }
    if (rupees >= 1000) { result += convert(Math.floor((rupees % 100000) / 1000)) + ' Thousand '; }
    result += convert(rupees % 1000) + ' Rupees';
    return result;
}