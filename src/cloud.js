import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ovgzpfpkqpujbgbncgmt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6p8daongeHUx3uM717alJQ_A3Do8qv6';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

let currentUser = null;
let lastSyncedAt = null;
let syncTimer = null;
let syncStatus = 'idle'; // idle | syncing | synced | error
let statusListeners = [];

function notifyListeners() {
    const info = {
        user: currentUser,
        lastSyncedAt,
        syncStatus
    };
    statusListeners.forEach((fn) => {
        try { fn(info); } catch (_) {}
    });
}

function translateAuthError(err, isEn) {
    const msg = (err && err.message ? err.message : '').toLowerCase();
    if (msg.includes('invalid login credentials')) {
        return isEn ? 'Incorrect email or password.' : 'E-posta veya şifre hatalı.';
    }
    if (msg.includes('email not confirmed')) {
        return isEn
            ? 'Please confirm your email address via the link sent to your inbox.'
            : 'Lütfen e-posta kutuna gelen doğrulama bağlantısına tıklayıp hesabını onayla.';
    }
    if (msg.includes('user already registered') || msg.includes('already been registered')) {
        return isEn
            ? 'An account with this email already exists. Try signing in.'
            : 'Bu e-posta ile zaten bir hesap var. Giriş Yap sekmesini deneyebilirsin.';
    }
    if (msg.includes('password should be at least')) {
        return isEn ? 'Password must be at least 6 characters.' : 'Şifre en az 6 karakter olmalıdır.';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
        return isEn ? 'Too many attempts. Please wait a moment and try again.' : 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar dene.';
    }
    if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
        return isEn ? 'Please enter a valid email address.' : 'Lütfen geçerli bir e-posta adresi gir.';
    }
    return isEn
        ? (err?.message || 'Authentication error occurred.')
        : (err?.message || 'İşlem sırasında bir hata oluştu.');
}

function getRedirectUrl() {
    if (typeof window === 'undefined') return undefined;
    if (window.location.protocol.startsWith('http')) {
        return window.location.origin + window.location.pathname;
    }
    return undefined;
}

async function init(onChange) {
    if (typeof onChange === 'function') {
        statusListeners.push(onChange);
    }

    try {
        const { data } = await supabase.auth.getUser();
        currentUser = data?.user || null;
        notifyListeners();
    } catch (_) {
        currentUser = null;
        notifyListeners();
    }

    supabase.auth.onAuthStateChange((event, session) => {
        currentUser = session?.user || null;
        if (!currentUser) {
            lastSyncedAt = null;
            syncStatus = 'idle';
        }
        notifyListeners();
        if (event === 'SIGNED_IN' && typeof window.onCloudSignedIn === 'function') {
            window.onCloudSignedIn(currentUser);
        }
    });
}

async function signUp(email, password, isEn = false) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: getRedirectUrl()
        }
    });
    if (error) {
        return { ok: false, error: translateAuthError(error, isEn) };
    }
    const needsConfirmation = !data.session;
    if (data.session?.user) {
        currentUser = data.session.user;
        notifyListeners();
    }
    return {
        ok: true,
        user: data.user || null,
        needsConfirmation
    };
}

async function signIn(email, password, isEn = false) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
        return { ok: false, error: translateAuthError(error, isEn) };
    }
    currentUser = data.user || null;
    notifyListeners();
    return { ok: true, user: currentUser };
}

async function resetPassword(email, isEn = false) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getRedirectUrl()
    });
    if (error) {
        return { ok: false, error: translateAuthError(error, isEn) };
    }
    return { ok: true };
}

async function signOut() {
    if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
    }
    await supabase.auth.signOut();
    currentUser = null;
    lastSyncedAt = null;
    syncStatus = 'idle';
    notifyListeners();
}

async function pushBackup(payload) {
    if (!currentUser) return { ok: false, reason: 'no-user' };
    syncStatus = 'syncing';
    notifyListeners();
    try {
        const nowIso = new Date().toISOString();
        const { error } = await supabase
            .from('user_backups')
            .upsert(
                {
                    user_id: currentUser.id,
                    data: payload,
                    updated_at: nowIso
                },
                { onConflict: 'user_id' }
            );
        if (error) throw error;
        lastSyncedAt = nowIso;
        syncStatus = 'synced';
        notifyListeners();
        return { ok: true, updatedAt: nowIso };
    } catch (err) {
        syncStatus = 'error';
        notifyListeners();
        return { ok: false, error: err?.message || 'Sync error' };
    }
}

function schedulePush(getPayloadFn) {
    if (!currentUser) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
        syncTimer = null;
        try {
            const payload = getPayloadFn();
            if (payload) pushBackup(payload);
        } catch (_) {}
    }, 1200);
}

async function pullBackup() {
    if (!currentUser) return { ok: false, data: null };
    try {
        const { data, error } = await supabase
            .from('user_backups')
            .select('data, updated_at')
            .eq('user_id', currentUser.id)
            .maybeSingle();
        if (error) throw error;
        if (data && data.updated_at) {
            lastSyncedAt = data.updated_at;
            syncStatus = 'synced';
            notifyListeners();
        }
        return { ok: true, data: data?.data || null, updatedAt: data?.updated_at || null };
    } catch (err) {
        return { ok: false, data: null, error: err?.message || 'Pull error' };
    }
}

window.DepoMetreCloud = {
    init,
    signUp,
    signIn,
    resetPassword,
    signOut,
    pushBackup,
    schedulePush,
    pullBackup,
    getUser: () => currentUser,
    getLastSyncedAt: () => lastSyncedAt,
    getSyncStatus: () => syncStatus
};
