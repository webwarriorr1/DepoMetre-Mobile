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
    if (msg.includes('same password') || msg.includes('different from the old password')) {
        return isEn ? 'New password must be different from your current password.' : 'Yeni şifre mevcut şifrenden farklı olmalıdır.';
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

function getAuthUrlHint() {
    if (typeof window === 'undefined') return { isRecovery: false, isSignupConfirm: false };
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const combined = (hash + '&' + search).toLowerCase();
    return {
        isRecovery: combined.includes('type=recovery'),
        isSignupConfirm: combined.includes('type=signup') || combined.includes('type=email')
    };
}

function cleanAuthUrlParams() {
    if (typeof window === 'undefined' || !window.history || !window.history.replaceState) return;
    if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
        try {
            window.history.replaceState({}, document.title, window.location.pathname);
        } catch (_) {}
    }
}

async function init(onChange) {
    if (typeof onChange === 'function') {
        statusListeners.push(onChange);
    }

    const urlHint = getAuthUrlHint();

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

        if (event === 'PASSWORD_RECOVERY') {
            cleanAuthUrlParams();
            if (typeof window.onCloudPasswordRecovery === 'function') {
                window.onCloudPasswordRecovery();
            }
            return;
        }

        if (event === 'SIGNED_IN' || (event === 'INITIAL_SESSION' && currentUser)) {
            cleanAuthUrlParams();
            if (urlHint.isSignupConfirm && typeof window.onCloudEmailVerified === 'function') {
                urlHint.isSignupConfirm = false;
                window.onCloudEmailVerified(currentUser);
            }
            if (typeof window.onCloudSignedIn === 'function') {
                window.onCloudSignedIn(currentUser);
            }
        }
    });

    if (currentUser && typeof window.onCloudSignedIn === 'function') {
        window.onCloudSignedIn(currentUser);
    }

    if (urlHint.isRecovery && currentUser && typeof window.onCloudPasswordRecovery === 'function') {
        cleanAuthUrlParams();
        window.onCloudPasswordRecovery();
    }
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

async function updatePassword(newPassword, isEn = false) {
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
        return { ok: false, error: translateAuthError(error, isEn) };
    }
    if (data?.user) {
        currentUser = data.user;
        notifyListeners();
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

async function deleteAccount(isEn = false) {
    if (!currentUser) return { ok: false, error: isEn ? 'Not signed in.' : 'Giriş yapılı değil.' };
    if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
    }
    try {
        const { error } = await supabase.rpc('delete_my_account');
        if (error) throw error;
        await supabase.auth.signOut().catch(() => {});
        currentUser = null;
        lastSyncedAt = null;
        syncStatus = 'idle';
        notifyListeners();
        return { ok: true };
    } catch (err) {
        return { ok: false, error: translateAuthError(err, isEn) };
    }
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

// ==================== LIVE COMMUNITY API ====================

function getAnonymousAuthorLabel(isEn = false) {
    const idPart = currentUser?.id ? currentUser.id.slice(0, 4).toUpperCase() : 'USER';
    return isEn ? `Driver #${idPart}` : `Sürücü #${idPart}`;
}

async function fetchCommunityBenchmark(vehicleKey) {
    if (!vehicleKey) return { ok: false, data: null };
    try {
        const { data, error } = await supabase.rpc('get_community_benchmark', { p_vehicle_key: vehicleKey });
        if (error) throw error;
        const row = Array.isArray(data) && data.length > 0 ? data[0] : null;
        return {
            ok: true,
            data: row && Number(row.driver_count) > 0
                ? {
                    driverCount: Number(row.driver_count),
                    avgLt: row.avg_lt !== null ? Number(row.avg_lt) : null,
                    cityLt: row.city_lt !== null ? Number(row.city_lt) : null,
                    highwayLt: row.highway_lt !== null ? Number(row.highway_lt) : null
                }
                : null
        };
    } catch (err) {
        return { ok: false, data: null, error: err?.message };
    }
}

async function upsertCommunityBenchmark({ vehicleKey, avgLt, cityLt, highwayLt, sampleCount }) {
    if (!currentUser || !vehicleKey || !(avgLt > 0.5 && avgLt < 45)) return { ok: false };
    try {
        const { error } = await supabase
            .from('community_benchmarks')
            .upsert(
                {
                    user_id: currentUser.id,
                    vehicle_key: vehicleKey,
                    avg_lt: Number(avgLt.toFixed(2)),
                    city_lt: cityLt > 0.5 && cityLt < 50 ? Number(cityLt.toFixed(2)) : null,
                    highway_lt: highwayLt > 0.5 && highwayLt < 45 ? Number(highwayLt.toFixed(2)) : null,
                    sample_count: Math.max(1, Math.min(5000, Math.round(sampleCount || 1))),
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'user_id,vehicle_key' }
            );
        if (error) throw error;
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err?.message };
    }
}

