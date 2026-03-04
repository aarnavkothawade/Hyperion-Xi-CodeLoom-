/* =============================================
   OptiAssist AI — Data Layer (Per-User localStorage)
============================================= */

let _currentUserId = null;

/** Set the current authenticated user ID */
export function setCurrentUser(userId) {
    _currentUserId = userId;
}

/** Get the current authenticated user ID */
export function getCurrentUserId() {
    return _currentUserId;
}

/** Build the per-user storage key */
function getStorageKey() {
    if (!_currentUserId) return 'optiassist_data_guest';
    return `optiassist_data_${_currentUserId}`;
}

/** Default app data structure — starts EMPTY for new users */
function getDefaultData() {
    return {
        onboardingComplete: false,
        businessType: '',
        trackingMethod: '',
        deliversLocally: false,
        products: [],
        customers: [],
        sales: [],
        bills: [],
        settings: {
            theme: 'light',
            businessName: 'My Business'
        }
    };
}

/** Load data from localStorage for the current user */
export function loadData() {
    try {
        const raw = localStorage.getItem(getStorageKey());
        if (raw) return JSON.parse(raw);
    } catch (e) {
        console.warn('Failed to load data:', e);
    }
    return getDefaultData();
}

/** Save data to localStorage for the current user */
export function saveData(data) {
    try {
        localStorage.setItem(getStorageKey(), JSON.stringify(data));
    } catch (e) {
        console.warn('Failed to save data:', e);
    }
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

/** Add a bill */
export function addBill(data, bill) {
    if (!data.bills) data.bills = [];
    data.bills.push(bill);
    saveData(data);
    return data;
}

/** Get bills for a specific date */
export function getBillsForDate(data, dateStr) {
    if (!data.bills) return [];
    return data.bills.filter(b => b.date === dateStr);
}
