import qcTool from './qc/index.js';
import teqTool from './teq/index.js';
import mergeTool from './merge/index.js';
import unitsTool from './units/index.js';
import dilutionTool from './dilution/index.js';
import icpMsTool from './icp-ms/index.js';

/**
 * 所有小工具註冊表
 * 
 * 💡【未來每週新增小工具指南】：
 * 1. 在 src/tools/ 底下建立你的新工具資料夾（例如：my-new-tool/index.js）
 * 2. 在本檔案頂端 import 該工具模組
 * 3. 把工具加到下方的 tools 陣列中即可！
 */
export const tools = [
  qcTool,
  teqTool,
  mergeTool,
  unitsTool,
  dilutionTool,
  icpMsTool
];
