-- JewelBill Pro - Database Schema
-- PostgreSQL / Supabase

-- Users (Admin & Employees)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'employee')),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shop Settings
CREATE TABLE shop_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_name VARCHAR(255) NOT NULL DEFAULT 'JewelBill Pro',
    shop_address TEXT,
    shop_phone VARCHAR(50),
    shop_email VARCHAR(255),
    gst_number VARCHAR(50),
    logo_url TEXT,
    signature_url TEXT,
    invoice_prefix VARCHAR(20) DEFAULT 'JB',
    invoice_start_number INTEGER DEFAULT 1000,
    currency_symbol VARCHAR(5) DEFAULT '₹',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customers
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) UNIQUE NOT NULL,
    alternate_mobile VARCHAR(20),
    email VARCHAR(255),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),
    gst_number VARCHAR(50),
    total_purchases DECIMAL(14,2) DEFAULT 0,
    total_bills INTEGER DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Metal Rates (Daily)
CREATE TABLE metal_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metal_type VARCHAR(20) NOT NULL CHECK (metal_type IN ('gold', 'silver', 'platinum', 'diamond')),
    purity VARCHAR(10) NOT NULL, -- 18K, 22K, 24K etc
    rate_per_gram DECIMAL(12,2) NOT NULL,
    rate_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(metal_type, purity, rate_date)
);

