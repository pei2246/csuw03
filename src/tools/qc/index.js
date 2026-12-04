/**
 * QC 管制圖模組 (tools/qc)
 * 遵守 SPEC.md 與 tools/qc/SPEC.md
 */

// 示範數據（對應 doc/lcs_pb_recovery.csv）
const DEMO_CSV = `Date,QC Sample,Element,Recovery (%)
2026-08-01,LCS,Pb,99.7
2026-08-02,LCS,Pb,100
2026-08-03,LCS,Pb,101.6
2026-08-04,LCS,Pb,97
2026-08-05,LCS,Pb,100.3
2026-08-06,LCS,Pb,98.4
2026-08-07,LCS,Pb,100
2026-08-08,LCS,Pb,100.3
2026-08-09,LCS,Pb,102.2
2026-08-10,LCS,Pb,97
2026-08-11,LCS,Pb,101.6
2026-08-12,LCS,Pb,102.1
2026-08-13,LCS,Pb,98.2
2026-08-14,LCS,Pb,96.1
2026-08-15,LCS,Pb,97.9
2026-08-16,LCS,Pb,99.5
2026-08-17,LCS,Pb,102.3
2026-08-18,LCS,Pb,103
2026-08-19,LCS,Pb,95.2
2026-08-20,LCS,Pb,96.3
2026-08-21,LCS,Pb,104.7
2026-08-22,LCS,Pb,99.5
2026-08-23,LCS,Pb,98.4
2026-08-24,LCS,Pb,104.6
2026-08-25,LCS,Pb,101.1
2026-08-26,LCS,Pb,101.3
2026-08-27,LCS,Pb,98.9
2026-08-28,LCS,Pb,109.4
2026-08-29,LCS,Pb,94
2026-08-30,LCS,Pb,104.7
2026-08-31,LCS,Pb,100.6
2026-09-01,LCS,Pb,100.6
2026-09-02,LCS,Pb,103.8
2026-09-03,LCS,Pb,105.9
2026-09-04,LCS,Pb,105.9
2026-09-05,LCS,Pb,100.9
2026-09-06,LCS,Pb,99.5
2026-09-07,LCS,Pb,90.5
2026-09-08,LCS,Pb,94.3
2026-09-09,LCS,Pb,101`;

const TREND_RUN_LENGTH = 7;

/**
 * 解析單行 CSV（支援引號內含逗號）
 */
function parseCSVLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * 嚴格數字檢查
 */
