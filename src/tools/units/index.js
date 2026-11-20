/**
 * 稀釋與單位換算模組 (tools/units)
 * 遵守 SPEC.md 與 tools/units/SPEC.md
 */

// 示範數據（完全對應 doc/sample_results.csv）
const DEMO_CSV = `樣品編號,樣品類型,元素,上機濃度,單位,稀釋倍數,定容體積 (mL),樣品重 (g)
W-101,水樣,Pb,3.42,ug/L,1,,
W-102,水樣,Pb,0.0125,mg/L,5,,
W-103,水樣,Cd,0.86,ppb,10,,
W-104,水樣,As,12.3,µg/L,2,,
W-105,水樣,Cu,0.215,ppm,20,,
W-106,水樣,Cr,7.8,ng/mL,1,,
W-107 ,水樣,Ni,4.05,UG/L,50,,
S-201,土壤,Pb,25.6,ug/L,10,50,0.5012
S-202,土壤,Cd,0.94,ug/L,1,50,0.4987
S-203,土壤,Cu,0.0482,mg/L,10,50,0.5103
S-204,土壤,Zn,1.37,ppm,20,100,1.0021
S-205,土壤,As,18.9,ppb,5,50,0.4995
F-301,食品,Pb,0.62,ug/L,1,25,0.2508
F-302,食品,Cd,0.0011,mg/L,2,25,0.2496
F-303,食品,As,3.7,ng/mL,1,25,0.2501
F-304,食品,Hg,,ug/L,1,25,0.2512`;

