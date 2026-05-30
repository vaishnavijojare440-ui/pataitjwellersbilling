import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNextInvoice, createBill, searchCustomers, createCustomer as apiCreateCustomer, getMetalRates } from '../utils/api';
import toast from 'react-hot-toast';
import {
    Plus, Trash2, Calculator, Save, Printer, Search, UserPlus,
    IndianRupee, Weight, Gem, FileText, X, ChevronDown, Receipt, Sparkles,
} from 'lucide-react';

const CATEGORIES = [
    { value: 'gold', label: 'Gold Jewellery', icon: '🥇' },
    { value: 'silver', label: 'Silver Jewellery', icon: '🥈' },
    { value: 'diamond', label: 'Diamond Jewellery', icon: '💎' },
    { value: 'platinum', label: 'Platinum Jewellery', icon: '👑' },
];

const PURITIES = ['18K', '22K', '24K'];
const MAKING_TYPES = [
    { value: 'fixed', label: 'Fixed Amount' },
    { value: 'per_gram', label: 'Per Gram' },
    { value: 'percentage', label: '% of Metal' },
];

const emptyItem = () => ({
    product_name: '',
    product_code: '',
    category: 'gold',
    hsn_code: '7113',
    weight: '',
    purity: '22K',
    metal_rate: '',
    making_charges: '',
    making_charges_type: 'fixed',
    making_charges_rate: '',
    wastage_percentage: '0',
    stone_charges: '',
    hallmark_charges: '',
    other_charges: '',
    discount: '',
});

