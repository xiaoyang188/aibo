/** 加载态最短展示，避免接口过快时一闪而过 */
const MIN_LOADING_MS = 600;

function waitMinLoading(startedAt, ms = MIN_LOADING_MS) {
  const left = ms - (Date.now() - startedAt);
  if (left <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, left));
}

module.exports = {
  MIN_LOADING_MS,
  waitMinLoading,
};
