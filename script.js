const canvas = document.getElementById('wheel');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spin-btn');
const modal = document.getElementById('result-modal');
const closeBtn = document.getElementById('close-modal-btn');
const resultText = document.getElementById('result-text');

// Views
const loginView = document.getElementById('login-view');
const balanceView = document.getElementById('balance-view');
const wheelView = document.getElementById('wheel-view');
const giftsView = document.getElementById('gifts-view');
const reportView = document.getElementById('report-view');

const boxesContainer = document.querySelector('.boxes-container');
const decisionContainer = document.getElementById('decision-container');
const timerDisplay = document.getElementById('timer-display');
const btnChi = document.getElementById('btn-chi');
const btnKhongChi = document.getElementById('btn-khong-chi');
const finalMessage = document.getElementById('final-message');
const turnIndicatorSpan = document.querySelector('#turn-indicator span');
const roundNumberEl = document.getElementById('round-number');
const giftTurnName = document.getElementById('gift-turn-name');

// 2 Players State Management
let players = [];
let currentPlayerIndex = 0;
let roundCount = 1;
// Track who has spun in this round (both must spin to increment round)
let spunThisRound = [false, false];

function createPlayer(name, initialBalance) {
    return {
        name: name,
        initialBalance: initialBalance,
        spent: [],
        earned: [],
        totalSpent: 0,
        totalEarned: 0,
        itemsBought: 0
    };
}

// ─── LOGIN LOGIC ───────────────────────────────────────────
const startGameBtn = document.getElementById('start-game-btn');
const p1Input = document.getElementById('player1-input');
const p2Input = document.getElementById('player2-input');

startGameBtn.addEventListener('click', () => {
    const p1Name = p1Input.value.trim() || 'Người chơi 1';
    const p2Name = p2Input.value.trim() || 'Người chơi 2';

    // Update balance view labels with actual names
    document.getElementById('balance-p1-name').innerText = p1Name;
    document.getElementById('balance-p2-name').innerText = p2Name;

    // Temporarily store names
    window._pendingNames = [p1Name, p2Name];

    loginView.classList.add('view-hidden');
    balanceView.classList.remove('view-hidden');
});

// Allow Enter key on login inputs
[p1Input, p2Input].forEach(inp => {
    inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') startGameBtn.click();
    });
});

// ─── BALANCE VIEW LOGIC (NEW) ──────────────────────────────
const balanceP1Input = document.getElementById('balance-p1-input');
const balanceP2Input = document.getElementById('balance-p2-input');
const confirmBalanceBtn = document.getElementById('confirm-balance-btn');

function formatMoney(num) {
    return num.toLocaleString('vi-VN') + 'đ';
}

function updateBalancePreview(playerNum) {
    const inp = document.getElementById(`balance-p${playerNum}-input`);
    const preview = document.getElementById(`balance-p${playerNum}-preview`).querySelector('span');
    const val = parseInt(inp.value) || 0;
    preview.innerText = formatMoney(val);

    // Color feedback
    if (val >= 2000000) {
        preview.style.color = '#1dd1a1';
    } else if (val >= 500000) {
        preview.style.color = '#ffd700';
    } else {
        preview.style.color = '#e5e5e5';
    }
}

balanceP1Input.addEventListener('input', () => updateBalancePreview(1));
balanceP2Input.addEventListener('input', () => updateBalancePreview(2));

// Quick add buttons
document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const playerNum = btn.dataset.player;
        const amount = parseInt(btn.dataset.amount);
        const inp = document.getElementById(`balance-p${playerNum}-input`);
        const current = parseInt(inp.value) || 0;
        inp.value = current + amount;
        updateBalancePreview(playerNum);

        // Animate button
        btn.style.transform = 'scale(0.92)';
        setTimeout(() => btn.style.transform = '', 150);
    });
});

// Enter key skips balance input (start from 0)
[balanceP1Input, balanceP2Input].forEach(inp => {
    inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') confirmBalanceBtn.click();
    });
});

