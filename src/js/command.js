/* =============================================
   OptiAssist AI — AI Command Center
============================================= */

import { $, $$, showToast, generateId, formatCurrency } from './utils.js';
import { loadData, saveData, recordSale, addProduct } from './data.js';

const PLACEHOLDERS = [
    'Sold 5 boxes...',
    'add Grains - Rice 5kg - 320',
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

    // Quick action chips
    $$('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            input.value = chip.dataset.command || chip.textContent;
            processCommand(input, refreshDashboard);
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
 * Parse the "add" command with format: Category - Product Name - Cost
 * Examples:
 *   "add Grains - Basmati Rice 5kg - 320"
 *   "add product Electronics - Bluetooth Speaker - 1500"
 *   "add item Snacks - Chips Pack - 20"
 */
function parseAddProduct(text) {
    // Strip "add", "product", "item", "a", "new" keywords from the start
    let cleaned = text.replace(/^add\s+(?:a\s+)?(?:new\s+)?(?:product|item)?\s*/i, '').trim();

    // Split by " - " (dash with spaces) or just "-" 
    const parts = cleaned.split(/\s*-\s*/);

    if (parts.length >= 3) {
        // Format: Category - Name - Cost
        const category = parts[0].trim();
        const name = parts[1].trim();
        const costStr = parts[2].trim().replace(/[₹,rs\.inr\s]/gi, '');
        const cost = parseInt(costStr) || 100;

        if (category && name) {
            return {
                category: category.charAt(0).toUpperCase() + category.slice(1),
                name: name.charAt(0).toUpperCase() + name.slice(1),
                cost: cost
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
                cost: cost
            };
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

    // Parse commands
    if (text.match(/sold?\s+(\d+)/i)) {
        const match = text.match(/sold?\s+(\d+)\s*(.*)/i);
        const qty = parseInt(match[1]);
        const itemHint = match[2]?.trim() || '';

        if (data.products.length === 0) {
            response = '📦 No products in your inventory yet. Add products first in the Inventory tab, then record sales here.';
        } else {
            // Find matching product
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
    } else if (text.includes('profit') || text.includes('earnings')) {
        const today = new Date().toISOString().split('T')[0];
        const todaySales = data.sales.filter(s => s.date === today);
        const totalProfit = todaySales.reduce((sum, s) => sum + s.profit, 0);
        const totalRevenue = todaySales.reduce((sum, s) => sum + s.revenue, 0);
        response = `📊 Today's Numbers:\n• Revenue: ${formatCurrency(totalRevenue)}\n• Profit: ${formatCurrency(totalProfit)}\n• Orders: ${todaySales.length}`;
    } else if (text.includes('low stock') || text.includes('stock alert')) {
        const lowStock = data.products.filter(p => p.stock <= 5);
        if (lowStock.length > 0) {
            response = `⚠️ Low Stock Alert (${lowStock.length} items):\n${lowStock.map(p => `• ${p.name}: ${p.stock} left`).join('\n')}`;
        } else if (data.products.length === 0) {
            response = '📦 No products in your inventory yet. Add products in the Inventory tab.';
        } else {
            response = '✅ All products are well-stocked!';
        }
    } else if (text.includes('add') && (text.includes('product') || text.includes('item') || text.includes('-'))) {
        // Parse: "add Category - Product Name - Cost"
        const parsed = parseAddProduct(rawText);

        if (parsed) {
            const newProduct = {
                id: generateId(),
                name: parsed.name,
                category: parsed.category,
                stock: 10,
                cost: parsed.cost,
                selling: Math.round(parsed.cost * 1.4),
                image: ''
            };
            addProduct(data, newProduct);
            response = `✅ Added "${newProduct.name}"\n• Category: ${newProduct.category}\n• Cost: ${formatCurrency(parsed.cost)}\n• Selling: ${formatCurrency(newProduct.selling)}\n\nEdit in Inventory to adjust stock or prices.`;
        } else {
            response = '🤖 To add a product, use this format:\n\n📝 Category - Product Name - Cost\n\nExamples:\n• "add Grains - Basmati Rice 5kg - 320"\n• "add Electronics - Bluetooth Speaker - 1500"\n• "add Snacks - Chips Pack - 20"';
        }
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
    } else if (text.includes('top customer') || text.includes('best customer')) {
        if (data.customers.length === 0) {
            response = '👥 No customers added yet. Add customers in the Customers tab.';
        } else {
            const top = [...data.customers].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 3);
            response = `👥 Top Customers:\n${top.map((c, i) => `${i + 1}. ${c.name} — ${formatCurrency(c.totalSpent)} total`).join('\n')}`;
        }
    } else {
        response = `🤖 I understand these commands:\n• "Sold 5 boxes" — Record a sale\n• "Show today's profit" — View earnings\n• "Check low stock" — See alerts\n• "add Category - Name - Cost" — Add item\n• "Draft WhatsApp promo" — Generate message\n• "Top customers" — See best buyers`;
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
