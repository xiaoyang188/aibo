const brand = require('./brand');

function pickDisplayName(profile) {
  if (!profile) return '';
  const nick = (profile.nickname || '').trim();
  if (nick) return nick;
  return profile.phoneMask || brand.shortName;
}

function pickAvatarUrl(profile) {
  if (profile && profile.avatarUrl) return profile.avatarUrl;
  return brand.defaultAvatarUrl;
}

module.exports = {
  pickDisplayName,
  pickAvatarUrl,
};