confirmBalanceBtn.addEventListener('click', () => {
    const [p1Name, p2Name] = window._pendingNames;
    const p1Balance = parseInt(balanceP1Input.value) || 0;
    const p2Balance = parseInt(balanceP2Input.value) || 0;

    players = [
        createPlayer(p1Name, p1Balance),
        createPlayer(p2Name, p2Balance)
    ];
    currentPlayerIndex = 0;
    roundCount = 1;
    spunThisRound = [false, false];

    updateTurnIndicator();
    updateRoundDisplay();

    balanceView.classList.add('view-hidden');
    wheelView.classList.remove('view-hidden');
});

// ─── TURN & ROUND LOGIC ────────────────────────────────────
function updateTurnIndicator() {
    turnIndicatorSpan.innerText = players[currentPlayerIndex].name;
    if (giftTurnName) giftTurnName.innerText = players[currentPlayerIndex].name;
}

function updateRoundDisplay() {
    roundNumberEl.innerText = roundCount;
    // Pulse animation on change
    roundNumberEl.style.transform = 'scale(1.4)';
    setTimeout(() => roundNumberEl.style.transform = 'scale(1)', 300);
}

function switchTurn() {
    // Mark current player as having spun
    spunThisRound[currentPlayerIndex] = true;

    // If both players have spun, increment round counter
    if (spunThisRound[0] && spunThisRound[1]) {
        roundCount++;
        spunThisRound = [false, false];
        updateRoundDisplay();
    }

    currentPlayerIndex = 1 - currentPlayerIndex;
    updateTurnIndicator();
}

// ─── AUDIO ─────────────────────────────────────────────────
let audioCtx;
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playTone(freq, type, duration, vol = 0.1) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function playTick() { playTone(800, 'sine', 0.1, 0.05); }
function playWin() {
    playTone(400, 'sine', 0.2, 0.1);
    setTimeout(() => playTone(500, 'sine', 0.2, 0.1), 100);
    setTimeout(() => playTone(600, 'sine', 0.4, 0.1), 200);
}
function playCash() {
    playTone(1200, 'square', 0.1, 0.05);
    setTimeout(() => playTone(1600, 'square', 0.3, 0.05), 100);
}
function playCancel() { playTone(200, 'sawtooth', 0.3, 0.1); }
function playSpinTick() { playTone(1000, 'triangle', 0.05, 0.02); }

// ─── HELPERS ───────────────────────────────────────────────
function parseAmountStr(amountStr) {
    const numericStr = amountStr.replace(/\./g, '').replace('đ', '').replace('+', '').replace('-', '');
    const num = parseInt(numericStr);
    return isNaN(num) ? 0 : num;
}

// ─── DATA ──────────────────────────────────────────────────
const giftEventsData = [
    { text: 'Trúng vé số độc đắc mini\n+500.000đ', type: 'good' },
    { text: 'Người yêu cũ trả nợ\n+300.000đ', type: 'good' },
    { text: 'Mẹ chuyển khoản "tiết kiệm nhé"\n+500.000đ', type: 'good' },
    { text: 'Moi túi quần trúng kho báu\n+200.000đ', type: 'good' },
    { text: 'Trúng giveaway sống ảo\n+400.000đ', type: 'good' },
    { text: 'Được bao ăn nguyên tuần\n+600.000đ', type: 'good' },
    { text: 'Con nợ hoàn lương\n+400.000đ', type: 'good' },
    { text: 'Xe cán đinh, ví cán nước mắt\n-300.000đ', type: 'bad' },
    { text: 'Điện thoại úp mặt xuống đất\n-700.000đ', type: 'bad' },
    { text: 'Sinh nhật bạn, không đi không được\n-300.000đ', type: 'bad' },
    { text: 'Crush rủ cà phê\n-200.000đ', type: 'bad' },
    { text: 'Shopee lúc 2 giờ sáng\n-350.000đ', type: 'bad' },
    { text: 'Sale 70%, mất 100% lý trí\n-500.000đ', type: 'bad' },
    { text: 'TikTok dụ mua thành công\n-250.000đ', type: 'bad' },
    { text: 'Cuối tháng còn tiền, tự thưởng\n-300.000đ', type: 'bad' }
];

