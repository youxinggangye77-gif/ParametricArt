const canvas = document.getElementById("drawingCanvas");
const ctx = canvas.getContext("2d");
const container = document.getElementById("canvasContainer");

const clearButton = document.getElementById("clearButton");
const timeMode = document.getElementById("timeMode");
const parametricMode = document.getElementById("parametricMode");
const coordinateMode = document.getElementById("coordinateMode");
const strokeSelect = document.getElementById("strokeSelect");
const strokeFilters = document.getElementById("strokeFilters");
const timeSlider = document.getElementById("timeSlider");
const timeValue = document.getElementById("timeValue");
const timeHelp = document.getElementById("timeHelp");
const drawingStatus = document.getElementById("drawingStatus");
const strokeInfo = document.getElementById("strokeInfo");
const separateGraphs = document.getElementById("separateGraphs");
const combinedGraph = document.getElementById("combinedGraph");

// 画ごとに独立した点列を保持する。
let strokes = [];
let currentStroke = null;
let isDrawing = false;
let selectedStrokeIndex = 0;
let selectedPoint = null;
let canvasWidth = 0;
let canvasHeight = 0;

const strokeColors = [
  "#16a085", "#e05a47", "#2689d8", "#9b59b6", "#e39b25",
  "#d94f9d", "#6574cd", "#5b9b45", "#cf6b32", "#347f91"
];

const selectedColor = "#f04438";

let xChart;
let yChart;
let combinedChart;

function colorForStroke(index) {
  return strokeColors[index % strokeColors.length];
}

// =====================================
// キャンバスの初期化
// =====================================

function resizeCanvas() {
  const rect = container.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvasWidth = rect.width;
  canvasHeight = rect.height;

  canvas.width = Math.round(canvasWidth * dpr);
  canvas.height = Math.round(canvasHeight * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  redraw();
}

function toScreen(x, y) {
  return {
    x: canvasWidth / 2 + x,
    y: canvasHeight / 2 - y
  };
}

// =====================================
// 座標軸
// =====================================

function drawAxes() {
  ctx.save();

  ctx.strokeStyle = "#e9edf2";
  ctx.lineWidth = 1;

  const gridSize = 25;

  for (
    let x = (canvasWidth / 2) % gridSize;
    x < canvasWidth;
    x += gridSize
  ) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvasHeight);
    ctx.stroke();
  }

  for (
    let y = (canvasHeight / 2) % gridSize;
    y < canvasHeight;
    y += gridSize
  ) {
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

  // 原点と軸ラベル
  ctx.fillStyle = "#667085";
  ctx.font = "12px sans-serif";

  ctx.fillText("O", canvasWidth / 2 + 5, canvasHeight / 2 + 15);
  ctx.fillText("x", canvasWidth - 15, canvasHeight / 2 - 8);
  ctx.fillText("y", canvasWidth / 2 + 8, 15);

  ctx.restore();
}

// =====================================
// 描画領域の再描画
// =====================================

