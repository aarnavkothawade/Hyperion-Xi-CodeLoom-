/* =============================================
   OptiAssist AI — Data Layer (localStorage)
============================================= */

const STORAGE_KEY = 'optiassist_data';

// Sample data generators based on business type
const SAMPLE_DATA = {
    grocery: {
        products: [
            { id: 'p1', name: 'Basmati Rice (5kg)', category: 'Grains', stock: 45, cost: 320, selling: 420, image: '' },
            { id: 'p2', name: 'Toor Dal (1kg)', category: 'Pulses', stock: 30, cost: 120, selling: 160, image: '' },
            { id: 'p3', name: 'Sunflower Oil (1L)', category: 'Oils', stock: 8, cost: 140, selling: 185, image: '' },
            { id: 'p4', name: 'Wheat Flour (10kg)', category: 'Grains', stock: 20, cost: 280, selling: 360, image: '' },
            { id: 'p5', name: 'Sugar (5kg)', category: 'Essentials', stock: 3, cost: 190, selling: 240, image: '' },
            { id: 'p6', name: 'Tea Powder (250g)', category: 'Beverages', stock: 50, cost: 80, selling: 120, image: '' },
            { id: 'p7', name: 'Milk Packet (500ml)', category: 'Dairy', stock: 25, cost: 25, selling: 30, image: '' },
            { id: 'p8', name: 'Biscuits Pack', category: 'Snacks', stock: 60, cost: 15, selling: 20, image: '' },
        ],
        customers: [
            { id: 'c1', name: 'Ramesh Kumar', phone: '9876543210', lastPurchase: '2026-03-02', frequency: 12, totalSpent: 15400, tag: 'frequent' },
            { id: 'c2', name: 'Priya Sharma', phone: '9876543211', lastPurchase: '2026-02-28', frequency: 8, totalSpent: 9200, tag: 'frequent' },
            { id: 'c3', name: 'Amit Patel', phone: '9876543212', lastPurchase: '2026-01-15', frequency: 2, totalSpent: 3100, tag: 'inactive' },
            { id: 'c4', name: 'Sunita Devi', phone: '9876543213', lastPurchase: '2026-03-01', frequency: 15, totalSpent: 22000, tag: 'bulk' },
            { id: 'c5', name: 'Venkatesh R.', phone: '9876543214', lastPurchase: '2026-02-20', frequency: 5, totalSpent: 6800, tag: 'frequent' },
        ]
    },
    clothing: {
        products: [
            { id: 'p1', name: 'Cotton T-Shirt (M)', category: 'Tops', stock: 25, cost: 180, selling: 349, image: '' },
            { id: 'p2', name: 'Denim Jeans (32)', category: 'Bottoms', stock: 15, cost: 450, selling: 899, image: '' },
            { id: 'p3', name: 'Silk Saree', category: 'Ethnic', stock: 5, cost: 1200, selling: 2499, image: '' },
            { id: 'p4', name: 'Kids Frock (6-8yr)', category: 'Kids', stock: 20, cost: 200, selling: 450, image: '' },
            { id: 'p5', name: 'Men\'s Formal Shirt', category: 'Tops', stock: 3, cost: 350, selling: 699, image: '' },
            { id: 'p6', name: 'Kurti (L)', category: 'Ethnic', stock: 30, cost: 250, selling: 549, image: '' },
        ],
        customers: [
            { id: 'c1', name: 'Meena R.', phone: '9876543210', lastPurchase: '2026-03-01', frequency: 6, totalSpent: 12400, tag: 'frequent' },
            { id: 'c2', name: 'Arjun Reddy', phone: '9876543211', lastPurchase: '2026-02-25', frequency: 3, totalSpent: 5600, tag: 'frequent' },
            { id: 'c3', name: 'Fatima Begum', phone: '9876543212', lastPurchase: '2026-01-10', frequency: 1, totalSpent: 2499, tag: 'inactive' },
            { id: 'c4', name: 'Deepak Stores', phone: '9876543213', lastPurchase: '2026-02-28', frequency: 10, totalSpent: 35000, tag: 'bulk' },
        ]
    },
    general: {
        products: [
            { id: 'p1', name: 'Product A', category: 'Category 1', stock: 50, cost: 100, selling: 150, image: '' },
            { id: 'p2', name: 'Product B', category: 'Category 1', stock: 30, cost: 200, selling: 300, image: '' },
            { id: 'p3', name: 'Product C', category: 'Category 2', stock: 5, cost: 80, selling: 130, image: '' },
            { id: 'p4', name: 'Product D', category: 'Category 2', stock: 15, cost: 150, selling: 250, image: '' },
            { id: 'p5', name: 'Product E', category: 'Category 3', stock: 2, cost: 500, selling: 750, image: '' },
        ],
        customers: [
            { id: 'c1', name: 'Customer 1', phone: '9876543210', lastPurchase: '2026-03-02', frequency: 8, totalSpent: 10000, tag: 'frequent' },
            { id: 'c2', name: 'Customer 2', phone: '9876543211', lastPurchase: '2026-01-20', frequency: 2, totalSpent: 3000, tag: 'inactive' },
            { id: 'c3', name: 'Customer 3', phone: '9876543212', lastPurchase: '2026-02-28', frequency: 12, totalSpent: 18000, tag: 'bulk' },
        ]
    }
};