function parseStrictNumber(str) {
  if (typeof str !== 'string') return NaN;
  const trimmed = str.trim().replace(/%$/, '').trim();
  if (!trimmed) return NaN;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return NaN;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCSVField(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default {
  id: 'qc',
  title: 'QC 管制圖',
  description: '上傳品管回收率 CSV，自動計算均值與標準差 (Mean ± 2SD/3SD) 或自訂上下限，繪製互動式管制圖並偵測異常與連續趨勢偏移。',

  render(container) {
    container.innerHTML = `
      <!-- 資料匯入與界線設定區 -->
      <div class="card">
        <h3 class="card-title">📈 品管數據匯入與管制界線設定</h3>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 14px;">
          支援上傳每日品管檢測 CSV（包含 Date、QC Sample、Element、Recovery (%) 欄位），自動繪製互動式管制圖。
        </p>

        <!-- 拖曳上傳區 -->
        <div id="qc-dropzone" class="upload-dropzone">
          <input type="file" id="qc-file-input" accept=".csv,text/csv" style="display: none;" />
          <div class="dropzone-icon">📥</div>
          <div class="dropzone-title">點擊選擇品管 CSV 檔案，或直接拖曳至此處</div>
          <div class="dropzone-sub">支援多元素／多品管類型檔案，系統將自動分組切換</div>
        </div>

        <div id="qc-current-file-info" style="margin-top: 12px; font-size: 13px; color: var(--text-muted); display: none;">
          <strong>目前載入檔案：</strong> <span id="qc-current-filename"></span>
        </div>

        <!-- 控制按鈕列 -->
        <div class="btn-row" style="margin-top: 18px; align-items: center;">
          <button id="btn-qc-demo" class="btn btn-primary" type="button">
            🧪 載入示範數據 (lcs_pb_recovery.csv)
          </button>
          <button id="btn-qc-clear" class="btn btn-danger-outline btn-sm" type="button" style="display: none;">
            清空重置
          </button>
        </div>

        <!-- 群組與界線模式控制列（載入資料後顯示） -->
        <div id="qc-controls-bar" style="display: none; margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--border-color);">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; align-items: end;">
            <div id="qc-group-select-wrap" class="form-group" style="margin-bottom: 0;">
              <label class="form-label" for="qc-group-select">📌 切換品管項目群組：</label>
              <select id="qc-group-select" class="form-input-bordered"></select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" for="qc-limit-mode">📏 管制界線計算模式：</label>
              <select id="qc-limit-mode" class="form-input-bordered">
                <option value="stats" selected>統計界線（Mean ± 2SD 警告 / ± 3SD 管制）</option>
                <option value="fixed">自訂固定上下限（如 80% ～ 120%）</option>
              </select>
            </div>
          </div>

          <!-- 自訂固定上下限輸入區 -->
          <div id="qc-fixed-limits-panel" style="display: none; margin-top: 14px; padding: 14px 16px; background: #F8F7F4; border: 1px solid var(--border-color); border-radius: var(--radius-md);">
            <div style="display: flex; flex-wrap: wrap; gap: 14px; align-items: end;">
              <div>
                <label class="form-label" for="qc-fixed-lower" style="font-size: 13px;">合格下限 (%)</label>
                <input id="qc-fixed-lower" type="number" step="0.1" value="80" class="form-input-bordered" style="width: 120px;" />
              </div>
              <div>
                <label class="form-label" for="qc-fixed-upper" style="font-size: 13px;">合格上限 (%)</label>
                <input id="qc-fixed-upper" type="number" step="0.1" value="120" class="form-input-bordered" style="width: 120px;" />
              </div>
              <button id="btn-qc-apply-fixed" class="btn btn-primary btn-sm" type="button">
                套用界線
              </button>
            </div>
          </div>
        </div>

        <div id="qc-error-msg" class="error-box"></div>
        <div id="qc-invalid-rows-notice" class="error-box" style="background-color: #FBF6EC; border-color: #E5D4B3; color: #8A6B32;"></div>
      </div>

      <!-- 結果分析區 -->
      <div id="qc-results-section" style="display: none;">
        <!-- 頂部統計摘要看板 -->
        <div class="summary-grid" style="grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));">
          <div class="stat-card total">
            <div class="stat-icon">📊</div>
            <div>
              <div class="stat-info-title">有效數據筆數</div>
              <div id="qc-stat-count" class="stat-info-val">0</div>
            </div>
          </div>

          <div class="stat-card success">
            <div class="stat-icon">🎯</div>
            <div>
              <div class="stat-info-title">平均值 ± 標準差</div>
              <div id="qc-stat-mean-sd" class="stat-info-val" style="font-size: 17px; color: var(--success-color);">-</div>
            </div>
          </div>

          <div class="stat-card" style="border-color: #E8D9BC;">
            <div class="stat-icon" style="background-color: #FBF6EC; color: var(--accent-gold);">⚠️</div>
            <div>
              <div class="stat-info-title">警告 / 趨勢偏移筆數</div>
              <div id="qc-stat-warn" class="stat-info-val" style="color: #A17E43;">0</div>
            </div>
          </div>

          <div class="stat-card warning">
            <div class="stat-icon">🚨</div>
            <div>
              <div class="stat-info-title">超出管制線 (失控)</div>
              <div id="qc-stat-ooc" class="stat-info-val" style="color: var(--danger-color);">0</div>
            </div>
          </div>
        </div>

        <!-- 區塊一：互動式 QC 管制圖 (原生 SVG) -->
        <div class="card">
          <div class="result-header">
            <div>
              <span class="result-title" id="qc-chart-title">📈 互動式 QC 管制圖</span>
              <p id="qc-chart-subtitle" style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                滑鼠移至圓點可查看詳細數值與判定狀態；連續 7 點落在均值同側將自動標記趨勢偏移。
              </p>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <button id="btn-qc-copy-summary" class="btn btn-copy btn-sm" type="button">
                📋 一鍵複製統計摘要
              </button>
              <button id="btn-qc-download-png" class="btn btn-download btn-sm" type="button">
                🖼️ 下載管制圖 (PNG)
              </button>
            </div>
          </div>

          <!-- 圖例說明 -->
          <div style="display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--text-muted); margin-bottom: 12px;">
            <span style="display: inline-flex; align-items: center; gap: 5px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: #6F8F7E; display: inline-block;"></span> 正常
            </span>
            <span style="display: inline-flex; align-items: center; gap: 5px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: #C2A676; display: inline-block;"></span> 警告 (±2SD) / 趨勢偏移 (≥7點同側)
            </span>
            <span style="display: inline-flex; align-items: center; gap: 5px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: #B76E6E; display: inline-block;"></span> 超出管制線 (±3SD 或自訂上下限)
            </span>
          </div>

          <!-- SVG 圖表容器 + 浮動 Tooltip -->
          <div id="qc-chart-wrap" style="position: relative; width: 100%; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: #FFFFFF; overflow: hidden;">
            <div id="qc-svg-host" style="width: 100%;"></div>
            <div id="qc-tooltip" style="
              display: none;
              position: absolute;
              pointer-events: none;
              background: rgba(44, 52, 55, 0.94);
              color: #FFFFFF;
              padding: 9px 12px;
              border-radius: 8px;
              font-size: 12px;
              line-height: 1.5;
              box-shadow: 0 4px 12px rgba(0,0,0,0.16);
              z-index: 20;
              min-width: 165px;
            "></div>
          </div>
        </div>

        <!-- 區塊二：異常與警示點清單 -->
        <div class="card" style="border-color: #E7D4C0; background: #FFFDFA;">
          <div class="result-header">
            <div>
              <span class="result-title" style="color: #9A7236;">
                ⚠️ 異常與警示點清單
              </span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                僅列出超出警告線 / 管制線，或符合連續 7 點趨勢偏移提醒之數據。
              </p>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <button id="btn-qc-copy-alerts" class="btn btn-copy btn-sm" type="button">
                📋 一鍵複製警示清單
              </button>
              <button id="btn-qc-download-alerts" class="btn btn-download btn-sm" type="button">
                💾 下載警示 CSV
              </button>
            </div>
          </div>

          <div id="qc-alerts-table-wrap" class="table-responsive">
            <table class="morandi-table">
              <thead>
                <tr>
                  <th>日期</th>
                  <th>品管類型</th>
                  <th>元素</th>
                  <th>回收率 (%)</th>
                  <th>偏離程度</th>
                  <th>異常與警示說明</th>
                </tr>
              </thead>
              <tbody id="qc-alerts-body"></tbody>
            </table>
          </div>
          <div id="qc-no-alerts-msg" style="display: none; padding: 18px; text-align: center; color: var(--success-color); font-weight: 600;">
            ✨ 本組所有品管數據皆落在正常範圍內，無單點超線或趨勢偏移！
          </div>
        </div>

        <!-- 區塊三：完整品管紀錄表 -->
        <div class="card">
          <div class="result-header">
            <div>
              <span class="result-title">📋 完整品管紀錄表</span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                依日期排序列出本組全部品管紀錄與判定狀態。
              </p>
            </div>
            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
              <select id="qc-filter-status" class="form-input-bordered" style="width: auto; padding: 5px 10px; font-size: 13px;">
                <option value="all">全部紀錄</option>
                <option value="normal">僅看正常</option>
                <option value="flagged">僅看警告與異常</option>
              </select>
              <button id="btn-qc-copy-records" class="btn btn-copy btn-sm" type="button">
                📋 一鍵複製完整紀錄
              </button>
              <button id="btn-qc-download-records" class="btn btn-download btn-sm" type="button">
                💾 下載完整紀錄 CSV
              </button>
            </div>
          </div>

          <div class="table-responsive" style="max-height: 460px; overflow-y: auto;">
            <table class="morandi-table">
              <thead style="position: sticky; top: 0; z-index: 1;">
                <tr>
                  <th>No</th>
                  <th>日期</th>
                  <th>品管類型</th>
                  <th>元素</th>
                  <th>回收率 (%)</th>
                  <th>Z 值 (SD 倍數)</th>
                  <th>判定狀態</th>
                </tr>
              </thead>
              <tbody id="qc-records-body"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    const dropzone = document.getElementById('qc-dropzone');
    const fileInput = document.getElementById('qc-file-input');
    const currentFileInfo = document.getElementById('qc-current-file-info');
    const currentFilenameEl = document.getElementById('qc-current-filename');

    const demoBtn = document.getElementById('btn-qc-demo');
    const clearBtn = document.getElementById('btn-qc-clear');
    const controlsBar = document.getElementById('qc-controls-bar');
    const groupSelectWrap = document.getElementById('qc-group-select-wrap');
    const groupSelect = document.getElementById('qc-group-select');
    const limitModeSelect = document.getElementById('qc-limit-mode');
    const fixedLimitsPanel = document.getElementById('qc-fixed-limits-panel');
    const fixedLowerInput = document.getElementById('qc-fixed-lower');
    const fixedUpperInput = document.getElementById('qc-fixed-upper');
    const applyFixedBtn = document.getElementById('btn-qc-apply-fixed');

    const errorBox = document.getElementById('qc-error-msg');
    const invalidNoticeBox = document.getElementById('qc-invalid-rows-notice');
    const resultsSection = document.getElementById('qc-results-section');

    const statCount = document.getElementById('qc-stat-count');
    const statMeanSd = document.getElementById('qc-stat-mean-sd');
    const statWarn = document.getElementById('qc-stat-warn');
    const statOoc = document.getElementById('qc-stat-ooc');

    const chartTitle = document.getElementById('qc-chart-title');
    const chartSubtitle = document.getElementById('qc-chart-subtitle');
    const chartWrap = document.getElementById('qc-chart-wrap');
    const svgHost = document.getElementById('qc-svg-host');
    const tooltip = document.getElementById('qc-tooltip');

    const copySummaryBtn = document.getElementById('btn-qc-copy-summary');
    const downloadPngBtn = document.getElementById('btn-qc-download-png');

    const alertsTableWrap = document.getElementById('qc-alerts-table-wrap');
    const alertsBody = document.getElementById('qc-alerts-body');
    const noAlertsMsg = document.getElementById('qc-no-alerts-msg');
    const copyAlertsBtn = document.getElementById('btn-qc-copy-alerts');
    const downloadAlertsBtn = document.getElementById('btn-qc-download-alerts');

    const filterStatus = document.getElementById('qc-filter-status');
    const recordsBody = document.getElementById('qc-records-body');
    const copyRecordsBtn = document.getElementById('btn-qc-copy-records');
    const downloadRecordsBtn = document.getElementById('btn-qc-download-records');

    // 狀態資料
    let groupedSeries = new Map();
    let invalidRows = [];
    let currentAnalysis = null;
    let fixedLower = 80;
    let fixedUpper = 120;

    // === 檔案拖曳與按鈕事件 ===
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

    demoBtn.addEventListener('click', () => {
      processCsvText(DEMO_CSV, 'lcs_pb_recovery.csv（示範數據）');
    });

    clearBtn.addEventListener('click', () => {
      groupedSeries.clear();
      invalidRows = [];
      currentAnalysis = null;
      resultsSection.style.display = 'none';
      controlsBar.style.display = 'none';
      currentFileInfo.style.display = 'none';
      clearBtn.style.display = 'none';
      svgHost.innerHTML = '';
      tooltip.style.display = 'none';
      fileInput.value = '';
      hideMessages();
    });

    groupSelect.addEventListener('change', () => {
      analyzeAndRender();
    });

    limitModeSelect.addEventListener('change', () => {
      const isFixed = limitModeSelect.value === 'fixed';
      fixedLimitsPanel.style.display = isFixed ? 'block' : 'none';
      if (isFixed) {
        applyFixedLimits(false);
      } else {
        hideError();
        analyzeAndRender();
      }
    });

    applyFixedBtn.addEventListener('click', () => {
      applyFixedLimits(true);
    });

    function applyFixedLimits(showFeedback) {
      const low = parseStrictNumber(fixedLowerInput.value);
      const high = parseStrictNumber(fixedUpperInput.value);
      if (isNaN(low) || isNaN(high)) {
        showError('自訂固定上下限請輸入合法的數字。');
        return;
      }
      if (low >= high) {
        showError('固定「下限 (%)」必須小於「上限 (%)」，請重新調整。');
        return;
      }
      hideError();
      fixedLower = low;
      fixedUpper = high;
      if (showFeedback) {
        window.showToast(`✅ 已套用固定界線：${fixedLower}% ～ ${fixedUpper}%`);
      }
      analyzeAndRender();
    }

    function handleFile(file) {
      hideMessages();
      if (!file.name.toLowerCase().endsWith('.csv')) {
        showError('請上傳副檔名為 .csv 的品管紀錄檔案。');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        processCsvText(e.target.result, file.name);
      };
      reader.readAsText(file, 'UTF-8');
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = 'block';
    }

    function hideError() {
      errorBox.textContent = '';
      errorBox.style.display = 'none';
    }

    function hideMessages() {
      hideError();
      invalidNoticeBox.textContent = '';
      invalidNoticeBox.style.display = 'none';
    }

    // === CSV 解析 ===
    function mapHeaders(headers) {
      const map = { date: -1, qcSample: -1, element: -1, recovery: -1 };
      headers.forEach((h, idx) => {
        const key = h.toLowerCase().replace(/\s+/g, '');
        if (key === 'date' || key.includes('日期')) {
          map.date = idx;
        } else if (key.includes('qcsample') || key === 'sample' || key.includes('品管類型') || key.includes('品管樣品')) {
          map.qcSample = idx;
        } else if (key.includes('element') || key.includes('analyte') || key.includes('元素') || key.includes('項目')) {
          map.element = idx;
        } else if (key.includes('recovery') || key.includes('回收率')) {
          map.recovery = idx;
        }
      });
      return map;
    }

    function processCsvText(csvText, filename) {
      hideMessages();
      const cleaned = csvText.replace(/^\uFEFF/, '');
      const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

      if (lines.length < 2) {
        showError('CSV 檔案內容不足，請確認至少包含標題列與兩筆以上的數據。');
        return;
      }

      const headers = parseCSVLine(lines[0]);
      const colMap = mapHeaders(headers);

      if (colMap.date === -1 || colMap.recovery === -1) {
        showError('找不到必要欄位（Date 與 Recovery (%)），請確認 CSV 標題列名稱是否正確。');
        return;
      }

      const groups = new Map();
      const badRows = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        const dateStr = (cols[colMap.date] || '').trim();
        const qcSample = colMap.qcSample !== -1 ? ((cols[colMap.qcSample] || '').trim() || 'QC') : 'QC';
        const element = colMap.element !== -1 ? ((cols[colMap.element] || '').trim() || '項目') : '項目';
        const recRaw = (cols[colMap.recovery] || '').trim();

        if (!dateStr && !recRaw) continue;

        const recVal = parseStrictNumber(recRaw);
        if (!dateStr || isNaN(recVal)) {
          badRows.push(`第 ${i + 1} 列（日期：${dateStr || '空白'}，數值：${recRaw || '空白'}）`);
          continue;
        }

        const groupKey = `${qcSample} - ${element}`;
        if (!groups.has(groupKey)) {
          groups.set(groupKey, []);
        }
        groups.get(groupKey).push({
          rawIndex: i,
          date: dateStr,
          qcSample,
          element,
          recovery: recVal
        });
      }

      if (groups.size === 0) {
        showError('檔案中沒有可繪圖的有效品管數據，請檢查日期與回收率數值格式。');
        return;
      }

      // 各群組依日期由舊到新排序
      groups.forEach((arr) => {
        arr.sort((a, b) => {
          const ta = Date.parse(a.date);
          const tb = Date.parse(b.date);
          if (!isNaN(ta) && !isNaN(tb) && ta !== tb) {
            return ta - tb;
          }
          if (a.date !== b.date) {
            return a.date.localeCompare(b.date);
          }
          return a.rawIndex - b.rawIndex;
        });
      });

      groupedSeries = groups;
      invalidRows = badRows;

      if (invalidRows.length > 0) {
        invalidNoticeBox.textContent = `⚠️ 已自動略過 ${invalidRows.length} 筆格式異常或空白資料（不納入平均值與標準差計算）：${invalidRows.slice(0, 4).join('、')}${invalidRows.length > 4 ? '…' : ''}`;
        invalidNoticeBox.style.display = 'block';
      }

      // 更新群組下拉選單
      groupSelect.innerHTML = '';
      Array.from(groupedSeries.keys()).forEach(key => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = `${key}（${groupedSeries.get(key).length} 筆）`;
        groupSelect.appendChild(opt);
      });
      groupSelectWrap.style.display = groupedSeries.size > 1 ? 'block' : 'none';

      currentFilenameEl.textContent = filename;
      currentFileInfo.style.display = 'block';
      controlsBar.style.display = 'block';
      clearBtn.style.display = 'inline-flex';

      analyzeAndRender();
    }

    // === 統計分析與規則判定 ===
    function analyzeAndRender() {
      const selectedGroup = groupSelect.value;
      const rawPoints = groupedSeries.get(selectedGroup);
      if (!rawPoints || rawPoints.length === 0) return;

      const mode = limitModeSelect.value; // 'stats' | 'fixed'
      const n = rawPoints.length;

      if (mode === 'stats' && n < 2) {
        showError(`「${selectedGroup}」僅有 ${n} 筆有效數據，統計界線模式至少需要 2 筆以上才能計算標準差；您可切換為「自訂固定上下限」模式查看。`);
        resultsSection.style.display = 'none';
        return;
      }

      hideError();

      const mean = rawPoints.reduce((acc, p) => acc + p.recovery, 0) / n;
      const variance = n > 1
        ? rawPoints.reduce((acc, p) => acc + Math.pow(p.recovery - mean, 2), 0) / (n - 1)
        : 0;
      const sd = Math.sqrt(variance);

      const ucl = mode === 'stats' ? mean + 3 * sd : fixedUpper;
      const lcl = mode === 'stats' ? mean - 3 * sd : fixedLower;
      const uwl = mode === 'stats' ? mean + 2 * sd : null;
      const lwl = mode === 'stats' ? mean - 2 * sd : null;

      // 連續 7 點同側計算
      let runSide = 0; // 1 = above mean, -1 = below mean
      let runCount = 0;

      const evaluated = rawPoints.map((pt, idx) => {
        if (pt.recovery > mean) {
          runCount = runSide === 1 ? runCount + 1 : 1;
          runSide = 1;
        } else if (pt.recovery < mean) {
          runCount = runSide === -1 ? runCount + 1 : 1;
          runSide = -1;
        } else {
          runSide = 0;
          runCount = 0;
        }

        const isTrend = runCount >= TREND_RUN_LENGTH;
        const zScore = sd > 0 ? (pt.recovery - mean) / sd : 0;

        let isOutOfControl = false;
        let isWarning = false;

        if (mode === 'stats') {
          if (pt.recovery > ucl || pt.recovery < lcl) {
            isOutOfControl = true;
          } else if (pt.recovery > uwl || pt.recovery < lwl) {
            isWarning = true;
          }
        } else {
          if (pt.recovery > fixedUpper || pt.recovery < fixedLower) {
            isOutOfControl = true;
          }
        }

        let severity = 'normal'; // 'normal' | 'warning' | 'ooc'
        const reasons = [];

        if (isOutOfControl) {
          severity = 'ooc';
          reasons.push(mode === 'stats' ? '超出管制線 (±3SD)' : '超出固定上下限');
        } else if (isWarning) {
          severity = 'warning';
          reasons.push('超出警告線 (±2SD)');
        }

        if (isTrend) {
          if (severity === 'normal') severity = 'warning';
          reasons.push(`趨勢偏移 (連續第 ${runCount} 點在均值${runSide === 1 ? '上方' : '下方'})`);
        }

        let statusText = '✅ 正常';
        if (severity === 'ooc') {
          statusText = `🚨 ${reasons.join(' / ')}`;
        } else if (severity === 'warning') {
          statusText = `⚠️ ${reasons.join(' / ')}`;
        }

        let deviationText = `${zScore >= 0 ? '+' : ''}${zScore.toFixed(2)} SD`;
        if (mode === 'fixed' && isOutOfControl) {
          const diff = pt.recovery > fixedUpper
            ? `+${(pt.recovery - fixedUpper).toFixed(2)}% (高於上限)`
            : `-${(fixedLower - pt.recovery).toFixed(2)}% (低於下限)`;
          deviationText = diff;
        }

        return {
          no: idx + 1,
          date: pt.date,
          qcSample: pt.qcSample,
          element: pt.element,
          recovery: pt.recovery,
          zScore,
          zScoreText: `${zScore >= 0 ? '+' : ''}${zScore.toFixed(2)} SD`,
          deviationText,
          isOutOfControl,
          isWarning,
          isTrend,
          isFlagged: isOutOfControl || isWarning || isTrend,
          severity,
          statusText
        };
      });

      currentAnalysis = {
        groupKey: selectedGroup,
        mode,
        n,
        mean,
        sd,
        ucl,
        lcl,
        uwl,
        lwl,
        points: evaluated,
        alerts: evaluated.filter(p => p.isFlagged)
      };

      renderDashboard(currentAnalysis);
      renderSvgChart(currentAnalysis);
      renderAlertsTable(currentAnalysis);
      renderRecordsTable(currentAnalysis);

      resultsSection.style.display = 'block';
    }

    function renderDashboard(analysis) {
      const warnOrTrendCount = analysis.points.filter(p => !p.isOutOfControl && (p.isWarning || p.isTrend)).length;
      const oocCount = analysis.points.filter(p => p.isOutOfControl).length;

      statCount.textContent = analysis.n;
      statMeanSd.textContent = `${analysis.mean.toFixed(2)}% ± ${analysis.sd.toFixed(2)}%`;
      statWarn.textContent = warnOrTrendCount;
      statOoc.textContent = oocCount;

      chartTitle.textContent = `📈 ${analysis.groupKey} 品管管制圖`;
      if (analysis.mode === 'stats') {
        chartSubtitle.textContent = `統計界線：Mean = ${analysis.mean.toFixed(2)}%，警告線 (±2SD) = ${analysis.lwl.toFixed(2)}%～${analysis.uwl.toFixed(2)}%，管制線 (±3SD) = ${analysis.lcl.toFixed(2)}%～${analysis.ucl.toFixed(2)}%`;
      } else {
        chartSubtitle.textContent = `自訂固定界線：下限 = ${analysis.lcl.toFixed(1)}%，上限 = ${analysis.ucl.toFixed(1)}%（實測均值 = ${analysis.mean.toFixed(2)}%）`;
      }
    }

    // === 原生 SVG 管制圖繪製 ===
    function renderSvgChart(analysis) {
      const width = 880;
      const height = 370;
      const pad = { top: 28, right: 118, bottom: 56, left: 60 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;

      const allValues = analysis.points.map(p => p.recovery);
      allValues.push(analysis.ucl, analysis.lcl, analysis.mean);
      if (analysis.uwl !== null) allValues.push(analysis.uwl, analysis.lwl);

      const rawMin = Math.min(...allValues);
      const rawMax = Math.max(...allValues);
      const span = Math.max(rawMax - rawMin, 4);
      const yMin = rawMin - span * 0.12;
      const yMax = rawMax + span * 0.12;

      const xForIndex = (i) => {
        if (analysis.n === 1) return pad.left + plotW / 2;
        return pad.left + (i / (analysis.n - 1)) * plotW;
      };

      const yForVal = (val) => {
        return pad.top + ((yMax - val) / (yMax - yMin)) * plotH;
      };

      // Y 軸網格刻度（5 條）
      const yTicks = [];
      for (let t = 0; t <= 4; t++) {
        const val = yMin + (t / 4) * (yMax - yMin);
        yTicks.push(val);
      }

      const gridSvg = yTicks.map(val => {
        const y = yForVal(val).toFixed(1);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#EFECE6" stroke-width="1" />
          <text x="${pad.left - 10}" y="${Number(y) + 4}" text-anchor="end" fill="#757F83" font-size="11" font-family="sans-serif">${val.toFixed(1)}%</text>
        `;
      }).join('');

      // 水平界線 helper
      const refLines = [];
      if (analysis.mode === 'stats') {
        refLines.push({ val: analysis.ucl, label: `UCL ${analysis.ucl.toFixed(2)}%`, color: '#B76E6E', dash: '6,4', width: 1.5 });
        refLines.push({ val: analysis.uwl, label: `UWL ${analysis.uwl.toFixed(2)}%`, color: '#C2A676', dash: '4,4', width: 1.3 });
        refLines.push({ val: analysis.mean, label: `Mean ${analysis.mean.toFixed(2)}%`, color: '#6F8F7E', dash: '', width: 1.8 });
        refLines.push({ val: analysis.lwl, label: `LWL ${analysis.lwl.toFixed(2)}%`, color: '#C2A676', dash: '4,4', width: 1.3 });
        refLines.push({ val: analysis.lcl, label: `LCL ${analysis.lcl.toFixed(2)}%`, color: '#B76E6E', dash: '6,4', width: 1.5 });
      } else {
        refLines.push({ val: analysis.ucl, label: `上限 ${analysis.ucl.toFixed(1)}%`, color: '#B76E6E', dash: '6,4', width: 1.6 });
        refLines.push({ val: analysis.mean, label: `Mean ${analysis.mean.toFixed(2)}%`, color: '#6F8F7E', dash: '', width: 1.6 });
        refLines.push({ val: analysis.lcl, label: `下限 ${analysis.lcl.toFixed(1)}%`, color: '#B76E6E', dash: '6,4', width: 1.6 });
      }

      const refLinesSvg = refLines.map(line => {
        const y = yForVal(line.val).toFixed(1);
        const dashAttr = line.dash ? `stroke-dasharray="${line.dash}"` : '';
        return `
          <line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="${line.color}" stroke-width="${line.width}" ${dashAttr} />
          <text x="${pad.left + plotW + 8}" y="${Number(y) + 4}" fill="${line.color}" font-size="11" font-weight="600" font-family="sans-serif">${escapeHtml(line.label)}</text>
        `;
      }).join('');

      // X 軸日期刻度（最多顯示約 8 個標籤，避免擠在一起）
      const labelStep = Math.max(1, Math.ceil(analysis.n / 8));
      const xTicksSvg = analysis.points.map((pt, i) => {
        if (i % labelStep !== 0 && i !== analysis.n - 1) return '';
        const x = xForIndex(i).toFixed(1);
        const yBase = pad.top + plotH;
        return `
          <line x1="${x}" y1="${yBase}" x2="${x}" y2="${yBase + 5}" stroke="#CFCBC2" stroke-width="1" />
          <text x="${x}" y="${yBase + 20}" text-anchor="middle" fill="#757F83" font-size="10.5" font-family="sans-serif">${escapeHtml(pt.date)}</text>
        `;
      }).join('');

      // 數據折線
      const polylinePoints = analysis.points
        .map((pt, i) => `${xForIndex(i).toFixed(1)},${yForVal(pt.recovery).toFixed(1)}`)
        .join(' ');

      // 數據圓點
      const nodesSvg = analysis.points.map((pt, i) => {
        const cx = xForIndex(i).toFixed(1);
        const cy = yForVal(pt.recovery).toFixed(1);
        let fill = '#6F8F7E';
        let r = 4.2;
        let halo = '';

        if (pt.severity === 'ooc') {
          fill = '#B76E6E';
          r = 5.8;
          halo = `<circle cx="${cx}" cy="${cy}" r="9.5" fill="rgba(183, 110, 110, 0.2)" />`;
        } else if (pt.severity === 'warning') {
          fill = '#C2A676';
          r = 5.2;
          halo = `<circle cx="${cx}" cy="${cy}" r="8.5" fill="rgba(194, 166, 118, 0.22)" />`;
        }

        return `
          <g class="qc-node-group" data-idx="${i}" style="cursor: pointer;">
            ${halo}
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#FFFFFF" stroke-width="1.6" />
            <circle cx="${cx}" cy="${cy}" r="11" fill="transparent" />
          </g>
        `;
      }).join('');

      svgHost.innerHTML = `
        <svg id="qc-chart-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" style="width: 100%; height: auto; display: block; background: #FFFFFF;">
          <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF" />
          <text x="${pad.left}" y="18" fill="#2C3437" font-size="12.5" font-weight="700" font-family="sans-serif">${escapeHtml(analysis.groupKey)} — Recovery (%) 管制圖</text>
          ${gridSvg}
          <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="none" stroke="#E2DFD8" stroke-width="1" />
          ${refLinesSvg}
          ${xTicksSvg}
          <polyline fill="none" stroke="#5E7C8D" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${polylinePoints}" />
          ${nodesSvg}
        </svg>
      `;

      // 綁定滑鼠 Tooltip 互動
      const nodeGroups = svgHost.querySelectorAll('.qc-node-group');
      nodeGroups.forEach(group => {
        group.addEventListener('mouseenter', (e) => {
          const idx = Number(group.dataset.idx);
          const pt = analysis.points[idx];
          if (!pt) return;

          tooltip.innerHTML = `
            <div style="font-weight: 700; margin-bottom: 3px;">${escapeHtml(pt.date)}</div>
            <div>項目：${escapeHtml(pt.qcSample)} / ${escapeHtml(pt.element)}</div>
            <div>回收率：<strong>${pt.recovery}%</strong></div>
            <div>偏離度：${escapeHtml(pt.zScoreText)}</div>
            <div style="margin-top: 3px; color: ${pt.severity === 'ooc' ? '#F3B4B4' : (pt.severity === 'warning' ? '#F3D79B' : '#A9D2BC')};">
              ${escapeHtml(pt.statusText)}
            </div>
          `;
          tooltip.style.display = 'block';
          positionTooltip(e);
        });

        group.addEventListener('mousemove', positionTooltip);

        group.addEventListener('mouseleave', () => {
          tooltip.style.display = 'none';
        });
      });
    }

    function positionTooltip(e) {
      const rect = chartWrap.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;

      const tipW = tooltip.offsetWidth || 175;
      const tipH = tooltip.offsetHeight || 100;

      let left = relX + 14;
      if (left + tipW > rect.width - 8) {
        left = relX - tipW - 14;
      }
      let top = relY - tipH / 2;
      if (top < 8) top = 8;
      if (top + tipH > rect.height - 8) top = rect.height - tipH - 8;

      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    }

    // === 表格渲染 ===
    function renderAlertsTable(analysis) {
      if (analysis.alerts.length === 0) {
        alertsTableWrap.style.display = 'none';
        noAlertsMsg.style.display = 'block';
        alertsBody.innerHTML = '';
        return;
      }

      alertsTableWrap.style.display = 'block';
      noAlertsMsg.style.display = 'none';

      alertsBody.innerHTML = analysis.alerts.map(pt => {
        const isOoc = pt.severity === 'ooc';
        const badgeStyle = isOoc
          ? 'class="badge badge-danger"'
          : 'class="badge" style="background-color: #FBF6EC; color: #9A7236;"';
        const valColor = isOoc ? 'var(--danger-color)' : '#9A7236';

        return `
          <tr>
            <td><strong>${escapeHtml(pt.date)}</strong></td>
            <td>${escapeHtml(pt.qcSample)}</td>
            <td>${escapeHtml(pt.element)}</td>
            <td style="font-weight: 700; color: ${valColor};">${pt.recovery}%</td>
            <td>${escapeHtml(pt.deviationText)}</td>
            <td><span ${badgeStyle}>${escapeHtml(pt.statusText)}</span></td>
          </tr>
        `;
      }).join('');
    }

    function getFilteredRecords() {
      if (!currentAnalysis) return [];
      const mode = filterStatus.value;
      return currentAnalysis.points.filter(pt => {
        if (mode === 'normal') return pt.severity === 'normal';
        if (mode === 'flagged') return pt.isFlagged;
        return true;
      });
    }

    function renderRecordsTable(analysis) {
      const rows = getFilteredRecords();
      recordsBody.innerHTML = rows.map(pt => {
        let badgeHtml = `<span class="badge badge-success">${escapeHtml(pt.statusText)}</span>`;
        if (pt.severity === 'ooc') {
          badgeHtml = `<span class="badge badge-danger">${escapeHtml(pt.statusText)}</span>`;
        } else if (pt.severity === 'warning') {
          badgeHtml = `<span class="badge" style="background-color: #FBF6EC; color: #9A7236;">${escapeHtml(pt.statusText)}</span>`;
        }

        return `
          <tr>
            <td style="color: var(--text-muted);">${pt.no}</td>
            <td><strong>${escapeHtml(pt.date)}</strong></td>
            <td>${escapeHtml(pt.qcSample)}</td>
            <td>${escapeHtml(pt.element)}</td>
            <td style="font-weight: 600;">${pt.recovery}%</td>
            <td>${escapeHtml(pt.zScoreText)}</td>
            <td>${badgeHtml}</td>
          </tr>
        `;
      }).join('');
    }

    filterStatus.addEventListener('change', () => {
      if (currentAnalysis) renderRecordsTable(currentAnalysis);
    });

    // === 複製與匯出功能 ===
    copySummaryBtn.addEventListener('click', () => {
      if (!currentAnalysis) return;
      const a = currentAnalysis;
      const warnCount = a.points.filter(p => !p.isOutOfControl && (p.isWarning || p.isTrend)).length;
      const oocCount = a.points.filter(p => p.isOutOfControl).length;

      const lines = [
        `QC 管制圖統計摘要（${a.groupKey}）`,
        `有效筆數：${a.n} 筆`,
        `平均值 (Mean)：${a.mean.toFixed(2)}%`,
        `標準差 (SD)：${a.sd.toFixed(2)}%`,
        a.mode === 'stats'
          ? `警告界線 (±2SD)：${a.lwl.toFixed(2)}% ～ ${a.uwl.toFixed(2)}%`
          : `自訂固定界線：${a.lcl.toFixed(1)}% ～ ${a.ucl.toFixed(1)}%`,
        a.mode === 'stats'
          ? `管制界線 (±3SD)：${a.lcl.toFixed(2)}% ～ ${a.ucl.toFixed(2)}%`
          : '',
        `警告 / 趨勢偏移：${warnCount} 筆`,
        `超出管制線 (失控)：${oocCount} 筆`
      ].filter(Boolean);

      window.copyToClipboard(lines.join('\n'));
    });

    downloadPngBtn.addEventListener('click', () => {
      const svgEl = document.getElementById('qc-chart-svg');
      if (!svgEl || !currentAnalysis) return;

      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = 880 * scale;
        canvas.height = 370 * scale;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(svgUrl);

        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            window.showToast('⚠️ PNG 產生失敗，請稍後再試');
            return;
          }
          const pngUrl = URL.createObjectURL(pngBlob);
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = 'qc_control_chart.png';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(pngUrl);
          window.showToast('✅ qc_control_chart.png 已成功下載！');
        }, 'image/png');
      };
      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        window.showToast('⚠️ 圖檔轉換失敗');
      };
      img.src = svgUrl;
    });

    copyAlertsBtn.addEventListener('click', () => {
      if (!currentAnalysis || currentAnalysis.alerts.length === 0) {
        window.showToast('ℹ️ 目前無異常或警示數據');
        return;
      }
      const headers = ['日期', '品管類型', '元素', '回收率(%)', '偏離程度', '異常與警示說明'];
      const rows = currentAnalysis.alerts.map(pt => [
        pt.date,
        pt.qcSample,
        pt.element,
        pt.recovery,
        pt.deviationText,
        pt.statusText
      ].join('\t'));
      window.copyToClipboard([headers.join('\t'), ...rows].join('\n'));
    });

    downloadAlertsBtn.addEventListener('click', () => {
      if (!currentAnalysis || currentAnalysis.alerts.length === 0) {
        window.showToast('ℹ️ 目前無異常或警示數據可下載');
        return;
      }
      const headers = ['日期', '品管類型', '元素', '回收率_%', '偏離程度', '異常與警示說明'];
      const lines = currentAnalysis.alerts.map(pt => [
        escapeCSVField(pt.date),
        escapeCSVField(pt.qcSample),
        escapeCSVField(pt.element),
        pt.recovery,
        escapeCSVField(pt.deviationText),
        escapeCSVField(pt.statusText)
      ].join(','));
      downloadCSVFile([headers.join(','), ...lines].join('\n'), 'qc_alerts.csv');
    });

    copyRecordsBtn.addEventListener('click', () => {
      const rowsData = getFilteredRecords();
      if (rowsData.length === 0) {
        window.showToast('ℹ️ 目前無紀錄可複製');
        return;
      }
      const headers = ['No', '日期', '品管類型', '元素', '回收率(%)', 'Z值(SD倍數)', '判定狀態'];
      const rows = rowsData.map(pt => [
        pt.no,
        pt.date,
        pt.qcSample,
        pt.element,
        pt.recovery,
        pt.zScoreText,
        pt.statusText
      ].join('\t'));
      window.copyToClipboard([headers.join('\t'), ...rows].join('\n'));
    });

    downloadRecordsBtn.addEventListener('click', () => {
      const rowsData = getFilteredRecords();
      if (rowsData.length === 0) {
        window.showToast('ℹ️ 目前無紀錄可下載');
        return;
      }
      const headers = ['No', '日期', '品管類型', '元素', '回收率_%', 'Z值_SD倍數', '判定狀態'];
      const lines = rowsData.map(pt => [
        pt.no,
        escapeCSVField(pt.date),
        escapeCSVField(pt.qcSample),
        escapeCSVField(pt.element),
        pt.recovery,
        escapeCSVField(pt.zScoreText),
        escapeCSVField(pt.statusText)
      ].join(','));
      downloadCSVFile([headers.join(','), ...lines].join('\n'), 'qc_records.csv');
    });

    function downloadCSVFile(content, filename) {
      const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      window.showToast(`✅ ${filename} 已成功下載！`);
    }
  },

  destroy() {
    // 清理資源（DOM 切換時自動清空）
  }
};