function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

let giftBoxes = shuffle(giftEventsData).map(event => ({
    event: event,
    isOpen: false
}));

const goldColor = '#ffd700';
const darkColors = ['#8b0000', '#1a237e', '#3e2723', '#d84315', '#4a148c', '#004d40'];
function getDarkColor(index) { return darkColors[index % darkColors.length]; }

const initialWheelData = [
    { text: 'Rương Đặc Quyền', fullText: 'Rương Đặc Quyền Bí Mật', color: goldColor, isGift: true },
    { text: 'Trà sữa full topping', fullText: 'Trà sữa full topping giảm từ 79k còn 49k\n49.000đ', color: getDarkColor(0), isGift: false },
    { text: 'Bánh tráng trộn', fullText: 'Bánh tráng trộn "ăn lần cuối trong tuần"\n30.000đ', color: getDarkColor(1), isGift: false },
    { text: 'Cà phê học bài', fullText: 'Cà phê học bài nhưng chủ yếu tám chuyện\n60.000đ', color: getDarkColor(2), isGift: false },
    { text: 'Vé xem phim', fullText: 'Vé xem phim cùng hội bạn thân\n120.000đ', color: getDarkColor(3), isGift: false },

    { text: 'Rương Đặc Quyền', fullText: 'Rương Đặc Quyền Bí Mật', color: goldColor, isGift: true },
    { text: 'Buffet lẩu SV', fullText: 'Buffet lẩu sinh viên giảm 30%\n199.000đ', color: getDarkColor(4), isGift: false },
    { text: 'Combo gà rán', fullText: 'Combo gà rán "ăn để quên deadline"\n150.000đ', color: getDarkColor(5), isGift: false },
    { text: 'Skin game', fullText: 'Skin game giới hạn, mai biến mất\n250.000đ', color: getDarkColor(0), isGift: false },
    { text: 'Gói Netflix', fullText: 'Gói Netflix 1 tháng chia với bạn\n70.000đ', color: getDarkColor(1), isGift: false },

    { text: 'Rương Đặc Quyền', fullText: 'Rương Đặc Quyền Bí Mật', color: goldColor, isGift: true },
    { text: 'Áo local brand', fullText: 'Áo local brand Flash Sale còn 299k\n299.000đ', color: getDarkColor(2), isGift: false },
    { text: 'Móc khóa capybara', fullText: 'Móc khóa capybara chữa lành tâm hồn\n80.000đ', color: getDarkColor(3), isGift: false },
    { text: 'Tai nghe mới', fullText: 'Tai nghe mới dù cái cũ chỉ rè một bên\n450.000đ', color: getDarkColor(4), isGift: false },
    { text: 'Ly nước TikTok', fullText: 'Ly nước hot TikTok, mua để chụp hình\n85.000đ', color: getDarkColor(5), isGift: false },

    { text: 'Rương Đặc Quyền', fullText: 'Rương Đặc Quyền Bí Mật', color: goldColor, isGift: true },
    { text: 'Vé concert', fullText: 'Vé concert ca sĩ yêu thích, năm sau chưa chắc có\n700.000đ', color: getDarkColor(0), isGift: false },
    { text: 'Đôi giày sale', fullText: 'Đôi giày giảm từ 1,2 triệu còn 699k\n699.000đ', color: getDarkColor(1), isGift: false },
    { text: 'Vé du lịch', fullText: 'Vé du lịch cuối tuần cùng hội bạn\n900.000đ', color: getDarkColor(2), isGift: false },
    { text: 'Quà sinh nhật', fullText: 'Quà sinh nhật cho bạn thân "không tặng ngại lắm"\n250.000đ', color: getDarkColor(3), isGift: false },

    { text: 'Rương Đặc Quyền', fullText: 'Rương Đặc Quyền Bí Mật', color: goldColor, isGift: true },
    { text: 'Áo đôi', fullText: 'Áo đôi với người yêu, tương lai tính sau\n300.000đ', color: getDarkColor(4), isGift: false },
    { text: 'Bộ ảnh sống ảo', fullText: 'Bộ ảnh sống ảo 100 like đầu tiên\n180.000đ', color: getDarkColor(5), isGift: false },
    { text: 'Đồ ăn khuya', fullText: 'Đồ ăn khuya "ăn xong hứa mai giảm cân"\n100.000đ', color: getDarkColor(0), isGift: false },
    { text: 'Bình giữ nhiệt', fullText: 'Bình giữ nhiệt "uống nước cho healthy nhưng chủ yếu để chụp hình"\n200.000đ', color: getDarkColor(1), isGift: false },
    { text: 'Album idol ngắm', fullText: 'Album idol, mua về ngắm chứ không mở\n350.000đ', color: getDarkColor(2), isGift: false },
    { text: 'Thẻ gym 2 buổi', fullText: 'Thẻ gym 1 tháng, đi được đúng 2 buổi\n400.000đ', color: getDarkColor(3), isGift: false },
    { text: 'Workshop chữa lành', fullText: 'Workshop chữa lành sau khi xem số dư tài khoản\n200.000đ', color: getDarkColor(4), isGift: false },
    { text: 'Data 5G TikTok', fullText: 'Data 5G để thức tới 2 giờ sáng lướt TikTok\n100.000đ', color: getDarkColor(5), isGift: false },
    { text: 'Vé photobooth', fullText: 'Vé photobooth, ảnh đẹp 10 phút vui 10 năm\n120.000đ', color: getDarkColor(0), isGift: false },
    { text: 'Blind box vô đáy', fullText: 'Mô hình blind box, mở hộp xong vẫn muốn mua tiếp\n250.000đ', color: getDarkColor(1), isGift: false }
];