async function deleteMyCommunityBenchmarks() {
    if (!currentUser) return { ok: false };
    try {
        const { error } = await supabase
            .from('community_benchmarks')
            .delete()
            .eq('user_id', currentUser.id);
        if (error) throw error;
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err?.message };
    }
}

async function fetchCommunityPosts(limit = 40) {
    try {
        const { data, error } = await supabase
            .from('community_posts')
            .select('id, user_id, author_label, vehicle_key, vehicle_label, tag, body, likes_count, moderation_status, created_at')
            .order('created_at', { ascending: false })
            .limit(limit);
        if (error) throw error;

        let likedIds = [];
        if (currentUser && Array.isArray(data) && data.length > 0) {
            const { data: likesData } = await supabase
                .from('community_post_likes')
                .select('post_id')
                .eq('user_id', currentUser.id);
            if (Array.isArray(likesData)) {
                likedIds = likesData.map(r => r.post_id);
            }
        }
        return { ok: true, posts: data || [], likedIds };
    } catch (err) {
        return { ok: false, posts: [], likedIds: [], error: err?.message };
    }
}

async function createCommunityPost({ vehicleKey, vehicleLabel, tag, body, isEn = false }) {
    if (!currentUser) return { ok: false, reason: 'auth' };
    try {
        const { data, error } = await supabase
            .from('community_posts')
            .insert({
                user_id: currentUser.id,
                author_label: getAnonymousAuthorLabel(isEn),
                vehicle_key: vehicleKey,
                vehicle_label: vehicleLabel.slice(0, 88),
                tag,
                body: body.trim().slice(0, 220)
            })
            .select('id, user_id, author_label, vehicle_key, vehicle_label, tag, body, likes_count, moderation_status, created_at')
            .single();
        if (error) throw error;
        return { ok: true, post: data };
    } catch (err) {
        const rawMsg = String(err?.message || '');
        if (rawMsg.includes('MODERATION_BLOCKED')) {
            return { ok: false, code: 'MODERATION_BLOCKED', error: rawMsg };
        }
        if (rawMsg.includes('MODERATION_RATE_LIMIT')) {
            return { ok: false, code: 'MODERATION_RATE_LIMIT', error: rawMsg };
        }
        if (rawMsg.includes('MODERATION_TOO_SHORT')) {
            return { ok: false, code: 'MODERATION_TOO_SHORT', error: rawMsg };
        }
        return { ok: false, error: translateAuthError(err, isEn) };
    }
}

async function deleteCommunityPost(postId) {
    if (!currentUser || !postId) return { ok: false };
    try {
        const { error } = await supabase
            .from('community_posts')
            .delete()
            .eq('id', postId)
            .eq('user_id', currentUser.id);
        if (error) throw error;
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err?.message };
    }
}

async function toggleCommunityPostLike(postId, currentlyLiked) {
    if (!currentUser || !postId) return { ok: false, reason: 'auth' };
    try {
        if (currentlyLiked) {
            const { error } = await supabase
                .from('community_post_likes')
                .delete()
                .eq('post_id', postId)
                .eq('user_id', currentUser.id);
            if (error) throw error;
        } else {
            const { error } = await supabase
                .from('community_post_likes')
                .insert({ post_id: postId, user_id: currentUser.id });
            if (error) throw error;
        }
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err?.message };
    }
}

async function fetchCommunityPoll() {
    try {
        const { data, error } = await supabase.rpc('get_community_poll_results');
        if (error) throw error;
        const counts = {};
        if (Array.isArray(data)) {
            data.forEach(r => { counts[r.option_id] = Number(r.vote_count) || 0; });
        }
        let userVote = null;
        if (currentUser) {
            const { data: myVote } = await supabase
                .from('community_poll_votes')
                .select('option_id')
                .eq('user_id', currentUser.id)
                .maybeSingle();
            if (myVote?.option_id) userVote = myVote.option_id;
        }
        return { ok: true, counts, userVote };
    } catch (err) {
        return { ok: false, counts: {}, userVote: null, error: err?.message };
    }
}

async function castCommunityPollVote(optionId) {
    if (!currentUser || !optionId) return { ok: false, reason: 'auth' };
    try {
        const { error } = await supabase
            .from('community_poll_votes')
            .upsert(
                {
                    user_id: currentUser.id,
                    option_id: optionId,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'user_id' }
            );
        if (error) throw error;
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err?.message };
    }
}

