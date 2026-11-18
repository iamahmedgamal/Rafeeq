import { PushNotifications } from '@capacitor/push-notifications';

// This function initializes background and foreground notifications
export const initNotifications = (navigate) => {
    // 1. Request permissions
    PushNotifications.requestPermissions().then(result => {
        if (result.receive === 'granted') {
            PushNotifications.register();
        }
    });

    // 2. Handle Deep Linking when user taps the notification
    PushNotifications.addListener('pushNotificationActionPerformed',
        (notification) => {
            const data = notification.notification.data;
            
            // If the notification has a postId (e.g., from a comment or like)
            if (data && data.postId) {
                // Navigate directly to the post page instead of the general community tab
                navigate(`/community/post/${data.postId}`);
            } else if (data && data.route) {
                // Generic routing fallback
                navigate(data.route);
            }
        }
    );
};
