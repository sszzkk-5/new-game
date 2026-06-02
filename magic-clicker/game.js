/**
 * Magic Clicker - ゲームロジック
 */

// ==========================================
// ゲームの初期状態
// ==========================================
const state = {
    mana: 0,            // 現在の保有魔力
    mps: 0.0,           // 1秒あたりの魔力自動生産量 (Mana Per Second)
    lastUpdate: Date.now() // 前回のアップデートタイムスタンプ
};

// ==========================================
// アップグレード（魔法施設）のデータ
// ==========================================
const upgrades = {
    apprentice: {
        id: 'apprentice',
        baseCost: 15,
        cost: 15,
        count: 0,
        mpsValue: 0.1,
        elementId: 'buy-apprentice',
        costElementId: 'cost-apprentice',
        countElementId: 'count-apprentice',
        hasSignaledUnlock: false // 初めて購入可能になった時のフラグ
    },
    cauldron: {
        id: 'cauldron',
        baseCost: 100,
        cost: 100,
        count: 0,
        mpsValue: 1.0,
        elementId: 'buy-cauldron',
        costElementId: 'cost-cauldron',
        countElementId: 'count-cauldron',
        hasSignaledUnlock: false
    },
    grimoire: {
        id: 'grimoire',
        baseCost: 1100,
        cost: 1100,
        count: 0,
        mpsValue: 8.0,
        elementId: 'buy-grimoire',
        costElementId: 'cost-grimoire',
        countElementId: 'count-grimoire',
        hasSignaledUnlock: false
    },
    philosopher: {
        id: 'philosopher',
        baseCost: 12000,
        cost: 12000,
        count: 0,
        mpsValue: 47.0,
        elementId: 'buy-philosopher',
        costElementId: 'cost-philosopher',
        countElementId: 'count-philosopher',
        hasSignaledUnlock: false
    }
};

// ==========================================
// DOM要素の取得
// ==========================================
const crystal = document.getElementById('crystal');
const crystalWrapper = document.getElementById('crystal-wrapper');
const manaCountDisplay = document.getElementById('mana-count');
const mpsCountDisplay = document.getElementById('mps-count');

// ==========================================
// コストスケールロジック
// ==========================================
// クリッカーゲームの王道公式：Cost = BaseCost * 1.15^Count
function calculateCost(baseCost, count) {
    return Math.floor(baseCost * Math.pow(1.15, count));
}

// ==========================================
// 画面更新処理 (UIの再描画)
// ==========================================
function updateUI() {
    // 保有魔力を表示。整数部分はコンマ区切りにする
    // 自動生産中は小数になるため、表示は四捨五入した整数にします
    const displayMana = Math.floor(state.mana);
    manaCountDisplay.textContent = displayMana.toLocaleString('ja-JP');
    
    // MPS（1秒あたりの自動生産量）の表示（小数第1位まで）
    mpsCountDisplay.textContent = state.mps.toFixed(1);

    // 各アップグレードの価格・所持数の更新と、購入ボタンの有効/無効化判定
    for (const key in upgrades) {
        const upgrade = upgrades[key];
        const btn = document.getElementById(upgrade.elementId);
        const costText = document.getElementById(upgrade.costElementId);
        const countText = document.getElementById(upgrade.countElementId);

        // 最新のコストを画面に反映
        costText.textContent = upgrade.cost.toLocaleString('ja-JP');
        countText.textContent = upgrade.count;

        // 購入ボタンの制御
        if (state.mana >= upgrade.cost) {
            btn.removeAttribute('disabled');
            
            // 初めて購入可能になった瞬間に光るフラッシュエフェクトを当てる
            if (!upgrade.hasSignaledUnlock) {
                btn.classList.add('unlockable-flash');
                upgrade.hasSignaledUnlock = true;
                
                // アニメーションが終わったらクラスを外す
                setTimeout(() => {
                    btn.classList.remove('unlockable-flash');
                }, 800);
            }
        } else {
            btn.setAttribute('disabled', 'true');
            // 魔力がコストを下回ったらアンロック通知フラグをリセット（再度溜まったときに光らせるため）
            if (state.mana < upgrade.cost - (upgrade.cost * 0.1)) {
                upgrade.hasSignaledUnlock = false;
            }
        }
    }
}

// ==========================================
// MPS（秒間自動生産量）の再計算
// ==========================================
function recalculateMPS() {
    let totalMPS = 0.0;
    for (const key in upgrades) {
        const upgrade = upgrades[key];
        totalMPS += upgrade.count * upgrade.mpsValue;
    }
    state.mps = totalMPS;
}

// ==========================================
// 魔力の加算＆クリックエフェクト
// ==========================================
function addMana(amount) {
    state.mana += amount;
    updateUI();
}

// クリック時のパーティクル（数字の浮き上がりエフェクト）
function createClickEffect(x, y, amount) {
    const particle = document.createElement('div');
    particle.className = 'mana-particle';
    particle.textContent = `+${amount}`;
    
    // クリスタルの中心部やクリック位置から少しずらして表示
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    
    // アニメーションで左右に散る幅をランダムに設定
    const randomX = (Math.random() - 0.5) * 60; // -30px ~ 30px
    particle.style.setProperty('--move-x', `${randomX}px`);

    crystalWrapper.appendChild(particle);

    // アニメーション終了後にDOMから要素を削除
    setTimeout(() => {
        particle.remove();
    }, 800);
}

// ==========================================
// イベントハンドラ（ユーザーのアクション）
// ==========================================

// クリスタルクリック時の挙動
crystal.addEventListener('click', (event) => {
    const clickPower = 1;
    addMana(clickPower);

    // クリスタル内のクリックされた位置（相対座標）を算出
    const rect = crystalWrapper.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    createClickEffect(x, y, clickPower);
});

// ショップアイテムの購入処理を登録
function setupShop() {
    for (const key in upgrades) {
        const upgrade = upgrades[key];
        const btn = document.getElementById(upgrade.elementId);
        
        btn.addEventListener('click', () => {
            if (state.mana >= upgrade.cost) {
                // コストの支払い
                state.mana -= upgrade.cost;
                
                // 所持数の増加
                upgrade.count++;
                
                // 次のコストの計算
                upgrade.cost = calculateCost(upgrade.baseCost, upgrade.count);
                
                // 生産性の再計算
                recalculateMPS();
                
                // UIの更新
                updateUI();
            }
        });
    }
}

// ==========================================
// ゲームループ（滑らかな自動加算）
// ==========================================
function gameLoop() {
    const now = Date.now();
    const delta = (now - state.lastUpdate) / 1000; // 経過秒数 (小数)
    state.lastUpdate = now;

    // 前回の更新からの経過時間に基づいて魔力を自動加算
    if (state.mps > 0) {
        addMana(state.mps * delta);
    } else {
        // MPSが0でもボタンの活性化チェックのために定期更新
        updateUI();
    }

    // 次のフレームでループを実行
    requestAnimationFrame(gameLoop);
}

// ==========================================
// 初期化
// ==========================================
setupShop();
updateUI();

// 前回のタイムスタンプを設定してループ開始
state.lastUpdate = Date.now();
requestAnimationFrame(gameLoop);
