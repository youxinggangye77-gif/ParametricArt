* {
  box-sizing: border-box;
}

html,
body {
  width: 100%;
  min-height: 100%;
  margin: 0;
}

body {
  min-height: 100vh;
  background: #f3f5f8;
  color: #252a34;
  font-family: "Segoe UI", "Meiryo", sans-serif;
  overflow-x: hidden;
}

header {
  width: 100%;
  padding: 18px 30px;
  background: #202938;
  color: #fff;
}

header h1 {
  margin: 0;
  font-size: 25px;
}

header p {
  margin: 5px 0 0;
  color: #b8c2d1;
  font-size: 13px;
}

main {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 20px;
  width: 100%;
  padding: 20px;
  align-items: start;
}

.drawing-section,
.graph-section {
  min-width: 0;
  padding: 18px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 10px #0000000d;
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

h2 {
  margin: 0;
  font-size: 18px;
}

#drawingStatus {
  color: #168b70;
  font-size: 12px;
}

#canvasContainer {
  position: relative;
  width: 100%;
  height: 600px;
  max-height: 600px;
  overflow: hidden;
  border: 1px solid #d9dee7;
  border-radius: 8px;
  background: #fff;
}

#drawingCanvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  cursor: crosshair;
  touch-action: none;
}

.stroke-info {
  margin-top: 10px;
  color: #596579;
  font-size: 13px;
}

.controls {
  display: flex;
  gap: 10px;
  margin-top: 13px;
}

button {
  min-height: 40px;
  padding: 10px 18px;
  border: 0;
  border-radius: 6px;
  background: #29384e;
  color: #fff;
  cursor: pointer;
  font-size: 14px;
}

button:hover {
  background: #405777;
}

button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

button.secondary-button {
  background: #687386;
}

button.secondary-button:hover {
  background: #4e596b;
}

.graph-card {
  min-width: 0;
  margin-bottom: 15px;
  padding: 12px;
  border: 1px solid #e5e9ef;
  border-radius: 8px;
}

.graph-card h3 {
  margin: 0 0 10px;
  font-size: 16px;
}

.graph-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}

.graph-panel {
  min-width: 0;
}

.graph-panel h3 {
  margin-bottom: 8px;
}

.chart-container {
  position: relative;
  width: 100%;
  height: 230px;
  min-width: 0;
}

.combined-chart {
  height: 300px;
}

.settings {
  padding: 15px;
  background: #f5f7fa;
  border-radius: 8px;
}

.settings-top {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 15px;
}

.setting-field {
  min-width: 0;
}

.settings label {
  display: block;
  font-size: 13px;
  font-weight: 600;
}

select {
  display: block;
  width: 100%;
  min-width: 0;
  padding: 9px;
  margin-top: 7px;
  border: 1px solid #ccd3dd;
  border-radius: 6px;
  background: #fff;
  color: #252a34;
}

.time-control {
  display: grid;
  gap: 12px;
}

.time-control input {
  display: block;
  width: 100%;
  margin: 0;
}

.time-control #timeSlider {
  margin-top: -3px;
}

.help-text {
  margin: 8px 0 0;
  color: #687386;
  font-size: 12px;
  line-height: 1.5;
}

[hidden] {
  display: none !important;
}

@media (max-width: 1100px) {
  main {
    grid-template-columns: minmax(0, 1fr);
    gap: 15px;
  }

  #canvasContainer {
    height: min(65vw, 600px);
    min-height: 320px;
  }
}

@media (max-width: 600px) {
  header {
    padding: 14px;
  }

  header h1 {
    font-size: 21px;
  }

  header p {
    font-size: 12px;
  }

  main {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    padding: 10px;
  }

  .drawing-section,
  .graph-section {
    padding: 12px;
    border-radius: 9px;
  }

  #canvasContainer {
    height: 75vw;
    min-height: 280px;
    max-height: 430px;
  }

  .controls {
    gap: 8px;
  }

  .controls button {
    flex: 1;
    padding: 11px 5px;
  }

  .settings-top {
    grid-template-columns: minmax(0, 1fr);
  }

  .graph-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .chart-container {
    height: 210px;
  }

  .combined-chart {
    height: 250px;
  }

  .graph-card {
    margin-bottom: 12px;
  }

  .settings {
    padding: 12px;
  }
}

@media (max-width: 360px) {
  header h1 {
    font-size: 18px;
  }

  #canvasContainer {
    min-height: 250px;
  }

  .section-title h2 {
    font-size: 16px;
  }
}
