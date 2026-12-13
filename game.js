// --- 1. СОСТОЯНИЕ ИГРЫ ---
const state = {
    money: 10,
    water: 5,
    maxWater: 5,
    maxStock: 15,

    eggs: 0,
    powder: 0,
    cakes: 0,
    prices: { egg: 5, powder: 12, cake: 25 },

    // Постройка заводов
    factories: {
        sepBuilt: false,
        sepBuildCost: 75,
        bakeryBuilt: false,
        bakeryBuildCost: 140
    },

    // Уровни улучшений (макс. 5)
    upgrades: {
        stock:   { level: 1, max: 5, cost: 80 },
        chicken: { level: 1, max: 5, cost: 120 },
        sep:     { level: 1, max: 5, cost: 100 },
        bakery:  { level: 1, max: 5, cost: 150 },
        water:   { level: 1, max: 5, cost: 60 }
    },

    // Автоматизация
    auto: {
        collect: { bought: false, cost: 180 },
        sep:     { bought: false, cost: 250 },
        bakery:  { bought: false, cost: 350 },
        water:   { bought: false, cost: 220 }
    },

    separatorProgress: 0,
    separatorActive: false,
    separatorBatch: 0,

    bakeryProgress: 0,
    bakeryActive: false,
    bakeryBatch: 0,

    grassList: [],
    chickens: [],
    eggsOnGround: [] // { x, y, amount, el }
};

const fieldEl = document.getElementById('field');
const moneyEl = document.getElementById('money');
const waterEl = document.getElementById('water');
const stockCountEl = document.getElementById('stock-count');
const eggsCountEl = document.getElementById('eggs-count');
const powderCountEl = document.getElementById('powder-count');
const cakesCountEl = document.getElementById('cakes-count');
const sellProfitEl = document.getElementById('sell-profit');

const btnWell = document.getElementById('btn-well');
const btnBuyChicken = document.getElementById('btn-buy-chicken');
const btnSell = document.getElementById('btn-sell');
const btnSeparator = document.getElementById('btn-separator');
const btnBakery = document.getElementById('btn-bakery');
const sepLabelEl = document.getElementById('sep-label');
const bakeLabelEl = document.getElementById('bake-label');
const sepProgressEl = document.getElementById('sep-progress');
const bakeProgressEl = document.getElementById('bake-progress');

const upgStockBtn = document.getElementById('upg-stock');
const upgChickenBtn = document.getElementById('upg-chicken');
const upgSepBtn = document.getElementById('upg-sep');
const upgBakeryBtn = document.getElementById('upg-bakery');
const upgWaterBtn = document.getElementById('upg-water');

const autoCollectBtn = document.getElementById('auto-collect');
const autoSepBtn = document.getElementById('auto-sep');
const autoBakeryBtn = document.getElementById('auto-bakery');
const autoWaterBtn = document.getElementById('auto-water');

function getTotalStock() {
    return state.eggs
         + state.powder
         + state.cakes
         + state.separatorBatch
         + state.bakeryBatch;
}

function getSellProfit() {
    return state.eggs * state.prices.egg
         + state.powder * state.prices.powder
         + state.cakes * state.prices.cake;
}

