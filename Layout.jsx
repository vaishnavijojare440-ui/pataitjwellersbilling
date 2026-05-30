import { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, Receipt, FileText, Users, BarChart3,
    Settings, LogOut, Menu, X, Gem, Moon, Sun, PlusCircle, Sparkles,
} from 'lucide-react';

const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/billing', icon: PlusCircle, label: 'New Bill', highlight: true },
    { to: '/bills', icon: Receipt, label: 'Bills' },
    { to: '/customers', icon: Users, label: 'Customers' },
    { to: '/reports', icon: BarChart3, label: 'Reports' },
    { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [dark, setDark] = useState(true);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="flex h-screen overflow-hidden bg-luxury-black">
            {/* Mobile overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-72 bg-luxury-dark border-r border-luxury-border
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col
      `}>
                {/* Logo */}
                <div className="p-6 border-b border-luxury-border">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gold-gradient flex items-center justify-center shadow-gold">
                            <Gem className="w-5 h-5 text-black" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-white tracking-tight font-display">JewelBill</h1>
                            <p className="text-xs text-gold-400 font-medium">PRO</p>
                        </div>
                    </div>
                </div>

                {/* Nav links */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/'}
                            onClick={() => setSidebarOpen(false)}
                            className={({ isActive }) =>
                                `nav-link ${isActive ? 'active' : ''} ${item.highlight && !location.pathname.startsWith(item.to) ? 'border border-gold-600/30 bg-gold-600/5' : ''}`
                            }
                        >
                            <item.icon className={`w-5 h-5 ${item.highlight ? 'text-gold-400' : ''}`} />
                            <span>{item.label}</span>
                            {item.highlight && <Sparkles className="w-4 h-4 text-gold-400 ml-auto" />}
                        </NavLink>
                    ))}
                </nav>

                {/* Bottom */}
                <div className="p-4 border-t border-luxury-border space-y-2">
                    <button
                        onClick={() => setDark(!dark)}
                        className="nav-link w-full justify-between"
                    >
                        <span className="flex items-center gap-3">
                            {dark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                            {dark ? 'Dark Mode' : 'Light Mode'}
                        </span>
                        <div className={`w-9 h-5 rounded-full transition-colors ${dark ? 'bg-gold-600' : 'bg-gray-600'} relative`}>
                            <div className={`absolute w-4 h-4 rounded-full bg-white top-0.5 transition-transform ${dark ? 'translate-x-4' : 'translate-x-0.5'}`} />
                        </div>
                    </button>

                    <div className="flex items-center gap-3 p-3 rounded-xl bg-luxury-card/50">
                        <div className="w-8 h-8 rounded-full bg-gold-gradient flex items-center justify-center text-xs font-bold text-black">
                            {user?.full_name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">{user?.full_name}</p>
                            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
                        </div>
                        <button onClick={handleLogout} className="p-1.5 hover:bg-red-500/10 rounded-lg text-gray-400 hover:text-red-400 transition-colors">
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <main className="flex-1 flex flex-col overflow-hidden">
                {/* Top bar */}
                <header className="h-16 border-b border-luxury-border flex items-center justify-between px-4 lg:px-6 bg-luxury-dark/80 backdrop-blur-xl">
                    <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 hover:bg-gold-600/10 rounded-lg text-gray-400">
                        <Menu className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-4 ml-auto">
                        <button
                            onClick={() => navigate('/billing')}
                            className="gold-btn text-sm py-2 px-4 flex items-center gap-2"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span className="hidden sm:inline">New Bill</span>
                        </button>
                    </div>
                </header>

                {/* Page content */}
                <div className="flex-1 overflow-y-auto p-4 lg:p-6 bg-luxury-black">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}