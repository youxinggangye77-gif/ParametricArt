
const canvas = document.getElementById("drawingCanvas");
const ctx = canvas.getContext("2d");

const container = document.getElementById("canvasContainer");

const clearButton = document.getElementById("clearButton");
const finishButton = document.getElementById("finishButton");
const timeMode = document.getElementById("timeMode");
const timeSlider = document.getElementById("timeSlider");
const timeValue = document.getElementById("timeValue");
const drawingStatus = document.getElementById("drawingStatus");

// 描画データ
// x, y : 数学的な座標
// realTime : 実時間
// distance : 描画開始からの累積距離
let points = [];

let isDrawing = false;
let isFinished = false;
let startTime = 0;

// 現在のキャンバスサイズ
let canvasWidth = 0;
let canvasHeight = 0;

// グラフ
let xChart;
let yChart;

// 描画色
const lineColor = "#16a085";
const pointColor = "#e05a47";

// =====================================
// キャンバスの初期化
// =====================================

function resizeCanvas() {
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    const oldWidth = canvasWidth;
    const oldHeight = canvasHeight;

    canvasWidth = rect.width;
    canvasHeight = rect.height;

    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    redraw();

    if (oldWidth !== 0 && oldHeight !== 0) {
        updateGraphs();
    }
}

// 数学座標から画面座標への変換
function toScreen(x, y) {
    return {
        x: canvasWidth / 2 + x,
        y: canvasHeight / 2 - y
    };
}

// =====================================
// 座標軸の描画
// =====================================

function drawAxes() {
    ctx.save();

    ctx.strokeStyle = "#e9edf2";
    ctx.lineWidth = 1;

    const gridSize = 25;

    for (let x = canvasWidth / 2 % gridSize;
         x < canvasWidth;
         x += gridSize) {

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvasHeight);
        ctx.stroke();
    }

    for (let y = canvasHeight / 2 % gridSize;
         y < canvasHeight;
         y += gridSize) {

        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvasWidth, y);
        ctx.stroke();
    }

    ctx.strokeStyle = "#667085";
    ctx.lineWidth = 1.5;

    // x軸
    ctx.beginPath();
    ctx.moveTo(0, canvasHeight / 2);
    ctx.lineTo(canvasWidth, canvasHeight / 2);
    ctx.stroke();

    // y軸
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2, 0);
    ctx.lineTo(canvasWidth / 2, canvasHeight);
    ctx.stroke();

    // 原点
    ctx.fillStyle = "#667085";
    ctx.font = "12px sans-serif";
    ctx.fillText("O", canvasWidth / 2 + 5, canvasHeight / 2 + 15);

    ctx.fillText("x", canvasWidth - 15, canvasHeight / 2 - 8);
    ctx.fillText("y", canvasWidth / 2 + 8, 15);

    ctx.restore();
}

// =====================================
// 軌跡の再描画
// =====================================