export default function Billing() {
    const navigate = useNavigate();
    const [invoiceNo, setInvoiceNo] = useState('');
    const [customer, setCustomer] = useState({ id: null, name: '', mobile: '', address: '', gst: '' });
    const [items, setItems] = useState([emptyItem()]);
    const [billType, setBillType] = useState('mixed');
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [amountPaid, setAmountPaid] = useState('');
    const [notes, setNotes] = useState('');
    const [gstPct, setGstPct] = useState(3);

    const [rates, setRates] = useState({});
    const [customerSearch, setCustomerSearch] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showCustomerModal, setShowCustomerModal] = useState(false);
    const [newCustomer, setNewCustomer] = useState({ full_name: '', mobile: '', address: '', email: '' });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadInvoiceNumber();
        loadRates();
    }, []);

    const loadInvoiceNumber = async () => {
        try {
            const res = await getNextInvoice();
            setInvoiceNo(res.data.invoice_number);
        } catch (err) { /* fallback */ }
    };

    const loadRates = async () => {
        try {
            const res = await getMetalRates();
            const rateMap = {};
            res.data.forEach(r => { rateMap[`${r.metal_type}_${r.purity}`] = r.rate_per_gram; });
            setRates(rateMap);
        } catch (err) { /* will use manual entry */ }
    };

    const handleCustomerSearch = useCallback(async (q) => {
        setCustomerSearch(q);
        if (q.length < 2) { setSearchResults([]); return; }
        try {
            const res = await searchCustomers(q);
            setSearchResults(res.data);
        } catch (err) { /* silent */ }
    }, []);

    const selectCustomer = (cust) => {
        setCustomer({ id: cust.id, name: cust.full_name, mobile: cust.mobile, address: cust.address || '', gst: cust.gst_number || '' });
        setCustomerSearch('');
        setSearchResults([]);
    };

    const clearCustomer = () => {
        setCustomer({ id: null, name: '', mobile: '', address: '', gst: '' });
    };

    const handleAddCustomer = async () => {
        if (!newCustomer.full_name || !newCustomer.mobile) {
            return toast.error('Name and mobile are required');
        }
        try {
            const res = await apiCreateCustomer(newCustomer);
            selectCustomer(res.data);
            setShowCustomerModal(false);
            setNewCustomer({ full_name: '', mobile: '', address: '', email: '' });
            toast.success('Customer added');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to add customer');
        }
    };

    const updateItem = (index, field, value) => {
        const updated = [...items];
        updated[index] = { ...updated[index], [field]: value };

        // Auto-fill metal rate when category/purity changes
        if (field === 'category' || field === 'purity') {
            const key = `${updated[index].category}_${updated[index].purity}`;
            if (rates[key]) {
                updated[index].metal_rate = rates[key];
            }
        }

        setItems(updated);
    };

    const addItem = () => setItems([...items, emptyItem()]);
    const removeItem = (index) => {
        if (items.length === 1) return toast.error('Need at least one item');
        setItems(items.filter((_, i) => i !== index));
    };

    const calculateItem = (item) => {
        const w = parseFloat(item.weight) || 0;
        const rate = parseFloat(item.metal_rate) || 0;
        const metalValue = w * rate;

        let makingCharges = parseFloat(item.making_charges) || 0;
        if (item.making_charges_type === 'per_gram' && item.making_charges_rate) {
            makingCharges = w * parseFloat(item.making_charges_rate);
        } else if (item.making_charges_type === 'percentage' && item.making_charges_rate) {
            makingCharges = metalValue * parseFloat(item.making_charges_rate) / 100;
        }

        const wastagePct = parseFloat(item.wastage_percentage) || 0;
        const wastageWeight = w * wastagePct / 100;
        const wastageCharges = wastageWeight * rate;

        const stoneCharges = parseFloat(item.stone_charges) || 0;
        const hallmarkCharges = parseFloat(item.hallmark_charges) || 0;
        const otherCharges = parseFloat(item.other_charges) || 0;
        const discount = parseFloat(item.discount) || 0;

        const total = metalValue + makingCharges + wastageCharges + stoneCharges + hallmarkCharges + otherCharges - discount;

        return { metalValue, makingCharges, wastageCharges, stoneCharges, hallmarkCharges, otherCharges, total };
    };

    const calculateTotals = () => {
        let metalValue = 0, making = 0, wastage = 0, stone = 0, hallmark = 0, other = 0, discount = 0, total = 0, weight = 0;
        items.forEach(item => {
            const calc = calculateItem(item);
            metalValue += calc.metalValue;
            making += calc.makingCharges;
            wastage += calc.wastageCharges;
            stone += calc.stoneCharges;
            hallmark += calc.hallmarkCharges;
            other += calc.otherCharges;
            discount += parseFloat(item.discount) || 0;
            total += calc.total;
            weight += parseFloat(item.weight) || 0;
        });

        const subtotal = total;
        const gstAmount = subtotal * gstPct / 100;
        const grandTotal = subtotal + gstAmount;

        return { metalValue, making, wastage, stone, hallmark, other, discount, weight, subtotal, gstAmount, grandTotal };
    };

    const totals = calculateTotals();

    const handleSave = async () => {
        if (items.some(i => !i.product_name || !i.weight || !i.metal_rate)) {
            return toast.error('Please fill product name, weight, and rate for all items');
        }
        if (!customer.name && !customer.mobile) {
            return toast.error('Please add customer details');
        }

        setSaving(true);
        try {
            const res = await createBill({
                invoice_number: invoiceNo,
                customer_id: customer.id,
                customer_name: customer.name,
                customer_mobile: customer.mobile,
                customer_address: customer.address,
                customer_gst: customer.gst,
                bill_type: billType,
                items: items.map(i => ({ ...i, weight: parseFloat(i.weight), metal_rate: parseFloat(i.metal_rate) })),
                payment_method: paymentMethod,
                amount_paid: parseFloat(amountPaid) || totals.grandTotal,
                notes,
                gst_percentage: gstPct,
            });

            toast.success('Bill created successfully!');
            navigate(`/invoice/${res.data.id}`);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to save bill');
        } finally {
            setSaving(false);
        }
    };

    const formatINR = (v) => '₹ ' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-white font-display">New Bill</h2>
                    <p className="text-gray-500 text-sm">Invoice: <span className="text-gold-400 font-mono">{invoiceNo}</span></p>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleSave} disabled={saving} className="gold-btn flex items-center gap-2">
                        {saving ? <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                        {saving ? 'Saving...' : 'Save Bill'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Left: Bill form */}
                <div className="xl:col-span-2 space-y-4">
                    {/* Customer section */}
                    <div className="glass-card p-5">
                        <h3 className="text-sm font-semibold text-gold-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <UserPlus className="w-4 h-4" /> Customer Details
                        </h3>

                        {customer.name ? (
                            <div className="flex items-start justify-between p-3 rounded-xl bg-gold-600/5 border border-gold-600/20">
                                <div>
                                    <p className="text-white font-medium">{customer.name}</p>
                                    <p className="text-gray-400 text-sm">{customer.mobile}</p>
                                    {customer.address && <p className="text-gray-500 text-xs mt-1">{customer.address}</p>}
                                    {customer.gst && <p className="text-gray-500 text-xs">GST: {customer.gst}</p>}
                                </div>
                                <button onClick={clearCustomer} className="p-1 hover:bg-red-500/10 rounded-lg text-gray-500 hover:text-red-400">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <input
                                        type="text"
                                        value={customerSearch}
                                        onChange={(e) => handleCustomerSearch(e.target.value)}
                                        className="dark-input pl-10"
                                        placeholder="Search customer by name or mobile..."
                                    />
                                    {searchResults.length > 0 && (
                                        <div className="absolute top-full mt-1 w-full glass-card z-20 max-h-48 overflow-y-auto">
                                            {searchResults.map(c => (
                                                <button key={c.id} onClick={() => selectCustomer(c)} className="w-full text-left px-4 py-2.5 hover:bg-gold-600/10 text-sm text-gray-300 border-b border-luxury-border">
                                                    <span className="text-white">{c.full_name}</span>
                                                    <span className="text-gray-500 ml-2">{c.mobile}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <input type="text" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className="dark-input" placeholder="Customer Name" />
                                    <input type="text" value={customer.mobile} onChange={(e) => setCustomer({ ...customer, mobile: e.target.value })} className="dark-input" placeholder="Mobile Number" />
                                </div>
                                <div className="flex gap-3">
                                    <input type="text" value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} className="dark-input flex-1" placeholder="Address" />
                                    <input type="text" value={customer.gst} onChange={(e) => setCustomer({ ...customer, gst: e.target.value })} className="dark-input w-48" placeholder="GST Number" />
                                </div>
                                <button onClick={() => setShowCustomerModal(true)} className="text-xs text-gold-400 hover:text-gold-300 flex items-center gap-1">
                                    <UserPlus className="w-3 h-3" /> Save as New Customer
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Items */}
                    <div className="glass-card p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-semibold text-gold-400 uppercase tracking-wider flex items-center gap-2">
                                <Gem className="w-4 h-4" /> Bill Items
                            </h3>
                            <button onClick={addItem} className="text-xs gold-btn-outline py-1.5 px-3 flex items-center gap-1">
                                <Plus className="w-3 h-3" /> Add Item
                            </button>
                        </div>

                        <div className="space-y-4">
                            {items.map((item, idx) => {
                                const calc = calculateItem(item);
                                return (
                                    <div key={idx} className="p-4 rounded-xl bg-luxury-dark/50 border border-luxury-border hover:border-gold-600/20 transition-colors">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs text-gray-500 font-mono">Item #{idx + 1}</span>
                                            <button onClick={() => removeItem(idx)} className="p-1 hover:bg-red-500/10 rounded text-gray-500 hover:text-red-400">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-12 gap-3">
                                            {/* Category */}
                                            <div className="col-span-12 sm:col-span-4">
                                                <label className="block text-xs text-gray-500 mb-1">Category</label>
                                                <select value={item.category} onChange={(e) => updateItem(idx, 'category', e.target.value)} className="dark-select text-sm py-2">
                                                    {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
                                                </select>
                                            </div>

                                            {/* Product Name */}
                                            <div className="col-span-12 sm:col-span-8">
                                                <label className="block text-xs text-gray-500 mb-1">Product Name</label>
                                                <input type="text" value={item.product_name} onChange={(e) => updateItem(idx, 'product_name', e.target.value)} className="dark-input text-sm py-2" placeholder="e.g., Gold Necklace 22K" />
                                            </div>

                                            {/* Weight */}
                                            <div className="col-span-4 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Weight (g)</label>
                                                <input type="number" step="0.001" value={item.weight} onChange={(e) => updateItem(idx, 'weight', e.target.value)} className="dark-input text-sm py-2" placeholder="0.000" />
                                            </div>

                                            {/* Purity */}
                                            <div className="col-span-4 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Purity</label>
                                                <select value={item.purity} onChange={(e) => updateItem(idx, 'purity', e.target.value)} className="dark-select text-sm py-2">
                                                    {PURITIES.map(p => <option key={p} value={p}>{p}</option>)}
                                                </select>
                                            </div>

                                            {/* Metal Rate */}
                                            <div className="col-span-4 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Rate/g (₹)</label>
                                                <input type="number" value={item.metal_rate} onChange={(e) => updateItem(idx, 'metal_rate', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                            </div>

                                            {/* Making Charges Type */}
                                            <div className="col-span-6 sm:col-span-3">
                                                <label className="block text-xs text-gray-500 mb-1">Making Type</label>
                                                <select value={item.making_charges_type} onChange={(e) => updateItem(idx, 'making_charges_type', e.target.value)} className="dark-select text-sm py-2">
                                                    {MAKING_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                                </select>
                                            </div>

                                            {/* Making Charges */}
                                            <div className="col-span-6 sm:col-span-3">
                                                <label className="block text-xs text-gray-500 mb-1">
                                                    {item.making_charges_type === 'fixed' ? 'Making (₹)' : item.making_charges_type === 'per_gram' ? 'Making/g (₹)' : 'Making (%)'}
                                                </label>
                                                {item.making_charges_type === 'fixed' ? (
                                                    <input type="number" value={item.making_charges} onChange={(e) => updateItem(idx, 'making_charges', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                                ) : (
                                                    <input type="number" value={item.making_charges_rate} onChange={(e) => updateItem(idx, 'making_charges_rate', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                                )}
                                            </div>

                                            {/* Wastage % */}
                                            <div className="col-span-3 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Wastage %</label>
                                                <input type="number" step="0.01" value={item.wastage_percentage} onChange={(e) => updateItem(idx, 'wastage_percentage', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                            </div>

                                            {/* Stone Charges */}
                                            <div className="col-span-3 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Stone (₹)</label>
                                                <input type="number" value={item.stone_charges} onChange={(e) => updateItem(idx, 'stone_charges', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                            </div>

                                            {/* Hallmark */}
                                            <div className="col-span-3 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Hallmark (₹)</label>
                                                <input type="number" value={item.hallmark_charges} onChange={(e) => updateItem(idx, 'hallmark_charges', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                            </div>

                                            {/* Other Charges */}
                                            <div className="col-span-3 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Other (₹)</label>
                                                <input type="number" value={item.other_charges} onChange={(e) => updateItem(idx, 'other_charges', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                            </div>

                                            {/* Discount */}
                                            <div className="col-span-4 sm:col-span-2">
                                                <label className="block text-xs text-gray-500 mb-1">Discount (₹)</label>
                                                <input type="number" value={item.discount} onChange={(e) => updateItem(idx, 'discount', e.target.value)} className="dark-input text-sm py-2" placeholder="0" />
                                            </div>

                                            {/* Item Total */}
                                            <div className="col-span-8 sm:col-span-2 flex items-end">
                                                <div className="w-full p-2 rounded-xl bg-gold-600/10 border border-gold-600/20 text-center">
                                                    <p className="text-xs text-gray-500">Item Total</p>
                                                    <p className="text-sm font-bold text-gold-400">{formatINR(calc.total)}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Mini breakdown */}
                                        <div className="flex flex-wrap gap-2 mt-3 text-xs">
                                            <span className="px-2 py-0.5 rounded bg-luxury-card text-gray-400">
                                                Metal: {formatINR(calc.metalValue)}
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-luxury-card text-gray-400">
                                                Making: {formatINR(calc.makingCharges)}
                                            </span>
                                            {calc.wastageCharges > 0 && (
                                                <span className="px-2 py-0.5 rounded bg-luxury-card text-gray-400">
                                                    Wastage: {formatINR(calc.wastageCharges)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right: Calculation Summary */}
                <div className="space-y-4">
                    <div className="glass-card p-5 sticky top-4">
                        <h3 className="text-sm font-semibold text-gold-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Calculator className="w-4 h-4" /> Bill Summary
                        </h3>

                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-400">Metal Value</span>
                                <span className="text-white font-medium">{formatINR(totals.metalValue)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Making Charges</span>
                                <span className="text-white">{formatINR(totals.making)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Wastage Charges</span>
                                <span className="text-white">{formatINR(totals.wastage)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Stone Charges</span>
                                <span className="text-white">{formatINR(totals.stone)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Hallmark Charges</span>
                                <span className="text-white">{formatINR(totals.hallmark)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Other Charges</span>
                                <span className="text-white">{formatINR(totals.other)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Discount</span>
                                <span className="text-red-400">- {formatINR(totals.discount)}</span>
                            </div>

                            <hr className="border-luxury-border" />

                            <div className="flex justify-between">
                                <span className="text-gray-400">Subtotal</span>
                                <span className="text-white font-semibold">{formatINR(totals.subtotal)}</span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-gray-400">GST</span>
                                <div className="flex items-center gap-2">
                                    <input type="number" value={gstPct} onChange={(e) => setGstPct(parseFloat(e.target.value) || 0)} className="w-14 text-center text-sm bg-luxury-black border border-luxury-border rounded-lg py-1 text-white" />
                                    <span className="text-gray-500">%</span>
                                    <span className="text-white ml-2">{formatINR(totals.gstAmount)}</span>
                                </div>
                            </div>

                            <hr className="border-gold-600/30" />

                            <div className="flex justify-between text-lg">
                                <span className="text-white font-bold">Grand Total</span>
                                <span className="text-gold-400 font-bold">{formatINR(totals.grandTotal)}</span>
                            </div>

                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500">Total Weight</span>
                                <span className="text-gray-300">{totals.weight.toFixed(3)} g</span>
                            </div>
                        </div>

                        {/* Payment & Notes */}
                        <div className="mt-4 pt-4 border-t border-luxury-border space-y-3">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Payment Method</label>
                                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="dark-select text-sm py-2">
                                    <option value="cash">Cash</option>
                                    <option value="card">Card</option>
                                    <option value="upi">UPI</option>
                                    <option value="bank_transfer">Bank Transfer</option>
                                    <option value="credit">Credit</option>
                                    <option value="mixed">Mixed</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Amount Paid</label>
                                <input type="number" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} className="dark-input text-sm py-2" placeholder={totals.grandTotal.toFixed(0)} />
                                {amountPaid && totals.grandTotal - parseFloat(amountPaid) > 0 && (
                                    <p className="text-xs text-red-400 mt-1">Balance: {formatINR(totals.grandTotal - parseFloat(amountPaid))}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Notes</label>
                                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="dark-input text-sm py-2 h-16 resize-none" placeholder="Any notes..." />
                            </div>

                            <button onClick={handleSave} disabled={saving} className="gold-btn w-full flex items-center justify-center gap-2">
                                {saving ? <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                                {saving ? 'Saving...' : 'Save & Generate Invoice'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Add Customer Modal */}
            {showCustomerModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="glass-card p-6 w-full max-w-md animate-slide-up">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-white">Add New Customer</h3>
                            <button onClick={() => setShowCustomerModal(false)} className="p-1 hover:bg-red-500/10 rounded-lg text-gray-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="space-y-3">
                            <input type="text" value={newCustomer.full_name} onChange={(e) => setNewCustomer({ ...newCustomer, full_name: e.target.value })} className="dark-input" placeholder="Full Name *" />
                            <input type="text" value={newCustomer.mobile} onChange={(e) => setNewCustomer({ ...newCustomer, mobile: e.target.value })} className="dark-input" placeholder="Mobile Number *" />
                            <input type="text" value={newCustomer.address} onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })} className="dark-input" placeholder="Address" />
                            <input type="email" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} className="dark-input" placeholder="Email" />
                            <button onClick={handleAddCustomer} className="gold-btn w-full">Add Customer</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}