// Curseur Custom
const dot = document.getElementById('cursor-dot');
const glow = document.getElementById('cursor-glow');

let mouseX = -1000;
let mouseY = -1000;

document.addEventListener('mousemove', (e) => {
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// Gestion de la navigation
const navLinks = document.querySelectorAll('.nav-link');
const pages = document.querySelectorAll('.page');

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        const targetId = e.target.dataset.target;
        
        // Si c'est un lien externe (qui n'a pas de data-target), on laisse le navigateur l'ouvrir
        if (!targetId) return;
        
        e.preventDefault();
        
        // Retirer la classe active de tous les liens internes
        navLinks.forEach(l => {
            if(l.dataset.target) l.classList.remove('active');
        });
        
        // Ajouter la classe active au lien cliqué
        e.target.classList.add('active');
        
        // Changer de page avec animation
        pages.forEach(page => {
            if (page.id === targetId) {
                page.classList.remove('exit');
                page.classList.add('active');
            } else if (page.classList.contains('active')) {
                page.classList.add('exit');
                setTimeout(() => {
                    page.classList.remove('active', 'exit');
                }, 300); // Correspond à la durée de transition CSS
            }
        });
    });
});

// Animation Canvas (Fond Cyberpunk)
const canvas = document.getElementById('grid-canvas');
const ctx = canvas.getContext('2d');

let width, height;
let particles = [];

function initCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    
    particles = [];
    const numParticles = Math.floor((width * height) / 12000); // Densité des particules
    
    for (let i = 0; i < numParticles; i++) {
        particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 1.5 + 0.5,
            speedY: Math.random() * 0.3 + 0.1,
            opacity: Math.random() * 0.5 + 0.1
        });
    }
}

function drawCanvas() {
    ctx.clearRect(0, 0, width, height);
    
    ctx.fillStyle = '#4299e1'; // Couleur Néon primaire
    
    particles.forEach(p => {
        ctx.globalAlpha = p.opacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        
        // Mouvement vers le haut
        p.y -= p.speedY;
        
        // Interaction avec la souris (Répulsion)
        const dxMouse = p.x - mouseX;
        const dyMouse = p.y - mouseY;
        const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);
        
        if (distMouse < 150) {
            const force = (150 - distMouse) / 150;
            p.x += (dxMouse / distMouse) * force * 3;
            p.y += (dyMouse / distMouse) * force * 3;
        }
        
        // Réinitialisation si la particule sort de l'écran par le haut ou les côtés
        if (p.y < -50 || p.x < -50 || p.x > width + 50) {
            p.y = height + 50;
            p.x = Math.random() * width;
        }
    });
    
    // Dessiner des lignes de connexion si les particules sont proches
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#63b3ed';
    ctx.lineWidth = 0.6;
    
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 120) {
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.stroke();
            }
        }
    }
    
    requestAnimationFrame(drawCanvas);
}

window.addEventListener('resize', initCanvas);
initCanvas();
drawCanvas();

// ==========================================
// AUDIO VISUALIZER & MODULATOR
// ==========================================
const audio = document.getElementById('bg-audio');
const playBtn = document.getElementById('play-btn');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const visualizerContainer = document.getElementById('visualizer');

// Créer les barres HTML pour le petit visualizer
const numBars = 12;
for (let i = 0; i < numBars; i++) {
    const bar = document.createElement('div');
    bar.classList.add('bar');
    visualizerContainer.appendChild(bar);
}
const bars = document.querySelectorAll('.bar');

let audioContext;
let analyser;
let dataArray;
let source;
let isAudioInitialized = false;

function initAudio() {
    if (isAudioInitialized) return;
    
    // Initialiser l'API Web Audio
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    
    // Connecter la source audio à l'analyseur
    source = audioContext.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioContext.destination);
    
    // Paramétrer l'analyseur
    analyser.fftSize = 64;
    const bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);
    
    isAudioInitialized = true;
    updateVisualizer();
}

function updateVisualizer() {
    if (!audio.paused && isAudioInitialized) {
        analyser.getByteFrequencyData(dataArray);
        
        // Mettre à jour les barres UI
        for (let i = 0; i < numBars; i++) {
            // Prendre une partie des fréquences (basses vers aiguës)
            const value = dataArray[i + 2]; 
            const percent = value / 255;
            const height = Math.max(2, percent * 16); // Hauteur max 16px
            bars[i].style.height = `${height}px`;
        }
        
        // Moduler les particules du Canvas au rythme de la basse !
        const bass = dataArray[2] / 255; // Intensité de la basse (0 à 1)
        if (bass > 0.8) {
            // Quand la basse tape fort, on accélère un peu les particules
            particles.forEach(p => {
                p.y -= p.speedY * (bass * 5); 
            });
        }
    } else {
        // Redescendre les barres doucement
        bars.forEach(bar => bar.style.height = '2px');
    }
    
    requestAnimationFrame(updateVisualizer);
}

playBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Évite de déclencher le clic global
    if (audio.paused) {
        initAudio(); // Nécessite l'interaction utilisateur pour débloquer le contexte
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        audio.play();
        playBtn.classList.add('playing');
        iconPlay.style.display = 'none';
        iconPause.style.display = 'block';
    } else {
        audio.pause();
        playBtn.classList.remove('playing');
        iconPlay.style.display = 'block';
        iconPause.style.display = 'none';
    }
});