let wheelData = [...initialWheelData];

// ─── WHEEL DRAWING ─────────────────────────────────────────
function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const numSegments = wheelData.length;
    if (numSegments === 0) return;

    const arc = 2 * Math.PI / numSegments;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2;

    for (let i = 0; i < numSegments; i++) {
        const angle = i * arc;

        ctx.beginPath();
        ctx.fillStyle = wheelData[i].color;
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, angle, angle + arc, false);
        ctx.lineTo(centerX, centerY);
        ctx.fill();

        ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(angle + arc / 2);

        ctx.textAlign = 'right';
        ctx.fillStyle = wheelData[i].isGift ? '#111' : '#e5e5e5';
        ctx.font = '500 9.5px Montserrat, sans-serif';

        ctx.shadowColor = wheelData[i].isGift ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;

        const text = wheelData[i].text;
        if (text.includes(' ') && text.length > 13) {
            const parts = text.split(' ');
            const mid = Math.floor(parts.length / 2);
            ctx.fillText(parts.slice(0, mid).join(' '), radius - 30, -5);
            ctx.fillText(parts.slice(mid).join(' '), radius - 30, 7);
        } else {
            ctx.fillText(text, radius - 30, 3);
        }
        ctx.restore();
    }

    // Draw inner rivets near the border
    ctx.fillStyle = '#b8860b';
    for (let j = 0; j < 24; j++) {
        const rivetAngle = j * (Math.PI / 12);
        const rivetX = centerX + (radius - 8) * Math.cos(rivetAngle);
        const rivetY = centerY + (radius - 8) * Math.sin(rivetAngle);
        ctx.beginPath();
        ctx.arc(rivetX, rivetY, 3, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

document.fonts.ready.then(() => drawWheel());
setTimeout(drawWheel, 500);
drawWheel();

// ─── SPIN LOGIC ────────────────────────────────────────────
let currentRotation = 0;
let isSpinning = false;
let spinInterval;
let lastLandedIndex = -1;

spinBtn.addEventListener('click', () => {
    if (isSpinning) return;
    if (wheelData.length === 0) return;
    isSpinning = true;
    initAudio();

    const randomSpin = Math.floor(Math.random() * 360) + 360 * 7;
    currentRotation += randomSpin;

    canvas.style.transform = `rotate(${currentRotation}deg)`;

    let ticks = 0;
    spinInterval = setInterval(() => {
        playSpinTick();
        ticks++;
        if (ticks > 30) clearInterval(spinInterval);
    }, 150);

    setTimeout(() => {
        clearInterval(spinInterval);
        isSpinning = false;

        const numSegments = wheelData.length;
        const normalizedRotation = currentRotation % 360;
        const pointerAngle = (270 - normalizedRotation + 360) % 360;
        const segmentDegree = 360 / numSegments;
        const winningIndex = Math.floor(pointerAngle / segmentDegree);

        lastLandedIndex = winningIndex;
        handleWheelResult(wheelData[winningIndex]);
    }, 6000);
});

// ─── RESULT HANDLING ───────────────────────────────────────
let countdownTimer = null;
let currentAmountStr = "";
let currentItemText = "";

function handleWheelResult(item) {
    if (item.isGift) {
        wheelView.classList.add('view-hidden');
        giftsView.classList.remove('view-hidden');
        updateTurnIndicator(); // update gift turn name too
        renderGiftBoxes();
    } else {
        const match = item.fullText.match(/(\d+[.,]?\d*đ)/);
        currentAmountStr = match ? match[1] : '0đ';
        currentItemText = item.fullText.split('\n')[0];

        resultText.innerHTML = item.fullText.replace('\n', '<br>');
        resultText.style.color = '#e5e5e5';

        showDecisionModal();
    }
}

// ─── GIFT BOXES ────────────────────────────────────────────
function renderGiftBoxes() {
    boxesContainer.innerHTML = '';
    const allOpen = giftBoxes.every(b => b.isOpen);
    giftBoxes.forEach((boxObj, index) => {
        const box = document.createElement('div');
        box.className = 'gift-box ' + (boxObj.isOpen ? 'opened' : '');

        if (boxObj.isOpen) {
            box.innerHTML = '<div class="icon">⚜️</div><div class="status">Đã mở</div>';
        } else {
            box.innerHTML = '<div class="icon">👑</div>';
            box.addEventListener('click', () => openGiftBox(index, box));
        }
        boxesContainer.appendChild(box);
    });
}

function openGiftBox(index, boxElement) {
    initAudio();
    const boxObj = giftBoxes[index];
    boxObj.isOpen = true;

    boxElement.classList.add('opened');
    boxElement.innerHTML = '<div class="icon">⚜️</div><div class="status">Đã mở</div>';
    boxElement.style.pointerEvents = 'none';

    setTimeout(() => {
        const event = boxObj.event;
        resultText.innerHTML = event.text.replace('\n', '<br>');

        const match = event.text.match(/(\d+[.,]?\d*đ)/);
        const amountStr = match ? match[1] : '0đ';
        const itemName = event.text.split('\n')[0];
        const numValue = parseAmountStr(amountStr);

        const currentPlayer = players[currentPlayerIndex];

        if (event.type === 'good') {
            resultText.style.color = '#d4af37';
            playWin();
            finalMessage.className = 'final-good';
            finalMessage.innerText = 'Đặc quyền đã được kích hoạt!';

            currentPlayer.earned.push({ name: itemName, amount: amountStr });
            currentPlayer.totalEarned += numValue;
        } else {
            resultText.style.color = '#ff4757';
            playCancel();
            finalMessage.className = 'final-spent';
            finalMessage.innerText = 'Rất tiếc, vận may chưa mỉm cười!';

            currentPlayer.spent.push({ name: itemName, amount: amountStr });
            currentPlayer.totalSpent += numValue;
        }

        decisionContainer.classList.add('hidden');
        finalMessage.classList.remove('hidden');
        closeBtn.classList.remove('hidden');
        modal.classList.remove('hidden');
    }, 400);
}

// ─── DECISION MODAL ────────────────────────────────────────
function showDecisionModal() {
    modal.classList.remove('hidden');
    decisionContainer.classList.remove('hidden');
    finalMessage.classList.add('hidden');
    closeBtn.classList.add('hidden');

    let time = 15;
    timerDisplay.innerText = time;
    timerDisplay.style.transform = 'scale(1)';

    if (countdownTimer) clearInterval(countdownTimer);

    countdownTimer = setInterval(() => {
        time--;
        timerDisplay.innerText = time;
        timerDisplay.style.transform = `scale(${1 + (15 - time) * 0.03})`;
        playTick();

        if (time <= 0) {
            clearInterval(countdownTimer);
            executeChoice(false);
        }
    }, 1000);
}

function executeChoice(isSpend) {
    if (countdownTimer) clearInterval(countdownTimer);
    decisionContainer.classList.add('hidden');
    finalMessage.classList.remove('hidden');
    closeBtn.classList.remove('hidden');

    const currentPlayer = players[currentPlayerIndex];

    if (isSpend) {
        playCash();
        finalMessage.innerText = `Bạn bị trừ ${currentAmountStr}`;
        finalMessage.className = 'final-spent';

        currentPlayer.spent.push({ name: currentItemText, amount: currentAmountStr });
        currentPlayer.totalSpent += parseAmountStr(currentAmountStr);
        currentPlayer.itemsBought += 1;
    } else {
        playCancel();
        finalMessage.innerText = 'Quyết định từ chối thành công!';
        finalMessage.className = 'final-saved';
    }
}

btnChi.addEventListener('click', () => executeChoice(true));
btnKhongChi.addEventListener('click', () => executeChoice(false));

closeBtn.addEventListener('click', () => {
    modal.classList.add('hidden');

    // Handle slice removal (only normal items)
    if (lastLandedIndex !== -1 && !wheelData[lastLandedIndex].isGift) {
        wheelData.splice(lastLandedIndex, 1);
        drawWheel();
    }
    lastLandedIndex = -1;

    // Switch turns (increments round if both have spun)
    switchTurn();

    if (!giftsView.classList.contains('view-hidden')) {
        giftsView.classList.add('view-hidden');
        wheelView.classList.remove('view-hidden');
    }
});

// ─── GIFTS VIEW ACTIONS ────────────────────────────────────
// Back to wheel (without spending a turn)
document.getElementById('gifts-back-btn').addEventListener('click', () => {
    giftsView.classList.add('view-hidden');
    wheelView.classList.remove('view-hidden');
});

// End game & report from gifts view
document.getElementById('gifts-report-btn').addEventListener('click', () => {
    giftsView.classList.add('view-hidden');
    generateReport();
    reportView.classList.remove('view-hidden');
});

// ─── REPORT SYSTEM ─────────────────────────────────────────
const viewReportBtn = document.getElementById('view-report-btn');
const restartGameBtn = document.getElementById('restart-game-btn');

viewReportBtn.addEventListener('click', () => {
    wheelView.classList.add('view-hidden');
    generateReport();
    reportView.classList.remove('view-hidden');
});

function generateReportForPlayer(player, containerId) {
    const container = document.getElementById(containerId);
    container.querySelector('.report-player-name').innerText = player.name;

    // Initial balance
    container.querySelector('.initial-balance').innerText = formatMoney(player.initialBalance);

    const earnedList = container.querySelector('.earned-list');
    earnedList.innerHTML = '';
    if (player.earned.length === 0) {
        earnedList.innerHTML = '<li><span style="color:#888;">Chưa có khoản thu nào</span></li>';
    } else {
        player.earned.forEach(item => {
            earnedList.innerHTML += `<li><span>${item.name}</span> <span style="color:#d4af37;">+${item.amount}</span></li>`;
        });
    }
    container.querySelector('.total-earned').innerText = formatMoney(player.totalEarned);

    const spentList = container.querySelector('.spent-list');
    spentList.innerHTML = '';
    if (player.spent.length === 0) {
        spentList.innerHTML = '<li><span style="color:#888;">Chưa phát sinh chi tiêu</span></li>';
    } else {
        player.spent.forEach(item => {
            spentList.innerHTML += `<li><span>${item.name}</span> <span style="color:#ff4757;">-${item.amount}</span></li>`;
        });
    }
    container.querySelector('.total-spent').innerText = formatMoney(player.totalSpent);
    container.querySelector('.spent-count').innerText = player.itemsBought;

    // Final balance = initial + earned - spent
    const finalBal = player.initialBalance + player.totalEarned - player.totalSpent;
    const finalBalEl = container.querySelector('.final-balance');
    finalBalEl.innerText = formatMoney(finalBal);
    if (finalBal >= 0) {
        finalBalEl.style.color = '#1dd1a1';
    } else {
        finalBalEl.style.color = '#ff4757';
    }

    const evaluationText = container.querySelector('.evaluation-text');
    const spent = player.totalSpent;

    if (spent >= 1500000) {
        evaluationText.innerText = "💸 Bậc thầy tiêu hoang!";
        evaluationText.style.color = "#ff4757";
    } else if (spent >= 500000) {
        evaluationText.innerText = "✨ Dân chơi hệ tận hưởng!";
        evaluationText.style.color = "#d4af37";
    } else if (spent > 0) {
        evaluationText.innerText = "🛡️ Chuyên gia phòng thủ!";
        evaluationText.style.color = "#e5e5e5";
    } else {
        evaluationText.innerText = "👑 Chiến thần giữ của!";
        evaluationText.style.color = "#1dd1a1";
    }
}

function generateReport() {
    generateReportForPlayer(players[0], 'report-p1');
    generateReportForPlayer(players[1], 'report-p2');

    const winnerAnnouncement = document.getElementById('winner-announcement');
    const p1Spent = players[0].totalSpent;
    const p2Spent = players[1].totalSpent;

    if (p1Spent > p2Spent) {
        winnerAnnouncement.innerHTML = `Danh hiệu "Thái Thượng Hoàng Tiêu Hoang" thuộc về:<br> <span>${players[0].name}</span>`;
    } else if (p2Spent > p1Spent) {
        winnerAnnouncement.innerHTML = `Danh hiệu "Thái Thượng Hoàng Tiêu Hoang" thuộc về:<br> <span>${players[1].name}</span>`;
    } else {
        if (p1Spent === 0) {
            winnerAnnouncement.innerHTML = `Kỳ phùng địch thủ! Cả hai đều là <span>Chiến thần giữ của!</span>`;
        } else {
            winnerAnnouncement.innerHTML = `Bất phân thắng bại! Cả hai đều <span>Đồng hạng tiêu hoang!</span>`;
        }
    }
}

// ─── RESTART ───────────────────────────────────────────────
restartGameBtn.addEventListener('click', () => {
    // Reset inputs
    p1Input.value = '';
    p2Input.value = '';
    balanceP1Input.value = '';
    balanceP2Input.value = '';
    document.getElementById('balance-p1-preview').querySelector('span').innerText = '0đ';
    document.getElementById('balance-p2-preview').querySelector('span').innerText = '0đ';

    // Reset round
    roundCount = 1;
    spunThisRound = [false, false];

    // Reset gifts
    giftBoxes = shuffle(giftEventsData).map(event => ({ event: event, isOpen: false }));
    renderGiftBoxes();

    // Reset wheel
    wheelData = [...initialWheelData];
    currentRotation = 0;
    canvas.style.transform = 'rotate(0deg)';
    canvas.style.transition = 'none';
    setTimeout(() => { canvas.style.transition = ''; }, 50);
    drawWheel();

    reportView.classList.add('view-hidden');
    loginView.classList.remove('view-hidden');
});
