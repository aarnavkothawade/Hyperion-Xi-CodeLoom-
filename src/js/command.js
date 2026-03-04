/* =============================================
   OptiAssist AI — AI Command Center
============================================= */

import { $, $$, showToast, generateId, formatCurrency } from './utils.js';
import { loadData, saveData, recordSale, addProduct, addCustomer, updateCustomer } from './data.js';

const PLACEHOLDERS = [
    'Sold 5 boxes...',
    'add Grains - Rice 5kg - 200 - 280',
    'add customer Rahul - 9876543210',
    'bill Rahul - Rice 5kg, Dal 1kg - 500',
    'Draft a WhatsApp promo...',
    'Show today\'s profit...',
    'Check low stock items...',
    'Who are my top customers?'
];

let placeholderIndex = 0;
let placeholderInterval;

export function initCommand(refreshDashboard) {
    const input = $('#command-input');
    if (!input) return;

    // Cycling placeholders
    startPlaceholderCycle(input);

    // Send button
    $('#command-send').addEventListener('click', () => processCommand(input, refreshDashboard));

    // Enter key
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') processCommand(input, refreshDashboard);
    });

    // Voice input
    const voiceBtn = $('#command-voice');
    if (voiceBtn) {
        voiceBtn.addEventListener('click', () => startVoiceInput(input, voiceBtn));
    }

    // Quick action chips — regular ones execute, template ones pre-fill
    $$('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            if (chip.dataset.template) {
                // Template chip — pre-fill the input and let user edit
                input.value = chip.dataset.template;
                input.focus();
                input.select();
                clearInterval(placeholderInterval);
                // Show a hint
                const responseEl = $('#command-response');
                if (responseEl) {
                    responseEl.textContent = '✏️ Edit the template above with your own values, then press Enter to submit.';
                    responseEl.classList.add('show');
                }
            } else {
                // Regular chip — execute immediately
                input.value = chip.dataset.command || chip.textContent;
                processCommand(input, refreshDashboard);
            }
        });
    });

    // Focus handling
    input.addEventListener('focus', () => {
        clearInterval(placeholderInterval);
        input.placeholder = 'Type a command...';
    });

    input.addEventListener('blur', () => {
        if (!input.value) startPlaceholderCycle(input);
    });
}

function startPlaceholderCycle(input) {
    clearInterval(placeholderInterval);
    input.placeholder = PLACEHOLDERS[placeholderIndex];
    placeholderInterval = setInterval(() => {
        placeholderIndex = (placeholderIndex + 1) % PLACEHOLDERS.length;
        input.placeholder = PLACEHOLDERS[placeholderIndex];
    }, 3000);
}

/**
 * Parse the "add" product command.
 * Supports:
 *   4-part: "add Category - Product Name - Cost Price - Selling Price"
 *   3-part: "add Category - Product Name - Cost" (selling auto-calculated)
 *   2-part: "add Product Name - Cost" (category = Uncategorized)
 */
function parseAddProduct(text) {
    // Strip "add", "product", "item", "a", "new" keywords from the start
    let cleaned = text.replace(/^add\s+(?:a\s+)?(?:new\s+)?(?:product|item)?\s*/i, '').trim();

    // Split by " - " (dash with spaces) or just "-"
    const parts = cleaned.split(/\s*-\s*/);

    if (parts.length >= 4) {
        // Format: Category - Name - Cost - Selling
        const category = parts[0].trim();
        const name = parts[1].trim();
        const costStr = parts[2].trim().replace(/[₹,rs\.inr\s]/gi, '');
        const sellingStr = parts[3].trim().replace(/[₹,rs\.inr\s]/gi, '');
        const cost = parseInt(costStr) || 100;
        const selling = parseInt(sellingStr) || Math.round(cost * 1.4);

        if (category && name) {
            return {
                category: category.charAt(0).toUpperCase() + category.slice(1),
                name: name.charAt(0).toUpperCase() + name.slice(1),
                cost: cost,
                selling: selling
            };
        }
    } else if (parts.length === 3) {
        // Format: Category - Name - Cost (selling auto-calculated)
        const category = parts[0].trim();
        const name = parts[1].trim();
        const costStr = parts[2].trim().replace(/[₹,rs\.inr\s]/gi, '');
        const cost = parseInt(costStr) || 100;

        if (category && name) {
            return {
                category: category.charAt(0).toUpperCase() + category.slice(1),
                name: name.charAt(0).toUpperCase() + name.slice(1),
                cost: cost,
                selling: Math.round(cost * 1.4)
            };
        }
    } else if (parts.length === 2) {
        // Format: Name - Cost (category defaults to Uncategorized)
        const name = parts[0].trim();
        const costStr = parts[1].trim().replace(/[₹,rs\.inr\s]/gi, '');
        const cost = parseInt(costStr);

        if (name && cost) {
            return {
                category: 'Uncategorized',
                name: name.charAt(0).toUpperCase() + name.slice(1),
                cost: cost,
                selling: Math.round(cost * 1.4)
            };
        }
    }

    return null;
}

