/* =============================================
   OptiAssist AI — Dynamic Dot Background
   Subtle dots that gently concentrate near cursor
============================================= */

import { throttle } from './utils.js';

const DOT_COUNT = 60;
const DOT_BASE_RADIUS = 2;
const DOT_MAX_RADIUS = 3.5;
const ATTRACT_RADIUS = 180;
const ATTRACT_STRENGTH = 0.015;
const DAMPING = 0.95;

let canvas, ctx;
let dots = [];
let mouse = { x: -9999, y: -9999 };
let animId;
let width, height;

class Dot {
    constructor() {
        this.reset();
        this.vx = 0;
        this.vy = 0;
    }

    reset() {
        this.homeX = Math.random() * width;
        this.homeY = Math.random() * height;
        this.x = this.homeX;
        this.y = this.homeY;
        this.radius = DOT_BASE_RADIUS + Math.random() * 1;
        this.opacity = 0.15 + Math.random() * 0.25;
    }

    update() {
        // Gentle drift back to home
        const dx = this.homeX - this.x;
        const dy = this.homeY - this.y;
        this.vx += dx * 0.003;
        this.vy += dy * 0.003;

        // Attract towards cursor
        const mx = mouse.x - this.x;
        const my = mouse.y - this.y;
        const dist = Math.sqrt(mx * mx + my * my);

        if (dist < ATTRACT_RADIUS && dist > 1) {
            const force = (1 - dist / ATTRACT_RADIUS) * ATTRACT_STRENGTH;
            this.vx += mx * force;
            this.vy += my * force;
            this.radius = DOT_BASE_RADIUS + (DOT_MAX_RADIUS - DOT_BASE_RADIUS) * (1 - dist / ATTRACT_RADIUS);
            this.opacity = 0.3 + 0.4 * (1 - dist / ATTRACT_RADIUS);
        } else {
            this.radius += (DOT_BASE_RADIUS + Math.random() * 0.5 - this.radius) * 0.05;
            this.opacity += (0.15 + Math.random() * 0.1 - this.opacity) * 0.05;
        }

        this.vx *= DAMPING;
        this.vy *= DAMPING;
        this.x += this.vx;
        this.y += this.vy;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${getComputedStyle(document.documentElement).getPropertyValue('--dot-active-color').includes('167') ? '167,139,250' : '108,71,255'}, ${this.opacity})`;
        ctx.fill();
    }
}

function animate() {
    ctx.clearRect(0, 0, width, height);
    dots.forEach(dot => {
        dot.update();
        dot.draw(ctx);
    });
    animId = requestAnimationFrame(animate);
}

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    // Re-scatter dots
    dots.forEach(dot => dot.reset());
}

export function initDots() {
    canvas = document.getElementById('dot-canvas');
    if (!canvas) return;

    ctx = canvas.getContext('2d');

    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    // Create dots
    dots = [];
    for (let i = 0; i < DOT_COUNT; i++) {
        dots.push(new Dot());
    }

    // Mouse tracking (throttled)
    const onMove = throttle((e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    }, 16);

    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', (e) => {
        const t = e.touches[0];
        mouse.x = t.clientX;
        mouse.y = t.clientY;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        mouse.x = -9999;
        mouse.y = -9999;
    });

    window.addEventListener('resize', throttle(resize, 250));

    // Start animation
    animate();
}

export function destroyDots() {
    if (animId) cancelAnimationFrame(animId);
    dots = [];
}
