export default {
  id: 'icp-ms',
  title: 'ICP-MS 檢量線計算機',
  description: '輸入標準品濃度與訊號強度 (CPS)，自動計算線性回歸方程式 (y = mx + b) 及判定係數 R²。',

  render(container) {
    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3 class="card-title" style="margin-bottom:0;">📊 標準品數據點輸入</h3>
          <button id="btn-load-icp-sample" class="btn btn-secondary btn-sm">帶入示範數據</button>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 15%;">編號</th>
              <th style="width: 40%;">濃度 X (ppb 或 ppm)</th>
              <th style="width: 40%;">訊號強度 Y (CPS)</th>
              <th style="width: 5%; text-align: center;">操作</th>
            </tr>
          </thead>
          <tbody id="icp-table-body">
            <!-- 動態資料列 -->
          </tbody>
        </table>

        <div style="display:flex; gap:10px; margin-bottom: 16px;">
          <button id="btn-add-icp-row" class="btn btn-secondary btn-sm">+ 新增數據點</button>
          <button id="btn-clear-icp-rows" class="btn btn-danger-outline btn-sm">全部清空</button>
        </div>

        <div class="btn-row">
          <button id="btn-calc-icp" class="btn btn-primary">計算檢量線</button>
        </div>

        <div id="icp-error" class="error-box"></div>
      </div>

      <!-- 計算結果 -->
      <div id="icp-result" class="result-box" style="display: none;">
        <div class="result-header">
          <span class="result-title">📈 檢量線回歸結果</span>
          <button id="btn-copy-icp" class="btn btn-copy btn-sm">一鍵複製結果</button>
        </div>
        <div id="icp-equation-hero" class="result-value-hero" style="font-size:24px;">--</div>
        <ul id="icp-details" class="result-detail-list"></ul>

        <!-- 樣品濃度反推試算 -->
        <div style="margin-top: 18px; padding-top: 14px; border-top: 1px dashed #bbf7d0;">
          <label class="form-label" style="font-weight: 600; color: #166534;">🔍 未知樣品濃度反推：</label>
          <div style="display: flex; gap: 10px; align-items: center; max-width: 400px;">
            <div class="input-with-unit" style="flex: 1;">
              <input type="number" step="any" id="input-unknown-y" placeholder="輸入樣品 CPS" />
              <span class="unit-label">CPS</span>
            </div>
            <button id="btn-calc-unknown" class="btn btn-primary btn-sm">換算濃度</button>
          </div>
          <div id="unknown-result-text" style="margin-top: 8px; font-weight: 600; color: #15803d;"></div>
        </div>
      </div>
    `;
  },

  init() {
    const tableBody = document.getElementById('icp-table-body');
    const addRowBtn = document.getElementById('btn-add-icp-row');
    const clearBtn = document.getElementById('btn-clear-icp-rows');
    const loadSampleBtn = document.getElementById('btn-load-icp-sample');
    const calcBtn = document.getElementById('btn-calc-icp');
    const errorBox = document.getElementById('icp-error');
    const resultBox = document.getElementById('icp-result');
    const copyBtn = document.getElementById('btn-copy-icp');
    const eqHero = document.getElementById('icp-equation-hero');
    const detailsList = document.getElementById('icp-details');
    const inputUnknownY = document.getElementById('input-unknown-y');
    const calcUnknownBtn = document.getElementById('btn-calc-unknown');
    const unknownResultText = document.getElementById('unknown-result-text');

    let currentSlope = null;
    let currentIntercept = null;
    let currentSummary = '';

    function createRow(x = '', y = '') {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="row-num" style="color:var(--text-muted); font-weight:600;"></td>
        <td><input type="number" step="any" class="icp-x" value="${x}" placeholder="濃度 X" /></td>
        <td><input type="number" step="any" class="icp-y" value="${y}" placeholder="訊號強度 Y" /></td>
        <td style="text-align: center;">
          <button type="button" class="btn-remove-row" style="background:none; border:none; color:#ef4444; font-size:16px; cursor:pointer;" title="刪除此列">✕</button>
        </td>
      `;

      tr.querySelector('.btn-remove-row').addEventListener('click', () => {
        tr.remove();
        updateRowNumbers();
      });

      tableBody.appendChild(tr);
      updateRowNumbers();
    }

    function updateRowNumbers() {
      const rows = tableBody.querySelectorAll('tr');
      rows.forEach((row, index) => {
        const numCell = row.querySelector('.row-num');
        if (numCell) numCell.textContent = `#${index + 1}`;
      });
    }

    // 初始預設放 4 列空白列
    function initDefaultRows() {
      tableBody.innerHTML = '';
      [0, 1, 5, 10].forEach(val => createRow('', ''));
    }

    initDefaultRows();

    addRowBtn.addEventListener('click', () => createRow('', ''));

    clearBtn.addEventListener('click', () => {
      tableBody.innerHTML = '';
      initDefaultRows();
      errorBox.style.display = 'none';
      resultBox.style.display = 'none';
    });

    // 示範數據
    loadSampleBtn.addEventListener('click', () => {
      tableBody.innerHTML = '';
      const samples = [
        { x: 0, y: 120 },
        { x: 1, y: 1540 },
        { x: 5, y: 7320 },
        { x: 10, y: 14500 },
        { x: 20, y: 29100 }
      ];
      samples.forEach(s => createRow(s.x, s.y));
      errorBox.style.display = 'none';
    });

    // 計算線性回歸
    calcBtn.addEventListener('click', () => {
      errorBox.style.display = 'none';
      resultBox.style.display = 'none';
      unknownResultText.textContent = '';

      const xInputs = tableBody.querySelectorAll('.icp-x');
      const yInputs = tableBody.querySelectorAll('.icp-y');

      const points = [];
      for (let i = 0; i < xInputs.length; i++) {
        const xVal = parseFloat(xInputs[i].value);
        const yVal = parseFloat(yInputs[i].value);
        if (!isNaN(xVal) && !isNaN(yVal)) {
          points.push({ x: xVal, y: yVal });
        }
      }

      if (points.length < 3) {
        errorBox.textContent = '請至少輸入 3 組有效的 (濃度 X, 訊號 Y) 數值點以建立檢量線。';
        errorBox.style.display = 'block';
        return;
      }

      const n = points.length;
      let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;

      for (const p of points) {
        sumX += p.x;
        sumY += p.y;
        sumXY += p.x * p.y;
        sumX2 += p.x * p.x;
        sumY2 += p.y * p.y;
      }

      const denominator = (n * sumX2 - sumX * sumX);
      if (denominator === 0) {
        errorBox.textContent = 'X 濃度數據不可全為相同數值，無法計算回歸斜率。';
        errorBox.style.display = 'block';
        return;
      }

      const slope = (n * sumXY - sumX * sumY) / denominator;
      const intercept = (sumY - slope * sumX) / n;

      // 計算 R 與 R^2
      const rNum = (n * sumXY - sumX * sumY);
      const rDenom = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
      const r = rDenom === 0 ? 0 : (rNum / rDenom);
      const r2 = r * r;

      currentSlope = slope;
      currentIntercept = intercept;

      const sign = intercept >= 0 ? '+' : '-';
      const absIntercept = Math.abs(intercept).toFixed(4);
      const eqString = `y = ${slope.toFixed(4)}x ${sign} ${absIntercept}`;

      eqHero.textContent = eqString;

      const details = [
        `判定係數 (R²)：${r2.toFixed(5)} ${r2 >= 0.995 ? '✨ (線性良好 ≥ 0.995)' : '⚠️ (線性偏低)'}`,
        `相關係數 (r)：${r.toFixed(5)}`,
        `斜率 (Slope, m)：${slope.toFixed(6)}`,
        `截距 (Intercept, b)：${intercept.toFixed(4)}`,
        `標準品點數 (N)：${n} 個`
      ];

      detailsList.innerHTML = details.map(d => `<li>${d}</li>`).join('');

      currentSummary = `【ICP-MS 檢量線回歸結果】\n迴歸方程式：${eqString}\n` + details.join('\n');
      resultBox.style.display = 'block';
    });

    // 樣品反推
    calcUnknownBtn.addEventListener('click', () => {
      if (currentSlope === null || currentSlope === 0) {
        unknownResultText.textContent = '請先完成檢量線計算。';
        return;
      }
      const ySample = parseFloat(inputUnknownY.value);
      if (isNaN(ySample)) {
        unknownResultText.textContent = '請輸入樣品的訊號強度 (CPS)。';
        return;
      }
      const calculatedX = (ySample - currentIntercept) / currentSlope;
      unknownResultText.textContent = `🎯 樣品反推濃度 X = ${calculatedX.toFixed(4)} (單位同標準品)`;
    });

    // 一鍵複製
    copyBtn.addEventListener('click', () => {
      if (!currentSummary) return;
      window.copyToClipboard(currentSummary);
    });
  }
};