function redraw(selectedPoint = null) {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    drawAxes();

    if (points.length > 1) {
        ctx.beginPath();

        const first = toScreen(points[0].x, points[0].y);
        ctx.moveTo(first.x, first.y);

        for (let i = 1; i < points.length; i++) {
            const p = toScreen(points[i].x, points[i].y);
            ctx.lineTo(p.x, p.y);
        }

        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
    }

    if (points.length > 0) {
        const first = toScreen(points[0].x, points[0].y);

        ctx.beginPath();
        ctx.arc(first.x, first.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#2689d8";
        ctx.fill();

        ctx.fillStyle = "#2689d8";
        ctx.font = "12px sans-serif";
        ctx.fillText("Start", first.x + 8, first.y - 8);
    }

    if (selectedPoint) {
        const p = toScreen(selectedPoint.x, selectedPoint.y);

        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = pointColor;
        ctx.fill();

        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

// =====================================
// マウス座標の取得
// =====================================

function getPosition(event) {
    const rect = canvas.getBoundingClientRect();

    return {
        x: event.clientX - rect.left - canvasWidth / 2,
        y: canvasHeight / 2 - (event.clientY - rect.top)
    };
}

// =====================================
// 時間・距離の計算
// =====================================

function addPoint(position) {
    const now = performance.now();

    const realTime = (now - startTime) / 1000;

    let distance = 0;

    if (points.length > 0) {
        const previous = points[points.length - 1];

        const dx = position.x - previous.x;
        const dy = position.y - previous.y;

        distance = previous.distance + Math.hypot(dx, dy);
    }

    points.push({
        x: position.x,
        y: position.y,
        realTime: realTime,
        distance: distance
    });
}

// 現在の時間方式に応じたtを取得
function getT(point) {
    if (timeMode.value === "real") {
        return point.realTime;
    }

    return point.distance;
}

// =====================================
// 描画開始
// =====================================

canvas.addEventListener("pointerdown", (event) => {
    if (isDrawing || isFinished) return;

    event.preventDefault();

    isDrawing = true;
    startTime = performance.now();

    canvas.setPointerCapture(event.pointerId);

    drawingStatus.textContent = "描画中";

    points = [];

    addPoint(getPosition(event));

    updateGraphs();
    redraw();
});

// =====================================
// 描画中
// =====================================

canvas.addEventListener("pointermove", (event) => {
    if (!isDrawing) return;

    event.preventDefault();

    addPoint(getPosition(event));

    redraw();

    updateGraphs();
});

// =====================================
// 描画終了
// =====================================

function finishDrawing() {
    if (!isDrawing) return;

    isDrawing = false;
    isFinished = true;

    drawingStatus.textContent = "描画終了";

    updateGraphs();
}

canvas.addEventListener("pointerup", finishDrawing);
canvas.addEventListener("pointercancel", finishDrawing);

finishButton.addEventListener("click", finishDrawing);

// =====================================
// 時刻に対応する座標の補間
// =====================================

function interpolate(t) {
    if (points.length === 0) return null;

    if (points.length === 1) {
        return points[0];
    }

    if (t <= getT(points[0])) {
        return points[0];
    }

    for (let i = 1; i < points.length; i++) {
        const p1 = points[i - 1];
        const p2 = points[i];

        const t1 = getT(p1);
        const t2 = getT(p2);

        if (t <= t2) {
            const ratio = t2 === t1 ? 1 : (t - t1) / (t2 - t1);

            return {
                x: p1.x + (p2.x - p1.x) * ratio,
                y: p1.y + (p2.y - p1.y) * ratio
            };
        }
    }

    return points[points.length - 1];
}

// =====================================
// グラフの初期化
// =====================================

function createChart(canvasId, label, color) {
    return new Chart(document.getElementById(canvasId), {
        type: "scatter",

        data: {
            datasets: [
                {
                    label: label,
                    data: [],
                    showLine: true,
                    borderColor: color,
                    backgroundColor: color,
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0
                },
                {
                    label: "現在の点",
                    data: [],
                    showLine: false,
                    backgroundColor: pointColor,
                    borderColor: pointColor,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                x: {
                    type: "linear",
                    title: {
                        display: true,
                        text: "t"
                    },
                    min: 0
                },

                y: {
                    title: {
                        display: true,
                        text: label
                    }
                }
            }
        }
    });
}

xChart = createChart("xChart", "x(t)", "#2689d8");
yChart = createChart("yChart", "y(t)", "#16a085");

// =====================================
// グラフの更新
// =====================================

function updateGraphs() {
    if (points.length === 0) return;

    const xData = points.map(p => ({
        x: getT(p),
        y: p.x
    }));

    const yData = points.map(p => ({
        x: getT(p),
        y: p.y
    }));

    xChart.data.datasets[0].data = xData;
    yChart.data.datasets[0].data = yData;

    const maxT = getT(points[points.length - 1]);

    const sliderMax = Math.max(maxT, 0.01);

    timeSlider.max = sliderMax;

    // 描画中は最新時刻に追従
    if (isDrawing) {
        timeSlider.value = maxT;
    }

    updateSelectedTime();
    xChart.update("none");
    yChart.update("none");
}

// =====================================
// 任意の時刻の表示
// =====================================

function updateSelectedTime() {
    if (points.length === 0) {
        timeValue.textContent = "0.00";
        return;
    }

    const t = Number(timeSlider.value);
    const p = interpolate(t);

    if (!p) return;

    timeValue.textContent = t.toFixed(2);

    xChart.data.datasets[1].data = [
        { x: t, y: p.x }
    ];

    yChart.data.datasets[1].data = [
        { x: t, y: p.y }
    ];

    redraw(p);

    xChart.update("none");
    yChart.update("none");
}

timeSlider.addEventListener("input", updateSelectedTime);

// =====================================
// 時間方式の変更
// =====================================

timeMode.addEventListener("change", () => {
    if (points.length === 0) return;

    updateGraphs();
});

// =====================================
// 全消去
// =====================================

clearButton.addEventListener("click", () => {
    isDrawing = false;
    isFinished = false;

    points = [];

    drawingStatus.textContent = "待機中";

    timeSlider.value = 0;
    timeSlider.max = 0;

    xChart.data.datasets[0].data = [];
    xChart.data.datasets[1].data = [];

    yChart.data.datasets[0].data = [];
    yChart.data.datasets[1].data = [];

    xChart.update();
    yChart.update();

    redraw();
    updateSelectedTime();
});

// =====================================
// ウィンドウサイズ変更
// =====================================

const resizeObserver = new ResizeObserver(() => {
    resizeCanvas();
});

resizeObserver.observe(container);

resizeCanvas();
