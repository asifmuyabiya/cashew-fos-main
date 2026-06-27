importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

// Replace with your Firebase project config at build/deploy time.
firebase.initializeApp({
  apiKey: self.FIREBASE_API_KEY || "",
  projectId: self.FIREBASE_PROJECT_ID || "",
  messagingSenderId: self.FIREBASE_SENDER_ID || "",
  appId: self.FIREBASE_APP_ID || "",
});

const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body, icon: "/icons/icon-192.png", data: payload.data,
  });
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/reminders"));
});
