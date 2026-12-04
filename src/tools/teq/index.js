/**
 * 戴奧辛 TEQ 計算機模組 (tools/teq)
 * 遵守 SPEC.md 與 tools/teq/SPEC.md
 */

// 預設 WHO 2005 TEF 對照表 (對應 doc/WHO2005_TEF.csv)
const DEFAULT_TEF_LIST = [
  { congener: '2,3,7,8-TeCDD', tef: 1 },
  { congener: '1,2,3,7,8-PeCDD', tef: 1 },
  { congener: '1,2,3,4,7,8-HxCDD', tef: 0.1 },
  { congener: '1,2,3,6,7,8-HxCDD', tef: 0.1 },
  { congener: '1,2,3,7,8,9-HxCDD', tef: 0.1 },
  { congener: '1,2,3,4,6,7,8-HpCDD', tef: 0.01 },
  { congener: 'OCDD', tef: 0.0003 },
  { congener: '2,3,7,8-TeCDF', tef: 0.1 },
  { congener: '1,2,3,7,8-PeCDF', tef: 0.03 },
  { congener: '2,3,4,7,8-PeCDF', tef: 0.3 },
  { congener: '1,2,3,4,7,8-HxCDF', tef: 0.1 },
  { congener: '1,2,3,6,7,8-HxCDF', tef: 0.1 },
  { congener: '2,3,4,6,7,8-HxCDF', tef: 0.1 },
  { congener: '1,2,3,7,8,9-HxCDF', tef: 0.1 },
  { congener: '1,2,3,4,6,7,8-HpCDF', tef: 0.01 },
  { congener: '1,2,3,4,7,8,9-HpCDF', tef: 0.01 },
  { congener: 'OCDF', tef: 0.0003 }
];