function redraw() {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  drawAxes();

  strokes.forEach((stroke, index) => {
    const pts = stroke.points;

    if (!pts.length) return;

    const color = colorForStroke(index);

    // 軌跡
    if (pts.length > 1) {
      ctx.beginPath();

      const first = toScreen(pts[0].x, pts[0].y);
      ctx.moveTo(first.x, first.y);

      for (let i = 1; i < pts.length; i++) {
        const p = toScreen(pts[i].x, pts[i].y);
        ctx.lineTo(p.x, p.y);
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }

    // 始点
    const start = toScreen(pts[0].x, pts[0].y);

    ctx.beginPath();
    ctx.arc(start.x, start.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.font = "12px sans-serif";
    ctx.fillText(`${index + 1}`, start.x + 7, start.y - 7);
  });

  // 選択中の点
  if (selectedPoint) {
    const p = toScreen(selectedPoint.x, selectedPoint.y);

    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = selectedColor;
    ctx.fill();

    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// =====================================
// マウス・タッチ座標の取得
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

function localT(point) {
  return timeMode.value === "real"
    ? point.realTime
    : point.distance;
}

function strokeDuration(stroke) {
  if (!stroke || !stroke.points.length) return 0;

  return localT(stroke.points[stroke.points.length - 1]);
}

// 連続モードでは、それ以前の画の長さを加算する。
function strokeOffset(index) {
  if (parametricMode.value !== "continuous") return 0;

  let offset = 0;

  for (let i = 0; i < index; i++) {
    offset += strokeDuration(strokes[i]);
  }

  return offset;
}

function graphT(point, strokeIndex) {
  return localT(point) + strokeOffset(strokeIndex);
}

// =====================================
// 点の追加
// =====================================

function addPoint(position) {
  const now = performance.now();

  const previous =
    currentStroke.points[currentStroke.points.length - 1];

  const distance = previous
    ? previous.distance +
      Math.hypot(
        position.x - previous.x,
        position.y - previous.y
      )
    : 0;

  currentStroke.points.push({
    x: position.x,
    y: position.y,
    realTime: (now - currentStroke.startTime) / 1000,
    distance: distance
  });
}

// =====================================
// 描画開始
// =====================================

function beginStroke(event) {
  if (isDrawing) return;

  event.preventDefault();

  isDrawing = true;

  currentStroke = {
    points: [],
    startTime: performance.now(),
    visible: true
  };

  strokes.push(currentStroke);

  selectedStrokeIndex = strokes.length - 1;
  selectedPoint = null;

  canvas.setPointerCapture(event.pointerId);

  addPoint(getPosition(event));

  drawingStatus.textContent =
    `${strokes.length}画目を描画中`;

  refreshStrokeSelector();
  updateGraphs(true);
  redraw();
}

// =====================================
// 描画中
// =====================================

function continueStroke(event) {
  if (!isDrawing || !currentStroke) return;

  event.preventDefault();

  addPoint(getPosition(event));

  selectedStrokeIndex = strokes.length - 1;

  updateGraphs(true);
  redraw();
}

// =====================================
// 描画終了
// =====================================

function finishDrawing() {
  if (!isDrawing) return;

  isDrawing = false;
  currentStroke = null;

  drawingStatus.textContent =
    `${strokes.length}画を描画済み`;

  refreshStrokeSelector();
  updateGraphs(false);
}

canvas.addEventListener("pointerdown", beginStroke);
canvas.addEventListener("pointermove", continueStroke);
canvas.addEventListener("pointerup", finishDrawing);
canvas.addEventListener("pointercancel", finishDrawing);

// =====================================
// 画の選択メニューとチェックボックス
// =====================================

function refreshStrokeFilters() {
  // 画の数が変わったときだけチェックボックスを作り直す。
  if (strokeFilters.dataset.strokeCount !== String(strokes.length)) {
    strokeFilters.innerHTML = "";
    strokeFilters.dataset.strokeCount = String(strokes.length);

    if (strokes.length === 0) {
      const message = document.createElement("span");
      message.className = "help-text";
      message.textContent =
        "描画すると、画ごとのチェックボックスが表示されます。";
      strokeFilters.appendChild(message);
      return;
    }

    strokes.forEach((stroke, index) => {
      const label = document.createElement("label");
      label.className = "stroke-filter-item";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = stroke.visible !== false;
      checkbox.setAttribute(
        "aria-label",
        `${index + 1}画目をグラフに表示`
      );

      checkbox.addEventListener("change", () => {
        stroke.visible = checkbox.checked;
        updateGraphs(true);
      });

      const color = document.createElement("span");
      color.className = "stroke-filter-color";
      color.style.backgroundColor = colorForStroke(index);

      const text = document.createElement("span");
      text.textContent = `${index + 1}画目`;

      label.append(checkbox, color, text);
      strokeFilters.appendChild(label);
    });
  } else {
    // 画の数が同じ場合は、チェック状態だけを同期する。
    strokes.forEach((stroke, index) => {
      const checkbox =
        strokeFilters.children[index]?.querySelector("input");

      if (checkbox) {
        checkbox.checked = stroke.visible !== false;
      }
    });
  }
}

function refreshStrokeSelector() {
  refreshStrokeFilters();

  const previous = selectedStrokeIndex;

  strokeSelect.innerHTML = "";

  strokes.forEach((stroke, index) => {
    const option = document.createElement("option");

    option.value = String(index);
    option.textContent = `${index + 1}画目`;

    strokeSelect.appendChild(option);
  });

  if (!strokes.length) {
    const option = document.createElement("option");

    option.value = "0";
    option.textContent = "まだ画がありません";

    strokeSelect.appendChild(option);
  }

  selectedStrokeIndex = Math.min(
    previous,
    Math.max(0, strokes.length - 1)
  );

  strokeSelect.value = String(selectedStrokeIndex);

  strokeSelect.disabled =
    strokes.length === 0 ||
    parametricMode.value === "continuous";

  strokeInfo.textContent =
    `描画した画：${strokes.length}画`;
}

// =====================================
// グラフの初期化
// =====================================

function makeChart(canvasId, yLabel) {
  return new Chart(
    document.getElementById(canvasId),
    {
      type: "scatter",

      data: {
        datasets: []
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        parsing: false,

        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: {
              boxWidth: 18,
              usePointStyle: true
            }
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
              text: yLabel
            }
          }
        }
      }
    }
  );
}

function makeCombinedChart() {
  return new Chart(
    document.getElementById("combinedChart"),
    {
      type: "scatter",

      data: {
        datasets: []
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        parsing: false,

        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: {
              boxWidth: 18,
              usePointStyle: true
            }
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
              text: "座標"
            }
          }
        }
      }
    }
  );
}

