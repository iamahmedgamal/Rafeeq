importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8',
  authDomain: 'rafeeq-22196.firebaseapp.com',
  projectId: 'rafeeq-22196',
  messagingSenderId: '734830815787',
  appId: '1:734830815787:web:3f4352b81a7b3a6a40986e'
});

function inferTargetUrl(title, body, data) {
  const safeId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value);
  if(data&&safeId(data.postId))return '/?tab=community&post='+encodeURIComponent(data.postId)+(safeId(data.commentId)?'&comment='+encodeURIComponent(data.commentId):'');
  if (data && data.url) {try{const url=new URL(data.url,self.location.origin);if(url.origin===self.location.origin)return url.href;}catch{}}
  if (data && data.targetTab) return '/?tab=' + encodeURIComponent(data.targetTab);
  const txt = ((title || '') + ' ' + (body || '')).toLowerCase();
  if (/صلاة|أذان|الفجر|الظهر|العصر|المغرب|العشاء|الأذكار|القرآن|مصحف/.test(txt)) return '/?tab=worship';
  if (/دواء|جرعة|تطعيم|حرارة|أسرتك|بيتك|طفل/.test(txt)) return '/?tab=family';
  if (/رد جديد من فريق رفيق|تذكرة|الدعم/.test(txt)) return '/?tab=support';
  if (/ذكرك|منشن|علق على منشورك|المجتمع/.test(txt)) return '/?tab=community';
  return '/';
}

const messaging = firebase.messaging();
messaging.onBackgroundMessage(payload => {
  const title = payload?.notification?.title || 'رفيق';
  const body = payload?.notification?.body || '';
  const data = payload?.data || {};
  self.registration.showNotification(title, {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    dir: 'rtl',
    lang: 'ar',
    data: { ...data, url: inferTargetUrl(title, body, data) }
  });
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const n = event.notification || {};
  const target = inferTargetUrl(n.title, n.body, n.data || {});
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
