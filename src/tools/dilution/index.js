export default {
  id: 'dilution',
  title: '溶液稀釋換算機',
  description: '依據經典稀釋公式 C₁ × V₁ = C₂ × V₂，快速計算取用體積或目標濃度。',

  render(container) {
    container.innerHTML = `
      <div class="card">
        <h3 class="card-title">⚗️ 稀釋參數設定 (C₁ × V₁ = C₂ × V₂)</h3>
        
        <div class="form-group">
          <label class="form-label">我想計算哪一項？</label>
          <select id="dilution-target" class="form-input-bordered" style="background:#fff;">
            <option value="v1" selected>所需母液體積 (V₁) ── 最常用</option>
            <option value="c2">最終目標濃度 (C₂)</option>
            <option value="v2">最終總體積 (V₂)</option>
            <option value="c1">母液初始濃度 (C₁)</option>
          </select>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div class="form-group">
            <label class="form-label">母液濃度 (C₁)</label>
            <div class="input-with-unit">
              <input type="number" step="any" id="input-c1" placeholder="例如：1000" />
              <span class="unit-label">ppm 或 mg/L</span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">所需母液體積 (V₁)</label>
            <div class="input-with-unit">
              <input type="number" step="any" id="input-v1" placeholder="待計算" disabled style="background:#f1f5f9;" />
              <span class="unit-label">mL</span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">目標濃度 (C₂)</label>
            <div class="input-with-unit">
              <input type="number" step="any" id="input-c2" placeholder="例如：50" />
              <span class="unit-label">ppm 或 mg/L</span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">目標總體積 (V₂)</label>
            <div class="input-with-unit">
              <input type="number" step="any" id="input-v2" placeholder="例如：100" />
              <span class="unit-label">mL</span>
            </div>
          </div>
        </div>

        <div class="btn-row">
          <button id="btn-calc-dilution" class="btn btn-primary">開始計算</button>
          <button id="btn-reset-dilution" class="btn btn-secondary">清空重填</button>
        </div>

        <div id="dilution-error" class="error-box"></div>
      </div>

      <div id="dilution-result" class="result-box" style="display: none;">
        <div class="result-header">
          <span class="result-title">📋 計算成果</span>
          <button id="btn-copy-dilution" class="btn btn-copy btn-sm">一鍵複製結果</button>
        </div>
        <div id="dilution-hero-text" class="result-value-hero">--</div>
        <ul id="dilution-details" class="result-detail-list"></ul>
      </div>
    `;
  },

  init() {
    const targetSelect = document.getElementById('dilution-target');
    const inputC1 = document.getElementById('input-c1');
    const inputV1 = document.getElementById('input-v1');
    const inputC2 = document.getElementById('input-c2');
    const inputV2 = document.getElementById('input-v2');
    const calcBtn = document.getElementById('btn-calc-dilution');
    const resetBtn = document.getElementById('btn-reset-dilution');
    const copyBtn = document.getElementById('btn-copy-dilution');
    const errorBox = document.getElementById('dilution-error');
    const resultBox = document.getElementById('dilution-result');
    const heroText = document.getElementById('dilution-hero-text');
    const detailsList = document.getElementById('dilution-details');

    let currentResultSummary = '';

    // 切換欲計算的目標欄位
    function updateDisabledFields() {
      const target = targetSelect.value;
      [inputC1, inputV1, inputC2, inputV2].forEach(input => {
        input.disabled = false;
        input.style.background = '#fff';
      });

      const targetInput = document.getElementById(`input-${target}`);
      if (targetInput) {
        targetInput.disabled = true;
        targetInput.value = '';
        targetInput.placeholder = '待計算';
        targetInput.style.background = '#f1f5f9';
      }
      errorBox.style.display = 'none';
      resultBox.style.display = 'none';
    }

    targetSelect.addEventListener('change', updateDisabledFields);

    // 計算邏輯
    calcBtn.addEventListener('click', () => {
      errorBox.style.display = 'none';
      errorBox.textContent = '';
      resultBox.style.display = 'none';

      const target = targetSelect.value;
      const c1 = parseFloat(inputC1.value);
      const v1 = parseFloat(inputV1.value);
      const c2 = parseFloat(inputC2.value);
      const v2 = parseFloat(inputV2.value);

      let calcResult = null;
      let heroString = '';
      let steps = [];

      try {
        if (target === 'v1') {
          if (isNaN(c1) || isNaN(c2) || isNaN(v2)) throw new Error('請填寫母液濃度 (C₁)、目標濃度 (C₂) 及目標體積 (V₂)');
          if (c1 <= 0 || c2 <= 0 || v2 <= 0) throw new Error('所有數值均必須大於 0');
          if (c2 > c1) throw new Error('目標濃度 (C₂) 不能高於母液濃度 (C₁)');
          calcResult = (c2 * v2) / c1;
          const solventV = v2 - calcResult;
          heroString = `需取用母液 V₁ = ${calcResult.toFixed(4)} mL`;
          steps = [
            `母液濃度 (C₁)：${c1}`,
            `目標濃度 (C₂)：${c2}`,
            `最終體積 (V₂)：${v2} mL`,
            `💡 操作指南：精準吸取 ${calcResult.toFixed(4)} mL 母液，加入約 ${solventV.toFixed(4)} mL 溶劑定容至 ${v2} mL`
          ];
        } else if (target === 'c2') {
          if (isNaN(c1) || isNaN(v1) || isNaN(v2)) throw new Error('請填寫母液濃度 (C₁)、取用體積 (V₁) 及目標體積 (V₂)');
          if (c1 <= 0 || v1 <= 0 || v2 <= 0) throw new Error('所有數值均必須大於 0');
          if (v1 > v2) throw new Error('取用體積 (V₁) 不能大於最終體積 (V₂)');
          calcResult = (c1 * v1) / v2;
          heroString = `最終目標濃度 C₂ = ${calcResult.toFixed(4)}`;
          steps = [
            `母液濃度 (C₁)：${c1}`,
            `取用體積 (V₁)：${v1} mL`,
            `最終體積 (V₂)：${v2} mL`,
            `💡 稀釋倍數：${(v2 / v1).toFixed(2)} 倍`
          ];
        } else if (target === 'v2') {
          if (isNaN(c1) || isNaN(v1) || isNaN(c2)) throw new Error('請填寫母液濃度 (C₁)、取用體積 (V₁) 及目標濃度 (C₂)');
          if (c1 <= 0 || v1 <= 0 || c2 <= 0) throw new Error('所有數值均必須大於 0');
          if (c2 > c1) throw new Error('目標濃度 (C₂) 不能高於母液濃度 (C₁)');
          calcResult = (c1 * v1) / c2;
          heroString = `最終總體積 V₂ = ${calcResult.toFixed(4)} mL`;
          steps = [
            `母液濃度 (C₁)：${c1}`,
            `取用體積 (V₁)：${v1} mL`,
            `目標濃度 (C₂)：${c2}`,
            `💡 需額外加入溶劑：${(calcResult - v1).toFixed(4)} mL`
          ];
        } else if (target === 'c1') {
          if (isNaN(v1) || isNaN(c2) || isNaN(v2)) throw new Error('請填寫取用體積 (V₁)、目標濃度 (C₂) 及目標體積 (V₂)');
          if (v1 <= 0 || c2 <= 0 || v2 <= 0) throw new Error('所有數值均必須大於 0');
          calcResult = (c2 * v2) / v1;
          heroString = `母液原始濃度 C₁ = ${calcResult.toFixed(4)}`;
          steps = [
            `取用體積 (V₁)：${v1} mL`,
            `目標濃度 (C₂)：${c2}`,
            `最終體積 (V₂)：${v2} mL`
          ];
        }

        heroText.textContent = heroString;
        detailsList.innerHTML = steps.map(s => `<li>${s}</li>`).join('');
        currentResultSummary = `【溶液稀釋換算結果】\n${heroString}\n` + steps.join('\n');
        resultBox.style.display = 'block';

      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.style.display = 'block';
      }
    });

    // 重設按鈕
    resetBtn.addEventListener('click', () => {
      [inputC1, inputV1, inputC2, inputV2].forEach(inp => inp.value = '');
      errorBox.style.display = 'none';
      resultBox.style.display = 'none';
      updateDisabledFields();
    });

    // 一鍵複製
    copyBtn.addEventListener('click', () => {
      if (!currentResultSummary) return;
      window.copyToClipboard(currentResultSummary);
    });
  }
};
