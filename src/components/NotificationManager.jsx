import { useEffect, useState } from "react";
import { messaging, VAPID_KEY } from "../firebase";
import { getToken, onMessage } from "firebase/messaging";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

function NotificationManager({ userPincode = null }) {
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);
  const [fcmToken, setFcmToken] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Check if notifications are supported
    if (!('Notification' in window)) { 
      console.log('This browser does not support notifications');
      return;
    }

    // Show prompt if permission not granted
    if (Notification.permission === 'default') {
      setShowPrompt(true);
    } else if (Notification.permission === 'granted') {
      requestNotificationPermission();
    }

    // Listen for foreground messages
    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Foreground message received:', payload);
      
      // Show custom notification
      showCustomNotification(payload);
    });

    return () => unsubscribe();
  }, []);

  const showCustomNotification = (payload) => {
    const { title, body } = payload.notification;
    
    // Create custom notification UI
    const notification = document.createElement('div');
    notification.className = 'fcm-notification';
    notification.innerHTML = `
      <div class="fcm-notification-header">
        <span class="fcm-icon"></span>
        <strong>${title}</strong>
        <button class="fcm-close">×</button>
      </div>
      <div class="fcm-notification-body">${body}</div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 10 seconds
    setTimeout(() => notification.remove(), 10000);
    
    // Close button
    notification.querySelector('.fcm-close').onclick = () => notification.remove();
    
    // Play alert sound
    playAlertSound();
  };

  const playAlertSound = () => {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBCx+0fPTgjMGHm7A7+OZVRENS6Pn77BdGQU7k9r00nwqBSl7zfPahzoIGGS67OihUhEKTKXo8rFfHQU7k9r00nwqBSl7zfPahzoIGGS67OihUhEKTKXo8rFfHQU7k9r00nwqBSl7zfPahzoIGGS67OihUhEKTKXo8rFfHQU=');
    audio.play().catch(e => console.log('Audio play failed:', e));
  };

  const requestNotificationPermission = async () => {
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      setShowPrompt(false);

      if (permission === 'granted') {
        // Get FCM token
        const token = await getToken(messaging, {
          vapidKey: VAPID_KEY
        });
        
        console.log('FCM Token:', token);
        setFcmToken(token);

        // Save token to Firestore with pincode
        if (userPincode) {
          await saveTokenToDatabase(token, userPincode);
        }

        // Show success message
        alert('Notifications enabled! You will receive water quality alerts.');
      } else {
        alert('Notification permission denied. You will not receive alerts.');
      }
    } catch (error) {
      console.error('Error getting notification permission:', error);
      alert('Error enabling notifications: ' + error.message);
    }
  };

  const saveTokenToDatabase = async (token, pincode) => {
    try {
      await setDoc(doc(db, "fcmTokens", token), {
        token,
        pincode,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      });
      console.log('Token saved to database with pincode:', pincode);
    } catch (error) {
      console.error('Error saving token:', error);
    }
  };

  if (!showPrompt && notificationPermission === 'granted') {
    return null; // Don't show anything if already granted
  }

  return (
    <div className="notification-prompt-container">
      {showPrompt && (
        <div className="notification-prompt">
          <div className="notification-prompt-icon">🔔</div>
          <div className="notification-prompt-content">
            <h3>Enable Water Alerts</h3>
            <p>
              Get instant notifications about water contamination in your area. 
              Stay safe and informed.
            </p>
            <div className="notification-prompt-actions">
              <button 
                onClick={requestNotificationPermission}
                className="notification-enable-btn"
              >
                Enable Notifications
              </button>
              <button 
                onClick={() => setShowPrompt(false)}
                className="notification-dismiss-btn"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {notificationPermission === 'denied' && (
        <div className="notification-blocked">
          <span>🔕</span>
          <p>
            Notifications are blocked. Please enable them in your browser settings 
            to receive water quality alerts.
          </p>
        </div>
      )}
    </div>
  );
}

export default NotificationManager;