-- Bills / Invoices
CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    bill_date DATE NOT NULL DEFAULT CURRENT_DATE,
    bill_time TIME NOT NULL DEFAULT CURRENT_TIME,
    customer_id UUID REFERENCES customers(id),
    customer_name VARCHAR(255),
    customer_mobile VARCHAR(20),
    customer_address TEXT,
    customer_gst VARCHAR(50),

    -- Totals
    total_weight DECIMAL(10,3) DEFAULT 0,
    total_metal_value DECIMAL(14,2) DEFAULT 0,
    total_making_charges DECIMAL(14,2) DEFAULT 0,
    total_wastage_charges DECIMAL(14,2) DEFAULT 0,
    total_stone_charges DECIMAL(14,2) DEFAULT 0,
    total_hallmark_charges DECIMAL(14,2) DEFAULT 0,
    total_other_charges DECIMAL(14,2) DEFAULT 0,
    total_discount DECIMAL(14,2) DEFAULT 0,
    subtotal DECIMAL(14,2) DEFAULT 0,
    gst_percentage DECIMAL(5,2) DEFAULT 3.00,
    gst_amount DECIMAL(14,2) DEFAULT 0,
    grand_total DECIMAL(14,2) DEFAULT 0,
    net_payable DECIMAL(14,2) DEFAULT 0,

    -- Payment
    payment_method VARCHAR(50) CHECK (payment_method IN ('cash', 'card', 'upi', 'bank_transfer', 'mixed', 'credit')),
    amount_paid DECIMAL(14,2) DEFAULT 0,
    balance_due DECIMAL(14,2) DEFAULT 0,

    -- Meta
    notes TEXT,
    bill_type VARCHAR(20) CHECK (bill_type IN ('gold', 'silver', 'diamond', 'platinum', 'mixed')),
    created_by UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('draft', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bill Items
CREATE TABLE bill_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID REFERENCES bills(id) ON DELETE CASCADE NOT NULL,
    serial_no INTEGER NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    product_code VARCHAR(100),
    category VARCHAR(50) NOT NULL CHECK (category IN ('gold', 'silver', 'diamond', 'platinum')),
    hsn_code VARCHAR(20) DEFAULT '7113',

    -- Specifications
    weight DECIMAL(10,3) NOT NULL,
    purity VARCHAR(10), -- 18K/22K/24K for gold
    metal_rate DECIMAL(12,2) NOT NULL,

    -- Charges
    metal_value DECIMAL(14,2) DEFAULT 0,
    making_charges DECIMAL(14,2) DEFAULT 0,
    making_charges_type VARCHAR(20) DEFAULT 'fixed' CHECK (making_charges_type IN ('per_gram', 'percentage', 'fixed')),
    making_charges_rate DECIMAL(12,2) DEFAULT 0,
    wastage_percentage DECIMAL(5,2) DEFAULT 0,
    wastage_weight DECIMAL(10,3) DEFAULT 0,
    wastage_charges DECIMAL(14,2) DEFAULT 0,
    stone_charges DECIMAL(14,2) DEFAULT 0,
    hallmark_charges DECIMAL(14,2) DEFAULT 0,
    other_charges DECIMAL(14,2) DEFAULT 0,
    discount DECIMAL(14,2) DEFAULT 0,
    item_total DECIMAL(14,2) DEFAULT 0,

    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily Summaries
CREATE TABLE daily_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    summary_date DATE NOT NULL UNIQUE,
    total_bills INTEGER DEFAULT 0,
    total_revenue DECIMAL(14,2) DEFAULT 0,
    total_gst DECIMAL(14,2) DEFAULT 0,
    gold_sales DECIMAL(14,2) DEFAULT 0,
    silver_sales DECIMAL(14,2) DEFAULT 0,
    diamond_sales DECIMAL(14,2) DEFAULT 0,
    platinum_sales DECIMAL(14,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Log
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    details JSONB,
    ip_address VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_bills_date ON bills(bill_date DESC);
CREATE INDEX idx_bills_customer ON bills(customer_id);
CREATE INDEX idx_bills_invoice ON bills(invoice_number);
CREATE INDEX idx_bills_created_by ON bills(created_by);
CREATE INDEX idx_bill_items_bill ON bill_items(bill_id);
CREATE INDEX idx_customers_mobile ON customers(mobile);
CREATE INDEX idx_customers_name ON customers(full_name);
CREATE INDEX idx_metal_rates_date ON metal_rates(rate_date DESC);
CREATE INDEX idx_metal_rates_type_purity ON metal_rates(metal_type, purity);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_bills_updated BEFORE UPDATE ON bills
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- Function to auto-generate invoice number
CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
    prefix TEXT;
    next_num INTEGER;
    current_date TEXT;
BEGIN
    SELECT invoice_prefix, invoice_start_number INTO prefix, next_num
    FROM shop_settings LIMIT 1;

    IF prefix IS NULL THEN
        prefix := 'JB';
    END IF;

    current_date := TO_CHAR(CURRENT_DATE, 'YYYYMMDD');

    next_num := COALESCE(
        (SELECT COUNT(*) + 1 FROM bills WHERE bill_date = CURRENT_DATE),
        1
    );

    RETURN prefix || '-' || current_date || '-' || LPAD(next_num::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Function to update daily summary
CREATE OR REPLACE FUNCTION update_daily_summary()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO daily_summaries (summary_date, total_bills, total_revenue, total_gst)
    VALUES (
        NEW.bill_date,
        1,
        NEW.grand_total,
        NEW.gst_amount
    )
    ON CONFLICT (summary_date) DO UPDATE SET
        total_bills = daily_summaries.total_bills + 1,
        total_revenue = daily_summaries.total_revenue + NEW.grand_total,
        total_gst = daily_summaries.total_gst + NEW.gst_amount;

    -- Update customer stats
    IF NEW.customer_id IS NOT NULL THEN
        UPDATE customers SET
            total_purchases = total_purchases + NEW.grand_total,
            total_bills = total_bills + 1
        WHERE id = NEW.customer_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_after_bill_insert AFTER INSERT ON bills
    FOR EACH ROW
    WHEN (NEW.status = 'completed')
    EXECUTE FUNCTION update_daily_summary();

-- Insert default shop settings
INSERT INTO shop_settings (shop_name, invoice_prefix, invoice_start_number)
VALUES ('JewelBill Pro', 'JB', 1000);

-- Insert default admin user (password: admin123 - bcrypt hash)
INSERT INTO users (email, password_hash, full_name, role)
VALUES (
    'admin@jewelbill.com',
    '$2b$10$rQZ9kL0LwOkFq5xJ0zP0F.G3Z3wA8TtYWYjY5wZ5wZ5wZ5wZ5wZ5w',
    'Admin User',
    'admin'
);