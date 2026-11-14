importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8',
  authDomain: 'rafeeq-22196.firebaseapp.com',
  projectId: 'rafeeq-22196',
  messagingSenderId: '734830815787',
  appId: '1:734830815787:web:3f4352b81a7b3a6a40986e'
});

const messaging = firebase.messaging();
messaging.onBackgroundMessage(payload => {
  const title = payload?.notification?.title || 'رفيق';
  const body = payload?.notification?.body || '';
  self.registration.showNotification(title, {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    dir: 'rtl',
    lang: 'ar'
  });
});