// --- 2. ОБНОВЛЕНИЕ ИНТЕРФЕЙСА ---
function updateUI() {
    moneyEl.textContent = state.money;
    waterEl.textContent = `${state.water}/${state.maxWater}`;
    stockCountEl.textContent = `${getTotalStock()}/${state.maxStock}`;

    eggsCountEl.textContent = state.eggs;
    powderCountEl.textContent = state.powder;
    cakesCountEl.textContent = state.cakes;
    sellProfitEl.textContent = getSellProfit();

    // Улучшения склада и кур
    updateUpgradeButton(upgStockBtn, '📦 Склад', state.upgrades.stock, true);
    updateUpgradeButton(upgChickenBtn, '🐔 Куры', state.upgrades.chicken, true);
    updateUpgradeButton(upgSepBtn, '🥣 Сепар.', state.upgrades.sep, state.factories.sepBuilt);
    updateUpgradeButton(upgBakeryBtn, '🎂 Пекар.', state.upgrades.bakery, state.factories.bakeryBuilt);
    updateUpgradeButton(upgWaterBtn, '💧 Лейка', state.upgrades.water, true);

    // Автоматизация
    updateAutoButton(autoCollectBtn, '🧲 Авто-сбор', state.auto.collect, true);
    updateAutoButton(autoSepBtn, '⚙️ Авто-сепар.', state.auto.sep, state.factories.sepBuilt);
    updateAutoButton(autoBakeryBtn, '🤖 Авто-пекар.', state.auto.bakery, state.factories.bakeryBuilt);
    updateAutoButton(autoWaterBtn, '🚿 Полив', state.auto.water, true);

    // Сепаратор (постройка или работа)
    if (!state.factories.sepBuilt) {
        btnSeparator.classList.add('unbuilt');
        sepLabelEl.textContent = `🏗️ Построить Сепаратор (${state.factories.sepBuildCost}💰)`;
        btnSeparator.disabled = state.money < state.factories.sepBuildCost;
    } else {
        btnSeparator.classList.remove('unbuilt');
        const sepLvl = state.upgrades.sep.level;
        sepLabelEl.textContent = `🥣 Сепаратор (до ${sepLvl}🥚 → ${sepLvl}🥣)`;
        btnSeparator.disabled = state.separatorActive || state.eggs < 1;
    }

    // Пекарня (постройка или работа)
    if (!state.factories.bakeryBuilt) {
        btnBakery.classList.add('unbuilt');
        bakeLabelEl.textContent = `🏗️ Построить Пекарню (${state.factories.bakeryBuildCost}💰)`;
        btnBakery.disabled = state.money < state.factories.bakeryBuildCost;
    } else {
        btnBakery.classList.remove('unbuilt');
        const bakeLvl = state.upgrades.bakery.level;
        bakeLabelEl.textContent = `🎂 Пекарня (до ${bakeLvl}🥣 → ${bakeLvl}🎂)`;
        btnBakery.disabled = state.bakeryActive || state.powder < 1;
    }

    btnWell.disabled = state.money < 10 || state.water >= state.maxWater;
    btnBuyChicken.disabled = state.money < 50;
    btnSell.disabled = getTotalStock() === 0;

    sepProgressEl.style.width = `${state.separatorProgress}%`;
    bakeProgressEl.style.width = `${state.bakeryProgress}%`;
}

function updateUpgradeButton(btn, title, upg, unlocked) {
    if (!unlocked) {
        btn.innerHTML = `${title}<br><span>Закрыто</span>`;
        btn.disabled = true;
    } else if (upg.level >= upg.max) {
        btn.innerHTML = `${title} MAX<br><span>Готово</span>`;
        btn.disabled = true;
    } else {
        btn.innerHTML = `${title} ур.${upg.level}<br><span>${upg.cost}💰</span>`;
        btn.disabled = state.money < upg.cost;
    }
}

function updateAutoButton(btn, title, autoObj, unlocked) {
    if (autoObj.bought) {
        btn.classList.add('bought');
        btn.innerHTML = `${title}<br><span>ВКЛ ✔</span>`;
        btn.disabled = true;
    } else if (!unlocked) {
        btn.innerHTML = `${title}<br><span>Нужен завод</span>`;
        btn.disabled = true;
    } else {
        btn.innerHTML = `${title}<br><span>${autoObj.cost}💰</span>`;
        btn.disabled = state.money < autoObj.cost;
    }
}
// --- 3. ПОКУПКА УЛУЧШЕНИЙ И АВТОМАТИЗАЦИИ ---
function buyUpgrade(key, unlocked) {
    const upg = state.upgrades[key];
    if (key === 'water') state.maxWater += 5;
    if (!unlocked || upg.level >= upg.max || state.money < upg.cost) return;

    state.money -= upg.cost;
    upg.level++;
    upg.cost = Math.round(upg.cost * 1.65);

    if (key === 'stock') state.maxStock += 10;
    updateUI();
}

function buyAuto(key, unlocked) {
    const autoObj = state.auto[key];
    if (!unlocked || autoObj.bought || state.money < autoObj.cost) return;

    state.money -= autoObj.cost;
    autoObj.bought = true;
    updateUI();
}

upgStockBtn.addEventListener('click', () => buyUpgrade('stock', true));
upgChickenBtn.addEventListener('click', () => buyUpgrade('chicken', true));
upgSepBtn.addEventListener('click', () => buyUpgrade('sep', state.factories.sepBuilt));
upgBakeryBtn.addEventListener('click', () => buyUpgrade('bakery', state.factories.bakeryBuilt));
upgWaterBtn.addEventListener('click', () => buyUpgrade('water', true));

autoCollectBtn.addEventListener('click', () => buyAuto('collect', true));
autoSepBtn.addEventListener('click', () => buyAuto('sep', state.factories.sepBuilt));
autoBakeryBtn.addEventListener('click', () => buyAuto('bakery', state.factories.bakeryBuilt));
autoWaterBtn.addEventListener('click', () => buyAuto('water', true));