// Generate sample sales data (last 60 days)
function generateSalesHistory(products) {
    const sales = [];
    const now = new Date();

    for (let i = 59; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        // 1-4 random sales per day
        const numSales = Math.floor(Math.random() * 4) + 1;
        for (let j = 0; j < numSales; j++) {
            const product = products[Math.floor(Math.random() * products.length)];
            const qty = Math.floor(Math.random() * 5) + 1;
            sales.push({
                id: `s_${dateStr}_${j}`,
                productId: product.id,
                productName: product.name,
                category: product.category,
                quantity: qty,
                costPrice: product.cost,
                sellingPrice: product.selling,
                revenue: qty * product.selling,
                profit: qty * (product.selling - product.cost),
                date: dateStr
            });
        }
    }
    return sales;
}

/** Default app data structure */
function getDefaultData() {
    return {
        onboardingComplete: false,
        businessType: '',
        trackingMethod: '',
        deliversLocally: false,
        products: [],
        customers: [],
        sales: [],
        settings: {
            theme: 'light',
            businessName: 'My Business'
        }
    };
}

/** Load data from localStorage */
export function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) {
        console.warn('Failed to load data:', e);
    }
    return getDefaultData();
}

/** Save data to localStorage */
export function saveData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.warn('Failed to save data:', e);
    }
}

/** Seed sample data based on business type */
export function seedSampleData(data, businessType) {
    const type = businessType.toLowerCase().includes('grocer') || businessType.toLowerCase().includes('food') || businessType.toLowerCase().includes('kirana')
        ? 'grocery'
        : businessType.toLowerCase().includes('cloth') || businessType.toLowerCase().includes('fashion') || businessType.toLowerCase().includes('garment')
            ? 'clothing'
            : 'general';

    const sample = SAMPLE_DATA[type];
    data.products = sample.products;
    data.customers = sample.customers;
    data.sales = generateSalesHistory(sample.products);
    return data;
}

/** Get sales for a specific date */
export function getSalesForDate(data, dateStr) {
    return data.sales.filter(s => s.date === dateStr);
}

/** Get sales for a date range */
export function getSalesInRange(data, startDate, endDate) {
    return data.sales.filter(s => s.date >= startDate && s.date <= endDate);
}

/** Get today's date string */
export function getToday() {
    return new Date().toISOString().split('T')[0];
}

/** Get yesterday's date string */
export function getYesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
}

/** Get date N days ago */
export function getDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().split('T')[0];
}

/** Add a product */
export function addProduct(data, product) {
    data.products.push(product);
    saveData(data);
    return data;
}

/** Update a product */
export function updateProduct(data, id, updates) {
    const idx = data.products.findIndex(p => p.id === id);
    if (idx !== -1) {
        data.products[idx] = { ...data.products[idx], ...updates };
        saveData(data);
    }
    return data;
}

/** Delete a product */
export function deleteProduct(data, id) {
    data.products = data.products.filter(p => p.id !== id);
    saveData(data);
    return data;
}

/** Add a customer */
export function addCustomer(data, customer) {
    data.customers.push(customer);
    saveData(data);
    return data;
}

/** Update a customer */
export function updateCustomer(data, id, updates) {
    const idx = data.customers.findIndex(c => c.id === id);
    if (idx !== -1) {
        data.customers[idx] = { ...data.customers[idx], ...updates };
        saveData(data);
    }
    return data;
}

/** Record a sale */
export function recordSale(data, sale) {
    data.sales.push(sale);
    // Update stock
    const product = data.products.find(p => p.id === sale.productId);
    if (product) {
        product.stock = Math.max(0, product.stock - sale.quantity);
    }
    saveData(data);
    return data;
}

/** Get low stock products (< 5 units) */
export function getLowStockProducts(data) {
    return data.products.filter(p => p.stock <= 5);
}

/** Get inactive customers (no purchase in 30+ days) */
export function getInactiveCustomers(data) {
    const thirtyDaysAgo = getDaysAgo(30);
    return data.customers.filter(c => c.lastPurchase < thirtyDaysAgo);
}