/**
 * Parse add customer command.
 * Format: "add customer Name - Phone"
 */
function parseAddCustomer(text) {
    let cleaned = text.replace(/^add\s+(?:a\s+)?(?:new\s+)?customer\s*/i, '').trim();
    const parts = cleaned.split(/\s*-\s*/);

    if (parts.length >= 2) {
        const name = parts[0].trim();
        const phone = parts[1].trim().replace(/[^0-9+]/g, '');
        if (name) {
            return { name, phone };
        }
    } else if (parts.length === 1 && parts[0].trim()) {
        return { name: parts[0].trim(), phone: '' };
    }

    return null;
}

/**
 * Parse bill command.
 * Format: "bill CustomerName - Product1, Product2 - TotalPayment"
 */
function parseBillCommand(text) {
    let cleaned = text.replace(/^(?:add\s+)?(?:a\s+)?(?:new\s+)?bill\s*/i, '').trim();
    const parts = cleaned.split(/\s*-\s*/);

    if (parts.length >= 3) {
        const customerName = parts[0].trim();
        const productNames = parts[1].split(',').map(p => p.trim()).filter(p => p);
        const paymentStr = parts[2].trim().replace(/[₹,rs\.inr\s]/gi, '');
        const payment = parseInt(paymentStr) || 0;

        if (customerName && productNames.length > 0) {
            return { customerName, productNames, payment };
        }
    }

    return null;
}

