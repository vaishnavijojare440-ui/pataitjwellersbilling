import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats } from '../utils/api';
import {
    TrendingUp, Receipt, DollarSign, Activity,
    PlusCircle, ArrowUpRight, Gem, Coins, Diamond, Crown, Calendar,
} from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const res = await getDashboardStats();
            setStats(res.data);
        } catch (err) {
            console.error('Dashboard load error:', err);
        } finally {
            setLoading(false);
        }
    };

    const formatINR = (val) => {
        if (!val) return '₹ 0';
        return '₹ ' + Number(val).toLocaleString('en-IN');
    };

    const typeIcons = { gold: Coins, silver: Gem, diamond: Diamond, platinum: Crown, mixed: Activity };

    const statCards = [
        {
            label: "Today's Sales",
            value: formatINR(stats?.today?.total_revenue),
            sub: `${stats?.today?.total_bills || 0} bills today`,
            icon: DollarSign,
            gradient: 'from-emerald-500/20 to-emerald-500/5',
            iconBg: 'bg-emerald-500/20 text-emerald-400',
        },
        {
            label: 'Monthly Revenue',
            value: formatINR(stats?.month?.total_revenue),
            sub: `${stats?.month?.total_bills || 0} bills this month`,
            icon: TrendingUp,
            gradient: 'from-blue-500/20 to-blue-500/5',
            iconBg: 'bg-blue-500/20 text-blue-400',
        },
        {
            label: 'Average Bill',
            value: formatINR(stats?.today?.avg_bill_value),
            sub: 'Per transaction',
            icon: Activity,
            gradient: 'from-purple-500/20 to-purple-500/5',
            iconBg: 'bg-purple-500/20 text-purple-400',
        },
        {
            label: 'GST Collected',
            value: formatINR(stats?.today?.total_gst),
            sub: 'Today',
            icon: Receipt,
            gradient: 'from-amber-500/20 to-amber-500/5',
            iconBg: 'bg-amber-500/20 text-amber-400',
        },
    ];

    if (loading) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-32 rounded-2xl bg-luxury-card" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-white font-display">Dashboard</h2>
                    <p className="text-gray-500 text-sm mt-0.5">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
                </div>
                <button onClick={() => navigate('/billing')} className="gold-btn flex items-center gap-2">
                    <PlusCircle className="w-5 h-5" />
                    New Bill
                </button>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {statCards.map((card, i) => (
                    <div key={i} className="stat-card">
                        <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} rounded-2xl`} />
                        <div className="relative z-10">
                            <div className="flex items-start justify-between">
                                <div className={`p-3 rounded-xl ${card.iconBg}`}>
                                    <card.icon className="w-5 h-5" />
                                </div>
                                <ArrowUpRight className="w-4 h-4 text-gray-600" />
                            </div>
                            <p className="text-2xl font-bold text-white mt-4 tracking-tight">{card.value}</p>
                            <p className="text-sm text-gray-400 mt-1">{card.label}</p>
                            <p className="text-xs text-gray-600 mt-1">{card.sub}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Type breakdown + Recent bills */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Type breakdown */}
                <div className="glass-card p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Calendar className="w-4 h-4 text-gold-400" />
                        <h3 className="text-lg font-semibold text-white">Today's Breakdown</h3>
                    </div>
                    {stats?.type_breakdown?.length > 0 ? (
                        <div className="space-y-3">
                            {stats.type_breakdown.map((item) => {
                                const Icon = typeIcons[item.type] || Activity;
                                return (
                                    <div key={item.type} className="flex items-center justify-between p-3 rounded-xl bg-luxury-dark/50 hover:bg-gold-600/5 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 rounded-lg bg-gold-600/10 text-gold-400">
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-white capitalize">{item.type}</p>
                                                <p className="text-xs text-gray-500">{item.count} bills</p>
                                            </div>
                                        </div>
                                        <span className="text-sm font-semibold text-gold-400">{formatINR(item.revenue)}</span>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No bills today yet</p>
                        </div>
                    )}
                </div>

                {/* Recent bills */}
                <div className="glass-card p-6 lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-gold-400" />
                            <h3 className="text-lg font-semibold text-white">Recent Bills</h3>
                        </div>
                        <button onClick={() => navigate('/bills')} className="text-xs text-gold-400 hover:text-gold-300 transition-colors">
                            View All →
                        </button>
                    </div>

                    {stats?.recent_bills?.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-gray-500 border-b border-luxury-border">
                                        <th className="text-left py-3 px-2 font-medium">Invoice</th>
                                        <th className="text-left py-3 px-2 font-medium">Customer</th>
                                        <th className="text-left py-3 px-2 font-medium">Type</th>
                                        <th className="text-right py-3 px-2 font-medium">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.recent_bills.map((bill) => (
                                        <tr
                                            key={bill.id}
                                            onClick={() => navigate(`/invoice/${bill.id}`)}
                                            className="table-row cursor-pointer"
                                        >
                                            <td className="py-3 px-2">
                                                <span className="text-gold-400 font-mono text-xs">{bill.invoice_number}</span>
                                            </td>
                                            <td className="py-3 px-2 text-gray-300">{bill.customer_name || 'Walk-in'}</td>
                                            <td className="py-3 px-2">
                                                <span className="badge-gold capitalize">{bill.bill_type || 'mixed'}</span>
                                            </td>
                                            <td className="py-3 px-2 text-right font-medium text-white">
                                                {formatINR(bill.grand_total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            <Receipt className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No bills created yet</p>
                            <button onClick={() => navigate('/billing')} className="gold-btn text-xs mt-4 inline-flex items-center gap-1">
                                <PlusCircle className="w-3 h-3" /> Create First Bill
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}