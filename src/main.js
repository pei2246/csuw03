import { tools } from './tools/registry.js';

// DOM 元素快取
const toolListEl = document.getElementById('tool-list');
const toolTitleEl = document.getElementById('current-tool-title');
const toolDescEl = document.getElementById('current-tool-desc');
const toolContainerEl = document.getElementById('tool-container');
const toastEl = document.getElementById('toast');

let activeTool = null;
let toastTimeout = null;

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
      // 舊版瀏覽器備用方案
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
 * 切換至指定的小工具
 */
function switchTool(toolId) {
  const tool = tools.find(t => t.id === toolId);
  if (!tool) return;

  // 清理前一個工具
  if (activeTool && typeof activeTool.destroy === 'function') {
    try {
      activeTool.destroy();
    } catch (e) {
      console.warn('工具清理時發生非致命問題：', e);
    }
  }

  activeTool = tool;

  // 更新左側選單高亮狀態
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

  // 同步更新網址 Hash，方便書籤或重新整理
  window.location.hash = tool.id;
}

/**
 * 初始化側邊欄導覽清單
 */
function initSidebar() {
  toolListEl.innerHTML = '';

  tools.forEach(tool => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool-item-btn';
    button.dataset.toolId = tool.id;

    // 給工具一個預設小圖標
    const icon = tool.id === 'dilution' ? '⚗️' : (tool.id === 'icp-ms' ? '📊' : '🔧');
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

  // 若網址上有 #hash 則優先切換至該工具，否則預設開啟第一個
  const currentHash = window.location.hash.replace('#', '');
  const initialTool = tools.find(t => t.id === currentHash) || tools[0];

  if (initialTool) {
    switchTool(initialTool.id);
  }
}

// 啟動
document.addEventListener('DOMContentLoaded', initApp);
