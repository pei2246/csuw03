/**
 * 多批次結果彙整模組 (tools/merge)
 * 遵守 SPEC.md 與 tools/merge/SPEC.md
 */

// 預設示範容許量表 (pesticide_limits.csv)
const DEFAULT_LIMITS = {
  'carbofuran': { name: 'Carbofuran', limit: 0.02, loq: 0.01 },
  'imidacloprid': { name: 'Imidacloprid', limit: 0.5, loq: 0.01 },
  'acetamiprid': { name: 'Acetamiprid', limit: 0.2, loq: 0.01 },
  'chlorpyrifos': { name: 'Chlorpyrifos', limit: 0.05, loq: 0.01 },
  'fipronil': { name: 'Fipronil', limit: 0.005, loq: 0.01 }
};

// 示範三週批次原始檔案內容
const DEMO_BATCH_1 = {
  filename: 'batch_20260920.csv',
  content: `Sample ID,Matrix,Analyte,Area,IS Area,Calc Conc (mg/kg)
V101,小白菜,Carbofuran,441,159028,<LOQ
V101,小白菜,Imidacloprid,409,154942,<LOQ
V101,小白菜,Acetamiprid,426,163629,<LOQ
V101,小白菜,Chlorpyrifos,425,140040,<LOQ
V101,小白菜,Fipronil,14230,144918,<LOQ
V102,番茄,Carbofuran,31973,153502,<LOQ
V102,番茄,Imidacloprid,344,144801,<LOQ
V102,番茄,Acetamiprid,698791,149133,0.1663
V102,番茄,Chlorpyrifos,373,147156,<LOQ
V102,番茄,Fipronil,3710,148269,<LOQ
V103,高麗菜,Carbofuran,409,148430,<LOQ
V103,高麗菜,Imidacloprid,428032,155869,0.1018
V103,高麗菜,Acetamiprid,387,169269,<LOQ
V103,高麗菜,Chlorpyrifos,381,151032,<LOQ
V103,高麗菜,Fipronil,382,159366,<LOQ
V104,小白菜,Carbofuran,34014,149728,<LOQ
V104,小白菜,Imidacloprid,425,150625,<LOQ
V104,小白菜,Acetamiprid,329,149526,<LOQ
V104,小白菜,Chlorpyrifos,482,134481,<LOQ
V104,小白菜,Fipronil,479,165114,<LOQ
V105,番茄,Carbofuran,384,153858,<LOQ
V105,番茄,Imidacloprid,486,157317,<LOQ
V105,番茄,Acetamiprid,415,147737,<LOQ
V105,番茄,Chlorpyrifos,353,152628,<LOQ
V105,番茄,Fipronil,401,147079,<LOQ
V106,高麗菜,Carbofuran,470,142860,<LOQ
V106,高麗菜,Imidacloprid,2555595,159313,0.6084
V106,高麗菜,Acetamiprid,365,164897,<LOQ
V106,高麗菜,Chlorpyrifos,171293,150951,0.0407
V106,高麗菜,Fipronil,458,162958,<LOQ`
};

