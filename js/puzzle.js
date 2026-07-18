/**
 * Lógica compartida para los puzzles de deslizar/encajar piezas.
 *
 * Cada página de puzzle (por ejemplo P8_puzzle_plaza_virgen.html) reutiliza este
 * módulo pasando su propia configuración (imagen, dimensiones y tiempo), evitando
 * duplicar ~400 líneas de código idéntico en cada archivo HTML.
 *
 * @module Puzzle
 */

/**
 * @typedef {Object} PuzzleConfig
 * @property {string} imageSrc - Ruta de la imagen a recomponer.
 * @property {number} [rows=3] - Número de filas de piezas.
 * @property {number} [cols=3] - Número de columnas de piezas.
 * @property {number} [timeLimitSeconds=180] - Tiempo límite en segundos.
 * @property {number} [maxWidth=980] - Ancho máximo del contenedor en píxeles.
 * @property {number} [maxHeight=650] - Alto máximo del contenedor en píxeles.
 */

/**
 * Inicializa un puzzle sobre el marcado estándar de la página
 * (#puzzleWrapper, #puzzleCanvas, #topBar, #completeMsg, etc.).
 *
 * @param {PuzzleConfig} config - Configuración específica del puzzle.
 */
export function initPuzzle(config) {
    const {
        imageSrc,
        rows = 3,
        cols = 3,
        timeLimitSeconds = 180,
        maxWidth = 980,
        maxHeight = 650
    } = config;

    const canvas = document.getElementById("puzzleCanvas");
    const ctx = canvas.getContext("2d");
    let pieces = [], draggingPiece = null;
    let offsetX = 0, offsetY = 0, placedCount = 0;
    let img = new Image();
    let animatingPiece = null, animFrame = 0, animDirection = 1, animScale = 1;
    const completeMsg = document.getElementById("completeMsg");
    const messageText = document.getElementById("messageText");
    const restartBtn = document.getElementById("restartBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const timerDisplay = document.getElementById("timer");
    const puzzleWrapper = document.getElementById("puzzleWrapper");
    const continueBtn = document.getElementById("continueBtn");

    // Ajusta el tamaño máximo del contenedor según la imagen del puzzle
    puzzleWrapper.style.maxWidth = `${maxWidth}px`;
    puzzleWrapper.style.maxHeight = `${maxHeight}px`;

    const placeSound = new Audio("https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg");
    const failSound = new Audio("https://actions.google.com/sounds/v1/cartoon/concussive_hit_guitar_boing.ogg");
    const successSound = new Audio("https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg");
    placeSound.volume = 0.3; failSound.volume = 0.4; successSound.volume = 0.5;
    let paused = false, timeLeft = timeLimitSeconds, timerInterval;
    let puzzleEnded = false;

    const effectCanvas = document.createElement("canvas");
    const effectCtx = effectCanvas.getContext("2d");
    effectCanvas.style.position = "absolute";
    effectCanvas.style.top = "0";
    effectCanvas.style.left = "0";
    effectCanvas.style.pointerEvents = "none";
    effectCanvas.style.width = "100%";
    effectCanvas.style.height = "100%";
    effectCanvas.style.zIndex = "10"; // Asegura que esté por encima del canvas del puzzle
    puzzleWrapper.appendChild(effectCanvas);

    img.onload = () => {
        init();
        resizePieces(); // Asegurarse de dimensionar correctamente después de la carga
    };
    img.src = imageSrc;

    window.addEventListener("resize", resizePieces);
    window.addEventListener("orientationchange", () => setTimeout(resizePieces, 300)); // Pequeño retraso para que el navegador se ajuste

    function resizePieces() {
        const w = puzzleWrapper.clientWidth;
        const h = puzzleWrapper.clientHeight;

        // Asegura que el canvas no se desborde del wrapper
        canvas.width = w;
        canvas.height = h - parseInt(getComputedStyle(canvas).marginTop); // Resta el margen superior del canvas

        effectCanvas.width = w;
        effectCanvas.height = h - parseInt(getComputedStyle(canvas).marginTop);


        // Calcular el tamaño de las piezas en función del nuevo tamaño del canvas
        const pw = canvas.width / cols; // Usar el ancho actual del canvas
        const ph = canvas.height / rows; // Usar el alto actual del canvas

        pieces.forEach(p => {
            // Guardar la posición relativa de la pieza antes de recalcular
            const colIndex = Math.round(p.correctX / p.w);
            const rowIndex = Math.round(p.correctY / p.h);

            p.w = pw;
            p.h = ph;

            // Recalcular la posición correcta basada en el nuevo tamaño de la pieza
            p.correctX = colIndex * pw;
            p.correctY = rowIndex * ph;

            if (p.placed) {
                // Si ya está colocada, fijarla a su nueva posición correcta
                p.x = p.correctX;
                p.y = p.correctY;
            } else {
                // Si no está colocada, ajustar su posición proporcionalmente
                // y asegurarse de que no se salga de los límites del canvas
                p.x = Math.min(Math.max(p.x * (canvas.width / canvas.width), 0), canvas.width - pw);
                p.y = Math.min(Math.max(p.y * (canvas.height / canvas.height), 0), canvas.height - ph);
            }
        });
        draw(); // Redibujar el puzzle después de redimensionar
    }

    function init() {
        puzzleEnded = false;
        paused = false; // Asegurar que el puzzle no esté pausado al reiniciar
        pauseBtn.textContent = "⏸️ Pausa"; // Resetear el texto del botón de pausa

        // La lógica de reseteo del borde se ha movido al event listener del botón Reiniciar para mejor control.
        // puzzleWrapper.style.borderColor = "#333"; // <-- Esta línea se movió.

        const pw = canvas.width / cols;
        const ph = canvas.height / rows;

        pieces = []; placedCount = 0;
        completeMsg.style.display = "none";

        continueBtn.style.display = "none"; // Oculta el botón de continuar al inicio

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                pieces.push({
                    sx: c * img.width / cols, sy: r * img.height / rows,
                    sw: img.width / cols, sh: img.height / rows,
                    x: Math.random() * (canvas.width - pw), // Posición aleatoria dentro del canvas
                    y: Math.random() * (canvas.height - ph), // Posición aleatoria dentro del canvas
                    w: pw, h: ph, correctX: c * pw, correctY: r * ph,
                    placed: false, scale: 1
                });
            }
        }

        timeLeft = timeLimitSeconds; // Reiniciar tiempo
        updateTimerDisplay(); // Actualizar visualmente
        startTimer(); // Iniciar cuenta
        draw();
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Dibujar piezas colocadas primero, luego las no colocadas para que se vean encima
        for (const p of pieces.filter(p => p.placed)) drawPiece(p);
        for (const p of pieces.filter(p => !p.placed)) drawPiece(p);

        if (animatingPiece) {
            animatingPiece.scale = animScale;
            animFrame++;
            animScale += 0.05 * animDirection;
            if (animFrame >= 10) animDirection = -1;
            if (animFrame >= 20) {
                animatingPiece.scale = 1;
                animatingPiece = null;
                animFrame = 0; animDirection = 1;
            }
        }
        // Solo solicitar el siguiente frame si el puzzle no ha terminado y no está pausado
        if (!puzzleEnded && !paused) {
            requestAnimationFrame(draw);
        }
    }

    function drawPiece(piece) {
        ctx.save();
        ctx.translate(piece.x + piece.w / 2, piece.y + piece.h / 2);
        ctx.scale(piece.scale, piece.scale);
        ctx.translate(-piece.w / 2, -piece.h / 2);
        ctx.drawImage(img, piece.sx, piece.sy, piece.sw, piece.sh, 0, 0, piece.w, piece.h);
        ctx.restore();
    }

    function onPointerDown(e) {
        if (puzzleEnded || paused) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Invertir el orden para seleccionar las piezas que están más arriba (últimas en dibujarse)
        for (let i = pieces.length - 1; i >= 0; i--) {
            const p = pieces[i];
            if (!p.placed && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
                draggingPiece = p;
                offsetX = x - p.x;
                offsetY = y - p.y;
                // Mover la pieza arrastrada al final del array para que se dibuje encima
                pieces.splice(i, 1);
                pieces.push(p);
                break;
            }
        }
        if (draggingPiece && (e.pointerType === "mouse" || e.pointerType === "touch")) {
            e.preventDefault(); // Previene el comportamiento por defecto (ej. scroll/selección)
        }
    }

    function onPointerMove(e) {
        if (!draggingPiece || puzzleEnded || paused) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        draggingPiece.x = Math.min(Math.max(x - offsetX, 0), canvas.width - draggingPiece.w);
        draggingPiece.y = Math.min(Math.max(y - offsetY, 0), canvas.height - draggingPiece.h);

        if (e.pointerType === "mouse" || e.pointerType === "touch") {
            e.preventDefault(); // Previene el scroll/zoom mientras se arrastra
        }
    }

    function onPointerUp() {
        if (!draggingPiece || puzzleEnded || paused) return;

        // Ajuste de la tolerancia para "encajar" la pieza
        // Una pieza se considera "correcta" si está dentro de un 1/4 de su ancho/alto de la posición correcta
        const toleranceX = draggingPiece.w / 4;
        const toleranceY = draggingPiece.h / 4;

        if (Math.abs(draggingPiece.x - draggingPiece.correctX) < toleranceX &&
            Math.abs(draggingPiece.y - draggingPiece.correctY) < toleranceY) {
            draggingPiece.x = draggingPiece.correctX;
            draggingPiece.y = draggingPiece.correctY;
            draggingPiece.placed = true;
            placedCount++;
            placeSound.play();
            animatingPiece = draggingPiece; // Inicia la animación de la pieza
            animFrame = 0; animDirection = 1; animScale = 1; // Reinicia animación
        }
        // Eliminado: else { failSound.play(); } -> para quitar el sonido al colocar mal una pieza.
        draggingPiece = null;
        if (placedCount === pieces.length) {
            endPuzzle(true);
        }
    }

    function startTimer() {
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if (!paused && !puzzleEnded) {
                timeLeft--;
                updateTimerDisplay();
                if (timeLeft <= 0) {
                    endPuzzle(false);
                }
            }
        }, 1000);
    }

    function updateTimerDisplay() {
        const m = Math.floor(timeLeft / 60);
        const s = timeLeft % 60;
        timerDisplay.textContent = `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
    }

    function endPuzzle(success) {
        puzzleEnded = true;
        clearInterval(timerInterval);
        completeMsg.style.display = "block";
        continueBtn.style.display = "block"; // Muestra el botón de continuar

        if (success) {
            successSound.play();
            messageText.textContent = "🎉 ¡Puzzle completado!";
            puzzleWrapper.style.borderColor = "green";
            runFireworks();
            // Envía mensaje a la página padre indicando que el puzzle se completó con éxito
            window.parent.postMessage("puzzle-state-completed", "*");
        } else {
            failSound.play();
            messageText.textContent = "⏰ Tiempo agotado. Gracias por participar.";
            puzzleWrapper.style.borderColor = "red";
            runConfetti();
            // Envía mensaje a la página padre indicando que el tiempo del puzzle se agotó
            window.parent.postMessage("puzzle-state-timeout", "*");
        }
        // No enviar 'advance-to-next' aquí; espera al clic del botón 'Continuar'
    }

    function runFireworks() {
        let duration = 5000;
        let startTime = null;
        const particles = [];
        const colors = ["#ff2e2e","#ff7f50","#ffcc00","#3cff5f","#1e90ff","#9b30ff"];

        effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);

        function createParticle(x, y) {
            return {
                x, y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 100,
                color: colors[Math.floor(Math.random() * colors.length)],
                size: Math.random() * 3 + 2
            };
        }

        function loop(timestamp) {
            if (!startTime) startTime = timestamp;
            let elapsed = timestamp - startTime;
            effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);

            if (elapsed < duration) {
                if (particles.length < 100) { // Limitar el número de partículas para evitar sobrecarga
                    let x = Math.random() * effectCanvas.width;
                    let y = Math.random() * effectCanvas.height / 2; // Arriba de la pantalla
                    for(let i=0; i<5; i++) {
                        particles.push(createParticle(x, y));
                    }
                }
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.1; // Gravedad
                    p.life--;
                    if (p.life <= 0) particles.splice(i, 1);
                    else {
                        effectCtx.beginPath();
                        effectCtx.fillStyle = p.color;
                        effectCtx.shadowColor = p.color;
                        effectCtx.shadowBlur = 10;
                        effectCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                        effectCtx.fill();
                        effectCtx.closePath();
                    }
                }
                requestAnimationFrame(loop);
            } else {
                effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);
            }
        }
        requestAnimationFrame(loop);
    }

    function runConfetti() {
        let duration = 5000;
        let startTime = null;
        const confettiPieces = [];
        const colors = ["#ff0","#f0f","#0ff","#0f0","#00f","#f00"];

        effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);

        function createConfetti() {
            return {
                x: Math.random() * effectCanvas.width,
                y: Math.random() * -20, // Empieza un poco fuera de la pantalla
                size: Math.random() * 8 + 8,
                speedY: Math.random() * 3 + 2,
                color: colors[Math.floor(Math.random() * colors.length)],
                tilt: Math.random() * 10 - 5,
                tiltSpeed: Math.random() * 0.1 + 0.05
            };
        }

        for(let i = 0; i < 150; i++) {
            confettiPieces.push(createConfetti());
        }

        function loop(timestamp) {
            if (!startTime) startTime = timestamp;
            let elapsed = timestamp - startTime;
            effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);

            if (elapsed < duration) {
                confettiPieces.forEach(p => {
                    p.y += p.speedY;
                    p.tilt += p.tiltSpeed;
                    if (p.y > effectCanvas.height) { // Reiniciar si se sale de la pantalla
                        p.x = Math.random() * effectCanvas.width;
                        p.y = Math.random() * -20;
                    }
                    effectCtx.save();
                    effectCtx.translate(p.x, p.y);
                    effectCtx.rotate(p.tilt);
                    effectCtx.fillStyle = p.color;
                    effectCtx.fillRect(-p.size/2, -p.size/4, p.size, p.size/2);
                    effectCtx.restore();
                });
                requestAnimationFrame(loop);
            } else {
                effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);
            }
        }
        requestAnimationFrame(loop);
    }

    restartBtn.addEventListener("click", () => {
        paused = false;
        puzzleEnded = false;
        completeMsg.style.display = "none";
        continueBtn.style.display = "none";
        init(); // Llama a init primero para reestablecer todo el estado del puzzle
        puzzleWrapper.style.borderColor = "#333"; // <-- ¡Ahora se resetea el borde aquí!
        requestAnimationFrame(draw);
    });

    pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.textContent = paused ? "▶️ Continuar" : "⏸️ Pausa";
        if (!paused) {
            requestAnimationFrame(draw); // Reinicia el bucle de dibujo al despausar
            startTimer(); // Reinicia el temporizador
        } else {
            clearInterval(timerInterval); // Detiene el temporizador
        }
    });

    continueBtn.addEventListener("click", () => {
        // Esto es lo que le dice a la página principal que avance al siguiente reto
        window.parent.postMessage('advance-to-next', '*');
    });

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerout", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerUp);
}

export default initPuzzle;