// 示範樣品數據 (對應 doc/dioxin_congeners.csv)
const DEMO_CSV = `Sample,Congener,Conc (pg/g),DL (pg/g),13C Recovery (%)
S01,"2,3,7,8-TeCDD",ND,0.16,88.5
S01,"1,2,3,7,8-PeCDD",ND,0.071,76.5
S01,"1,2,3,4,7,8-HxCDD",ND,0.198,70.2
S01,"1,2,3,6,7,8-HxCDD",0.981,0.077,64.9
S01,"1,2,3,7,8,9-HxCDD",0.644,0.149,62.4
S01,"1,2,3,4,6,7,8-HpCDD",6.285,0.171,82.5
S01,OCDD,98.384,0.166,67.1
S01,"2,3,7,8-TeCDF",1.359,0.098,98.8
S01,"1,2,3,7,8-PeCDF",0.984,0.112,91.5
S01,"2,3,4,7,8-PeCDF",0.848,0.151,59.8
S01,"1,2,3,4,7,8-HxCDF",2.049,0.197,79.8
S01,"1,2,3,6,7,8-HxCDF",1.765,0.183,71.6
S01,"2,3,4,6,7,8-HxCDF",1.375,0.193,77.7
S01,"1,2,3,7,8,9-HxCDF",0.19,0.173,60.8
S01,"1,2,3,4,6,7,8-HpCDF",9.584,0.137,59.2
S01,"1,2,3,4,7,8,9-HpCDF",0.621,0.18,73
S01,OCDF,22.915,0.077,72.7
S02,"2,3,7,8-TeCDD",0.554,0.164,79.4
S02,"1,2,3,7,8-PeCDD",1.102,0.191,102.1
S02,"1,2,3,4,7,8-HxCDD",1.076,0.141,61.6
S02,"1,2,3,6,7,8-HxCDD",1.739,0.061,81.4
S02,"1,2,3,7,8,9-HxCDD",1.545,0.108,71.2
S02,"1,2,3,4,6,7,8-HpCDD",42.971,0.126,88.7
S02,OCDD,183.601,0.082,57
S02,"2,3,7,8-TeCDF",3.713,0.101,101.1
S02,"1,2,3,7,8-PeCDF",2.01,0.177,55.4
S02,"2,3,4,7,8-PeCDF",2.62,0.086,56.1
S02,"1,2,3,4,7,8-HxCDF",3.405,0.129,77.7
S02,"1,2,3,6,7,8-HxCDF",2.126,0.051,92.8
S02,"2,3,4,6,7,8-HxCDF",3.279,0.171,74.5
S02,"1,2,3,7,8,9-HxCDF",0.644,0.192,101
S02,"1,2,3,4,6,7,8-HpCDF",13.4,0.091,104.4
S02,"1,2,3,4,7,8,9-HpCDF",2.149,0.15,69.6
S02,OCDF,39.647,0.152,98.9
S03,"2,3,7,8-TeCDD",1.769,0.136,94.9
S03,"1,2,3,7,8-PeCDD",4.374,0.131,99.9
S03,"1,2,3,4,7,8-HxCDD",3.172,0.171,57.7
S03,"1,2,3,6,7,8-HxCDD",6.036,0.134,76.8
S03,"1,2,3,7,8,9-HxCDD",4.78,0.113,75.8
S03,"1,2,3,4,6,7,8-HpCDD",61.601,0.102,77.6
S03,OCDD,486.577,0.07,78
S03,"2,3,7,8-TeCDF",10.592,0.147,87.6
S03,"1,2,3,7,8-PeCDF",6.733,0.138,67.4
S03,"2,3,4,7,8-PeCDF",9.695,0.132,72.8
S03,"1,2,3,4,7,8-HxCDF",9.6,0.074,102.3
S03,"1,2,3,6,7,8-HxCDF",8.616,0.122,67.4
S03,"2,3,4,6,7,8-HxCDF",8.649,0.122,64.6
S03,"1,2,3,7,8,9-HxCDF",1.698,0.062,64.8
S03,"1,2,3,4,6,7,8-HpCDF",57.685,0.11,84.7
S03,"1,2,3,4,7,8,9-HpCDF",6.671,0.17,98.3
S03,OCDF,96.35,0.112,55.1
S04,"2,3,7,8-TeCDD",0.441,0.066,82.5
S04,"1,2,3,7,8-PeCDD",0.608,0.188,63.6
S04,"1,2,3,4,7,8-HxCDD",0.65,0.083,56.2
S04,"1,2,3,6,7,8-HxCDD",1.3,0.065,55.3
S04,"1,2,3,7,8,9-HxCDD",1.107,0.061,63.9
S04,"1,2,3,4,6,7,8-HpCDD",17.308,0.078,80.2
S04,OCDD,105.612,0.137,92.6
S04,"2,3,7,8-TeCDF",2.775,0.101,82.1
S04,"1,2,3,7,8-PeCDF",1.806,0.081,77.6
S04,"2,3,4,7,8-PeCDF",2.353,0.174,32.4
S04,"1,2,3,4,7,8-HxCDF",1.744,0.058,86.9
S04,"1,2,3,6,7,8-HxCDF",2.165,0.052,83
S04,"2,3,4,6,7,8-HxCDF",2.256,0.152,71
S04,"1,2,3,7,8,9-HxCDF",0.572,0.106,100.9
S04,"1,2,3,4,6,7,8-HpCDF",14.101,0.121,86.1
S04,"1,2,3,4,7,8,9-HpCDF",1.323,0.139,81.5
S04,OCDF,25.925,0.132,69
S05,"2,3,7,8-TeCDD",4.768,0.13,55.9
S05,"1,2,3,7,8-PeCDD",10.216,0.182,58
S05,"1,2,3,4,7,8-HxCDD",7.313,0.187,83.6
S05,"1,2,3,6,7,8-HxCDD",23.434,0.145,55.8
S05,"1,2,3,7,8,9-HxCDD",14.566,0.06,65.3
S05,"1,2,3,4,6,7,8-HpCDD",258.008,0.179,76.9
S05,OCDD,1430.262,0.121,66.5
S05,"2,3,7,8-TeCDF",25.496,0.194,58
S05,"1,2,3,7,8-PeCDF",24.525,0.191,81.3
S05,"2,3,4,7,8-PeCDF",29.508,0.062,84.5
S05,"1,2,3,4,7,8-HxCDF",34.014,0.115,94.6
S05,"1,2,3,6,7,8-HxCDF",26.452,0.194,102.7
S05,"2,3,4,6,7,8-HxCDF",42.597,0.115,77.2
S05,"1,2,3,7,8,9-HxCDF",5.839,0.189,93.1
S05,"1,2,3,4,6,7,8-HpCDF",253.244,0.083,57
S05,"1,2,3,4,7,8,9-HpCDF",21.216,0.099,76.7
S05,OCDF,266.515,0.165,68.8`;

const RECOVERY_MIN = 50;
const RECOVERY_MAX = 130;

/**
 * 解析單行 CSV（支援引號內的逗號，如 "2,3,7,8-TeCDD"）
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
 * 嚴格數字檢查（避免 "12abc" 被 parseFloat 誤判）
 */
