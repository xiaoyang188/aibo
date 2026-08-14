const { absUrl } = require('./url');

function buildDeviceGallery(item) {
  const slides = [];

  const video = item && item.video;
  if (video && video.url) {
    slides.push({
      id: 'video',
      type: 'video',
      url: absUrl(video.url),
      posterUrl: absUrl(video.posterUrl || ''),
    });
  }

  const list = Array.isArray(item && item.gallery) ? item.gallery : [];
  list.forEach((g, index) => {
    if (!g || g.type === 'video') return;
    const url = absUrl(g.url || '');
    if (!url) return;
    slides.push({
      id: `img-${index}`,
      type: 'image',
      url,
      posterUrl: '',
    });
  });

  if (!slides.length && item && item.coverUrl) {
    slides.push({
      id: 'cover',
      type: 'image',
      url: absUrl(item.coverUrl),
      posterUrl: '',
    });
  }

  return slides;
}

module.exports = {
  buildDeviceGallery,
};