// Tenter de lancer l'autoplay, et fallback sur le premier clic de l'utilisateur
window.addEventListener('DOMContentLoaded', () => {
    const playPromise = audio.play();
    if (playPromise !== undefined) {
        playPromise.then(() => {
            initAudio();
            playBtn.classList.add('playing');
            iconPlay.style.display = 'none';
            iconPause.style.display = 'block';
        }).catch(error => {
            console.log("L'Autoplay a été bloqué par le navigateur. La musique se lancera au premier clic.");
        });
    }
});

// Playback forcé au premier clic n'importe où sur le site si bloqué
document.body.addEventListener('click', () => {
    if (audio.paused) {
        initAudio();
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume();
        }
        audio.play();
        playBtn.classList.add('playing');
        iconPlay.style.display = 'none';
        iconPause.style.display = 'block';
    }
}, { once: true });

// ==========================================
// SYSTEME DE TEMPS DE JEUX DYNAMIQUE
// ==========================================
const gamesData = [
    { name: "Call Of Duty", startDate: "2024-05-01", color: "#a0aec0" },
    { name: "Fortnite", startDate: "2022-08-01", color: "#9f7aea" },
    { name: "Roblox", startDate: "2022-08-01", color: "#f56565" },
    { name: "FiveM / GTA", startDate: "2026-01-01", color: "#48bb78" },
    { name: "Garry's Mod", startDate: "2025-05-01", color: "#4299e1" },
    { name: "Rainbow Six Siege", startDate: "2026-05-01", color: "#ecc94b" }
];

function getDynamicTime(dateString) {
    const start = new Date(dateString);
    const now = new Date();
    const totalMonths = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
    
    if (totalMonths < 2) return "Qlq semaines";
    if (totalMonths < 12) return "Qlq mois";
    
    const years = Math.floor(totalMonths / 12);
    const remainingMonths = totalMonths % 12;
    
    if (years >= 1) {
        if (remainingMonths >= 4 && remainingMonths <= 8) {
            return `${years}-${years+1} ans`; // ex: 3-4 ans
        }
        return `${years} an${years > 1 ? 's' : ''}`; // ex: 2 ans
    }
}

function renderGames() {
    const container = document.getElementById('games-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    gamesData.forEach(game => {
        const timePlayed = getDynamicTime(game.startDate);
        
        const card = document.createElement('div');
        card.className = 'social-card';
        card.style.setProperty('--c', game.color);
        
        card.innerHTML = `
            <div class="social-icon" style="font-size: 1.2rem;">🎮</div>
            <div class="social-info">
                <div class="social-name">${game.name}</div>
                <div class="social-handle">Joueur Actif</div>
            </div>
            <div class="social-arrow" style="font-family: var(--font-display); font-size: 0.75rem; color: var(--neon); letter-spacing: 0.1em;">
                ${timePlayed}
            </div>
        `;
        
        container.appendChild(card);
    });
}

// Render les jeux au chargement
renderGames();

// ==========================================
// EFFETS SONORES (SFX)
// ==========================================
function playSFX(type) {
    if (!audioContext) return;
    if (audioContext.state === 'suspended') audioContext.resume();
    
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    
    const now = audioContext.currentTime;
    
    if (type === 'hover') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
        gain.gain.setValueAtTime(0.02, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'click') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    }
}

// Ajouter les SFX sur les liens et boutons
document.querySelectorAll('a, button').forEach(el => {
    el.addEventListener('mouseenter', () => playSFX('hover'));
    el.addEventListener('click', () => playSFX('click'));
});

// ==========================================
// EASTER EGG (CODE KONAMI)
// ==========================================
const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiIndex = 0;

document.addEventListener('keydown', (e) => {
    if (e.key === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
            document.body.classList.toggle('theme-matrix');
            konamiIndex = 0;
            playSFX('click');
        }
    } else {
        konamiIndex = 0;
    }
});

// ==========================================
// TERMINAL INTERACTIF
// ==========================================
const terminalOverlay = document.getElementById('terminal-overlay');
const terminalInput = document.getElementById('terminal-input');
const terminalOutput = document.getElementById('terminal-output');
const closeTerminal = document.getElementById('close-terminal');

document.addEventListener('keydown', (e) => {
    // Touche ~ ou ² pour ouvrir/fermer
    if (e.key === '`' || e.key === '²' || e.key === '~') {
        e.preventDefault();
        terminalOverlay.classList.toggle('active');
        if (terminalOverlay.classList.contains('active')) {
            terminalInput.focus();
        }
    }
});

if(closeTerminal) {
    closeTerminal.addEventListener('click', () => {
        terminalOverlay.classList.remove('active');
    });
}

function printTerminal(text) {
    const div = document.createElement('div');
    div.textContent = text;
    terminalOutput.appendChild(div);
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

if(terminalInput) {
    terminalInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const command = terminalInput.value.trim().toLowerCase();
            printTerminal(`> root@nathan:~$ ${command}`);
            terminalInput.value = '';
            
            switch (command) {
                case 'help':
                    printTerminal('Commandes: help, projects, github, clear, matrix, exit');
                    break;
                case 'projects':
                    document.querySelector('[data-target="projects"]').click();
                    terminalOverlay.classList.remove('active');
                    break;
                case 'github':
                    window.open('https://github.com/kosmosfra', '_blank');
                    break;
                case 'clear':
                    terminalOutput.innerHTML = '';
                    break;
                case 'matrix':
                    document.body.classList.toggle('theme-matrix');
                    printTerminal('Thème visuel modifié. The Matrix has you...');
                    break;
                case 'exit':
                    terminalOverlay.classList.remove('active');
                    break;
                case '':
                    break;
                default:
                    printTerminal(`Commande introuvable: ${command}`);
            }
        }
    });
}