export default {
  id: 'units',
  title: '稀釋與單位換算',
  description: '批次上傳樣品 CSV，自動標準化各類上機單位並計算水樣 (µg/L) 與土壤/食品 (mg/kg) 報告濃度。',

  render(container) {
    container.innerHTML = `
      <div class="card">
        <h3 class="card-title">📂 批次樣品資料匯入</h3>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">
          支援分析儀器匯出之 CSV 檔案（包含水樣、土壤、食品各類前處理數據），系統將自動修剪空格並校驗單位。
        </p>

        <!-- 拖曳上傳區 -->
        <div id="units-dropzone" class="upload-dropzone">
          <input type="file" id="units-file-input" accept=".csv,text/csv" style="display: none;" />
          <div class="dropzone-icon">📥</div>
          <div class="dropzone-title">點擊選擇 CSV 檔案，或直接拖曳至此處</div>
          <div class="dropzone-sub">支援標準 CSV 格式檔案</div>
        </div>

        <!-- 目標單位自選與示範數據按鈕列 -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 18px;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">💧 水樣目標報告單位：</label>
            <select id="select-water-unit" class="form-input-bordered">
              <option value="ug_L" selected>µg/L (ppb) ── 實驗室標準</option>
              <option value="mg_L">mg/L (ppm)</option>
            </select>
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">🌱 土壤 / 🍎 食品目標報告單位：</label>
            <select id="select-solid-unit" class="form-input-bordered">
              <option value="mg_kg" selected>mg/kg (ppm) ── 實驗室標準</option>
              <option value="ug_kg">µg/kg (ppb)</option>
              <option value="ug_g">µg/g</option>
            </select>
          </div>
        </div>

        <div class="btn-row" style="margin-top: 20px;">
          <button id="btn-load-demo" class="btn btn-secondary">
            🧪 載入示範數據 (sample_results.csv)
          </button>
          <button id="btn-clear-data" class="btn btn-danger-outline btn-sm" style="display: none;">
            清空資料
          </button>
        </div>

        <div id="units-error-msg" class="error-box"></div>
      </div>

      <!-- 換算結果區 (有數據時呈現) -->
      <div id="units-result-section" style="display: none;">
        <!-- 狀態摘要看板 -->
        <div class="summary-grid">
          <div class="stat-card total">
            <div class="stat-icon">📊</div>
            <div>
              <div class="stat-info-title">總分析件數</div>
              <div id="stat-total-count" class="stat-info-val">0</div>
            </div>
          </div>

          <div class="stat-card success">
            <div class="stat-icon">✅</div>
            <div>
              <div class="stat-info-title">成功換算</div>
              <div id="stat-success-count" class="stat-info-val" style="color: var(--success-color);">0</div>
            </div>
          </div>

          <div class="stat-card warning">
            <div class="stat-icon">⚠️</div>
            <div>
              <div class="stat-info-title">異常待查</div>
              <div id="stat-error-count" class="stat-info-val" style="color: var(--danger-color);">0</div>
            </div>
          </div>
        </div>

        <!-- 數據表格卡片 -->
        <div class="card">
          <div class="result-header">
            <div>
              <span class="result-title">📋 樣品報告濃度換算成果</span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                綠字加粗為最終報告值；若有缺漏欄位則自動標註警示。
              </p>
            </div>
            <div style="display: flex; gap: 10px;">
              <button id="btn-copy-table" class="btn btn-copy btn-sm">📋 一鍵複製表格 (可貼 Excel)</button>
              <button id="btn-download-csv" class="btn btn-download btn-sm">💾 下載換算後 CSV</button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="morandi-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>樣品編號</th>
                  <th>基質類型</th>
                  <th>元素</th>
                  <th>原始上機濃度</th>
                  <th>稀釋倍數</th>
                  <th>定容 (mL)</th>
                  <th>樣品重 (g)</th>
                  <th style="background-color: #EDF2F0; color: var(--success-color);">報告濃度</th>
                  <th>報告單位</th>
                  <th>狀態 / 備註</th>
                </tr>
              </thead>
              <tbody id="units-table-body">
                <!-- 動態注入換算結果 -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    const dropzone = document.getElementById('units-dropzone');
    const fileInput = document.getElementById('units-file-input');
    const demoBtn = document.getElementById('btn-load-demo');
    const clearBtn = document.getElementById('btn-clear-data');
    const selectWaterUnit = document.getElementById('select-water-unit');
    const selectSolidUnit = document.getElementById('select-solid-unit');
    const resultSection = document.getElementById('units-result-section');
    const tableBody = document.getElementById('units-table-body');
    const errorBox = document.getElementById('units-error-msg');
    const copyTableBtn = document.getElementById('btn-copy-table');
    const downloadCsvBtn = document.getElementById('btn-download-csv');

    const statTotal = document.getElementById('stat-total-count');
    const statSuccess = document.getElementById('stat-success-count');
    const statError = document.getElementById('stat-error-count');

    let parsedRows = [];
    let processedResults = [];

    // 拖曳上傳與檔案選取事件
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFile(e.target.files[0]);
      }
    });

    function handleFile(file) {
      if (!file.name.endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'application/vnd.ms-excel') {
        showError('請上傳標準的 .csv 格式檔案。');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        parseAndProcessCSV(e.target.result);
      };
      reader.readAsText(file, 'UTF-8');
    }

    // 示範數據載入
    demoBtn.addEventListener('click', () => {
      parseAndProcessCSV(DEMO_CSV);
    });

    // 清空重置
    clearBtn.addEventListener('click', () => {
      parsedRows = [];
      processedResults = [];
      tableBody.innerHTML = '';
      resultSection.style.display = 'none';
      clearBtn.style.display = 'none';
      errorBox.style.display = 'none';
      fileInput.value = '';
    });

    // 單位選單切換時即刻重新計算
    selectWaterUnit.addEventListener('change', () => {
      if (parsedRows.length > 0) processData();
    });
    selectSolidUnit.addEventListener('change', () => {
      if (parsedRows.length > 0) processData();
    });

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = 'block';
    }

    /**
     * CSV 解析函式
     */
    function parseAndProcessCSV(csvText) {
      errorBox.style.display = 'none';
      const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      if (lines.length < 2) {
        showError('CSV 檔案內容過短或缺乏數據資料行。');
        return;
      }

      // 檢查表頭
      const headers = lines[0].split(',').map(h => h.trim());
      
      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        if (cols.length < 2) continue; // 略過空白雜列

        rows.push({
          id: cols[0] || '',
          type: cols[1] || '',
          element: cols[2] || '',
          rawConc: cols[3] || '',
          rawUnit: cols[4] || '',
          dilution: cols[5] || '1',
          volume: cols[6] || '',
          weight: cols[7] || ''
        });
      }

      parsedRows = rows;
      processData();
    }

    /**
     * 單位標準化與換算引擎
     */
    function processData() {
      const waterTarget = selectWaterUnit.value; // 'ug_L' | 'mg_L'
      const solidTarget = selectSolidUnit.value; // 'mg_kg' | 'ug_kg' | 'ug_g'

      processedResults = [];
      let successCount = 0;
      let errorCount = 0;

      parsedRows.forEach((row, index) => {
        const sampleId = row.id.trim();
        const sampleType = row.type.trim();
        const element = row.element.trim();
        const rawConcStr = row.rawConc.trim();
        const rawUnitStr = row.rawUnit.trim();
        const dilutionVal = parseFloat(row.dilution) || 1;
        const volumeVal = parseFloat(row.volume);
        const weightVal = parseFloat(row.weight);

        let statusBadge = '';
        let reportConcStr = '';
        let reportUnitStr = '';
        let isError = false;

        // 1. 檢驗上機濃度是否缺漏
        if (rawConcStr === '' || isNaN(parseFloat(rawConcStr))) {
          isError = true;
          reportConcStr = '--';
          reportUnitStr = '--';
          statusBadge = '<span class="badge badge-danger">⚠️ 資料缺漏 (無法計算)</span>';
        } else {
          const rawConc = parseFloat(rawConcStr);

          // 2. 單位標準化映射至 ug/L 基準
          // 容錯處理：轉小寫、替換 Unicode µ (\u00B5 / \u03BC) 為 u
          const cleanUnit = rawUnitStr.toLowerCase().replace(/[\u00b5\u03bc]/g, 'u').replace(/\s+/g, '');
          let baseConcUgL = null; // 換算為 µg/L 之基準濃度

          if (cleanUnit === 'ug/l' || cleanUnit === 'ppb' || cleanUnit === 'ng/ml') {
            baseConcUgL = rawConc;
          } else if (cleanUnit === 'mg/l' || cleanUnit === 'ppm') {
            baseConcUgL = rawConc * 1000;
          } else {
            isError = true;
            reportConcStr = '--';
            reportUnitStr = '--';
            statusBadge = `<span class="badge badge-danger">⚠️ 未知單位 (${row.rawUnit})</span>`;
          }

          if (baseConcUgL !== null) {
            // 3. 依樣品類型分流計算
            if (sampleType === '水樣') {
              const concUgL = baseConcUgL * dilutionVal;
              if (waterTarget === 'ug_L') {
                reportConcStr = concUgL.toFixed(3);
                reportUnitStr = 'µg/L';
              } else {
                reportConcStr = (concUgL / 1000).toFixed(4);
                reportUnitStr = 'mg/L';
              }
              statusBadge = '<span class="badge badge-success">正常換算</span>';
            } else if (sampleType === '土壤' || sampleType === '食品') {
              // 固體樣品需定容體積與樣品重
              if (isNaN(volumeVal) || isNaN(weightVal) || weightVal <= 0) {
                isError = true;
                reportConcStr = '--';
                reportUnitStr = '--';
                statusBadge = '<span class="badge badge-danger">⚠️ 缺少樣品重或定容體積</span>';
              } else {
                // 基準公式：mg/kg = (µg/L * dilution * V(mL)) / (W(g) * 1000)
                const concMgKg = (baseConcUgL * dilutionVal * volumeVal) / (weightVal * 1000);
                
                if (solidTarget === 'mg_kg') {
                  reportConcStr = concMgKg.toFixed(3);
                  reportUnitStr = 'mg/kg';
                } else if (solidTarget === 'ug_kg') {
                  reportConcStr = (concMgKg * 1000).toFixed(3);
                  reportUnitStr = 'µg/kg';
                } else if (solidTarget === 'ug_g') {
                  reportConcStr = concMgKg.toFixed(3);
                  reportUnitStr = 'µg/g';
                }
                statusBadge = '<span class="badge badge-success">正常換算</span>';
              }
            } else {
              isError = true;
              reportConcStr = '--';
              reportUnitStr = '--';
              statusBadge = `<span class="badge badge-danger">⚠️ 未知基質 (${sampleType})</span>`;
            }
          }
        }

        if (isError) {
          errorCount++;
        } else {
          successCount++;
        }

        processedResults.push({
          no: index + 1,
          id: sampleId,
          type: sampleType,
          element: element,
          rawConc: rawConcStr || '(空白)',
          rawUnit: row.rawUnit || '(無)',
          dilution: dilutionVal,
          volume: isNaN(volumeVal) ? '-' : volumeVal,
          weight: isNaN(weightVal) ? '-' : weightVal,
          reportConc: reportConcStr,
          reportUnit: reportUnitStr,
          statusHtml: statusBadge,
          isError: isError
        });
      });

      // 渲染畫面表格
      renderTable();

      // 更新看板數據
      statTotal.textContent = processedResults.length;
      statSuccess.textContent = successCount;
      statError.textContent = errorCount;

      resultSection.style.display = 'block';
      clearBtn.style.display = 'inline-flex';
    }

    /**
     * 渲染結果表格
     */
    function renderTable() {
      tableBody.innerHTML = '';
      processedResults.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="color:var(--text-muted); font-weight:600;">${item.no}</td>
          <td><strong>${item.id}</strong></td>
          <td>${item.type}</td>
          <td>${item.element}</td>
          <td>${item.rawConc} ${item.rawUnit}</td>
          <td>${item.dilution}</td>
          <td>${item.volume}</td>
          <td>${item.weight}</td>
          <td class="highlight-conc" style="${item.isError ? 'color:var(--danger-color);' : ''}">${item.reportConc}</td>
          <td><strong>${item.reportUnit}</strong></td>
          <td>${item.statusHtml}</td>
        `;
        tableBody.appendChild(tr);
      });
    }

    /**
     * 一鍵複製表格 (TSV 格式，相容 Excel 直接貼上)
     */
    copyTableBtn.addEventListener('click', () => {
      if (processedResults.length === 0) return;

      const headers = ['No', '樣品編號', '樣品類型', '元素', '原始上機濃度', '原始單位', '稀釋倍數', '定容(mL)', '樣品重(g)', '報告濃度', '報告單位', '狀態'];
      const rows = processedResults.map(r => [
        r.no,
        r.id,
        r.type,
        r.element,
        r.rawConc,
        r.rawUnit,
        r.dilution,
        r.volume,
        r.weight,
        r.reportConc,
        r.reportUnit,
        r.isError ? '異常待查' : '正常換算'
      ].join('\t'));

      const tsvContent = [headers.join('\t'), ...rows].join('\n');
      window.copyToClipboard(tsvContent);
    });

    /**
     * 下載換算後 CSV 檔案
     */
    downloadCsvBtn.addEventListener('click', () => {
      if (processedResults.length === 0) return;

      const headers = ['No', '樣品編號', '樣品類型', '元素', '原始上機濃度', '原始單位', '稀釋倍數', '定容體積_mL', '樣品重_g', '報告濃度', '報告單位', '備註狀態'];
      const csvLines = [headers.join(',')];

      processedResults.forEach(r => {
        const line = [
          r.no,
          `"${r.id}"`,
          `"${r.type}"`,
          `"${r.element}"`,
          r.rawConc,
          `"${r.rawUnit}"`,
          r.dilution,
          r.volume,
          r.weight,
          r.reportConc,
          `"${r.reportUnit}"`,
          r.isError ? '"異常待查"' : '"正常換算"'
        ].join(',');
        csvLines.push(line);
      });

      const blob = new Blob(["\uFEFF" + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', 'converted_lab_results.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      window.showToast('✅ CSV 檔案已成功下載！');
    });
  }
};
