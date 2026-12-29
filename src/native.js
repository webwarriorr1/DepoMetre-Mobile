import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/900.css';
import './styles.css';
import './cloud.js';

import { createIcons, icons } from 'lucide';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

// Expose offline bundled Lucide globally for existing app calls
window.lucide = {
    createIcons(options = {}) {
        return createIcons({ icons, ...options });
    }
};

const isNative = Capacitor.isNativePlatform();
const platform = Capacitor.getPlatform();

async function syncStatusBar(theme) {
    if (!isNative) return;
    try {
        const isDark = theme === 'dark';
        await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
        if (platform === 'android') {
            await StatusBar.setOverlaysWebView({ overlay: false });
            await StatusBar.setBackgroundColor({ color: isDark ? '#222C37' : '#D8E3EC' });
        }
    } catch (_) {
        // Ignore on platforms where status bar styling is unavailable
    }
}

async function hideSplash() {
    if (!isNative) return;
    try {
        await SplashScreen.hide();
    } catch (_) {
        // Ignore if already hidden
    }
}

async function pickReceiptPhoto(lang = 'tr') {
    if (!isNative) return null;
    const isEn = lang === 'en';
    try {
        const photo = await Camera.getPhoto({
            quality: 85,
            allowEditing: false,
            resultType: CameraResultType.Base64,
            source: CameraSource.Prompt,
            promptLabelHeader: isEn ? 'Fuel Receipt Photo' : 'Akaryakıt Fişi Fotoğrafı',
            promptLabelPhoto: isEn ? 'Choose from Gallery' : 'Galeriden Seç',
            promptLabelPicture: isEn ? 'Take Photo' : 'Kamera ile Çek',
            promptLabelCancel: isEn ? 'Cancel' : 'Vazgeç'
        });
        if (!photo || !photo.base64String) return null;
        return {
            base64: photo.base64String,
            mimeType: `image/${photo.format || 'jpeg'}`
        };
    } catch (_) {
        return null;
    }
}

function initBackButtonHandler() {
    if (!isNative || platform !== 'android') return;

    const modalClosers = [
        ['metric-info-modal', 'closeMetricInfoModal'],
        ['garage-car-menu-modal', 'closeGarageCarMenu'],
        ['garage-car-detail-modal', 'closeGarageCarDetail'],
        ['settings-modal', 'closeSettingsModal'],
        ['feedback-modal', 'closeFeedbackModal'],
        ['delete-account-modal', 'closeDeleteAccountModal'],
        ['anonymous-consent-modal', 'closeAnonymousConsentModal'],
        ['delete-car-modal', 'closeDeleteCarModal'],
        ['privacy-modal', 'closePrivacyModal'],
        ['password-recovery-modal', 'closePasswordRecoveryModal'],
        ['year-summary-modal', 'closeYearSummaryModal'],
        ['reminder-modal', 'closeReminderModal'],
        ['auth-modal', 'closeAuthModal'],
        ['trip-calc-modal', 'closeTripCalcModal'],
        ['car-selector-modal', 'closeCarSelectorModal'],
        ['customize-modal', 'closeCustomizeModal'],
        ['add-car-modal', 'closeAddCarModal'],
        ['edit-specs-modal', 'closeEditSpecsModal']
    ];

    CapApp.addListener('backButton', () => {
        for (const [modalId, closeFn] of modalClosers) {
            const el = document.getElementById(modalId);
            if (el && !el.classList.contains('hidden')) {
                if (typeof window[closeFn] === 'function') {
                    window[closeFn]();
                } else {
                    el.classList.add('hidden');
                    el.classList.remove('flex');
                }
                return;
            }
        }

        const dashTab = document.getElementById('tab-dashboard');
        if (dashTab && dashTab.classList.contains('hidden') && typeof window.switchTab === 'function') {
            window.switchTab('dashboard');
            return;
        }

        CapApp.exitApp();
    }).catch(() => {});
}

window.DepoMetreNative = {
    isNative,
    platform,
    syncStatusBar,
    hideSplash,
    pickReceiptPhoto
};

function initPwaServiceWorker() {
    if (isNative || !('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
    const hadController = !!navigator.serviceWorker.controller;
    let refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
    });

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
            reg.update().catch(() => {});
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                    reg.update().catch(() => {});
                }
            });
        }).catch(() => {});
    });
}

initBackButtonHandler();
initPwaServiceWorker();