// --- 4. ПОСАДКА ТРАВЫ ---
fieldEl.addEventListener('click', (e) => {
    if (e.target.classList.contains('egg')) return;
    if (state.water <= 0) return;

    const rect = fieldEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    state.water--;
    spawnGrass(x, y);
    updateUI();
});

function spawnGrass(x, y) {
    const el = document.createElement('div');
    el.className = 'grass';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    fieldEl.appendChild(el);
    state.grassList.push({ x, y, el });
}

// --- 5. КУРИЦЫ И СМЕРТЬ ОТ ГОЛОДА ---
function spawnChicken() {
    const rect = fieldEl.getBoundingClientRect();
    const x = 60 + Math.random() * (rect.width - 120);
    const y = 60 + Math.random() * (rect.height - 120);

    const el = document.createElement('div');
    el.className = 'chicken';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;

    const bar = document.createElement('div');
    bar.className = 'hunger-bar';
    const fill = document.createElement('div');
    fill.className = 'hunger-fill';
    bar.appendChild(fill);
    el.appendChild(bar);

    fieldEl.appendChild(el);

    state.chickens.push({
        x, y,
        hunger: 100,
        eggProgress: 0,
        el,
        fillEl: fill
    });
}

function killChicken(chicken) {
    const grave = document.createElement('div');
    grave.className = 'dead-chicken';
    grave.style.left = `${chicken.x}px`;
    grave.style.top = `${chicken.y}px`;
    fieldEl.appendChild(grave);
    setTimeout(() => grave.remove(), 2000);

    chicken.el.remove();
    state.chickens = state.chickens.filter(c => c !== chicken);
}

function updateEggBadge(eggObj) {
    let badge = eggObj.el.querySelector('.egg-badge');
    if (eggObj.amount > 1) {
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'egg-badge';
            eggObj.el.appendChild(badge);
        }
        badge.textContent = `x${eggObj.amount}`;
    } else if (badge) {
        badge.remove();
    }
}

function collectEggItem(eggObj) {
    const freeSpace = state.maxStock - getTotalStock();
    if (freeSpace <= 0) return;

    const taken = Math.min(eggObj.amount, freeSpace);
    state.eggs += taken;
    eggObj.amount -= taken;

    if (eggObj.amount <= 0) {
        eggObj.el.remove();
        state.eggsOnGround = state.eggsOnGround.filter(item => item !== eggObj);
    } else {
        updateEggBadge(eggObj);
    }
}

function spawnEgg(x, y) {
    const amount = state.upgrades.chicken.level;
    const el = document.createElement('div');
    el.className = 'egg';
    el.style.left = `${x}px`;
    el.style.top = `${y + 15}px`;

    const eggObj = { x, y, amount, el };
    updateEggBadge(eggObj);

    el.addEventListener('click', (e) => {
        e.stopPropagation();
        collectEggItem(eggObj);
        updateUI();
    });

    fieldEl.appendChild(el);
    state.eggsOnGround.push(eggObj);
}

// --- 7. ЗАПУСК / ПОСТРОЙКА ЗАВОДОВ И КНОПКИ ---
function startSeparator() {
    if (!state.factories.sepBuilt || state.separatorActive || state.eggs < 1) return;
    const batch = Math.min(state.eggs, state.upgrades.sep.level);
    state.eggs -= batch;
    state.separatorBatch = batch;
    state.separatorActive = true;
    state.separatorProgress = 0;
}

function startBakery() {
    if (!state.factories.bakeryBuilt || state.bakeryActive || state.powder < 1) return;
    const batch = Math.min(state.powder, state.upgrades.bakery.level);
    state.powder -= batch;
    state.bakeryBatch = batch;
    state.bakeryActive = true;
    state.bakeryProgress = 0;
}

btnSeparator.addEventListener('click', () => {
    if (!state.factories.sepBuilt) {
        if (state.money >= state.factories.sepBuildCost) {
            state.money -= state.factories.sepBuildCost;
            state.factories.sepBuilt = true;
            updateUI();
        }
        return;
    }
    startSeparator();
    updateUI();
});

btnBakery.addEventListener('click', () => {
    if (!state.factories.bakeryBuilt) {
        if (state.money >= state.factories.bakeryBuildCost) {
            state.money -= state.factories.bakeryBuildCost;
            state.factories.bakeryBuilt = true;
            updateUI();
        }
        return;
    }
    startBakery();
    updateUI();
});

