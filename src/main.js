import { tools } from './tools/registry.js';

// DOM 元素快取
const toolListEl = document.getElementById('tool-list');
const toolTitleEl = document.getElementById('current-tool-title');
const toolDescEl = document.getElementById('current-tool-desc');
const toolContainerEl = document.getElementById('tool-container');
const toastEl = document.getElementById('toast');

let activeTool = null;
let toastTimeout = null;

// 工具圖標對應表
const TOOL_ICONS = {
  'home': '🏠',
  'qc': '📈',
  'teq': '🧬',
  'merge': '📑',
  'units': '🔄',
  'dilution': '⚗️',
  'icp-ms': '📊'
};

/**
 * 全域顯示浮動提示 (Toast)
 */
window.showToast = function (message = '已複製到剪貼簿！') {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2200);
};

/**
 * 全域一鍵複製輔助函式
 */
window.copyToClipboard = async function (text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
    window.showToast('✅ 已成功複製到剪貼簿！');
  } catch (err) {
    console.error('複製失敗：', err);
    window.showToast('⚠️ 複製失敗，請手動選取複製');
  }
};

/**
 * 渲染首頁 (Dashboard) 畫面
 */
function renderHomePage() {
  if (activeTool && typeof activeTool.destroy === 'function') {
    try {
      activeTool.destroy();
    } catch (e) {
      console.warn('工具清理時發生問題：', e);
    }
  }
  activeTool = null;

  // 更新選單高亮
  const buttons = toolListEl.querySelectorAll('.tool-item-btn');
  buttons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.toolId === 'home');
  });

  // 更新標題
  toolTitleEl.textContent = '歡迎使用實驗室工具箱';
  toolDescEl.textContent = '專為微量分析與化學實驗打造的日常運算利器。請點選下方卡片開啟小工具：';

  // 渲染首頁卡片清單
  toolContainerEl.innerHTML = `
    <div class="home-welcome-card">
      <h3 class="home-welcome-title">🧪 集中、極簡、純前端本機運算</h3>
      <p class="home-welcome-subtitle">
        所有數據計算皆在您目前的瀏覽器中直接完成，完全不上傳外部伺服器，安全保密。每週持續更新微量分析與檢驗小工具。
      </p>
    </div>

    <div class="tool-cards-grid">
      ${tools.map(tool => {
        const icon = TOOL_ICONS[tool.id] || '🔧';
        return `
          <div class="home-tool-card" data-tool-id="${tool.id}">
            <div class="card-top">
              <div class="card-icon-badge">${icon}</div>
              <h4 class="card-title-text">${tool.title}</h4>
              <p class="card-desc-text">${tool.description || ''}</p>
            </div>
            <div class="card-action-hint">
              <span>立即使用</span> <span>→</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // 綁定首頁卡片點選跳轉
  const cards = toolContainerEl.querySelectorAll('.home-tool-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const targetId = card.dataset.toolId;
      switchTool(targetId);
    });
  });

  window.location.hash = 'home';
}

/**
 * 切換至指定的小工具
 */
function switchTool(toolId) {
  if (toolId === 'home') {
    renderHomePage();
    return;
  }

  const tool = tools.find(t => t.id === toolId);
  if (!tool) {
    renderHomePage();
    return;
  }

  // 清理前一個工具
  if (activeTool && typeof activeTool.destroy === 'function') {
    try {
      activeTool.destroy();
    } catch (e) {
      console.warn('工具清理時發生問題：', e);
    }
  }

  activeTool = tool;

  // 更新選單高亮狀態
  const buttons = toolListEl.querySelectorAll('.tool-item-btn');
  buttons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.toolId === tool.id);
  });

  // 更新工作區標題與說明
  toolTitleEl.textContent = tool.title;
  toolDescEl.textContent = tool.description || '';

  // 渲染新工具內容
  toolContainerEl.innerHTML = '';
  if (typeof tool.render === 'function') {
    tool.render(toolContainerEl);
  }

  // 初始化該工具之邏輯與事件綁定
  if (typeof tool.init === 'function') {
    tool.init();
  }

  // 更新網址 Hash
  window.location.hash = tool.id;
}

/**
 * 初始化側邊欄導覽清單
 */
function initSidebar() {
  toolListEl.innerHTML = '';

  // 1. 首頁按鈕
  const homeLi = document.createElement('li');
  const homeBtn = document.createElement('button');
  homeBtn.type = 'button';
  homeBtn.className = 'tool-item-btn';
  homeBtn.dataset.toolId = 'home';
  homeBtn.innerHTML = `<span class="tool-icon">🏠</span> <span>工具箱首頁</span>`;
  homeBtn.addEventListener('click', () => renderHomePage());
  homeLi.appendChild(homeBtn);
  toolListEl.appendChild(homeLi);

  // 2. 所有小工具按鈕
  tools.forEach(tool => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool-item-btn';
    button.dataset.toolId = tool.id;

    const icon = TOOL_ICONS[tool.id] || '🔧';
    button.innerHTML = `<span class="tool-icon">${icon}</span> <span>${tool.title}</span>`;

    button.addEventListener('click', () => {
      switchTool(tool.id);
    });

    li.appendChild(button);
    toolListEl.appendChild(li);
  });
}

// 應用程式進入點
function initApp() {
  initSidebar();

  // 若網址上有 #hash 則切換至該工具，否則預設開啟首頁卡片
  const currentHash = window.location.hash.replace('#', '');
  if (currentHash && currentHash !== 'home') {
    const matched = tools.find(t => t.id === currentHash);
    if (matched) {
      switchTool(matched.id);
      return;
    }
  }

  renderHomePage();
}

// 啟動
document.addEventListener('DOMContentLoaded', initApp);