function getOrCreateAnonClientId() {
    try {
        const key = 'depometre_client_id';
        let id = localStorage.getItem(key);
        if (!id || id.length < 8) {
            id = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
                ? `dm_${crypto.randomUUID()}`
                : `dm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
            localStorage.setItem(key, id);
        }
        return id;
    } catch (_) {
        return 'dm_ephemeral';
    }
}

async function callDepoAiFunction(payload, timeoutMs = 28000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const headers = {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_PUBLISHABLE_KEY
        };
        try {
            const { data: sessData } = await supabase.auth.getSession();
            const token = sessData?.session?.access_token;
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
        } catch (_) {}

        const res = await fetch(`${SUPABASE_URL}/functions/v1/depometre-ai`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ ...payload, clientId: getOrCreateAnonClientId() }),
            signal: controller.signal
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
            return {
                ok: false,
                code: data?.code || `HTTP_${res.status}`,
                error: data?.error || `HTTP ${res.status}`,
                period: data?.period,
                limit: data?.limit,
                used: data?.used,
                remaining: data?.remaining
            };
        }
        return { ok: true, data: data.data, quota: data?.quota || null };
    } catch (err) {
        const isTimeout = err?.name === 'AbortError';
        return {
            ok: false,
            code: isTimeout ? 'TIMEOUT' : 'NETWORK',
            error: isTimeout ? 'timeout' : (err?.message || 'network')
        };
    } finally {
        clearTimeout(timer);
    }
}

async function fetchCarSpecsAI({ brand, model, year, fuel }) {
    return await callDepoAiFunction({ action: 'car_specs', brand, model, year, fuel }, 25000);
}

async function fetchLiveFuelPricesAI({ country = 'TR' } = {}) {
    return await callDepoAiFunction({ action: 'fuel_prices', country }, 20000);
}

async function scanReceiptAI({ imageBase64, mimeType = 'image/jpeg', country = 'TR' }) {
    return await callDepoAiFunction({ action: 'scan_receipt', imageBase64, mimeType, country }, 30000);
}

async function fetchAiInsights({ lang = 'tr', context = {} }) {
    return await callDepoAiFunction({ action: 'ai_insights', lang, context }, 22000);
}

async function fetchAiQuotaStatus() {
    return await callDepoAiFunction({ action: 'quota_status' }, 10000);
}

async function reportCommunityPost({ postId, reportedAuthor = '', postExcerpt = '', reason = 'other' } = {}) {
    try {
        const cleanPostId = String(postId || '').trim().slice(0, 120);
        if (!cleanPostId) return { ok: false, error: 'missing_post_id' };
        const allowedReasons = ['spam', 'abuse', 'misleading', 'other'];
        const safeReason = allowedReasons.includes(reason) ? reason : 'other';
        const { error } = await supabase
            .from('community_reports')
            .insert({
                post_id: cleanPostId,
                reported_author: String(reportedAuthor || '').trim().slice(0, 80) || null,
                post_excerpt: String(postExcerpt || '').trim().slice(0, 240) || null,
                reason: safeReason,
                reporter_id: currentUser?.id || null
            });
        if (error) throw error;
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err?.message || 'report_failed' };
    }
}

async function submitUserFeedback({ category = 'bug', message = '', contact = '', appVersion = 'v98', lang = 'tr' } = {}) {
    try {
        const allowed = ['bug', 'suggestion', 'other'];
        const safeCategory = allowed.includes(category) ? category : 'other';
        const cleanMessage = String(message || '').trim().slice(0, 1000);
        if (cleanMessage.length < 5) {
            return { ok: false, code: 'TOO_SHORT', error: 'Message too short' };
        }
        const cleanContact = String(contact || '').trim().slice(0, 120) || null;
        const deviceInfo = (typeof navigator !== 'undefined' && navigator.userAgent)
            ? navigator.userAgent.slice(0, 180)
            : null;
        const { error } = await supabase
            .from('user_feedback')
            .insert({
                user_id: currentUser?.id || null,
                category: safeCategory,
                message: cleanMessage,
                contact: cleanContact,
                app_version: String(appVersion || 'v83').slice(0, 32),
                lang: String(lang || 'tr').slice(0, 8),
                device_info: deviceInfo
            });
        if (error) throw error;
        return { ok: true };
    } catch (err) {
        return { ok: false, code: 'SUBMIT_FAILED', error: err?.message || 'submit_failed' };
    }
}

window.DepoMetreCloud = {
    init,
    signUp,
    signIn,
    resetPassword,
    updatePassword,
    signOut,
    deleteAccount,
    pushBackup,
    schedulePush,
    pullBackup,
    fetchCommunityBenchmark,
    upsertCommunityBenchmark,
    deleteMyCommunityBenchmarks,
    fetchCommunityPosts,
    createCommunityPost,
    deleteCommunityPost,
    toggleCommunityPostLike,
    fetchCommunityPoll,
    castCommunityPollVote,
    reportCommunityPost,
    fetchCarSpecsAI,
    fetchLiveFuelPricesAI,
    scanReceiptAI,
    fetchAiInsights,
    fetchAiQuotaStatus,
    submitUserFeedback,
    getUser: () => currentUser,
    getLastSyncedAt: () => lastSyncedAt,
    getSyncStatus: () => syncStatus
};
