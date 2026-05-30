import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Billing from './pages/Billing';
import Bills from './pages/Bills';
import InvoiceView from './pages/InvoiceView';
import Customers from './pages/Customers';
import CustomerView from './pages/CustomerView';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function PrivateRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-luxury-black">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-gold-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gold-400 font-medium">Loading JewelBill Pro...</p>
                </div>
            </div>
        );
    }
    return user ? children : <Navigate to="/login" />;
}

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
                <Route index element={<Dashboard />} />
                <Route path="billing" element={<Billing />} />
                <Route path="bills" element={<Bills />} />
                <Route path="invoice/:id" element={<InvoiceView />} />
                <Route path="customers" element={<Customers />} />
                <Route path="customer/:id" element={<CustomerView />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
}