function parseStrictNumber(str) {
  if (typeof str !== 'string') return NaN;
  const trimmed = str.trim();
  if (!trimmed) return NaN;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return NaN;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

/**
 * HTML 字元跳脫
 */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * CSV 欄位跳脫
 */
function escapeCSVField(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * 依據同系物清單建立查詢 Map（不分大小寫）
 */
function buildTefMap(list) {
  const map = new Map();
  list.forEach(item => {
    map.set(item.congener.trim().toLowerCase(), {
      congener: item.congener.trim(),
      tef: item.tef
    });
  });
  return map;
}

export default {
  id: 'teq',
  title: '戴奧辛 TEQ 計算機',
  description: '上傳戴奧辛同系物檢測 CSV，自動依 WHO TEF 與 ND = 1/2 DL 規則計算樣品總 TEQ，並檢核 13C 回收率品管警示。',

  render(container) {
    container.innerHTML = `
      <!-- 資料匯入與規則設定區 -->
      <div class="card">
        <h3 class="card-title">🧬 戴奧辛檢測數據匯入</h3>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 14px;">
          支援上傳實驗室檢測 CSV（包含樣品編號、同系物名稱、實測濃度、偵測極限 DL 與 13C 回收率）。
        </p>

        <!-- 計算規則提示列 -->
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px;">
          <span class="badge badge-neutral" id="teq-active-tef-badge">係數表：WHO 2005 TEF（預設 17 項）</span>
          <span class="badge" style="background-color: var(--primary-light); color: var(--primary-color);">ND 規則：1/2 DL</span>
          <span class="badge badge-success">13C 回收率標準：50% ～ 130%</span>
          <span class="badge badge-neutral">輸出單位：pg TEQ/g（小數點後 4 位）</span>
        </div>

        <!-- 拖曳上傳區 -->
        <div id="teq-dropzone" class="upload-dropzone">
          <input type="file" id="teq-file-input" accept=".csv,text/csv" style="display: none;" />
          <div class="dropzone-icon">📥</div>
          <div class="dropzone-title">點擊選擇檢測 CSV 檔案，或直接拖曳至此處</div>
          <div class="dropzone-sub">支援引號內含逗號的標準 CSV（如 "2,3,7,8-TeCDD"）</div>
        </div>

        <div id="teq-current-file-info" style="margin-top: 12px; font-size: 13px; color: var(--text-muted); display: none;">
          <strong>目前載入資料：</strong> <span id="teq-current-filename"></span>
        </div>

        <!-- 操作按鈕列 -->
        <div class="btn-row" style="margin-top: 18px;">
          <button id="btn-teq-demo" class="btn btn-primary" type="button">
            🧪 載入示範數據 (dioxin_congeners.csv)
          </button>
          <button id="btn-teq-toggle-tef" class="btn btn-secondary btn-sm" type="button">
            ⚙️ 檢視 / 更換 TEF 對照表
          </button>
          <button id="btn-teq-clear" class="btn btn-danger-outline btn-sm" type="button" style="display: none;">
            清空重置
          </button>
        </div>

        <div id="teq-error-msg" class="error-box"></div>
      </div>

      <!-- 可收合的 TEF 對照表管理區 -->
      <div id="teq-tef-panel" class="card" style="display: none; border-color: #CFD9DF; background: #F9FBFC;">
        <div class="result-header">
          <div>
            <span class="result-title" style="color: var(--primary-color);">
              ⚙️ 目前使用中的 TEF 毒性當量因子表
            </span>
            <p id="teq-tef-source-desc" style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
              來源：系統內建 WHO 2005 TEF（共 17 種戴奧辛 / 呋喃同系物）
            </p>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <input type="file" id="teq-tef-file-input" accept=".csv,text/csv" style="display: none;" />
            <button id="btn-teq-upload-tef" class="btn btn-copy btn-sm" type="button">
              📤 上傳自訂 TEF (CSV)
            </button>
            <button id="btn-teq-reset-tef" class="btn btn-secondary btn-sm" type="button" style="display: none;">
              ↩️ 恢復預設 WHO 2005 TEF
            </button>
            <button id="btn-teq-close-tef" class="btn btn-secondary btn-sm" type="button">
              收合
            </button>
          </div>
        </div>

        <div class="table-responsive" style="max-height: 280px; overflow-y: auto;">
          <table class="morandi-table">
            <thead style="position: sticky; top: 0; z-index: 1;">
              <tr>
                <th>#</th>
                <th>同系物名稱 (Congener)</th>
                <th>毒性當量因子 (TEF)</th>
              </tr>
            </thead>
            <tbody id="teq-tef-table-body"></tbody>
          </table>
        </div>
      </div>

      <!-- 計算結果區 -->
      <div id="teq-results-section" style="display: none;">
        <!-- 頂部摘要資訊看板 -->
        <div class="summary-grid" style="grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));">
          <div class="stat-card total">
            <div class="stat-icon">🧪</div>
            <div>
              <div class="stat-info-title">樣品總數</div>
              <div id="teq-stat-samples" class="stat-info-val">0</div>
            </div>
          </div>

          <div class="stat-card total">
            <div class="stat-icon">📄</div>
            <div>
              <div class="stat-info-title">檢測數據筆數</div>
              <div id="teq-stat-rows" class="stat-info-val">0</div>
            </div>
          </div>

          <div class="stat-card success">
            <div class="stat-icon">🔍</div>
            <div>
              <div class="stat-info-title">未檢出 (ND = 1/2 DL)</div>
              <div id="teq-stat-nd" class="stat-info-val" style="color: var(--primary-color);">0</div>
            </div>
          </div>

          <div class="stat-card warning">
            <div class="stat-icon">⚠️</div>
            <div>
              <div class="stat-info-title">品管警示 / 異常筆數</div>
              <div id="teq-stat-warn" class="stat-info-val" style="color: var(--danger-color);">0</div>
            </div>
          </div>
        </div>

        <!-- 區塊一：樣品 TEQ 總表 -->
        <div class="card">
          <div class="result-header">
            <div>
              <span class="result-title">📊 樣品 TEQ 總表</span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                依樣品編號加總所有化合物單項 TEQ（計算過程保留完整精確度，結果顯示至小數點後 4 位）。
              </p>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <button id="btn-teq-copy-summary" class="btn btn-copy btn-sm" type="button">
                📋 一鍵複製總表 (可貼 Excel)
              </button>
              <button id="btn-teq-download-summary" class="btn btn-download btn-sm" type="button">
                💾 下載總表 CSV
              </button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="morandi-table">
              <thead>
                <tr>
                  <th>樣品編號 (Sample)</th>
                  <th>化合物筆數</th>
                  <th>未檢出 (ND) 筆數</th>
                  <th>品管警示筆數</th>
                  <th style="background-color: #EDF2F0; color: var(--success-color);">總 TEQ (pg TEQ/g)</th>
                  <th>品管狀態</th>
                </tr>
              </thead>
              <tbody id="teq-summary-body"></tbody>
            </table>
          </div>
        </div>

        <!-- 區塊二：化合物計算明細表 -->
        <div class="card">
          <div class="result-header">
            <div>
              <span class="result-title">🔍 化合物計算明細表</span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                逐筆列出各同系物採用濃度（ND 以 1/2 DL 估算）、TEF 與 13C 回收率檢核結果。
              </p>
            </div>
            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
              <select id="teq-filter-sample" class="form-input-bordered" style="width: auto; padding: 5px 10px; font-size: 13px;">
                <option value="all">全部樣品</option>
              </select>
              <select id="teq-filter-status" class="form-input-bordered" style="width: auto; padding: 5px 10px; font-size: 13px;">
                <option value="all">全部狀態</option>
                <option value="nd">僅看 ND (未檢出)</option>
                <option value="warning">僅看品管警示與異常</option>
              </select>
              <button id="btn-teq-copy-details" class="btn btn-copy btn-sm" type="button">
                📋 一鍵複製明細表
              </button>
              <button id="btn-teq-download-details" class="btn btn-download btn-sm" type="button">
                💾 下載明細 CSV
              </button>
            </div>
          </div>

          <div class="table-responsive" style="max-height: 500px; overflow-y: auto;">
            <table class="morandi-table">
              <thead style="position: sticky; top: 0; z-index: 1;">
                <tr>
                  <th>樣品編號</th>
                  <th>同系物名稱 (Congener)</th>
                  <th>實測濃度 (pg/g)</th>
                  <th>偵測極限 DL (pg/g)</th>
                  <th>採用濃度 (pg/g)</th>
                  <th>TEF</th>
                  <th style="background-color: #EDF2F0; color: var(--success-color);">單項 TEQ (pg TEQ/g)</th>
                  <th>13C 回收率 (%)</th>
                  <th>狀態</th>
                </tr>
              </thead>
              <tbody id="teq-details-body"></tbody>
            </table>
          </div>
          <div id="teq-details-empty" style="display: none; padding: 20px; text-align: center; color: var(--text-muted); font-size: 14px;">
            目前篩選條件下沒有符合的明細資料。
          </div>
        </div>
      </div>
    `;
  },

  init() {
    const dropzone = document.getElementById('teq-dropzone');
    const fileInput = document.getElementById('teq-file-input');
    const currentFileInfo = document.getElementById('teq-current-file-info');
    const currentFilenameEl = document.getElementById('teq-current-filename');

    const demoBtn = document.getElementById('btn-teq-demo');
    const toggleTefBtn = document.getElementById('btn-teq-toggle-tef');
    const clearBtn = document.getElementById('btn-teq-clear');
    const errorBox = document.getElementById('teq-error-msg');

    const tefPanel = document.getElementById('teq-tef-panel');
    const tefBadge = document.getElementById('teq-active-tef-badge');
    const tefSourceDesc = document.getElementById('teq-tef-source-desc');
    const tefFileInput = document.getElementById('teq-tef-file-input');
    const uploadTefBtn = document.getElementById('btn-teq-upload-tef');
    const resetTefBtn = document.getElementById('btn-teq-reset-tef');
    const closeTefBtn = document.getElementById('btn-teq-close-tef');
    const tefTableBody = document.getElementById('teq-tef-table-body');

    const resultsSection = document.getElementById('teq-results-section');
    const statSamples = document.getElementById('teq-stat-samples');
    const statRows = document.getElementById('teq-stat-rows');
    const statNd = document.getElementById('teq-stat-nd');
    const statWarn = document.getElementById('teq-stat-warn');

    const summaryBody = document.getElementById('teq-summary-body');
    const detailsBody = document.getElementById('teq-details-body');
    const detailsEmpty = document.getElementById('teq-details-empty');

    const filterSample = document.getElementById('teq-filter-sample');
    const filterStatus = document.getElementById('teq-filter-status');

    const copySummaryBtn = document.getElementById('btn-teq-copy-summary');
    const downloadSummaryBtn = document.getElementById('btn-teq-download-summary');
    const copyDetailsBtn = document.getElementById('btn-teq-copy-details');
    const downloadDetailsBtn = document.getElementById('btn-teq-download-details');

    // 狀態管理
    let activeTefList = [...DEFAULT_TEF_LIST];
    let activeTefMap = buildTefMap(activeTefList);
    let activeTefSourceName = 'WHO 2005 TEF（預設 17 項）';
    let isCustomTef = false;

    let lastLoadedCsvText = '';
    let lastLoadedFilename = '';
    let sampleSummaries = [];
    let detailRecords = [];

    renderTefTable();

    // === TEF 管理區事件 ===
    toggleTefBtn.addEventListener('click', () => {
      const isHidden = tefPanel.style.display === 'none';
      tefPanel.style.display = isHidden ? 'block' : 'none';
    });

    closeTefBtn.addEventListener('click', () => {
      tefPanel.style.display = 'none';
    });

    uploadTefBtn.addEventListener('click', () => {
      tefFileInput.click();
    });

    tefFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (ev) => {
          applyCustomTefCsv(ev.target.result, file.name);
        };
        reader.readAsText(file, 'UTF-8');
        tefFileInput.value = '';
      }
    });

    resetTefBtn.addEventListener('click', () => {
      activeTefList = [...DEFAULT_TEF_LIST];
      activeTefMap = buildTefMap(activeTefList);
      activeTefSourceName = 'WHO 2005 TEF（預設 17 項）';
      isCustomTef = false;
      renderTefTable();
      window.showToast('↩️ 已恢復預設 WHO 2005 TEF 對照表');
      if (lastLoadedCsvText) {
        processSampleCsv(lastLoadedCsvText, lastLoadedFilename);
      }
    });

    function applyCustomTefCsv(csvText, filename) {
      hideError();
      const cleaned = csvText.replace(/^\uFEFF/, '');
      const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        showError('自訂 TEF 檔案內容不足，請確認至少包含標題列與一筆資料。');
        return;
      }

      const headers = parseCSVLine(lines[0]);
      let congenerIdx = -1;
      let tefIdx = -1;

      headers.forEach((h, idx) => {
        const key = h.toLowerCase().replace(/\s+/g, '');
        if (key.includes('congener') || key.includes('同系物') || key.includes('化合物')) {
          congenerIdx = idx;
        } else if (key.includes('tef') || key.includes('毒性')) {
          tefIdx = idx;
        }
      });

      if (congenerIdx === -1) congenerIdx = 0;
      if (tefIdx === -1) tefIdx = 1;

      const parsedList = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        if (cols.length < 2) continue;
        const congener = (cols[congenerIdx] || '').trim();
        const tefVal = parseStrictNumber(cols[tefIdx] || '');
        if (congener && !isNaN(tefVal) && tefVal >= 0) {
          parsedList.push({ congener, tef: tefVal });
        }
      }

      if (parsedList.length === 0) {
        showError('自訂 TEF 表解析失敗，請確認格式為「Congener,TEF」兩欄且數值正確。');
        return;
      }

      activeTefList = parsedList;
      activeTefMap = buildTefMap(activeTefList);
      activeTefSourceName = `${filename}（自訂 ${parsedList.length} 項）`;
      isCustomTef = true;
      renderTefTable();
      window.showToast(`✅ 已套用自訂 TEF 表（共 ${parsedList.length} 項）`);

      if (lastLoadedCsvText) {
        processSampleCsv(lastLoadedCsvText, lastLoadedFilename);
      }
    }

    function renderTefTable() {
      tefBadge.textContent = `係數表：${activeTefSourceName}`;
      tefSourceDesc.textContent = isCustomTef
        ? `來源：自訂上傳檔案 ${activeTefSourceName}`
        : '來源：系統內建 WHO 2005 TEF（共 17 種戴奧辛 / 呋喃同系物）';
      resetTefBtn.style.display = isCustomTef ? 'inline-flex' : 'none';

      tefTableBody.innerHTML = activeTefList.map((item, idx) => `
        <tr>
          <td style="color: var(--text-muted);">${idx + 1}</td>
          <td><strong>${escapeHtml(item.congener)}</strong></td>
          <td>${item.tef}</td>
        </tr>
      `).join('');
    }

    // === 檔案上傳與示範數據 ===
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
        handleSampleFile(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleSampleFile(e.target.files[0]);
      }
    });

    demoBtn.addEventListener('click', () => {
      processSampleCsv(DEMO_CSV, 'dioxin_congeners.csv（示範數據）');
    });

    clearBtn.addEventListener('click', () => {
      lastLoadedCsvText = '';
      lastLoadedFilename = '';
      sampleSummaries = [];
      detailRecords = [];
      resultsSection.style.display = 'none';
      currentFileInfo.style.display = 'none';
      clearBtn.style.display = 'none';
      fileInput.value = '';
      hideError();
    });

    function handleSampleFile(file) {
      hideError();
      if (!file.name.toLowerCase().endsWith('.csv')) {
        showError('請上傳副檔名為 .csv 的檢測檔案。');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        processSampleCsv(e.target.result, file.name);
      };
      reader.readAsText(file, 'UTF-8');
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = 'block';
    }

    function hideError() {
      errorBox.style.display = 'none';
      errorBox.textContent = '';
    }

    // === 核心解析與 TEQ 計算 ===
    function mapSampleHeaders(headers) {
      const map = { sample: -1, congener: -1, conc: -1, dl: -1, recovery: -1 };
      headers.forEach((h, idx) => {
        const key = h.toLowerCase().replace(/\s+/g, '');
        if (key === 'sample' || key.includes('sampleid') || key.includes('樣品編號') || key.includes('樣品')) {
          map.sample = idx;
        } else if (key.includes('congener') || key.includes('同系物') || key.includes('化合物')) {
          map.congener = idx;
        } else if (key.startsWith('conc') || key.includes('實測濃度') || key.includes('濃度')) {
          map.conc = idx;
        } else if (key === 'dl' || key.startsWith('dl(') || key.includes('偵測極限')) {
          map.dl = idx;
        } else if (key.includes('recovery') || key.includes('回收率')) {
          map.recovery = idx;
        }
      });
      return map;
    }

    function processSampleCsv(csvText, filename) {
      hideError();
      const cleaned = csvText.replace(/^\uFEFF/, '');
      const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

      if (lines.length < 2) {
        showError('CSV 檔案內容不足，請確認至少包含標題列與一筆檢測數據。');
        return;
      }

      const headers = parseCSVLine(lines[0]);
      const colMap = mapSampleHeaders(headers);

      if (colMap.sample === -1 || colMap.congener === -1 || colMap.conc === -1) {
        showError('找不到必要欄位（Sample、Congener、Conc），請確認 CSV 標題列是否正確。');
        return;
      }

      const records = [];
      const summaryMap = new Map();

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        const sample = (cols[colMap.sample] || '').trim();
        const congenerRaw = (cols[colMap.congener] || '').trim();
        const concRaw = (cols[colMap.conc] || '').trim();
        const dlRaw = colMap.dl !== -1 ? (cols[colMap.dl] || '').trim() : '';
        const recoveryRaw = colMap.recovery !== -1 ? (cols[colMap.recovery] || '').trim() : '';

        if (!sample && !congenerRaw && !concRaw) continue;

        const sampleKey = sample || '(未命名樣品)';
        const tefEntry = activeTefMap.get(congenerRaw.toLowerCase());
        const displayCongener = tefEntry ? tefEntry.congener : congenerRaw;
        const tefVal = tefEntry ? tefEntry.tef : null;

        let isND = false;
        let hasError = false;
        let errorReason = '';
        let effectiveConc = null;
        let itemTeq = null;

        // 1. 檢查實測濃度與 DL
        if (concRaw.toUpperCase() === 'ND') {
          isND = true;
          const dlVal = parseStrictNumber(dlRaw);
          if (isNaN(dlVal) || dlVal < 0) {
            hasError = true;
            errorReason = '缺少有效 DL';
          } else {
            effectiveConc = 0.5 * dlVal;
          }
        } else {
          const concVal = parseStrictNumber(concRaw);
          if (isNaN(concVal) || concVal < 0) {
            hasError = true;
            errorReason = '濃度格式異常';
          } else {
            effectiveConc = concVal;
          }
        }

        // 2. 檢查 TEF 是否存在
        if (!hasError && tefVal === null) {
          hasError = true;
          errorReason = '未知同系物 (查無 TEF)';
        }

        // 3. 計算單項 TEQ（保留完整浮點數精確度）
        if (!hasError) {
          itemTeq = effectiveConc * tefVal;
        }

        // 4. 檢查 13C 回收率 (50% ~ 130%)
        let recoveryDisplay = recoveryRaw || '-';
        let isRecoveryWarn = false;
        let recoveryWarnReason = '';

        if (recoveryRaw !== '') {
          const recVal = parseStrictNumber(recoveryRaw);
          if (isNaN(recVal)) {
            isRecoveryWarn = true;
            recoveryWarnReason = '回收率格式異常';
          } else {
            recoveryDisplay = `${recVal}`;
            if (recVal < RECOVERY_MIN || recVal > RECOVERY_MAX) {
              isRecoveryWarn = true;
              recoveryWarnReason = '品管警示 (回收率異常)';
            }
          }
        }

        // 5. 組合狀態標籤
        let statusType = 'normal'; // 'normal' | 'nd' | 'warn' | 'error'
        let statusText = '正常';

        if (hasError) {
          statusType = 'error';
          statusText = `⚠️ ${errorReason}`;
        } else if (isRecoveryWarn && isND) {
          statusType = 'warn';
          statusText = `⚠️ ${recoveryWarnReason} / ND`;
        } else if (isRecoveryWarn) {
          statusType = 'warn';
          statusText = `⚠️ ${recoveryWarnReason}`;
        } else if (isND) {
          statusType = 'nd';
          statusText = 'ND (以 1/2 DL 估算)';
        }

        const record = {
          sample: sampleKey,
          congener: displayCongener || '(未填寫)',
          concRaw: concRaw || '-',
          dlRaw: dlRaw || '-',
          effectiveConc,
          effectiveConcDisplay: effectiveConc !== null ? (isND ? `${Number(effectiveConc.toFixed(6))} (1/2 DL)` : `${effectiveConc}`) : '-',
          effectiveConcNumericStr: effectiveConc !== null ? `${Number(effectiveConc.toFixed(6))}` : '-',
          tefVal,
          tefDisplay: tefVal !== null ? `${tefVal}` : '-',
          itemTeq,
          itemTeqDisplay: itemTeq !== null ? itemTeq.toFixed(4) : '-',
          recoveryDisplay,
          isND,
          hasError,
          isRecoveryWarn,
          isAnyWarning: hasError || isRecoveryWarn,
          statusType,
          statusText
        };

        records.push(record);

        // 累加至樣品總表
        if (!summaryMap.has(sampleKey)) {
          summaryMap.set(sampleKey, {
            sample: sampleKey,
            congenerCount: 0,
            ndCount: 0,
            warningCount: 0,
            errorCount: 0,
            totalTeq: 0
          });
        }
        const sum = summaryMap.get(sampleKey);
        sum.congenerCount += 1;
        if (isND) sum.ndCount += 1;
        if (isRecoveryWarn || hasError) sum.warningCount += 1;
        if (hasError) sum.errorCount += 1;
        if (itemTeq !== null) {
          sum.totalTeq += itemTeq;
        }
      }

      if (records.length === 0) {
        showError('CSV 檔案中沒有可計算的檢測數據列。');
        return;
      }

      lastLoadedCsvText = csvText;
      lastLoadedFilename = filename;
      detailRecords = records;
      sampleSummaries = Array.from(summaryMap.values());

      currentFilenameEl.textContent = filename;
      currentFileInfo.style.display = 'block';
      clearBtn.style.display = 'inline-flex';

      updateDashboardAndFilters();
      renderSummaryTable();
      renderDetailsTable();
      resultsSection.style.display = 'block';
    }

    function updateDashboardAndFilters() {
      const totalNd = detailRecords.filter(r => r.isND).length;
      const totalWarn = detailRecords.filter(r => r.isAnyWarning).length;

      statSamples.textContent = sampleSummaries.length;
      statRows.textContent = detailRecords.length;
      statNd.textContent = totalNd;
      statWarn.textContent = totalWarn;

      // 重建樣品下拉選單
      const previousSample = filterSample.value;
      filterSample.innerHTML = '<option value="all">全部樣品</option>';
      sampleSummaries.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.sample;
        opt.textContent = s.sample;
        filterSample.appendChild(opt);
      });
      if (sampleSummaries.some(s => s.sample === previousSample)) {
        filterSample.value = previousSample;
      } else {
        filterSample.value = 'all';
      }
    }

    function renderSummaryTable() {
      summaryBody.innerHTML = sampleSummaries.map(s => {
        const hasWarn = s.warningCount > 0;
        const statusBadge = hasWarn
          ? `<span class="badge badge-danger">⚠️ 含 ${s.warningCount} 筆品管警示</span>`
          : `<span class="badge badge-success">✅ 品管正常</span>`;

        return `
          <tr>
            <td><strong>${escapeHtml(s.sample)}</strong></td>
            <td>${s.congenerCount}</td>
            <td>${s.ndCount > 0 ? `<span class="badge" style="background: var(--primary-light); color: var(--primary-color);">${s.ndCount}</span>` : '0'}</td>
            <td>${hasWarn ? `<span class="badge badge-danger">${s.warningCount}</span>` : '0'}</td>
            <td class="highlight-conc">${s.totalTeq.toFixed(4)}</td>
            <td>${statusBadge}</td>
          </tr>
        `;
      }).join('');
    }

    function getFilteredDetails() {
      const selectedSample = filterSample.value;
      const selectedStatus = filterStatus.value;

      return detailRecords.filter(r => {
        if (selectedSample !== 'all' && r.sample !== selectedSample) return false;
        if (selectedStatus === 'nd' && !r.isND) return false;
        if (selectedStatus === 'warning' && !r.isAnyWarning) return false;
        return true;
      });
    }

    function renderDetailsTable() {
      const filtered = getFilteredDetails();
      if (filtered.length === 0) {
        detailsBody.innerHTML = '';
        detailsEmpty.style.display = 'block';
        return;
      }

      detailsEmpty.style.display = 'none';
      detailsBody.innerHTML = filtered.map(r => {
        let badgeHtml = `<span class="badge badge-success">正常</span>`;
        if (r.statusType === 'error' || r.statusType === 'warn') {
          badgeHtml = `<span class="badge badge-danger">${escapeHtml(r.statusText)}</span>`;
        } else if (r.statusType === 'nd') {
          badgeHtml = `<span class="badge" style="background-color: var(--primary-light); color: var(--primary-color);">${escapeHtml(r.statusText)}</span>`;
        }

        const recoveryCell = r.isRecoveryWarn
          ? `<span style="color: var(--danger-color); font-weight: 700;">${escapeHtml(r.recoveryDisplay)}% ⚠️</span>`
          : (r.recoveryDisplay === '-' ? '-' : `${escapeHtml(r.recoveryDisplay)}%`);

        return `
          <tr>
            <td><strong>${escapeHtml(r.sample)}</strong></td>
            <td>${escapeHtml(r.congener)}</td>
            <td>${r.isND ? '<span style="color: var(--primary-color); font-weight: 600;">ND</span>' : escapeHtml(r.concRaw)}</td>
            <td>${escapeHtml(r.dlRaw)}</td>
            <td>${escapeHtml(r.effectiveConcDisplay)}</td>
            <td>${escapeHtml(r.tefDisplay)}</td>
            <td class="highlight-conc">${escapeHtml(r.itemTeqDisplay)}</td>
            <td>${recoveryCell}</td>
            <td>${badgeHtml}</td>
          </tr>
        `;
      }).join('');
    }

    filterSample.addEventListener('change', renderDetailsTable);
    filterStatus.addEventListener('change', renderDetailsTable);

    // === 複製與匯出功能 ===
    copySummaryBtn.addEventListener('click', () => {
      if (sampleSummaries.length === 0) return;
      const headers = ['樣品編號', '化合物筆數', '未檢出(ND)筆數', '品管警示筆數', '總TEQ(pg TEQ/g)', '品管狀態'];
      const rows = sampleSummaries.map(s => [
        s.sample,
        s.congenerCount,
        s.ndCount,
        s.warningCount,
        s.totalTeq.toFixed(4),
        s.warningCount > 0 ? `含 ${s.warningCount} 筆品管警示` : '品管正常'
      ].join('\t'));
      window.copyToClipboard([headers.join('\t'), ...rows].join('\n'));
    });

    downloadSummaryBtn.addEventListener('click', () => {
      if (sampleSummaries.length === 0) return;
      const headers = ['樣品編號', '化合物筆數', '未檢出_ND_筆數', '品管警示筆數', '總TEQ_pg_TEQ_per_g', '品管狀態'];
      const lines = sampleSummaries.map(s => [
        escapeCSVField(s.sample),
        s.congenerCount,
        s.ndCount,
        s.warningCount,
        s.totalTeq.toFixed(4),
        escapeCSVField(s.warningCount > 0 ? `含 ${s.warningCount} 筆品管警示` : '品管正常')
      ].join(','));
      downloadCSVFile([headers.join(','), ...lines].join('\n'), 'dioxin_teq_summary.csv');
    });

    copyDetailsBtn.addEventListener('click', () => {
      const targetRows = getFilteredDetails();
      if (targetRows.length === 0) {
        window.showToast('ℹ️ 目前篩選無明細資料可複製');
        return;
      }
      const headers = ['樣品編號', '同系物名稱', '實測濃度(pg/g)', '偵測極限DL(pg/g)', '採用濃度(pg/g)', 'TEF', '單項TEQ(pg TEQ/g)', '13C回收率(%)', '狀態'];
      const rows = targetRows.map(r => [
        r.sample,
        r.congener,
        r.concRaw,
        r.dlRaw,
        r.effectiveConcNumericStr,
        r.tefDisplay,
        r.itemTeqDisplay,
        r.recoveryDisplay,
        r.statusText
      ].join('\t'));
      window.copyToClipboard([headers.join('\t'), ...rows].join('\n'));
    });

    downloadDetailsBtn.addEventListener('click', () => {
      const targetRows = getFilteredDetails();
      if (targetRows.length === 0) {
        window.showToast('ℹ️ 目前篩選無明細資料可下載');
        return;
      }
      const headers = ['樣品編號', '同系物名稱', '實測濃度_pg_per_g', '偵測極限DL_pg_per_g', '採用濃度_pg_per_g', 'TEF', '單項TEQ_pg_TEQ_per_g', '13C回收率_%', '狀態'];
      const lines = targetRows.map(r => [
        escapeCSVField(r.sample),
        escapeCSVField(r.congener),
        escapeCSVField(r.concRaw),
        escapeCSVField(r.dlRaw),
        escapeCSVField(r.effectiveConcNumericStr),
        escapeCSVField(r.tefDisplay),
        escapeCSVField(r.itemTeqDisplay),
        escapeCSVField(r.recoveryDisplay),
        escapeCSVField(r.statusText)
      ].join(','));
      downloadCSVFile([headers.join(','), ...lines].join('\n'), 'dioxin_teq_details.csv');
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
    // DOM 由主框架切換頁面時清空，無殘留計時器
  }
};