function processCommand(input, refreshDashboard) {
    const rawText = input.value.trim();
    if (!rawText) return;
    const text = rawText.toLowerCase();

    const responseEl = $('#command-response');
    let response = '';
    const data = loadData();

    // ---- SOLD command ----
    if (text.match(/sold?\s+(\d+)/i)) {
        const match = text.match(/sold?\s+(\d+)\s*(.*)/i);
        const qty = parseInt(match[1]);
        const itemHint = match[2]?.trim() || '';

        if (data.products.length === 0) {
            response = '📦 No products in your inventory yet. Add products first in the Inventory tab, then record sales here.';
        } else {
            const product = data.products.find(p =>
                p.name.toLowerCase().includes(itemHint) ||
                p.category.toLowerCase().includes(itemHint)
            ) || data.products[0];

            if (product) {
                const sale = {
                    id: generateId(),
                    productId: product.id,
                    productName: product.name,
                    category: product.category,
                    quantity: qty,
                    costPrice: product.cost,
                    sellingPrice: product.selling,
                    revenue: qty * product.selling,
                    profit: qty * (product.selling - product.cost),
                    date: new Date().toISOString().split('T')[0]
                };
                recordSale(data, sale);
                response = `✅ Recorded: Sold ${qty}x ${product.name} for ${formatCurrency(sale.revenue)}. Profit: ${formatCurrency(sale.profit)}`;
            }
        }

        // ---- PROFIT command ----
    } else if (text.includes('profit') || text.includes('earnings')) {
        const today = new Date().toISOString().split('T')[0];
        const todaySales = data.sales.filter(s => s.date === today);
        const totalProfit = todaySales.reduce((sum, s) => sum + s.profit, 0);
        const totalRevenue = todaySales.reduce((sum, s) => sum + s.revenue, 0);
        response = `📊 Today's Numbers:\n• Revenue: ${formatCurrency(totalRevenue)}\n• Profit: ${formatCurrency(totalProfit)}\n• Orders: ${todaySales.length}`;

        // ---- LOW STOCK command ----
    } else if (text.includes('low stock') || text.includes('stock alert')) {
        const lowStock = data.products.filter(p => p.stock <= 5);
        if (lowStock.length > 0) {
            response = `⚠️ Low Stock Alert (${lowStock.length} items):\n${lowStock.map(p => `• ${p.name}: ${p.stock} left`).join('\n')}`;
        } else if (data.products.length === 0) {
            response = '📦 No products in your inventory yet. Add products in the Inventory tab.';
        } else {
            response = '✅ All products are well-stocked!';
        }

        // ---- ADD CUSTOMER command ----
    } else if (text.includes('add') && text.includes('customer')) {
        const parsed = parseAddCustomer(rawText);
        if (parsed) {
            const newCustomer = {
                id: generateId(),
                name: parsed.name,
                phone: parsed.phone,
                lastPurchase: new Date().toISOString().split('T')[0],
                frequency: 0,
                totalSpent: 0,
                tag: 'frequent'
            };
            addCustomer(data, newCustomer);
            response = `✅ Customer added: "${newCustomer.name}"\n• Phone: ${newCustomer.phone || 'Not provided'}\n\nView and edit in the Customers tab.`;
        } else {
            response = '🤖 To add a customer, use this format:\n\n📝 Customer Name - Phone Number\n\nExamples:\n• "add customer Rahul - 9876543210"\n• "add customer Priya Sharma - 8765432109"';
        }

        // ---- ADD BILL command ----
    } else if (text.includes('bill') && (text.includes('-') || text.includes('add'))) {
        const parsed = parseBillCommand(rawText);
        if (parsed) {
            // Find customer
            let customer = data.customers.find(c =>
                c.name.toLowerCase().includes(parsed.customerName.toLowerCase())
            );

            // Find products
            const billItems = [];
            let total = 0;
            const notFound = [];
            for (const pName of parsed.productNames) {
                const product = data.products.find(p =>
                    p.name.toLowerCase().includes(pName.toLowerCase())
                );
                if (product) {
                    billItems.push({
                        productId: product.id,
                        productName: product.name,
                        quantity: 1,
                        price: product.selling,
                        subtotal: product.selling
                    });
                    total += product.selling;
                    // Deduct stock
                    product.stock = Math.max(0, product.stock - 1);
                } else {
                    notFound.push(pName);
                }
            }

            if (billItems.length === 0) {
                response = `❌ Could not find any of the specified products.\nMake sure these products exist in your Inventory:\n${parsed.productNames.map(n => `• ${n}`).join('\n')}`;
            } else {
                const payment = parsed.payment || total;

                // Create bill
                const bill = {
                    id: generateId(),
                    customerId: customer?.id || '',
                    customerName: customer?.name || parsed.customerName,
                    items: billItems,
                    total: total,
                    payment: payment,
                    date: new Date().toISOString().split('T')[0],
                    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                };

                if (!data.bills) data.bills = [];
                data.bills.push(bill);

                // Update customer totalSpent
                if (customer) {
                    customer.totalSpent = (customer.totalSpent || 0) + payment;
                    customer.frequency = (customer.frequency || 0) + 1;
                    customer.lastPurchase = bill.date;
                }

                saveData(data);

                response = `🧾 Bill Created!\n• Customer: ${bill.customerName}\n• Items: ${billItems.map(i => i.productName).join(', ')}\n• Total: ${formatCurrency(total)}\n• Payment: ${formatCurrency(payment)}${notFound.length > 0 ? `\n\n⚠️ Not found: ${notFound.join(', ')}` : ''}\n\nStock has been updated automatically.`;
            }
        } else {
            response = '🤖 To create a bill, use this format:\n\n📝 bill CustomerName - Product1, Product2 - Payment\n\nExamples:\n• "bill Rahul - Rice 5kg, Dal 1kg - 500"\n• "bill Priya - Bluetooth Speaker - 1500"';
        }

        // ---- ADD PRODUCT command ----
    } else if (text.includes('add') && (text.includes('product') || text.includes('item') || text.includes('-'))) {
        const parsed = parseAddProduct(rawText);

        if (parsed) {
            const newProduct = {
                id: generateId(),
                name: parsed.name,
                category: parsed.category,
                stock: 10,
                cost: parsed.cost,
                selling: parsed.selling,
                image: ''
            };
            addProduct(data, newProduct);
            response = `✅ Added "${newProduct.name}"\n• Category: ${newProduct.category}\n• Cost: ${formatCurrency(parsed.cost)}\n• Selling: ${formatCurrency(parsed.selling)}\n\nEdit in Inventory to adjust stock or prices.`;
        } else {
            response = '🤖 To add a product, use this format:\n\n📝 Category - Product Name - Cost Price - Selling Price\n\nExamples:\n• "add Grains - Basmati Rice 5kg - 200 - 280"\n• "add Electronics - Bluetooth Speaker - 1000 - 1500"\n• "add Snacks - Chips Pack - 15 - 20"';
        }

        // ---- WHATSAPP / PROMO command ----
    } else if (text.includes('whatsapp') || text.includes('promo') || text.includes('message')) {
        if (data.products.length === 0) {
            response = '📱 Add some products in the Inventory tab first, then I can draft a promo message for you!';
        } else {
            const topProduct = data.products.reduce((best, p) => {
                const margin = ((p.selling - p.cost) / p.selling) * 100;
                const bestMargin = best ? ((best.selling - best.cost) / best.selling) * 100 : 0;
                return margin > bestMargin ? p : best;
            }, null);

            response = `📱 WhatsApp Promo Draft:\n\n"Hello! 🙏 Fresh stock available at great prices.\n🔥 ${topProduct ? topProduct.name + ' — just ' + formatCurrency(topProduct.selling) : 'Special deals today'}!\nOrder now via WhatsApp for quick delivery. 🚚"\n\n→ Go to Reach Customers to send this!`;
        }

        // ---- TOP CUSTOMERS command ----
    } else if (text.includes('top customer') || text.includes('best customer')) {
        if (data.customers.length === 0) {
            response = '👥 No customers added yet. Add customers in the Customers tab.';
        } else {
            const top = [...data.customers].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 3);
            response = `👥 Top Customers:\n${top.map((c, i) => `${i + 1}. ${c.name} — ${formatCurrency(c.totalSpent)} total`).join('\n')}`;
        }

        // ---- HELP / UNKNOWN ----
    } else {
        response = `🤖 I understand these commands:\n• "Sold 5 boxes" — Record a sale\n• "Show today's profit" — View earnings\n• "Check low stock" — See alerts\n• "add Category - Name - Cost - Selling" — Add product\n• "add customer Name - Phone" — Add customer\n• "bill Customer - Products - Payment" — Create bill\n• "Draft WhatsApp promo" — Generate message\n• "Top customers" — See best buyers`;
    }

    // Show response
    if (responseEl) {
        responseEl.textContent = response;
        responseEl.classList.add('show');
    }

    input.value = '';
    startPlaceholderCycle(input);

    if (refreshDashboard) refreshDashboard();
}

function startVoiceInput(input, btn) {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showToast('Voice input not supported in this browser', 'warning');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    btn.classList.add('listening');

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        input.value = transcript;
        btn.classList.remove('listening');
        showToast(`Heard: "${transcript}"`, 'info');
    };

    recognition.onerror = () => {
        btn.classList.remove('listening');
        showToast('Could not hear clearly. Try again?', 'warning');
    };

    recognition.onend = () => {
        btn.classList.remove('listening');
    };

    recognition.start();
}
