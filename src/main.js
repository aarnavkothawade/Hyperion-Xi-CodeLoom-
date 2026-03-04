/* =============================================
   OptiAssist AI — Main Entry Point
============================================= */

import './css/variables.css';
import './css/base.css';
import './css/layout.css';
import './css/components.css';
import './css/hero.css';
import './css/onboarding.css';
import './css/dashboard.css';
import './css/inventory.css';
import './css/crm.css';
import './css/whatsapp.css';
import './css/reports.css';
import './css/auth.css';
import './css/billing.css';

import { $, $$ } from './js/utils.js';
import { initTheme, toggleTheme } from './js/theme.js';
import { initDots } from './js/dots.js';
import { initOnboarding } from './js/onboarding.js';
import { initCommand } from './js/command.js';
import { renderTodayPanel } from './js/today.js';
import { renderHealthSection } from './js/health.js';
import { renderInventory } from './js/inventory.js';
import { renderCRM } from './js/crm.js';
import { renderWhatsApp } from './js/whatsapp.js';
import { renderReports } from './js/reports.js';
import { renderBilling } from './js/billing.js';
import { loadData } from './js/data.js';
import { initAuth, signOut as doSignOut } from './js/auth.js';

// ---- Initialization ----
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initDots();

  // Theme Toggle
  $('#theme-toggle')?.addEventListener('click', toggleTheme);

  // Sign Out
  $('#sign-out-btn')?.addEventListener('click', () => {
    doSignOut();
    location.reload();
  });

  // Navigation
  setupNavigation();

  // Auth gate — show login first, then boot app
  initAuth((userId) => {
    // User is authenticated, check onboarding
    const data = loadData();
    if (!data.onboardingComplete) {
      initOnboarding(onOnboardingComplete);
    } else {
      bootDashboard();
    }
  });
});

function onOnboardingComplete(data) {
  bootDashboard();
}

function bootDashboard() {
  // Initialize AI Command Center
  initCommand(refreshDashboard);

  // Render default page (Home/Today)
  navigateTo('home');
}

function refreshDashboard() {
  const activePage = document.querySelector('.page-section.active');
  if (activePage) {
    const page = activePage.id.replace('page-', '');
    renderPage(page);
  }
}

function setupNavigation() {
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const page = item.dataset.page;
      navigateTo(page);
    });
  });
}

function navigateTo(page) {
  // Update nav
  $$('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });

  // Show page section
  $$('.page-section').forEach(section => {
    section.classList.toggle('active', section.id === `page-${page}`);
  });

  // Render page content
  renderPage(page);

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderPage(page) {
  switch (page) {
    case 'home':
      renderTodayPanel();
      renderHealthSection();
      break;
    case 'inventory':
      renderInventory();
      break;
    case 'customers':
      renderCRM();
      break;
    case 'billing':
      renderBilling();
      break;
    case 'whatsapp':
      renderWhatsApp();
      break;
    case 'reports':
      renderReports();
      break;
  }
}

// Register Service Worker for offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration failed silently
    });
  });
}
