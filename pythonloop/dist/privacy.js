const privacyNotice = document.getElementById('privacyNotice');
const privacySettings = document.getElementById('privacySettings');
const dismissPrivacy = document.getElementById('dismissPrivacy');
const noticeKey = 'gymtype-privacy-notice-v1';

let dismissed = false;
try {
  dismissed = localStorage.getItem(noticeKey) === 'dismissed';
} catch {}
privacyNotice.hidden = dismissed;

privacySettings.addEventListener('click', () => {
  privacyNotice.hidden = false;
  dismissPrivacy.focus();
});

dismissPrivacy.addEventListener('click', () => {
  try {
    localStorage.setItem(noticeKey, 'dismissed');
  } catch {}
  privacyNotice.hidden = true;
  privacySettings.focus();
});
