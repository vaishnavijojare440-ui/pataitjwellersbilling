import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCustomers, searchCustomers, createCustomer as apiCreateCustomer, deleteCustomer } from '../utils/api';
import { Search, Plus, UserPlus, Eye, Trash2, Phone, MapPin, X, Users } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Customers() {
    const navigate = useNavigate();
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [form, setForm] = useState({ full_name: '', mobile: '', email: '', address: '', city: '', state: '', gst_number: '' });

    useEffect(() => { loadCustomers(); }, []);

    const loadCustomers = async () => {
        setLoading(true);
        try {
            const res = await getCustomers({ search, limit: 100 });
            setCustomers(res.data.customers);
        } catch (err) { /* */ }
        finally { setLoading(false); }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadCustomers();
    };

    const handleAdd = async () => {
        if (!form.full_name || !form.mobile) return toast.error('Name and mobile required');
        try {
            await apiCreateCustomer(form);
            toast.success('Customer added');
            setShowAdd(false);
            setForm({ full_name: '', mobile: '', email: '', address: '', city: '', state: '', gst_number: '' });
            loadCustomers();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed');
        }
    };

    const handleDelete = async (id, name) => {
        if (!confirm(`Delete customer "${name}"?`)) return;
        try {
            await deleteCustomer(id);
            toast.success('Customer deleted');
            loadCustomers();
        } catch (err) {
            toast.error('Failed to delete');
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-white font-display">Customers</h2>
                    <p className="text-gray-500 text-sm">{customers.length} customers</p>
                </div>
                <button onClick={() => setShowAdd(true)} className="gold-btn flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    Add Customer
                </button>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="dark-input pl-10" placeholder="Search customers..." />
                </div>
                <button type="submit" className="gold-btn-outline py-2 px-4">Search</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="glass-card p-5 animate-pulse">
                            <div className="h-4 bg-luxury-card rounded w-2/3 mb-3" />
                            <div className="h-3 bg-luxury-card rounded w-1/2 mb-2" />
                            <div className="h-3 bg-luxury-card rounded w-3/4" />
                        </div>
                    ))
                ) : customers.length === 0 ? (
                    <div className="col-span-full text-center py-16 text-gray-500">
                        <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p className="text-lg">No customers found</p>
                        <button onClick={() => setShowAdd(true)} className="gold-btn text-sm mt-4 inline-flex items-center gap-1">
                            <Plus className="w-3 h-3" /> Add First Customer
                        </button>
                    </div>
                ) : (
                    customers.map(c => (
                        <div key={c.id} className="glass-card-hover p-5 cursor-pointer group" onClick={() => navigate(`/customer/${c.id}`)}>
                            <div className="flex items-start justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-gold-gradient flex items-center justify-center text-black font-bold">
                                    {c.full_name.charAt(0).toUpperCase()}
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleDelete(c.id, c.full_name); }}
                                    className="p-1.5 hover:bg-red-500/10 rounded-lg text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <h3 className="text-white font-semibold mb-1">{c.full_name}</h3>
                            <p className="text-sm text-gray-400 flex items-center gap-1 mb-1">
                                <Phone className="w-3 h-3" /> {c.mobile}
                            </p>
                            {c.address && (
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                    <MapPin className="w-3 h-3" /> {c.address}
                                </p>
                            )}
                            <div className="flex gap-2 mt-3">
                                <span className="text-xs text-gray-600">{c.total_bills || 0} bills</span>
                                <span className="text-xs text-gold-400">₹ {(c.total_purchases || 0).toLocaleString('en-IN')}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Add modal */}
            {showAdd && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="glass-card p-6 w-full max-w-md animate-slide-up">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-white">New Customer</h3>
                            <button onClick={() => setShowAdd(false)} className="p-1 hover:bg-red-500/10 rounded-lg text-gray-500"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="space-y-3">
                            <input type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="dark-input" placeholder="Full Name *" />
                            <input type="text" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="dark-input" placeholder="Mobile Number *" />
                            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="dark-input" placeholder="Email" />
                            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="dark-input" placeholder="Address" />
                            <div className="grid grid-cols-2 gap-3">
                                <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="dark-input" placeholder="City" />
                                <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="dark-input" placeholder="State" />
                            </div>
                            <input type="text" value={form.gst_number} onChange={(e) => setForm({ ...form, gst_number: e.target.value })} className="dark-input" placeholder="GST Number" />
                            <button onClick={handleAdd} className="gold-btn w-full">Add Customer</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}