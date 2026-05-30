import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBills } from '../utils/api';
import { Search, Filter, ChevronLeft, ChevronRight, Eye, FileText } from 'lucide-react';
import { format } from 'date-fns';

export default function Bills() {
    const navigate = useNavigate();
    const [bills, setBills] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadBills(); }, [pagination.page]);

    const loadBills = async () => {
        setLoading(true);
        try {
            const res = await getBills({ page: pagination.page, limit: 20, search });
            setBills(res.data.bills);
            setPagination(res.data.pagination);
        } catch (err) { /* */ }
        finally { setLoading(false); }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPagination(prev => ({ ...prev, page: 1 }));
        loadBills();
    };

    const formatINR = (v) => '₹ ' + Number(v || 0).toLocaleString('en-IN');

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-white font-display">All Bills</h2>
                    <p className="text-gray-500 text-sm">{pagination.total} total bills</p>
                </div>
            </div>

            {/* Search */}
            <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="dark-input pl-10" placeholder="Search by invoice, customer..." />
                </div>
                <button type="submit" className="gold-btn-outline py-2 px-4">Search</button>
            </form>

            {/* Table */}
            <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-gray-500 border-b border-luxury-border bg-luxury-dark/50">
                                <th className="text-left py-3 px-4 font-medium">Invoice #</th>
                                <th className="text-left py-3 px-4 font-medium">Date</th>
                                <th className="text-left py-3 px-4 font-medium">Customer</th>
                                <th className="text-left py-3 px-4 font-medium">Type</th>
                                <th className="text-right py-3 px-4 font-medium">Amount</th>
                                <th className="text-center py-3 px-4 font-medium">Status</th>
                                <th className="text-right py-3 px-4 font-medium">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 8 }).map((_, i) => (
                                    <tr key={i} className="border-b border-luxury-border">
                                        {Array.from({ length: 7 }).map((_, j) => (
                                            <td key={j} className="py-4 px-4"><div className="h-4 bg-luxury-card rounded animate-pulse" /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : bills.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-16 text-gray-500">
                                        <FileText className="w-10 h-10 mx-auto mb-2 opacity-50" />
                                        <p>No bills found</p>
                                    </td>
                                </tr>
                            ) : (
                                bills.map(bill => (
                                    <tr key={bill.id} className="table-row">
                                        <td className="py-3 px-4">
                                            <span className="text-gold-400 font-mono text-xs font-medium">{bill.invoice_number}</span>
                                        </td>
                                        <td className="py-3 px-4 text-gray-300">
                                            {format(new Date(bill.bill_date), 'dd/MM/yyyy')}
                                        </td>
                                        <td className="py-3 px-4">
                                            <p className="text-white text-sm">{bill.customer_name || 'Walk-in'}</p>
                                            {bill.customer_mobile && <p className="text-gray-500 text-xs">{bill.customer_mobile}</p>}
                                        </td>
                                        <td className="py-3 px-4">
                                            <span className="badge-gold capitalize">{bill.bill_type || 'mixed'}</span>
                                        </td>
                                        <td className="py-3 px-4 text-right font-medium text-white">
                                            {formatINR(bill.grand_total)}
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={bill.status === 'completed' ? 'badge-green' : bill.status === 'cancelled' ? 'badge-red' : 'badge-blue'}>
                                                {bill.status}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <button onClick={() => navigate(`/invoice/${bill.id}`)} className="p-2 hover:bg-gold-600/10 rounded-lg text-gray-400 hover:text-gold-400 transition-colors">
                                                <Eye className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-luxury-border">
                        <span className="text-xs text-gray-500">
                            Page {pagination.page} of {pagination.pages}
                        </span>
                        <div className="flex gap-1">
                            <button
                                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                                disabled={pagination.page <= 1}
                                className="p-2 rounded-lg hover:bg-gold-600/10 text-gray-400 disabled:opacity-30"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                                disabled={pagination.page >= pagination.pages}
                                className="p-2 rounded-lg hover:bg-gold-600/10 text-gray-400 disabled:opacity-30"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}