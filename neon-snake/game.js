/**
 * Neon Snake - ゲームロジック
 */

// ==========================================
// キャンバスとコンテキストの設定
// ==========================================
const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');

const gridCount = 20; // 20 x 20 グリッド
const gridSize = canvas.width / gridCount; // 1マスのピクセルサイズ (20px)

// ==========================================
// ゲームの状態変数
// ==========================================
let snake = [];
let food = { x: 0, y: 0 };
let dx = 1;  // 現在の横方向の移動量 (1 = 右, -1 = 左)
let dy = 0;  // 現在の縦方向の移動量 (1 = 下, -1 = 上)
let nextDx = 1; // 次のフレームで適用する方向
let nextDy = 0;
let score = 0;
let highScore = localStorage.getItem('neon-snake-high-score') || 0;
let gameSpeed = 50; // 移動速度（ミリ秒単位、値が小さいほど速い）
let isGameRunning = false;
let isGameOver = false;
let gameLoopTimeoutId = null;

// ==========================================
// DOM要素の取得
// ==========================================
const currentScoreDisplay = document.getElementById('current-score');
const highScoreDisplay = document.getElementById('high-score');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreDisplay = document.getElementById('final-score');

const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

// ==========================================
// ハイスコアの初期表示
// ==========================================
highScoreDisplay.textContent = String(highScore).padStart(3, '0');

// ==========================================
// ゲームの初期化
// ==========================================
function initGame() {
    // スネークの初期配置（頭が中央、体は左に伸びる）
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];

    // 初期進行方向（右）
    dx = 1;
    dy = 0;
    nextDx = 1;
    nextDy = 0;

    score = 0;
    gameSpeed = 110;
    isGameOver = false;

    updateScoreUI();
    placeFood();

    // スクリーン表示の制御
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
}

// ==========================================
// エサのランダム配置
// ==========================================
function placeFood() {
    let foodX, foodY;
    let isCoordOnSnake = true;

    // スネークの体と重ならない座標を探索
    while (isCoordOnSnake) {
        foodX = Math.floor(Math.random() * gridCount);
        foodY = Math.floor(Math.random() * gridCount);

        // ヘビの体の中に座標が含まれているか確認
        isCoordOnSnake = snake.some(segment => segment.x === foodX && segment.y === foodY);
    }

    food = { x: foodX, y: foodY };
}

// ==========================================
// スコアUIの更新
// ==========================================
function updateScoreUI() {
    currentScoreDisplay.textContent = String(score).padStart(3, '0');
    highScoreDisplay.textContent = String(highScore).padStart(3, '0');
}

// ==========================================
// 描画ロジック (Canvas)
// ==========================================
function draw() {
    // 1. キャンバスのクリア（ネオンブラック）
    ctx.fillStyle = '#020205';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. 背景の薄いサイバーグリッドを描画
    ctx.shadowBlur = 0; // グリッド線は発光させない
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= gridCount; i++) {
        // 縦線
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();

        // 横線
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }

    // 3. エサの描画 (ネオンピンクの脈動する球体)
    const foodRadius = gridSize / 2 - 2;
    const foodCenterX = food.x * gridSize + gridSize / 2;
    const foodCenterY = food.y * gridSize + gridSize / 2;

    // エサの光彩効果を設定
    ctx.shadowColor = '#FF0055';
    // 脈動感を出すために時間経過で少し発光幅を変化させる
    const pulseRadius = 10 + Math.sin(Date.now() / 150) * 3;
    ctx.shadowBlur = pulseRadius;
    ctx.fillStyle = '#FF0055';

    ctx.beginPath();
    ctx.arc(foodCenterX, foodCenterY, foodRadius, 0, Math.PI * 2);
    ctx.fill();

    // 内側のハイライト
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(foodCenterX - 2, foodCenterY - 2, foodRadius / 3, 0, Math.PI * 2);
    ctx.fill();

    // 4. スネークの描画 (頭から尻尾にかけてグラデーションするネオングリーン)
    snake.forEach((segment, index) => {
        const isHead = index === 0;

        // 頭と体で発光カラーを微調整
        ctx.shadowColor = isHead ? '#00FF66' : '#00F0FF';
        ctx.shadowBlur = 8;

        // グラデーション効果
        if (isHead) {
            ctx.fillStyle = '#00FF66';
        } else {
            // 尻尾に近づくにつれてネオングリーンからシアンへ、そして少し暗く変化
            const ratio = index / snake.length;
            ctx.fillStyle = `rgb(0, ${Math.floor(255 - 100 * ratio)}, ${Math.floor(100 + 155 * ratio)})`;
        }

        // マスより少しだけ小さく描いて、節と節の間に隙間を作る
        const sizeOffset = 1.5;
        const x = segment.x * gridSize + sizeOffset;
        const y = segment.y * gridSize + sizeOffset;
        const w = gridSize - sizeOffset * 2;
        const h = gridSize - sizeOffset * 2;

        // 角丸の四角形で描画
        drawRoundedRect(ctx, x, y, w, h, isHead ? 6 : 4);

        // 頭の部分には目を描く
        if (isHead) {
            ctx.shadowBlur = 0; // 目は発光させない
            ctx.fillStyle = '#000';

            // 進行方向に応じて目の位置を調整
            let eyeX1, eyeY1, eyeX2, eyeY2;
            const eyeSize = 3;
            const eyeOffset = 5;

            if (dx === 1) { // 右向き
                eyeX1 = x + w - eyeOffset; eyeY1 = y + eyeOffset;
                eyeX2 = x + w - eyeOffset; eyeY2 = y + h - eyeOffset;
            } else if (dx === -1) { // 左向き
                eyeX1 = x + eyeOffset; eyeY1 = y + eyeOffset;
                eyeX2 = x + eyeOffset; eyeY2 = y + h - eyeOffset;
            } else if (dy === 1) { // 下向き
                eyeX1 = x + eyeOffset; eyeY1 = y + h - eyeOffset;
                eyeX2 = x + w - eyeOffset; eyeY2 = y + h - eyeOffset;
            } else { // 上向き
                eyeX1 = x + eyeOffset; eyeY1 = y + eyeOffset;
                eyeX2 = x + w - eyeOffset; eyeY2 = y + eyeOffset;
            }

            ctx.beginPath();
            ctx.arc(eyeX1, eyeY1, eyeSize / 2, 0, Math.PI * 2);
            ctx.arc(eyeX2, eyeY2, eyeSize / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}

// 角丸四角形を描画するユーティリティ関数
function drawRoundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.quadraticCurveTo(x + width, y, x + width, y + radius);
    context.lineTo(x + width, y + height - radius);
    context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    context.lineTo(x + radius, y + height - radius);
    context.quadraticCurveTo(x, y + height, x, y + height - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
    context.fill();
}

// ==========================================
// 更新ロジック（スネークの移動・衝突検知）
// ==========================================
function update() {
    if (isGameOver) return;

    // 次の方向を適用（キー入力の折り返し防止がここで確定する）
    dx = nextDx;
    dy = nextDy;

    // 新しい頭の座標を計算
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // 1. 壁との衝突判定
    if (head.x < 0 || head.x >= gridCount || head.y < 0 || head.y >= gridCount) {
        triggerGameOver();
        return;
    }

    // 2. 自分の体との衝突判定
    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            triggerGameOver();
            return;
        }
    }

    // スネークの移動：新しい頭を配列の先頭に追加
    snake.unshift(head);

    // 3. エサの摂取判定
    if (head.x === food.x && head.y === food.y) {
        // スコア加算
        score += 10;

        // ハイスコアの更新
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('neon-snake-high-score', highScore);
        }

        updateScoreUI();
        placeFood();

        // エサを食べると少しだけ移動スピードが上がる（難易度の上昇）
        if (gameSpeed > 60) {
            gameSpeed -= 1.5;
        }
    } else {
        // エサを食べていなければ、一番古い尻尾を切り取る（＝前進）
        snake.pop();
    }
}