xChart = makeChart("xChart", "x(t)");
yChart = makeChart("yChart", "y(t)");
combinedChart = makeCombinedChart();

// =====================================
// グラフのデータセット
// =====================================

function lineDataset(label, data, color, dashed = false) {
  return {
    label: label,
    data: data,
    showLine: true,
    borderColor: color,
    backgroundColor: color,
    borderWidth: 2,
    borderDash: dashed ? [6, 4] : [],
    pointRadius: 0,
    pointHoverRadius: 3,
    tension: 0
  };
}

function markerDataset(data) {
  return {
    label: "選択中の点",
    data: data ? [data] : [],
    showLine: false,
    backgroundColor: selectedColor,
    borderColor: "#fff",
    borderWidth: 1.5,
    pointRadius: 6,
    pointHoverRadius: 7
  };
}

// =====================================
// 時刻に対応する座標の補間
// =====================================

function interpolateStroke(stroke, t) {
  const pts = stroke.points;

  if (!pts.length) return null;

  if (pts.length === 1 || t <= localT(pts[0])) {
    return pts[0];
  }

  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];

    const ta = localT(a);
    const tb = localT(b);

    if (t <= tb) {
      const ratio =
        tb === ta ? 1 : (t - ta) / (tb - ta);

      return {
        x: a.x + (b.x - a.x) * ratio,
        y: a.y + (b.y - a.y) * ratio
      };
    }
  }

  return pts[pts.length - 1];
}

// =====================================
// 連続モードで時刻に対応する画を探す
// =====================================

function findStrokeAtGlobalT(t) {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const start = strokeOffset(i);
    const end = start + strokeDuration(strokes[i]);

    if (t >= start && t <= end) {
      return i;
    }
  }

  return Math.max(0, strokes.length - 1);
}

// =====================================
// スライダーの範囲
// =====================================

function updateSliderRange(keepCurrent = false) {
  if (!strokes.length) {
    timeSlider.min = 0;
    timeSlider.max = 0;
    timeSlider.value = 0;
    timeSlider.disabled = true;

    return;
  }

  timeSlider.disabled = false;

  let maxT;

  if (parametricMode.value === "continuous") {
    maxT = strokes.reduce(
      (sum, stroke) => sum + strokeDuration(stroke),
      0
    );
  } else {
    maxT = strokeDuration(strokes[selectedStrokeIndex]);
  }

  const oldValue = keepCurrent
    ? Number(timeSlider.value)
    : maxT;

  timeSlider.min = 0;
  timeSlider.max = Math.max(maxT, 0.01);
  timeSlider.step = Math.max(maxT / 1000, 0.001);

  timeSlider.value = Math.min(
    oldValue,
    Number(timeSlider.max)
  );
}

// =====================================
// 現在選択されている点を取得
// =====================================

function getCurrentSelection() {
  if (!strokes.length) return null;

  let index;
  let tLocal;
  let tGraph;

  if (parametricMode.value === "continuous") {
    tGraph = Number(timeSlider.value);

    index = findStrokeAtGlobalT(tGraph);

    tLocal = Math.max(
      0,
      tGraph - strokeOffset(index)
    );
  } else {
    index = Math.min(
      selectedStrokeIndex,
      strokes.length - 1
    );

    tLocal = Number(timeSlider.value);
    tGraph = tLocal;
  }

  const point = interpolateStroke(
    strokes[index],
    tLocal
  );

  return point
    ? { index, point, tGraph, tLocal }
    : null;
}

// =====================================
// 時刻表示の更新
// =====================================

function updateSelectedTimeLabel() {
  if (!strokes.length) {
    timeValue.textContent = "0.00";

    timeHelp.textContent =
      "描画すると、時刻を選択できるようになります。";

    return;
  }

  const selection = getCurrentSelection();
  const value = Number(timeSlider.value);

  timeValue.textContent = value.toFixed(2);

  if (parametricMode.value === "continuous") {
    timeHelp.textContent =
      "時間軸は画ごとに連続しています。スライダーで全体の位置を選択できます。";
  } else {
    timeHelp.textContent =
      `現在は${selectedStrokeIndex + 1}画目の時間を選択しています。`;
  }

  if (selection) {
    selectedStrokeIndex = selection.index;
  }
}

// =====================================
// グラフの更新
// =====================================