btnWell.addEventListener('click', () => {
    if (state.money >= 10 && state.water < state.maxWater) {
        state.money -= 10;
        state.water = state.maxWater;
        updateUI();
    }
});

btnBuyChicken.addEventListener('click', () => {
    if (state.money >= 50) {
        state.money -= 50;
        spawnChicken();
        updateUI();
    }
});

btnSell.addEventListener('click', () => {
    const profit = getSellProfit();
    if (profit > 0) {
        state.money += profit;
        state.eggs = 0;
        state.powder = 0;
        state.cakes = 0;
        updateUI();
    }
});

// --- 8. ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ ---
setInterval(() => {
    const rect = fieldEl.getBoundingClientRect();

    // Автоматизация (если куплена)
    if (state.auto.collect.bought && state.eggsOnGround.length > 0) {
        [...state.eggsOnGround].forEach(eggObj => collectEggItem(eggObj));
    }
    if (state.auto.sep.bought && state.factories.sepBuilt && !state.separatorActive && state.eggs >= 1) {
        startSeparator();
    }
    if (state.auto.bakery.bought && state.factories.bakeryBuilt && !state.bakeryActive && state.powder >= 1) {
        startBakery();
    }
     // Автополив: если есть вода и кустов травы на поле меньше, чем число куриц (минимум 2)
    const desiredGrass = Math.max(2, state.chickens.length);
    if (state.auto.water.bought && state.water > 0 && state.grassList.length < desiredGrass) {
         const rx = 45 + Math.random() * (rect.width - 90);
         const ry = 45 + Math.random() * (rect.height - 90);
         state.water--;
         spawnGrass(rx, ry);
    }

    // Прогресс заводов
    if (state.separatorActive) {
        state.separatorProgress += 17;
        if (state.separatorProgress >= 100) {
            state.separatorProgress = 0;
            state.separatorActive = false;
            state.powder += state.separatorBatch;
            state.separatorBatch = 0;
        }
    }

    if (state.bakeryActive) {
        state.bakeryProgress += 13;
        if (state.bakeryProgress >= 100) {
            state.bakeryProgress = 0;
            state.bakeryActive = false;
            state.cakes += state.bakeryBatch;
            state.bakeryBatch = 0;
        }
    }

    // Курицы
    [...state.chickens].forEach(chicken => {
        chicken.hunger = Math.max(0, chicken.hunger - 4);
        chicken.fillEl.style.width = `${chicken.hunger}%`;
        chicken.fillEl.style.background = chicken.hunger > 35 ? '#2ecc71' : '#e74c3c';

        if (chicken.hunger <= 0) {
            killChicken(chicken);
            return;
        }

        if (chicken.hunger > 25) {
            chicken.eggProgress += 10;
            if (chicken.eggProgress >= 100) {
                chicken.eggProgress = 0;
                spawnEgg(chicken.x, chicken.y);
            }
        }

        if (chicken.hunger < 65 && state.grassList.length > 0) {
            let nearest = state.grassList[0];
            let minDist = Infinity;

            state.grassList.forEach(g => {
                const d = Math.hypot(g.x - chicken.x, g.y - chicken.y);
                if (d < minDist) {
                    minDist = d;
                    nearest = g;
                }
            });

            if (minDist < 25) {
                nearest.el.remove();
                state.grassList = state.grassList.filter(g => g !== nearest);
                chicken.hunger = Math.min(100, chicken.hunger + 55);
            } else {
                const angle = Math.atan2(nearest.y - chicken.y, nearest.x - chicken.x);
                chicken.x += Math.cos(angle) * 28;
                chicken.y += Math.sin(angle) * 28;
            }
        } else {
            chicken.x += (Math.random() - 0.5) * 30;
            chicken.y += (Math.random() - 0.5) * 30;
            chicken.x = Math.max(30, Math.min(rect.width - 30, chicken.x));
            chicken.y = Math.max(40, Math.min(rect.height - 30, chicken.y));
        }

        const prevX = parseFloat(chicken.el.style.left) || chicken.x;
        if (chicken.x < prevX - 1) {
            chicken.el.style.transform = 'translate(-50%, -50%) scaleX(-1)';
        } else if (chicken.x > prevX + 1) {
            chicken.el.style.transform = 'translate(-50%, -50%) scaleX(1)';
        }
        chicken.el.style.left = `${chicken.x}px`;
        chicken.el.style.top = `${chicken.y}px`;
    });

    updateUI();
}, 500);

spawnChicken();
updateUI();