// ==========================================
// ゲームオーバー処理
// ==========================================
function triggerGameOver() {
    isGameOver = true;
    isGameRunning = false;
    clearTimeout(gameLoopTimeoutId);

    // スコア最終表示
    finalScoreDisplay.textContent = score;

    // ゲームオーバー画面を表示
    gameOverScreen.classList.remove('hidden');
}

// ==========================================
// メインゲームループ
// ==========================================
function gameLoop() {
    if (isGameOver) return;

    update();
    draw();

    // 設定された速度（ミリ秒）ごとに再実行
    gameLoopTimeoutId = setTimeout(gameLoop, gameSpeed);
}

// ==========================================
// 入力（操作）制御
// ==========================================

// 進行方向の変更リクエスト（反対方向への急旋回を防ぐロジック）
function changeDirection(direction) {
    if (isGameOver || !isGameRunning) return;

    switch (direction) {
        case 'UP':
            if (dy === 0) { // 現在横に動いている時のみ縦に方向転換可能
                nextDx = 0;
                nextDy = -1;
            }
            break;
        case 'DOWN':
            if (dy === 0) {
                nextDx = 0;
                nextDy = 1;
            }
            break;
        case 'LEFT':
            if (dx === 0) { // 現在縦に動いている時のみ横に方向転換可能
                nextDx = -1;
                nextDy = 0;
            }
            break;
        case 'RIGHT':
            if (dx === 0) {
                nextDx = 1;
                nextDy = 0;
            }
            break;
    }
}

// 1. キーボード操作
document.addEventListener('keydown', (event) => {
    // 矢印キーまたはWASD
    switch (event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            changeDirection('UP');
            event.preventDefault(); // 画面スクロールを防止
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            changeDirection('DOWN');
            event.preventDefault();
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            changeDirection('LEFT');
            event.preventDefault();
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            changeDirection('RIGHT');
            event.preventDefault();
            break;
    }
});

// 2. 画面上のバーチャルボタン操作（スマホ・タッチ対応）
const buttons = {
    'ctrl-up': 'UP',
    'ctrl-down': 'DOWN',
    'ctrl-left': 'LEFT',
    'ctrl-right': 'RIGHT'
};

for (const id in buttons) {
    const el = document.getElementById(id);
    const direction = buttons[id];

    // タッチデバイスとマウス両方に対応
    const handlePress = (e) => {
        changeDirection(direction);
        e.preventDefault(); // タップ時の不要な選択などのブラウザ挙動をカット
    };

    el.addEventListener('mousedown', handlePress);
    el.addEventListener('touchstart', handlePress, { passive: false });
}

// ==========================================
// ボタンのクリックイベント（起動、再起動）
// ==========================================

// スタートボタン
startBtn.addEventListener('click', () => {
    initGame();
    isGameRunning = true;
    gameLoop();
});

// リスタートボタン（ゲームオーバー後）
restartBtn.addEventListener('click', () => {
    initGame();
    isGameRunning = true;
    gameLoop();
});

// 初期画面の描画（スタート画面の後ろに仮のマップを薄く描く）
draw();