const DEMO_BATCH_2 = {
  filename: 'batch_20260927.csv',
  content: `SampleID,基質,化合物,Peak Area,ISTD Area,Conc. mg/kg
V201,小白菜,CARBOFURAN,59268,171692,0.014
V201,小白菜,IMIDACLOPRID,945496,137485,0.225
V201,小白菜,ACETAMIPRID,527926,153393,0.1256
V201,小白菜,CHLORPYRIFOS,355,146136,<LOQ
V201,小白菜,FIPRONIL,8363,153484,<LOQ
V202,番茄,CARBOFURAN,378,157429,<LOQ
V202,番茄,IMIDACLOPRID,1439832,149913,0.3427
V202,番茄,ACETAMIPRID,395105,152016,0.094
V202,番茄,CHLORPYRIFOS,447,149762,<LOQ
V202,番茄,FIPRONIL,11646,144411,<LOQ
V203,高麗菜,CARBOFURAN,484,151247,<LOQ
V203,高麗菜,IMIDACLOPRID,447,163020,<LOQ
V203,高麗菜,ACETAMIPRID,460,155117,<LOQ
V203,高麗菜,CHLORPYRIFOS,376,149957,<LOQ
V203,高麗菜,FIPRONIL,51992,152393,0.0123
V204,小白菜,CARBOFURAN,470,166882,<LOQ
V204,小白菜,IMIDACLOPRID,572788,149972,0.1363
V204,小白菜,ACETAMIPRID,316,145088,<LOQ
V204,小白菜,CHLORPYRIFOS,395,150553,<LOQ
V204,小白菜,FIPRONIL,464,145990,<LOQ
V205,番茄,CARBOFURAN,97461,152315,0.0231
V205,番茄,IMIDACLOPRID,1759390,152213,0.4188
V205,番茄,ACETAMIPRID,463,158369,<LOQ
V205,番茄,CHLORPYRIFOS,446,149325,<LOQ
V205,番茄,FIPRONIL,401,150998,<LOQ
V206,高麗菜,CARBOFURAN,414,155088,<LOQ
V206,高麗菜,IMIDACLOPRID,463,150149,<LOQ
V206,高麗菜,ACETAMIPRID,460,144806,<LOQ
V206,高麗菜,CHLORPYRIFOS,405,142815,<LOQ
V206,高麗菜,FIPRONIL,1209,152005,<LOQ`
};

const DEMO_BATCH_3 = {
  filename: 'batch_20261004.csv',
  content: `Sample ID,Matrix,Analyte,Area,IS Area,Calc Conc (mg/kg)
V301,小白菜,Carbofuran,312,147274,<LOQ
V301,小白菜,Imidacloprid,1329362,145975,0.3164
V301,小白菜,Acetamiprid,198588,148610,0.0472
V301,小白菜,Chlorpyrifos,162080,145810,0.0385
V301,小白菜,Fipronil,487,141556,<LOQ
V302,番茄,Carbofuran,47950,152400,0.0113
V302,番茄,Imidacloprid,3422649,149266,0.8148
V302,番茄,Acetamiprid,701032,147247,0.1668
V302,番茄,Chlorpyrifos,403,155786,<LOQ
V302,番茄,Fipronil,22593,153956,<LOQ
V303,高麗菜,Carbofuran,388,161180,<LOQ
V303,高麗菜,Imidacloprid,366,148498,<LOQ
V303,高麗菜,Acetamiprid,341,160558,<LOQ
V303,高麗菜,Chlorpyrifos,328,165536,<LOQ
V303,高麗菜,Fipronil,409,155030,<LOQ
V304,小白菜,Carbofuran,20187,149684,<LOQ
V304,小白菜,Imidacloprid,486,150775,<LOQ
V304,小白菜,Acetamiprid,11831,146353,<LOQ
V304,小白菜,Chlorpyrifos,149153,152642,0.0354
V304,小白菜,Fipronil,3770,163393,<LOQ
V305,番茄,Carbofuran,58817,150526,0.0139
V305,番茄,Imidacloprid,4348675,142451,1.0353
V305,番茄,Acetamiprid,1055488,148851,0.2512
V305,番茄,Chlorpyrifos,365729,138446,0.087
V305,番茄,Fipronil,392,150440,<LOQ
V306,高麗菜,Carbofuran,116240,155488,0.0276
V306,高麗菜,Imidacloprid,966722,145894,0.2301
V306,高麗菜,Acetamiprid,489,146131,<LOQ
V306,高麗菜,Chlorpyrifos,102901,148385,0.0244
V306,高麗菜,Fipronil,12900,145683,<LOQ`
};