function updateGraphs(followLatest = false) {
  refreshStrokeSelector();

  updateSliderRange(!followLatest);

  const xSets = [];
  const ySets = [];
  const combinedSets = [];

  strokes.forEach((stroke, index) => {
    // チェックが外れている画はグラフに追加しない。
    if (stroke.visible === false) return;

    const color = colorForStroke(index);

    const xData = stroke.points.map(point => ({
      x: graphT(point, index),
      y: point.x
    }));

    const yData = stroke.points.map(point => ({
      x: graphT(point, index),
      y: point.y
    }));

    xSets.push(
      lineDataset(`${index + 1}画目`, xData, color)
    );

    ySets.push(
      lineDataset(`${index + 1}画目`, yData, color)
    );

    combinedSets.push(
      lineDataset(
        `${index + 1}画目 x(t)`,
        xData,
        color,
        false
      )
    );

    combinedSets.push(
      lineDataset(
        `${index + 1}画目 y(t)`,
        yData,
        color,
        true
      )
    );
  });

  const selection = getCurrentSelection();

  selectedPoint = selection
    ? selection.point
    : null;

  if (selection && strokes[selection.index].visible !== false) {
    const tGraph = Number(timeSlider.value);

    const markerX = {
      x: tGraph,
      y: selection.point.x
    };

    const markerY = {
      x: tGraph,
      y: selection.point.y
    };

    xSets.push(markerDataset(markerX));
    ySets.push(markerDataset(markerY));

    combinedSets.push(markerDataset(markerX));
    combinedSets.push(markerDataset(markerY));
  } else {
    xSets.push(markerDataset(null));
    ySets.push(markerDataset(null));

    combinedSets.push(markerDataset(null));
  }

  xChart.data.datasets = xSets;
  yChart.data.datasets = ySets;
  combinedChart.data.datasets = combinedSets;

  xChart.update("none");
  yChart.update("none");
  combinedChart.update("none");

  updateSelectedTimeLabel();
  redraw();
}

// =====================================
// スライダー操作時の更新
// =====================================

function updateSelectionOnly() {
  const rawSelection = getCurrentSelection();

  const selection =
    rawSelection && strokes[rawSelection.index].visible !== false
      ? rawSelection
      : null;

  selectedPoint = rawSelection
    ? rawSelection.point
    : null;

  const t = selection
    ? selection.tGraph
    : 0;

  xChart.data.datasets =
    xChart.data.datasets.filter(
      ds => ds.label !== "選択中の点"
    );

  yChart.data.datasets =
    yChart.data.datasets.filter(
      ds => ds.label !== "選択中の点"
    );

  combinedChart.data.datasets =
    combinedChart.data.datasets.filter(
      ds => ds.label !== "選択中の点"
    );

  if (selection) {
    xChart.data.datasets.push(
      markerDataset({
        x: t,
        y: selection.point.x
      })
    );

    yChart.data.datasets.push(
      markerDataset({
        x: t,
        y: selection.point.y
      })
    );

    combinedChart.data.datasets.push(
      markerDataset({
        x: t,
        y: selection.point.x
      })
    );

    combinedChart.data.datasets.push(
      markerDataset({
        x: t,
        y: selection.point.y
      })
    );
  }

  xChart.update("none");
  yChart.update("none");
  combinedChart.update("none");

  updateSelectedTimeLabel();
  redraw();
}

timeSlider.addEventListener(
  "input",
  updateSelectionOnly
);

// =====================================
// 画の選択
// =====================================

strokeSelect.addEventListener("change", () => {
  selectedStrokeIndex = Number(strokeSelect.value);

  updateSliderRange(false);
  updateGraphs(true);
});

// =====================================
// 時間方式の変更
// =====================================

timeMode.addEventListener("change", () => {
  updateGraphs(true);
});

// =====================================
// 複数の画の表示方法の変更
// =====================================

parametricMode.addEventListener("change", () => {
  selectedStrokeIndex = Math.max(
    0,
    strokes.length - 1
  );

  refreshStrokeSelector();
  updateGraphs(true);
});

// =====================================
// x(t)・y(t)の表示方法の変更
// =====================================

coordinateMode.addEventListener("change", () => {
  const combined =
    coordinateMode.value === "combined";

  separateGraphs.hidden = combined;
  combinedGraph.hidden = !combined;

  // Chart.jsの表示サイズを再計算する。
  requestAnimationFrame(() => {
    if (combined) {
      combinedChart.resize();
    } else {
      xChart.resize();
      yChart.resize();
    }
  });
});

// =====================================
// 全消去
// =====================================

clearButton.addEventListener("click", () => {
  isDrawing = false;
  currentStroke = null;

  strokes = [];

  selectedStrokeIndex = 0;
  selectedPoint = null;

  drawingStatus.textContent = "待機中";

  refreshStrokeSelector();
  updateGraphs(false);

  timeSlider.value = 0;

  redraw();
});

// =====================================
// ウィンドウサイズ変更
// =====================================

const resizeObserver = new ResizeObserver(() => {
  resizeCanvas();
});

resizeObserver.observe(container);

resizeCanvas();
updateGraphs(false);
