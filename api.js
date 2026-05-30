import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('jewelbill_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('jewelbill_token');
            localStorage.removeItem('jewelbill_user');
            window.location.href = '/login';
        }
        return Promise.reject(err);
    }
);

// Auth
export const login = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// Bills
export const getBills = (params) => api.get('/bills', { params });
export const getBill = (id) => api.get(`/bills/${id}`);
export const getBillByInvoice = (inv) => api.get(`/bills/invoice/${inv}`);
export const getNextInvoice = () => api.get('/bills/next/invoice-number');
export const createBill = (data) => api.post('/bills', data);
export const cancelBill = (id) => api.put(`/bills/${id}/cancel`);
export const getDashboardStats = () => api.get('/bills/stats/dashboard');

// Customers
export const getCustomers = (params) => api.get('/customers', { params });
export const searchCustomers = (q) => api.get('/customers/search', { params: { q } });
export const getCustomer = (id) => api.get(`/customers/${id}`);
export const createCustomer = (data) => api.post('/customers', data);
export const updateCustomer = (id, data) => api.put(`/customers/${id}`, data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// Metal Rates
export const getMetalRates = () => api.get('/metal-rates');
export const setMetalRates = (data) => api.post('/metal-rates', data);
export const getRateHistory = (params) => api.get('/metal-rates/history', { params });

// Reports
export const getDailyReport = (date) => api.get('/reports/daily', { params: { date } });
export const getMonthlyReport = (params) => api.get('/reports/monthly', { params });
export const getGstReport = (params) => api.get('/reports/gst', { params });
export const exportReport = (params) => api.get('/reports/export', { params, responseType: 'blob' });

// Settings
export const getSettings = () => api.get('/settings');
export const updateSettings = (data) => api.put('/settings', data);

// Invoice PDF
export const getInvoicePdfUrl = (id) => `${API_BASE}/invoices/${id}/pdf`;

export default api;