export default {
  id: 'merge',
  title: '多批次結果彙整',
  description: '自動合併跨週異質檢測批次檔，智慧對齊農藥中英文欄位，比對法規容許量並產出超標清單與總表。',

  render(container) {
    container.innerHTML = `
      <div class="card">
        <h3 class="card-title">📑 多批次農藥殘留檢測檔匯入</h3>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">
          支援一次拖曳多個批次 CSV 檔案。系統會自動相容中英文欄位（如第二週之「基質、化合物、Conc. mg/kg」）及農藥大小寫名稱。
        </p>

        <!-- 多檔案上傳拖曳區 -->
        <div id="merge-dropzone" class="upload-dropzone">
          <input type="file" id="merge-file-input" multiple accept=".csv,text/csv" style="display: none;" />
          <div class="dropzone-icon">📁</div>
          <div class="dropzone-title">點擊選擇多個批次 CSV，或直接拖曳檔案至此處</div>
          <div class="dropzone-sub">可同時選取多份每週批次報表</div>
        </div>

        <div id="uploaded-files-list" style="margin-top: 14px; font-size: 13px; color: var(--text-muted); display: none;">
          <strong>已選取檔案：</strong> <span id="files-names-text"></span>
        </div>

        <!-- 按鈕操作列 -->
        <div class="btn-row" style="margin-top: 18px;">
          <button id="btn-merge-demo" class="btn btn-primary">
            🧪 載入三週示範數據 (3 份批次檔 + 容許量)
          </button>
          <button id="btn-upload-custom-limits" class="btn btn-secondary btn-sm">
            ⚙️ 更換自訂容許量表 (CSV)
          </button>
          <input type="file" id="limits-file-input" accept=".csv" style="display:none;" />
          <button id="btn-clear-merge" class="btn btn-danger-outline btn-sm" style="display: none;">
            清空重置
          </button>
        </div>

        <div id="merge-error-msg" class="error-box"></div>
      </div>

      <!-- 彙整成果區 -->
      <div id="merge-results-container" style="display: none;">
        <!-- 狀態摘要看板 -->
        <div class="summary-grid" style="grid-template-columns: repeat(4, 1fr);">
          <div class="stat-card total">
            <div class="stat-icon">📦</div>
            <div>
              <div class="stat-info-title">彙整批次數</div>
              <div id="stat-batch-count" class="stat-info-val">0</div>
            </div>
          </div>

          <div class="stat-card total">
            <div class="stat-icon">🧪</div>
            <div>
              <div class="stat-info-title">檢測總項次</div>
              <div id="stat-total-items" class="stat-info-val">0</div>
            </div>
          </div>

          <div class="stat-card success">
            <div class="stat-icon">✅</div>
            <div>
              <div class="stat-info-title">合格品項數</div>
              <div id="stat-pass-count" class="stat-info-val" style="color: var(--success-color);">0</div>
            </div>
          </div>

          <div class="stat-card warning">
            <div class="stat-icon">🚨</div>
            <div>
              <div class="stat-info-title">超過容許量 (超標)</div>
              <div id="stat-violation-count" class="stat-info-val" style="color: var(--danger-color);">0</div>
            </div>
          </div>
        </div>

        <!-- 區塊一：超過容許量清單 (焦點表格) -->
        <div class="card" style="border: 1px solid #E7C7C7; background: #FFFBFB;">
          <div class="result-header">
            <div>
              <span class="result-title" style="color: var(--danger-color);">
                🚨 超過農藥殘留容許量清單 (違規樣品)
              </span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                下列樣品實測濃度已超過法規示範容許量標準，請依品管流程處理。
              </p>
            </div>
            <div style="display: flex; gap: 10px;">
              <button id="btn-copy-violations" class="btn btn-copy btn-sm">📋 一鍵複製超標清單</button>
              <button id="btn-download-violations" class="btn btn-download btn-sm">💾 下載超標 CSV</button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="morandi-table">
              <thead>
                <tr style="background-color: #FDF4F4;">
                  <th>No</th>
                  <th>批次來源</th>
                  <th>樣品編號</th>
                  <th>蔬菜種類</th>
                  <th>超標農藥項目</th>
                  <th style="color: var(--danger-color); font-weight: 700;">實測濃度 (mg/kg)</th>
                  <th>法規容許量 (mg/kg)</th>
                  <th>超標倍數</th>
                  <th>判定狀態</th>
                </tr>
              </thead>
              <tbody id="violations-table-body">
                <!-- 動態注入超標品項 -->
              </tbody>
            </table>
          </div>
          <div id="no-violations-msg" style="display: none; padding: 20px; text-align: center; color: var(--success-color); font-weight: 600;">
            ✨ 本次所有批次檢驗均符合法規容許量標準，無超標品項！
          </div>
        </div>

        <!-- 區塊二：多批次彙整總表 (完整存檔) -->
        <div class="card">
          <div class="result-header">
            <div>
              <span class="result-title">📋 多批次檢驗數據彙整總表</span>
              <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                涵蓋所有批次之完整原始檢測數據與合格/超標判定。
              </p>
            </div>
            <div style="display: flex; gap: 10px; align-items: center;">
              <!-- 篩選器 -->
              <select id="filter-matrix" class="form-input-bordered" style="width: auto; padding: 5px 10px; font-size: 13px;">
                <option value="all">所有蔬菜基質</option>
                <option value="小白菜">小白菜</option>
                <option value="番茄">番茄</option>
                <option value="高麗菜">高麗菜</option>
              </select>
              <select id="filter-status" class="form-input-bordered" style="width: auto; padding: 5px 10px; font-size: 13px;">
                <option value="all">所有狀態</option>
                <option value="violation">僅看超標</option>
                <option value="pass">僅看合格</option>
              </select>
              <button id="btn-copy-all" class="btn btn-copy btn-sm">📋 一鍵複製總表</button>
              <button id="btn-download-all" class="btn btn-download btn-sm">💾 下載總表 CSV</button>
            </div>
          </div>

          <div class="table-responsive" style="max-height: 480px; overflow-y: auto;">
            <table class="morandi-table">
              <thead style="position: sticky; top: 0; z-index: 1;">
                <tr>
                  <th>No</th>
                  <th>批次來源</th>
                  <th>樣品編號</th>
                  <th>基質</th>
                  <th>檢測項目</th>
                  <th>實測濃度 (mg/kg)</th>
                  <th>容許量</th>
                  <th>判定狀態</th>
                </tr>
              </thead>
              <tbody id="all-records-table-body">
                <!-- 動態注入所有合併紀錄 -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    const dropzone = document.getElementById('merge-dropzone');
    const fileInput = document.getElementById('merge-file-input');
    const demoBtn = document.getElementById('btn-merge-demo');
    const clearBtn = document.getElementById('btn-clear-merge');
    const customLimitsBtn = document.getElementById('btn-upload-custom-limits');
    const limitsFileInput = document.getElementById('limits-file-input');
    const errorBox = document.getElementById('merge-error-msg');
    const filesListDiv = document.getElementById('uploaded-files-list');
    const filesNamesText = document.getElementById('files-names-text');

    const resultsContainer = document.getElementById('merge-results-container');
    const statBatchCount = document.getElementById('stat-batch-count');
    const statTotalItems = document.getElementById('stat-total-items');
    const statPassCount = document.getElementById('stat-pass-count');
    const statViolationCount = document.getElementById('stat-violation-count');

    const violationsTableBody = document.getElementById('violations-table-body');
    const noViolationsMsg = document.getElementById('no-violations-msg');
    const allTableBody = document.getElementById('all-records-table-body');

    const filterMatrix = document.getElementById('filter-matrix');
    const filterStatus = document.getElementById('filter-status');

    const copyViolationsBtn = document.getElementById('btn-copy-violations');
    const downloadViolationsBtn = document.getElementById('btn-download-violations');
    const copyAllBtn = document.getElementById('btn-copy-all');
    const downloadAllBtn = document.getElementById('btn-download-all');

    // 當前容許量字典 (可被自訂更新)
    let currentLimits = { ...DEFAULT_LIMITS };

    // 解析後的所有數據
    let mergedRecords = [];
    let violationRecords = [];
    let uploadedBatchNames = [];

    // 拖曳上傳批次檔案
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
        handleFilesList(Array.from(e.dataTransfer.files));
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFilesList(Array.from(e.target.files));
      }
    });

    // 載入示範數據
    demoBtn.addEventListener('click', () => {
      const demoFiles = [DEMO_BATCH_1, DEMO_BATCH_2, DEMO_BATCH_3];
      processBatchFiles(demoFiles);
    });

    // 自訂容許量更換
    customLimitsBtn.addEventListener('click', () => limitsFileInput.click());
    limitsFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
          parseCustomLimits(event.target.result);
        };
        reader.readAsText(file, 'UTF-8');
      }
    });

    function parseCustomLimits(csvText) {
      try {
        const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
        if (lines.length < 2) return;
        const newLimits = {};
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.trim());
          if (cols.length >= 2) {
            const analyte = cols[0];
            const limit = parseFloat(cols[1]);
            const loq = cols[2] ? parseFloat(cols[2]) : 0.01;
            if (!isNaN(limit)) {
              newLimits[analyte.toLowerCase()] = { name: analyte, limit: limit, loq: loq };
            }
          }
        }
        currentLimits = newLimits;
        window.showToast('✅ 容許量表已成功更新！');
        if (mergedRecords.length > 0) {
          reEvaluateAll();
        }
      } catch (err) {
        showError('自訂容許量表解析失敗，請確認格式。');
      }
    }

    // 清空重設
    clearBtn.addEventListener('click', () => {
      mergedRecords = [];
      violationRecords = [];
      uploadedBatchNames = [];
      resultsContainer.style.display = 'none';
      filesListDiv.style.display = 'none';
      clearBtn.style.display = 'none';
      errorBox.style.display = 'none';
      fileInput.value = '';
    });

    // 讀取多個上傳檔案
    function handleFilesList(files) {
      errorBox.style.display = 'none';
      const csvFiles = files.filter(f => f.name.endsWith('.csv'));
      if (csvFiles.length === 0) {
        showError('請上傳 .csv 格式之批次檔案。');
        return;
      }

      const fileDataList = [];
      let loadedCount = 0;

      csvFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          fileDataList.push({
            filename: file.name,
            content: e.target.result
          });
          loadedCount++;
          if (loadedCount === csvFiles.length) {
            processBatchFiles(fileDataList);
          }
        };
        reader.readAsText(file, 'UTF-8');
      });
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = 'block';
    }

    /**
     * 核心多批次解析與自動對齊引擎
     */
    function processBatchFiles(fileList) {
      errorBox.style.display = 'none';
      const allRows = [];
      const batchNames = [];

      fileList.forEach(item => {
        batchNames.push(item.filename);
        const lines = item.content.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
        if (lines.length < 2) return;

        // 讀取表頭並智慧對齊中英文欄位索引
        const rawHeaders = lines[0].split(',').map(h => h.trim());
        const colMap = mapHeaders(rawHeaders);

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.trim());
          if (cols.length < 3) continue;

          const sampleId = colMap.sampleId !== -1 ? (cols[colMap.sampleId] || '').trim() : '';
          const matrix = colMap.matrix !== -1 ? (cols[colMap.matrix] || '').trim() : '';
          const analyte = colMap.analyte !== -1 ? (cols[colMap.analyte] || '').trim() : '';
          const concRaw = colMap.conc !== -1 ? (cols[colMap.conc] || '').trim() : '';

          if (!sampleId && !analyte) continue;

          allRows.push({
            batch: item.filename,
            sampleId: sampleId,
            matrix: matrix,
            analyte: analyte,
            concRaw: concRaw
          });
        }
      });

      if (allRows.length === 0) {
        showError('所選取的批次檔案中缺乏有效數據資料。');
        return;
      }

      uploadedBatchNames = batchNames;
      filesNamesText.textContent = batchNames.join(', ');
      filesListDiv.style.display = 'block';

      evaluateRecords(allRows);
    }

    /**
     * 欄位中英智慧映射
     */
    function mapHeaders(headers) {
      const map = { sampleId: -1, matrix: -1, analyte: -1, conc: -1 };

      headers.forEach((h, index) => {
        const lower = h.toLowerCase().replace(/\s+/g, '');
        if (lower.includes('sampleid') || lower.includes('樣品編號') || lower.includes('sample')) {
          map.sampleId = index;
        } else if (lower.includes('matrix') || lower.includes('基質')) {
          map.matrix = index;
        } else if (lower.includes('analyte') || lower.includes('化合物') || lower.includes('項目') || lower.includes('農藥')) {
          map.analyte = index;
        } else if (lower.includes('conc') || lower.includes('濃度')) {
          map.conc = index;
        }
      });

      return map;
    }

    /**
     * 依據容許量標準進行超標判定
     */
    function evaluateRecords(rawList) {
      mergedRecords = [];
      violationRecords = [];

      rawList.forEach((row, index) => {
        const analyteKey = row.analyte.toLowerCase();
        const limitInfo = currentLimits[analyteKey];
        const standardName = limitInfo ? limitInfo.name : row.analyte;
        const limitVal = limitInfo ? limitInfo.limit : null;

        let statusText = '合格';
        let isViolation = false;
        let multiplierStr = '-';
        let concVal = null;

        if (row.concRaw.toUpperCase().includes('LOQ') || row.concRaw.startsWith('<')) {
          statusText = '合格 (未檢出)';
        } else {
          concVal = parseFloat(row.concRaw);
          if (!isNaN(concVal) && limitVal !== null) {
            if (concVal > limitVal) {
              isViolation = true;
              statusText = '⚠️ 超過容許量';
              const mult = concVal / limitVal;
              multiplierStr = `${mult.toFixed(2)}x`;
            } else {
              statusText = '合格';
            }
          }
        }

        const evaluatedItem = {
          no: index + 1,
          batch: row.batch,
          sampleId: row.sampleId,
          matrix: row.matrix,
          analyte: standardName,
          concRaw: row.concRaw,
          concNum: concVal,
          limit: limitVal !== null ? limitVal : '無標準',
          isViolation: isViolation,
          multiplier: multiplierStr,
          status: statusText
        };

        mergedRecords.push(evaluatedItem);
        if (isViolation) {
          violationRecords.push(evaluatedItem);
        }
      });

      // 更新指標看板
      statBatchCount.textContent = uploadedBatchNames.length;
      statTotalItems.textContent = mergedRecords.length;
      statPassCount.textContent = mergedRecords.length - violationRecords.length;
      statViolationCount.textContent = violationRecords.length;

      // 渲染兩個表格
      renderViolationsTable();
      renderAllTable();

      resultsContainer.style.display = 'block';
      clearBtn.style.display = 'inline-flex';
    }

    function reEvaluateAll() {
      if (mergedRecords.length === 0) return;
      const rawList = mergedRecords.map(m => ({
        batch: m.batch,
        sampleId: m.sampleId,
        matrix: m.matrix,
        analyte: m.analyte,
        concRaw: m.concRaw
      }));
      evaluateRecords(rawList);
    }

    /**
     * 渲染超標清單
     */
    function renderViolationsTable() {
      violationsTableBody.innerHTML = '';
      if (violationRecords.length === 0) {
        noViolationsMsg.style.display = 'block';
        return;
      }
      noViolationsMsg.style.display = 'none';

      violationRecords.forEach((item, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="color:var(--text-muted); font-weight:600;">#${idx + 1}</td>
          <td><span class="badge badge-neutral">${item.batch}</span></td>
          <td><strong>${item.sampleId}</strong></td>
          <td>${item.matrix}</td>
          <td><strong>${item.analyte}</strong></td>
          <td style="font-weight:800; color:var(--danger-color); font-size:14px;">${item.concRaw}</td>
          <td>${item.limit}</td>
          <td><span class="badge badge-danger">${item.multiplier}</span></td>
          <td><span class="badge badge-danger">${item.status}</span></td>
        `;
        violationsTableBody.appendChild(tr);
      });
    }

    /**
     * 渲染總表 (支援基質與狀態篩選)
     */
    function renderAllTable() {
      allTableBody.innerHTML = '';
      const selectedMatrix = filterMatrix.value;
      const selectedStatus = filterStatus.value;

      const filtered = mergedRecords.filter(item => {
        if (selectedMatrix !== 'all' && item.matrix !== selectedMatrix) return false;
        if (selectedStatus === 'violation' && !item.isViolation) return false;
        if (selectedStatus === 'pass' && item.isViolation) return false;
        return true;
      });

      filtered.forEach(item => {
        const tr = document.createElement('tr');
        const badgeClass = item.isViolation ? 'badge-danger' : 'badge-success';
        const concStyle = item.isViolation ? 'color:var(--danger-color); font-weight:700;' : '';

        tr.innerHTML = `
          <td style="color:var(--text-muted); font-weight:600;">${item.no}</td>
          <td><span class="badge badge-neutral">${item.batch}</span></td>
          <td><strong>${item.sampleId}</strong></td>
          <td>${item.matrix}</td>
          <td>${item.analyte}</td>
          <td style="${concStyle}">${item.concRaw}</td>
          <td>${item.limit}</td>
          <td><span class="badge ${badgeClass}">${item.status}</span></td>
        `;
        allTableBody.appendChild(tr);
      });
    }

    // 篩選器事件
    filterMatrix.addEventListener('change', renderAllTable);
    filterStatus.addEventListener('change', renderAllTable);

    /**
     * 複製超標清單 (TSV)
     */
    copyViolationsBtn.addEventListener('click', () => {
      if (violationRecords.length === 0) {
        window.showToast('ℹ️ 目前無超標違規項目');
        return;
      }
      const headers = ['No', '批次來源', '樣品編號', '蔬菜種類', '超標農藥項目', '實測濃度(mg/kg)', '法規容許量(mg/kg)', '超標倍數', '判定狀態'];
      const rows = violationRecords.map((r, i) => [
        i + 1,
        r.batch,
        r.sampleId,
        r.matrix,
        r.analyte,
        r.concRaw,
        r.limit,
        r.multiplier,
        r.status
      ].join('\t'));
      window.copyToClipboard([headers.join('\t'), ...rows].join('\n'));
    });

    /**
     * 下載超標 CSV
     */
    downloadViolationsBtn.addEventListener('click', () => {
      if (violationRecords.length === 0) return;
      const headers = ['No,批次來源,樣品編號,蔬菜種類,超標農藥項目,實測濃度_mg_kg,法規容許量_mg_kg,超標倍數,判定狀態'];
      const lines = violationRecords.map((r, i) => [
        i + 1,
        `"${r.batch}"`,
        `"${r.sampleId}"`,
        `"${r.matrix}"`,
        `"${r.analyte}"`,
        r.concRaw,
        r.limit,
        `"${r.multiplier}"`,
        `"${r.status}"`
      ].join(','));
      downloadCSVFile([headers, ...lines].join('\n'), 'pesticide_violations_report.csv');
    });

    /**
     * 複製完整總表 (TSV)
     */
    copyAllBtn.addEventListener('click', () => {
      if (mergedRecords.length === 0) return;
      const headers = ['No', '批次來源', '樣品編號', '基質', '檢測項目', '實測濃度(mg/kg)', '容許量(mg/kg)', '判定狀態'];
      const rows = mergedRecords.map(r => [
        r.no,
        r.batch,
        r.sampleId,
        r.matrix,
        r.analyte,
        r.concRaw,
        r.limit,
        r.status
      ].join('\t'));
      window.copyToClipboard([headers.join('\t'), ...rows].join('\n'));
    });

    /**
     * 下載完整總表 CSV
     */
    downloadAllBtn.addEventListener('click', () => {
      if (mergedRecords.length === 0) return;
      const headers = ['No,批次來源,樣品編號,基質,檢測項目,實測濃度_mg_kg,容許量_mg_kg,判定狀態'];
      const lines = mergedRecords.map(r => [
        r.no,
        `"${r.batch}"`,
        `"${r.sampleId}"`,
        `"${r.matrix}"`,
        `"${r.analyte}"`,
        r.concRaw,
        r.limit,
        `"${r.status}"`
      ].join(','));
      downloadCSVFile([headers, ...lines].join('\n'), 'pesticide_multibatch_summary.csv');
    });

    function downloadCSVFile(content, filename) {
      const blob = new Blob(["\uFEFF" + content], { type: 'text/csv;charset=utf-8;' });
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
  }
};
