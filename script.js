/**
 * CONSTELLATIONS — Script principal
 * Canvas étoiles • Animations au scroll • Audio • Compteur jours
 */

(function () {
  'use strict';

  // ========== CONFIG ==========
  const CONFIG = {
    // Date de la première rencontre (pour le compteur "X days since we met")
    firstMeetDate: '2025-01-01', // À personnaliser (YYYY-MM-DD)
    musicVolume: 0.2,
    stars: {
      count: 120,
      maxRadius: 2,
      speed: 0.08,
      connectionDistance: 120,
      lineOpacity: 0.15,
      mouseInfluence: 0.02,
      shootingStarInterval: 12000,
    },
  };

  // ========== CANVAS ÉTOILES ==========
  const canvas = document.getElementById('starsCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;
  let animationId = null;
  let mouse = { x: null, y: null };

  class Star {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.radius = Math.random() * CONFIG.stars.maxRadius + 0.5;
      this.vx = (Math.random() - 0.5) * CONFIG.stars.speed;
      this.vy = (Math.random() - 0.5) * CONFIG.stars.speed;
      this.baseOpacity = 0.4 + Math.random() * 0.6;
      this.twinkleOffset = Math.random() * Math.PI * 2;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (mouse.x != null && mouse.y != null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 200) {
          const f = (1 - dist / 200) * CONFIG.stars.mouseInfluence;
          this.vx += (dx / dist) * f;
          this.vy += (dy / dist) * f;
        }
      }
      this.vx *= 0.99;
      this.vy *= 0.99;
      this.vx = Math.max(-0.3, Math.min(0.3, this.vx));
      this.vy = Math.max(-0.3, Math.min(0.3, this.vy));
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
      this.x = (this.x + width) % width;
      this.y = (this.y + height) % height;
    }
    draw() {
      const twinkle = 0.7 + 0.3 * Math.sin(Date.now() * 0.002 + this.twinkleOffset);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${this.baseOpacity * twinkle})`;
      ctx.fill();
    }
  }

  const stars = [];
  for (let i = 0; i < CONFIG.stars.count; i++) stars.push(new Star());

  function drawConnections() {
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i].x - stars[j].x;
        const dy = stars[i].y - stars[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONFIG.stars.connectionDistance) {
          const opacity = (1 - dist / CONFIG.stars.connectionDistance) * CONFIG.stars.lineOpacity;
          ctx.beginPath();
          ctx.moveTo(stars[i].x, stars[i].y);
          ctx.lineTo(stars[j].x, stars[j].y);
          ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  function drawShootingStar() {
    const x = Math.random() * width;
    const y = 0;
    const length = 60 + Math.random() * 80;
    const angle = -Math.PI / 4 + (Math.random() - 0.5) * 0.4;
    const gradient = ctx.createLinearGradient(x, y, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.3)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  let lastShootingStar = 0;
  function loop(t) {
    ctx.clearRect(0, 0, width, height);
    stars.forEach(s => { s.update(); s.draw(); });
    drawConnections();
    if (t - lastShootingStar > CONFIG.stars.shootingStarInterval) {
      drawShootingStar();
      lastShootingStar = t;
    }
    animationId = requestAnimationFrame(loop);
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    stars.forEach(s => s.reset());
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener('mouseleave', function () {
    mouse.x = null;
    mouse.y = null;
  });

  animationId = requestAnimationFrame(loop);

  // ========== INTERSECTION OBSERVER (animations timeline) ==========
  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -80px 0px',
    threshold: 0.15,
  };

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.timeline-event').forEach(function (el) {
    observer.observe(el);
  });

  // ========== AUDIO ==========
  const audioToggle = document.getElementById('audioToggle');
  const iconAudio = document.querySelector('.icon-audio');
  const bgMusic = document.getElementById('bgMusic');

  if (bgMusic) {
    bgMusic.volume = CONFIG.musicVolume;
  }

  function setAudioIcon(playing) {
    if (iconAudio) iconAudio.textContent = playing ? '🔊' : '🔇';
    if (audioToggle) audioToggle.classList.toggle('is-playing', playing);
  }

  function playAfterInteraction() {
    if (!bgMusic) return;
    bgMusic.play().then(function () {
      setAudioIcon(true);
    }).catch(function () {
      setAudioIcon(false);
    });
  }

  if (audioToggle && bgMusic) {
    audioToggle.addEventListener('click', function () {
      if (bgMusic.paused) {
        bgMusic.play().then(function () { setAudioIcon(true); }).catch(function () { setAudioIcon(false); });
      } else {
        bgMusic.pause();
        setAudioIcon(false);
      }
    });
  }

  // Démarrage musique au clic sur "Begin the story" (interaction utilisateur requise par les navigateurs)
  const heroCta = document.getElementById('heroCta');
  if (heroCta && bgMusic) {
    heroCta.addEventListener('click', function () {
      if (bgMusic.paused) playAfterInteraction();
    });
  }

  // ========== COMPTEUR JOURS ==========
  const daysNumber = document.getElementById('daysNumber');
  if (daysNumber && CONFIG.firstMeetDate) {
    const start = new Date(CONFIG.firstMeetDate);
    start.setHours(0, 0, 0, 0);
    function updateDays() {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const diff = Math.floor((now - start) / (1000 * 60 * 60 * 24));
      daysNumber.textContent = Math.max(0, diff);
    }
    updateDays();
    setInterval(updateDays, 60000);
  }

  // Smooth scroll pour le lien "Begin the story"
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
})();
