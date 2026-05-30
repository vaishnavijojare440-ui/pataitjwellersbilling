import { useState, useEffect } from 'react';
import { getDailyReport, getMonthlyReport, getGstReport } from '../utils/api';
import { Calendar, TrendingUp, FileText, Download, IndianRupee, Activity } from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import toast from 'react-hot-toast';

export default function Reports() {
    const [tab, setTab] = useState('daily');
    const [loading, setLoading] = useState(false);
    const [daily, setDaily] = useState(null);
    const [monthly, setMonthly] = useState(null);
    const [gst, setGst] = useState(null);
    const [dailyDate, setDailyDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [monthYear, setMonthYear] = useState(format(new Date(), 'yyyy-MM'));
    const [gstStart, setGstStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    const [gstEnd, setGstEnd] = useState(format(new Date(), 'yyyy-MM-dd'));

    useEffect(() => { loadDaily(); }, [dailyDate]);
    useEffect(() => { loadMonthly(); }, [monthYear]);

    const formatINR = (v) => '₹ ' + Number(v || 0).toLocaleString('en-IN');

    const loadDaily = async () => {
        setLoading(true);
        try { const res = await getDailyReport(dailyDate); setDaily(res.data); }
        catch (err) { toast.error('Failed to load report'); }
        finally { setLoading(false); }
    };

    const loadMonthly = async () => {
        setLoading(true);
        const [year, month] = monthYear.split('-');
        try { const res = await getMonthlyReport({ year, month }); setMonthly(res.data); }
        catch (err) { toast.error('Failed to load report'); }
        finally { setLoading(false); }
    };

    const loadGst = async () => {
        setLoading(true);
        try { const res = await getGstReport({ start_date: gstStart, end_date: gstEnd }); setGst(res.data); }
        catch (err) { toast.error('Failed to load GST report'); }
        finally { setLoading(false); }
    };

    const tabs = [
        { id: 'daily', label: 'Daily Report', icon: Calendar },
        { id: 'monthly', label: 'Monthly Report', icon: TrendingUp },
        { id: 'gst', label: 'GST Report', icon: FileText },
    ];

    return (
        <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold text-white font-display">Reports</h2>

            {/* Tabs */}
            <div className="flex gap-1 p-1 rounded-xl bg-luxury-dark w-fit">
                {tabs.map(t => (
                    <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${tab === t.id ? 'bg-gold-600 text-black font-medium' : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        <t.icon className="w-4 h-4" />
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Daily */}
            {tab === 'daily' && (
                <div className="space-y-4">
                    <div className="flex gap-3 items-end">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Select Date</label>
                            <input type="date" value={dailyDate} onChange={(e) => setDailyDate(e.target.value)} className="dark-input w-48" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label: 'Total Bills', value: daily?.total_bills || 0, icon: FileText, color: 'text-blue-400' },
                            { label: 'Total Revenue', value: formatINR(daily?.total_revenue), icon: IndianRupee, color: 'text-emerald-400' },
                            { label: 'GST Collected', value: formatINR(daily?.total_gst), icon: Activity, color: 'text-amber-400' },
                            { label: 'Avg Bill', value: formatINR(daily?.avg_bill_value), icon: TrendingUp, color: 'text-purple-400' },
                        ].map((s, i) => (
                            <div key={i} className="stat-card">
                                <s.icon className={`w-5 h-5 ${s.color} mb-3`} />
                                <p className="text-2xl font-bold text-white">{s.value}</p>
                                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                            </div>
                        ))}
                    </div>

                    {daily?.bill_types?.length > 0 && (
                        <div className="glass-card p-5">
                            <h3 className="text-sm font-semibold text-gold-400 mb-3">Category Breakdown</h3>
                            <div className="space-y-2">
                                {daily.bill_types.map(t => (
                                    <div key={t.bill_type} className="flex items-center justify-between p-2 rounded-lg bg-luxury-dark/50">
                                        <span className="text-sm text-gray-300 capitalize">{t.bill_type || 'mixed'}</span>
                                        <div className="flex items-center gap-4">
                                            <span className="text-xs text-gray-500">{t.count} bills</span>
                                            <span className="text-sm text-white font-medium">{formatINR(t.revenue)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Monthly */}
            {tab === 'monthly' && (
                <div className="space-y-4">
                    <div className="flex gap-3 items-end">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Select Month</label>
                            <input type="month" value={monthYear} onChange={(e) => setMonthYear(e.target.value)} className="dark-input w-48" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label: 'Total Bills', value: monthly?.total_bills || 0 },
                            { label: 'Revenue', value: formatINR(monthly?.total_revenue) },
                            { label: 'GST', value: formatINR(monthly?.total_gst) },
                            { label: 'Avg Bill', value: formatINR(monthly?.avg_bill_value) },
                        ].map((s, i) => (
                            <div key={i} className="stat-card">
                                <p className="text-2xl font-bold text-white">{s.value}</p>
                                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                            </div>
                        ))}
                    </div>

                    {monthly?.daily_breakdown?.length > 0 && (
                        <div className="glass-card p-5">
                            <h3 className="text-sm font-semibold text-gold-400 mb-3">Daily Breakdown</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-gray-500 border-b border-luxury-border">
                                            <th className="text-left py-2 px-3">Date</th>
                                            <th className="text-right py-2 px-3">Bills</th>
                                            <th className="text-right py-2 px-3">Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {monthly.daily_breakdown.map(d => (
                                            <tr key={d.bill_date} className="border-b border-luxury-border">
                                                <td className="py-2 px-3 text-gray-300">{format(new Date(d.bill_date), 'dd MMM yyyy')}</td>
                                                <td className="py-2 px-3 text-right text-gray-400">{d.bills}</td>
                                                <td className="py-2 px-3 text-right text-white font-medium">{formatINR(d.revenue)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* GST */}
            {tab === 'gst' && (
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-3 items-end">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Start Date</label>
                            <input type="date" value={gstStart} onChange={(e) => setGstStart(e.target.value)} className="dark-input w-44" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">End Date</label>
                            <input type="date" value={gstEnd} onChange={(e) => setGstEnd(e.target.value)} className="dark-input w-44" />
                        </div>
                        <button onClick={loadGst} className="gold-btn py-2 px-4">Generate</button>
                    </div>

                    {gst && (
                        <>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {[
                                    { label: 'Total Bills', value: gst.total_bills || 0 },
                                    { label: 'Turnover', value: formatINR(gst.total_turnover) },
                                    { label: 'Taxable Value', value: formatINR(gst.taxable_value) },
                                    { label: 'Total GST', value: formatINR(gst.total_gst) },
                                ].map((s, i) => (
                                    <div key={i} className="stat-card">
                                        <p className="text-2xl font-bold text-white">{s.value}</p>
                                        <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                                    </div>
                                ))}
                            </div>

                            {gst.bills?.length > 0 && (
                                <div className="glass-card p-5 overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-gray-500 border-b border-luxury-border">
                                                <th className="text-left py-2 px-3">Invoice</th>
                                                <th className="text-left py-2 px-3">Date</th>
                                                <th className="text-left py-2 px-3">Customer</th>
                                                <th className="text-left py-2 px-3">GSTIN</th>
                                                <th className="text-right py-2 px-3">Taxable</th>
                                                <th className="text-right py-2 px-3">GST</th>
                                                <th className="text-right py-2 px-3">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {gst.bills.map(b => (
                                                <tr key={b.invoice_number} className="border-b border-luxury-border">
                                                    <td className="py-2 px-3 text-gold-400 text-xs font-mono">{b.invoice_number}</td>
                                                    <td className="py-2 px-3 text-gray-300">{format(new Date(b.bill_date), 'dd/MM/yy')}</td>
                                                    <td className="py-2 px-3 text-gray-300 text-xs">{b.customer_name || '-'}</td>
                                                    <td className="py-2 px-3 text-gray-500 text-xs">{b.customer_gst || '-'}</td>
                                                    <td className="py-2 px-3 text-right text-gray-300">{formatINR(b.subtotal)}</td>
                                                    <td className="py-2 px-3 text-right text-amber-400">{formatINR(b.gst_amount)}</td>
                                                    <td className="py-2 px-3 text-right text-white font-medium">{formatINR(b.grand_total)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}