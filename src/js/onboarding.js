/* =============================================
   OptiAssist AI — Smart Onboarding (3-Step)
============================================= */

import { $, $$, showToast } from './utils.js';
import { loadData, saveData, seedSampleData } from './data.js';

let currentStep = 1;
let answers = { businessType: '', trackingMethod: '', deliversLocally: false };

export function initOnboarding(onComplete) {
    const data = loadData();
    if (data.onboardingComplete) return;

    const overlay = $('#onboarding-overlay');
    if (!overlay) return;

    overlay.classList.add('active');
    setupStepHandlers(onComplete);
}

function setupStepHandlers(onComplete) {
    // Step 1: Business type input
    const bizInput = $('#biz-type-input');

    // Step 2: Tracking method options
    $$('.tracking-option').forEach(opt => {
        opt.addEventListener('click', () => {
            $$('.tracking-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            answers.trackingMethod = opt.dataset.value;
        });
    });

    // Step 3: Delivery toggle
    $$('.delivery-option').forEach(opt => {
        opt.addEventListener('click', () => {
            $$('.delivery-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            answers.deliversLocally = opt.dataset.value === 'yes';
        });
    });

    // Next button
    $('#onboarding-next').addEventListener('click', () => {
        if (currentStep === 1) {
            answers.businessType = bizInput.value.trim();
            if (!answers.businessType) {
                showToast('Please tell us what you sell!', 'warning');
                return;
            }
            goToStep(2);
        } else if (currentStep === 2) {
            if (!answers.trackingMethod) {
                showToast('Please select how you track sales', 'warning');
                return;
            }
            goToStep(3);
        } else if (currentStep === 3) {
            completeOnboarding(onComplete);
        }
    });

    // Back button
    $('#onboarding-back').addEventListener('click', () => {
        if (currentStep > 1) goToStep(currentStep - 1);
    });

    // Skip
    $('#onboarding-skip').addEventListener('click', () => {
        answers.businessType = 'General Store';
        answers.trackingMethod = 'nothing';
        completeOnboarding(onComplete);
    });
}

function goToStep(step) {
    currentStep = step;

    // Update step dots
    $$('.step-dot').forEach((dot, i) => {
        dot.classList.remove('active', 'done');
        if (i + 1 === step) dot.classList.add('active');
        else if (i + 1 < step) dot.classList.add('done');
    });

    $$('.step-line').forEach((line, i) => {
        line.classList.toggle('done', i + 1 < step);
    });

    // Show active step
    $$('.onboarding-step').forEach((s, i) => {
        s.classList.toggle('active', i + 1 === step);
    });

    // Handle back button visibility
    $('#onboarding-back').style.display = step === 1 ? 'none' : '';

    // Update next button text
    const nextBtn = $('#onboarding-next');
    nextBtn.textContent = step === 3 ? 'Get Started →' : 'Next →';
}

function completeOnboarding(onComplete) {
    let data = loadData();
    data.onboardingComplete = true;
    data.businessType = answers.businessType;
    data.trackingMethod = answers.trackingMethod;
    data.deliversLocally = answers.deliversLocally;

    // Seed sample data based on business type
    data = seedSampleData(data, answers.businessType);
    saveData(data);

    // Hide overlay
    const overlay = $('#onboarding-overlay');
    overlay.classList.remove('active');

    // Show first AI insight
    showToast(`Welcome! Your ${answers.businessType} dashboard is ready. 🎉`, 'success', 4000);

    if (onComplete) onComplete(data);
}
