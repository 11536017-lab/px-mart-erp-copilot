import seedData from '../../mock/hr-seed.json';
import type { HrModuleDataset } from '@/types/hr';

const globalForHrStore = globalThis as typeof globalThis & {
  __pxMartHrStore?: HrModuleDataset;
};

/**
 * 取得 HR 模組記憶體資料儲存區（以 mock/hr-seed.json 初始化，不依賴外部資料庫驅動）
 */
export function getHrStore(): HrModuleDataset {
  if (!globalForHrStore.__pxMartHrStore) {
    globalForHrStore.__pxMartHrStore = structuredClone(seedData) as HrModuleDataset;
  }
  return globalForHrStore.__pxMartHrStore;
}

/**
 * 重設為初始種子資料（供展示或測試重設使用）
 */
export function resetHrStore(): HrModuleDataset {
  globalForHrStore.__pxMartHrStore = structuredClone(seedData) as HrModuleDataset;
  return globalForHrStore.__pxMartHrStore;
}
