import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCustomer } from '../utils/api';
import { ArrowLeft, Phone, MapPin, Mail, Receipt, Calendar, Hash } from 'lucide-react';
import { format } from 'date-fns';

export default function CustomerView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [customer, setCustomer] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadCustomer(); }, [id]);

    const loadCustomer = async () => {
        try {
            const res = await getCustomer(id);
            setCustomer(res.data);
        } catch (err) { navigate('/customers'); }
        finally { setLoading(false); }
    };

    const formatINR = (v) => '₹ ' + Number(v || 0).toLocaleString('en-IN');

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-gold-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!customer) return null;

    return (
        <div className="space-y-6 animate-fade-in">
            <button onClick={() => navigate('/customers')} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="w-4 h-4" />
                Back to Customers
            </button>

            {/* Profile card */}
            <div className="glass-card overflow-hidden">
                <div className="h-24 bg-gold-gradient" />
                <div className="px-6 pb-6 -mt-10">
                    <div className="w-20 h-20 rounded-2xl bg-luxury-black border-4 border-luxury-black flex items-center justify-center text-2xl font-bold text-gold-400 shadow-lg">
                        {customer.full_name.charAt(0).toUpperCase()}
                    </div>
                    <h2 className="text-2xl font-bold text-white mt-3 font-display">{customer.full_name}</h2>

                    <div className="flex flex-wrap gap-4 mt-3">
                        <span className="flex items-center gap-1.5 text-sm text-gray-400">
                            <Phone className="w-4 h-4 text-gold-400" /> {customer.mobile}
                        </span>
                        {customer.email && (
                            <span className="flex items-center gap-1.5 text-sm text-gray-400">
                                <Mail className="w-4 h-4 text-gold-400" /> {customer.email}
                            </span>
                        )}
                        {customer.address && (
                            <span className="flex items-center gap-1.5 text-sm text-gray-400">
                                <MapPin className="w-4 h-4 text-gold-400" /> {customer.address}{customer.city ? `, ${customer.city}` : ''}{customer.state ? `, ${customer.state}` : ''}
                            </span>
                        )}
                    </div>

                    <div className="flex gap-6 mt-4">
                        <div className="text-center px-4 py-2 rounded-xl bg-gold-600/10 border border-gold-600/20">
                            <p className="text-2xl font-bold text-gold-400">{customer.total_bills || 0}</p>
                            <p className="text-xs text-gray-500">Total Bills</p>
                        </div>
                        <div className="text-center px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                            <p className="text-2xl font-bold text-emerald-400">{formatINR(customer.total_purchases)}</p>
                            <p className="text-xs text-gray-500">Total Purchases</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bill history */}
            <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-gold-400" />
                    Purchase History
                </h3>

                {customer.bills?.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-gray-500 border-b border-luxury-border">
                                    <th className="text-left py-3 px-3 font-medium">Invoice</th>
                                    <th className="text-left py-3 px-3 font-medium">Date</th>
                                    <th className="text-left py-3 px-3 font-medium">Type</th>
                                    <th className="text-right py-3 px-3 font-medium">Amount</th>
                                    <th className="text-center py-3 px-3 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customer.bills.map(bill => (
                                    <tr key={bill.id} onClick={() => navigate(`/invoice/${bill.id}`)} className="table-row cursor-pointer">
                                        <td className="py-3 px-3 text-gold-400 font-mono text-xs">{bill.invoice_number}</td>
                                        <td className="py-3 px-3 text-gray-300">{format(new Date(bill.bill_date), 'dd/MM/yyyy')}</td>
                                        <td className="py-3 px-3"><span className="badge-gold capitalize">{bill.bill_type || 'mixed'}</span></td>
                                        <td className="py-3 px-3 text-right font-medium text-white">{formatINR(bill.grand_total)}</td>
                                        <td className="py-3 px-3 text-center"><span className={bill.status === 'completed' ? 'badge-green' : 'badge-red'}>{bill.status}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-12 text-gray-500">
                        <Receipt className="w-10 h-10 mx-auto mb-2 opacity-50" />
                        <p>No purchase history</p>
                    </div>
                )}
            </div>
        </div>
    );
}