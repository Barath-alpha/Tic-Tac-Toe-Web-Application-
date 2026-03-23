const cells = document.querySelectorAll('.cell');
const statusText = document.getElementById('status');
const btnRestart = document.getElementById('btn-reset');
const btnPvp = document.getElementById('btn-pvp');
const btnAi = document.getElementById('btn-ai');
const modal = document.getElementById('modal');
const modalMessage = document.getElementById('modal-message');
const btnPlayAgain = document.getElementById('btn-play-again');
const board = document.getElementById('board');
const btnResetStats = document.getElementById('btn-reset-stats');

// Stats elements
const scoreXEl = document.getElementById('score-x');
const scoreOEl = document.getElementById('score-o');
const scoreDrawsEl = document.getElementById('score-draws');
const statTotalEl = document.getElementById('stat-total');
const statWinrateEl = document.getElementById('stat-winrate');
const labelPlayerO = document.getElementById('label-player-o');

let options = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let running = false;
let vsAI = false;

// LocalStorage setup
let stats = JSON.parse(localStorage.getItem('ticTacToeStats')) || {
    xWins: 0,
    oWins: 0,
    draws: 0,
    totalGames: 0
};

const winConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

initializeGame();

function initializeGame() {
    updateStatsDisplay();

    cells.forEach(cell => cell.addEventListener("click", cellClicked));
    btnRestart.addEventListener("click", restartGame);
    btnPlayAgain.addEventListener("click", () => {
        modal.classList.remove('active');
        restartGame();
    });
    
    btnResetStats.addEventListener("click", () => {
        if(confirm("Are you sure you want to reset all leaderboard stats?")) {
            stats = { xWins: 0, oWins: 0, draws: 0, totalGames: 0 };
            saveStats();
            updateStatsDisplay();
        }
    });
    
    btnPvp.addEventListener("click", () => {
        vsAI = false;
        btnPvp.classList.add('active');
        btnAi.classList.remove('active');
        labelPlayerO.textContent = "Player O";
        restartGame();
    });

    btnAi.addEventListener("click", () => {
        vsAI = true;
        btnAi.classList.add('active');
        btnPvp.classList.remove('active');
        labelPlayerO.textContent = "Player O (AI)";
        restartGame();
    });

    statusText.textContent = `Player ${currentPlayer}'s Turn`;
    statusText.className = 'status x-turn';
    running = true;

    document.addEventListener('mousemove', handleMouseMove);
}

function updateStatsDisplay() {
    scoreXEl.textContent = stats.xWins;
    scoreOEl.textContent = stats.oWins;
    scoreDrawsEl.textContent = stats.draws;
    statTotalEl.textContent = stats.totalGames;
    
    let winRate = 0;
    if(stats.totalGames > 0) {
        winRate = Math.round((stats.xWins / stats.totalGames) * 100);
    }
    statWinrateEl.textContent = `${winRate}%`;
}

function saveStats() {
    localStorage.setItem('ticTacToeStats', JSON.stringify(stats));
}

function handleMouseMove(e) {
    if(!running || window.innerWidth < 992) return;
    const xAxis = (window.innerWidth / 2 - e.pageX) / 30;
    const yAxis = (window.innerHeight / 2 - e.pageY) / 30;
    board.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg) translateZ(15px)`;
}

function cellClicked(e) {
    const cellIndex = this.getAttribute("data-index");

    if (options[cellIndex] != "" || !running) {
        return;
    }

    updateCell(this, cellIndex);
    checkWinner();

    if (running && vsAI && currentPlayer === "O") {
        setTimeout(aiMove, 600);
    }
}

function updateCell(cell, index) {
    options[index] = currentPlayer;
    cell.innerHTML = `<span>${currentPlayer}</span>`;
    cell.classList.add(currentPlayer.toLowerCase());
}

function changePlayer() {
    currentPlayer = currentPlayer === "X" ? "O" : "X";
    statusText.textContent = `Player ${currentPlayer}'s Turn`;
    statusText.className = `status ${currentPlayer.toLowerCase()}-turn`;
}

function checkWinner() {
    let roundWon = false;
    let winningCells = [];

    for (let i = 0; i < winConditions.length; i++) {
        const condition = winConditions[i];
        const cellA = options[condition[0]];
        const cellB = options[condition[1]];
        const cellC = options[condition[2]];

        if (cellA == "" || cellB == "" || cellC == "") continue;
        if (cellA == cellB && cellB == cellC) {
            roundWon = true;
            winningCells = condition;
            break;
        }
    }

    if (roundWon) {
        statusText.textContent = `Player ${currentPlayer} Wins!`;
        winningCells.forEach(index => {
            cells[index].classList.add('winning-cell');
        });
        running = false;
        
        // Update stats
        stats.totalGames++;
        if(currentPlayer === "X") stats.xWins++;
        else stats.oWins++;
        saveStats();
        updateStatsDisplay();

        setTimeout(() => showModal(`${currentPlayer} Wins!`, currentPlayer.toLowerCase()), 800);
    } else if (!options.includes("")) {
        statusText.textContent = `Draw!`;
        running = false;
        
        // Update stats
        stats.totalGames++;
        stats.draws++;
        saveStats();
        updateStatsDisplay();

        setTimeout(() => showModal("It's a Draw!", "draw"), 800);
    } else {
        changePlayer();
    }
}

function showModal(message, type) {
    modalMessage.textContent = message;
    modalMessage.className = type === 'draw' ? 'draw' : `win-${type}`;
    modal.classList.add('active');
    board.style.transform = `rotateY(0deg) rotateX(0deg) translateZ(0px)`;
}

function restartGame() {
    currentPlayer = "X";
    options = ["", "", "", "", "", "", "", "", ""];
    statusText.textContent = `Player ${currentPlayer}'s Turn`;
    statusText.className = 'status x-turn';
    cells.forEach(cell => {
        cell.innerHTML = "";
        cell.classList.remove("x", "o", "winning-cell");
    });
    modal.classList.remove('active');
    running = true;
    board.style.transform = `rotateY(0deg) rotateX(0deg) translateZ(15px)`;
}

function aiMove() {
    if (!running) return;

    let available = [];
    for (let i = 0; i < options.length; i++) {
        if (options[i] === "") available.push(i);
    }

    if (available.length > 0) {
        let moveIndex = findBestMove('O'); 
        if(moveIndex === -1) moveIndex = findBestMove('X'); 
        if(moveIndex === -1) {
            if(available.includes(4)) moveIndex = 4;
            else {
                const randomIndex = Math.floor(Math.random() * available.length);
                moveIndex = available[randomIndex];
            }
        }

        const cell = document.querySelector(`.cell[data-index="${moveIndex}"]`);
        updateCell(cell, moveIndex);
        checkWinner();
    }
}

function findBestMove(player) {
    for (let i = 0; i < winConditions.length; i++) {
        const [a, b, c] = winConditions[i];
        if (options[a] === player && options[b] === player && options[c] === "") return c;
        if (options[a] === player && options[c] === player && options[b] === "") return b;
        if (options[b] === player && options[c] === player && options[a] === "") return a;
    }
    return -1;
}
