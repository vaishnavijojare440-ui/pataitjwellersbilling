import { useState, useEffect } from 'react';
import { Store, Save, Building2, Phone, Mail, Hash, Receipt, IndianRupee, Image, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getSettings, updateSettings } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        shop_name: '',
        shop_address: '',
        shop_phone: '',
        shop_email: '',
        gst_number: '',
        logo_url: '',
        invoice_prefix: '',
        invoice_start_number: '',
        currency_symbol: '₹',
    });

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const { data } = await getSettings();
            if (data) {
                setForm((prev) => ({
                    ...prev,
                    shop_name: data.shop_name || '',
                    shop_address: data.shop_address || '',
                    shop_phone: data.shop_phone || '',
                    shop_email: data.shop_email || '',
                    gst_number: data.gst_number || '',
                    logo_url: data.logo_url || '',
                    invoice_prefix: data.invoice_prefix || '',
                    invoice_start_number: data.invoice_start_number || '',
                    currency_symbol: data.currency_symbol || '₹',
                }));
            }
        } catch (err) {
            toast.error('Failed to load settings');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isAdmin) {
            toast.error('Only admins can update settings');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                shop_name: form.shop_name || undefined,
                shop_address: form.shop_address || undefined,
                shop_phone: form.shop_phone || undefined,
                shop_email: form.shop_email || undefined,
                gst_number: form.gst_number || undefined,
                logo_url: form.logo_url || undefined,
                invoice_prefix: form.invoice_prefix || undefined,
                invoice_start_number: form.invoice_start_number ? parseInt(form.invoice_start_number) : undefined,
                currency_symbol: form.currency_symbol || undefined,
            };
            await updateSettings(payload);
            toast.success('Settings saved successfully');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <Loader2 className="w-10 h-10 text-gold-500 animate-spin mx-auto mb-3" />
                    <p className="text-gray-400">Loading settings...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-gold-gradient/10 flex items-center justify-center">
                        <Store className="w-5 h-5 text-gold-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white font-display">Shop Settings</h1>
                        <p className="text-sm text-gray-400">Manage your jewellery shop details and invoice preferences</p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Shop Information */}
                <div className="glass-card p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <Building2 className="w-5 h-5 text-gold-400" />
                        <h2 className="text-lg font-semibold text-white">Shop Information</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Shop Name *</label>
                            <input
                                type="text"
                                name="shop_name"
                                value={form.shop_name}
                                onChange={handleChange}
                                placeholder="Enter your shop name"
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Address</label>
                            <textarea
                                name="shop_address"
                                value={form.shop_address}
                                onChange={handleChange}
                                placeholder="Shop address..."
                                rows={2}
                                className="dark-input resize-none"
                                disabled={!isAdmin}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                <Phone className="w-3.5 h-3.5 inline mr-1" />
                                Phone
                            </label>
                            <input
                                type="text"
                                name="shop_phone"
                                value={form.shop_phone}
                                onChange={handleChange}
                                placeholder="+91 XXXXX XXXXX"
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                <Mail className="w-3.5 h-3.5 inline mr-1" />
                                Email
                            </label>
                            <input
                                type="email"
                                name="shop_email"
                                value={form.shop_email}
                                onChange={handleChange}
                                placeholder="shop@example.com"
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                <Hash className="w-3.5 h-3.5 inline mr-1" />
                                GST Number
                            </label>
                            <input
                                type="text"
                                name="gst_number"
                                value={form.gst_number}
                                onChange={handleChange}
                                placeholder="22AAAAA0000A1Z5"
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                <IndianRupee className="w-3.5 h-3.5 inline mr-1" />
                                Currency Symbol
                            </label>
                            <input
                                type="text"
                                name="currency_symbol"
                                value={form.currency_symbol}
                                onChange={handleChange}
                                placeholder="₹"
                                maxLength={3}
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                <Image className="w-3.5 h-3.5 inline mr-1" />
                                Logo URL
                            </label>
                            <input
                                type="url"
                                name="logo_url"
                                value={form.logo_url}
                                onChange={handleChange}
                                placeholder="https://example.com/logo.png"
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                        </div>
                    </div>
                </div>

                {/* Invoice Settings */}
                <div className="glass-card p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <Receipt className="w-5 h-5 text-gold-400" />
                        <h2 className="text-lg font-semibold text-white">Invoice Settings</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Invoice Prefix</label>
                            <input
                                type="text"
                                name="invoice_prefix"
                                value={form.invoice_prefix}
                                onChange={handleChange}
                                placeholder="INV"
                                maxLength={10}
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                            <p className="text-xs text-gray-500 mt-1">e.g., "INV" generates INV-20260530-0001</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Starting Invoice Number</label>
                            <input
                                type="number"
                                name="invoice_start_number"
                                value={form.invoice_start_number}
                                onChange={handleChange}
                                placeholder="1"
                                min={1}
                                className="dark-input"
                                disabled={!isAdmin}
                            />
                            <p className="text-xs text-gray-500 mt-1">Next invoice will start from this number</p>
                        </div>
                    </div>
                </div>

                {/* Preview */}
                <div className="glass-card p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Receipt className="w-5 h-5 text-gold-400" />
                        <h2 className="text-lg font-semibold text-white">Invoice Preview</h2>
                    </div>
                    <div className="bg-luxury-black/50 rounded-xl p-5 border border-luxury-border">
                        <div className="text-center space-y-1">
                            <p className="text-lg font-bold text-gold-400 font-display">{form.shop_name || 'Your Shop Name'}</p>
                            <p className="text-xs text-gray-400">{form.shop_address || 'Shop Address'}</p>
                            <p className="text-xs text-gray-400">
                                {form.shop_phone && `${form.shop_phone}`}
                                {form.shop_phone && form.shop_email && ' | '}
                                {form.shop_email && `${form.shop_email}`}
                            </p>
                            <p className="text-xs text-gold-500 font-medium mt-1">GST: {form.gst_number || 'Not configured'}</p>
                        </div>
                        <div className="mt-4 pt-4 border-t border-luxury-border text-center">
                            <p className="text-sm text-gray-400">TAX INVOICE</p>
                            <p className="text-lg font-mono font-bold text-white mt-1">
                                {form.invoice_prefix || 'INV'}-{new Date().toISOString().slice(0, 10).replace(/-/g, '')}-{String(form.invoice_start_number || 1).padStart(4, '0')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                {isAdmin && (
                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={saving}
                            className="gold-btn text-base py-3 px-8 flex items-center gap-2"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    Save Settings
                                </>
                            )}
                        </button>
                    </div>
                )}

                {!isAdmin && (
                    <div className="glass-card p-4 text-center">
                        <p className="text-amber-400 text-sm">
                            Settings are read-only for employee accounts. Contact your admin to make changes.
                        </p>
                    </div>
                )}
            </form>
        </div>
    );
}