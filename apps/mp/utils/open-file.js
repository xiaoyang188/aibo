/** 从路径/文件名提取扩展名 */
function extFromPath(input) {
  if (!input) return '';
  let raw = String(input);
  try {
    raw = decodeURIComponent(raw);
  } catch (_) {
    /* ignore */
  }
  const base = raw.split('?')[0].split('/').pop() || '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) return '';
  return base.slice(dot + 1).toLowerCase();
}

/** 收集 URL、key、文件名等线索 */
function collectHints(url, options) {
  const opts = options || {};
  const hints = [];
  if (opts.name) hints.push(opts.name);
  if (opts.fileKey) hints.push(opts.fileKey);
  if (url) {
    hints.push(url);
    try {
      const u = new URL(url);
      const key = u.searchParams.get('key');
      if (key) hints.push(key);
      hints.push(u.pathname);
    } catch (_) {
      /* 非标准 URL，忽略 */
    }
  }
  return hints;
}

function kindFromExt(ext) {
  if (!ext) return 'file';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'].includes(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc' || ext === 'docx') return 'doc';
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') return 'xls';
  if (ext === 'ppt' || ext === 'pptx') return 'ppt';
  return 'file';
}

/** 从 URL / key / 文件名推断文件类型 */
function fileKind(url, options) {
  const hints = collectHints(url, options);
  for (let i = 0; i < hints.length; i += 1) {
    const kind = kindFromExt(extFromPath(hints[i]));
    if (kind !== 'file') return kind;
  }
  return 'file';
}

function openDocumentFile(tempFilePath, fileType) {
  return new Promise((resolve, reject) => {
    const opts = {
      filePath: tempFilePath,
      showMenu: true,
      success: resolve,
      fail: reject,
    };
    if (fileType) opts.fileType = fileType;
    wx.openDocument(opts);
  });
}

function previewImageFile(url) {
  return new Promise((resolve, reject) => {
    wx.previewImage({
      urls: [url],
      current: url,
      success: resolve,
      fail: reject,
    });
  });
}

function downloadFile(url) {
  return new Promise((resolve, reject) => {
    wx.downloadFile({
      url,
      success: (res) => {
        if (res.statusCode === 200 && res.tempFilePath) {
          resolve(res.tempFilePath);
          return;
        }
        reject(new Error('download failed'));
      },
      fail: reject,
    });
  });
}

/** 未知类型：依次尝试图片预览、PDF、Word、Excel、PPT */
function openDownloadedUnknown(tempFilePath) {
  const docTypes = ['pdf', 'doc', 'xls', 'ppt'];
  return previewImageFile(tempFilePath).catch(() => {
    let chain = Promise.reject();
    docTypes.forEach((fileType) => {
      chain = chain.catch(() => openDocumentFile(tempFilePath, fileType));
    });
    return chain.catch(() => {
      wx.showToast({ title: '无法打开该文件', icon: 'none' });
    });
  });
}

/** 打开远程附件：图片预览，PDF/Office 用 openDocument */
function openRemoteFile(url, options) {
  const opts = options || {};
  if (!url) {
    wx.showToast({ title: opts.emptyTip || '暂无文件', icon: 'none' });
    return Promise.resolve();
  }

  const kind = fileKind(url, opts);
  if (kind === 'image') {
    return previewImageFile(url).catch(() => {
      wx.showLoading({ title: '打开中', mask: true });
      return downloadFile(url)
        .then((temp) => previewImageFile(temp))
        .catch(() => {
          wx.showToast({ title: '图片预览失败', icon: 'none' });
        })
        .finally(() => wx.hideLoading());
    });
  }

  const fileTypeMap = { pdf: 'pdf', doc: 'doc', xls: 'xls', ppt: 'ppt' };
  const fileType = fileTypeMap[kind];

  wx.showLoading({ title: '打开中', mask: true });
  return downloadFile(url)
    .then((tempFilePath) => {
      if (fileType) {
        return openDocumentFile(tempFilePath, fileType);
      }
      return openDownloadedUnknown(tempFilePath);
    })
    .catch(() => {
      wx.showToast({ title: '文件下载失败，请检查网络', icon: 'none' });
    })
    .finally(() => wx.hideLoading());
}

module.exports = {
  extFromPath,
  fileKind,
  openRemoteFile,
};
