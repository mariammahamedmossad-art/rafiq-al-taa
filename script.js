const sectionTitlesMap = {
    prayer: '🕌 مواقيت الصلاة',
    quran: '📖 المصحف الشريف',
    hadith: '📜 الأحاديث النبوية',
    azkar: '☀️ الأذكار',
    letters: '✉️ رسائل القرآن (100 رسالة)',
    friday: '🤲 الأدعية والجمعة',
    certificates: '🏆 شهادات إتمام الأشهر (كل 30 يومًا)',
    videos: '🎥 مقاطع الشيوخ وقصص النساء والأنبياء'
};

function getTodayDateStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatTo12Hour(time24) {
    const clean = (time24 || '00:00').slice(0, 5);
    let [h, m] = clean.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return time24;
    const period = h >= 12 ? 'م' : 'ص';
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, '0')} ${period}`;
}

function showSection(sectionId, btnElement) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

    const target = document.getElementById(sectionId);
    if (target) target.classList.add('active');
    if (btnElement) btnElement.classList.add('active');

    const topHeading = document.getElementById('topbar-heading');
    if (topHeading && sectionTitlesMap[sectionId]) topHeading.textContent = sectionTitlesMap[sectionId];

    if (sectionId === 'certificates') renderCertificateSection();
    if (sectionId === 'videos') renderSheikhVideos();
    if (sectionId === 'letters') renderQuranEnvelopes();
}

// ==========================================
// الدخول بالاسم الشخصي
// ==========================================
function getUserName() {
    return (localStorage.getItem('rafiq_user_name') || '').trim();
}

function openNameModal() {
    const modal = document.getElementById('name-modal');
    const input = document.getElementById('user-name-input');
    if (input) input.value = getUserName();
    if (modal) modal.style.display = 'grid';
}

function saveUserName() {
    const input = document.getElementById('user-name-input');
    const name = (input ? input.value : '').trim() || 'رفيق الطاعة';
    localStorage.setItem('rafiq_user_name', name);
    const modal = document.getElementById('name-modal');
    if (modal) modal.style.display = 'none';
    updateUserGreetingUI();
    renderCertificateSection();
}

function updateUserGreetingUI() {
    const name = getUserName() || 'رفيق الطاعة';
    const sideEl = document.getElementById('sidebar-user-greeting');
    const topSubEl = document.getElementById('topbar-user-sub');
    if (sideEl) sideEl.textContent = `مرحبًا، ${name}`;
    if (topSubEl) topSubEl.textContent = `حساب: ${name}`;
}

// ==========================================
// تتبع الشهادات الشهرية (كل شهر = 30 يومًا)
// ==========================================
const CYCLE_MONTHS = [
    { key: 'Rajab', arName: 'رجب', targetDays: 30 },
    { key: 'Shaban', arName: 'شعبان', targetDays: 30 },
    { key: 'Ramadan', arName: 'رمضان', targetDays: 30 }
];
let currentHijriMonthEn = 'Rajab';
let selectedCertificateMonthKey = 'Rajab';

function getDailyLog(dateStr = getTodayDateStr()) {
    try { return JSON.parse(localStorage.getItem(`daily_log_${dateStr}`) || '{}'); } catch (e) { return {}; }
}

function updateDailyLog(patch) {
    const dateStr = getTodayDateStr();
    const next = { ...getDailyLog(dateStr), ...patch };
    localStorage.setItem(`daily_log_${dateStr}`, JSON.stringify(next));

    if (next.prayer && next.azkar && next.dua && next.hadith) {
        const monthKey = CYCLE_MONTHS.some(m => m.key === currentHijriMonthEn) ? currentHijriMonthEn : 'Rajab';
        const setKey = `completed_days_${monthKey}`;
        let days = [];
        try { days = JSON.parse(localStorage.getItem(setKey) || '[]'); } catch (e) { days = []; }
        if (!days.includes(dateStr)) {
            days.push(dateStr);
            localStorage.setItem(setKey, JSON.stringify(days));
        }
    }
    syncDailyStatusButtons();
}

function recordFullDayCommitment() {
    updateDailyLog({ prayer: true, azkar: true, dua: true, hadith: true });
    renderCertificateSection();
    alert('تم تسجيل التزام اليوم كاملًا (صلاة، أذكار، أدعية، حديث).');
}

function markHadithReadToday() { updateDailyLog({ hadith: true }); }
function markDuasDoneToday() { updateDailyLog({ dua: true }); }

function syncDailyStatusButtons() {
    const log = getDailyLog();
    const hBtn = document.getElementById('hadith-read-btn');
    const dBtn = document.getElementById('friday-dua-done-btn');
    if (hBtn) {
        hBtn.textContent = log.hadith ? 'قراءة حديث اليوم مسجّلة ✓' : 'تسجيل قراءة حديث اليوم ✓';
        hBtn.classList.toggle('completed', !!log.hadith);
    }
    if (dBtn) {
        dBtn.textContent = log.dua ? 'ورد الأدعية مكتمل ✓' : 'إتمام ورد الأدعية ✓';
        dBtn.classList.toggle('completed', !!log.dua);
    }
}

function simulateMonthCompletion(monthKey = selectedCertificateMonthKey) {
    const m = CYCLE_MONTHS.find(item => item.key === monthKey) || CYCLE_MONTHS[0];
    const days = Array.from({ length: m.targetDays }, (_, i) => `done-${m.key}-${i + 1}`);
    localStorage.setItem(`completed_days_${m.key}`, JSON.stringify(days));
    selectedCertificateMonthKey = m.key;
    renderCertificateSection();
}

function simulateFullCycleCompletion() {
    CYCLE_MONTHS.forEach(m => {
        const days = Array.from({ length: m.targetDays }, (_, i) => `done-${m.key}-${i + 1}`);
        localStorage.setItem(`completed_days_${m.key}`, JSON.stringify(days));
    });
    renderCertificateSection();
}

function resetCycleProgress() {
    CYCLE_MONTHS.forEach(m => localStorage.removeItem(`completed_days_${m.key}`));
    renderCertificateSection();
}

function selectCertificateMonth(monthKey) {
    selectedCertificateMonthKey = monthKey;
    renderCertificateSection();
}

function renderCertificateSection() {
    const summaryGrid = document.getElementById('cycle-summary-grid');
    const stage = document.getElementById('certificate-stage');
    if (!summaryGrid || !stage) return;

    const name = getUserName() || 'رفيق الطاعة';
    summaryGrid.innerHTML = '';

    const monthsData = CYCLE_MONTHS.map(m => {
        let days = [];
        try { days = JSON.parse(localStorage.getItem(`completed_days_${m.key}`) || '[]'); } catch (e) {}
        const count = Math.min(m.targetDays, Array.isArray(days) ? days.length : 0);
        const completed = count >= m.targetDays;

        const box = document.createElement('button');
        box.type = 'button';
        box.className = 'prayer-card' + (completed ? ' next-active' : '');
        box.style.cursor = 'pointer';
        box.style.width = '100%';
        box.style.border = selectedCertificateMonthKey === m.key ? '2px solid var(--emerald)' : '';
        box.innerHTML = `
            <div><strong>شهر ${m.arName}</strong></div>
            <div>${count} / ${m.targetDays} يوم</div>
            <div class="item-sub">${completed ? 'شهادة متاحة ✓' : 'قيد الإتمام'}</div>
        `;
        box.onclick = () => selectCertificateMonth(m.key);
        summaryGrid.appendChild(box);

        return { ...m, count, completed };
    });

    const activeMonth = monthsData.find(m => m.key === selectedCertificateMonthKey) || monthsData[0];

    if (!activeMonth.completed) {
        const remaining = activeMonth.targetDays - activeMonth.count;
        stage.innerHTML = `
            <div class="locked-cert-box">
                <h3>🔒 شهادة شهر ${activeMonth.arName} مقفولة حتى إتمام 30 يومًا</h3>
                <p class="muted-note mt-16">
                    الإنجاز في شهر <strong>${activeMonth.arName}</strong>: <strong>${activeMonth.count}</strong> من <strong>${activeMonth.targetDays}</strong> يومًا (متبقي <strong>${remaining}</strong> أيام).
                    <br>كل يوم يُحسب بعد إتمام: الصلاة + الأذكار + الأدعية + قراءة الحديث.
                </p>
                <div class="action-group mt-16" style="justify-content:center;">
                    <button class="btn btn-soft" onclick="simulateMonthCompletion('${activeMonth.key}')">معاينة شهادة ${activeMonth.arName} (30 يومًا)</button>
                </div>
            </div>
        `;
        return;
    }

    const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const switcherButtons = monthsData
        .filter(m => m.completed)
        .map(m => `<button class="btn ${m.key === activeMonth.key ? 'btn-primary' : 'btn-soft'}" onclick="selectCertificateMonth('${m.key}')">شهادة ${m.arName}</button>`)
        .join('');

    stage.innerHTML = `
        <div class="action-group mb-14" style="justify-content:center;">${switcherButtons}</div>
        <div class="certificate-sheet">
            <div class="cert-kicker">برنامج رفيق الطاعة • شهادة إتمام شهرية (30 يومًا)</div>
            <h2 class="cert-heading">شهادة تقدير وإتمام شهر ${activeMonth.arName}</h2>
            <p class="muted-note">تُمنح هذه الشهادة بكل اعتزاز إلى</p>
            <div class="cert-recipient">${name}</div>
            <p class="friday-dua-text">
                وذلك لإتمام <strong>30 يومًا</strong> متواصلة في شهر <strong>${activeMonth.arName}</strong> بالمواظبة اليومية على الصلوات والأذكار والأدعية وقراءة الحديث النبوي الشريف.
            </p>
            <div class="cert-footer-row">
                <div><strong>التاريخ:</strong> ${today}</div>
                <div class="cert-seal">ختم<br>${activeMonth.arName}</div>
                <div><button class="btn btn-primary" onclick="window.print()">طباعة / حفظ PDF</button></div>
            </div>
        </div>
    `;
}

// ==========================================
// 1. مواقيت الصلاة + تذكير تلقائي كل 15 دقيقة حتى التأكيد
// ==========================================
const REMINDER_REPEAT_MS = 15 * 60 * 1000;
let countdownInterval = null;
let currentPrayerSchedule = [];
let activeAlertPrayer = null;
let customAudioUrl = null;
let sharedAudioCtx = null;
let audioUnlocked = false;

function getSharedAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
    return sharedAudioCtx;
}

function requestNotificationPermissionSafe() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') Notification.requestPermission().catch(() => {});
}

function sendSystemPrayerNotification(prayer) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
        new Notification(`رفيق الطاعة — صلاة ${prayer.name}`, {
            body: `حان موعد الصلاة (${formatTo12Hour(prayer.time)}) ولم يتم تسجيلها بعد.`,
            tag: `prayer-${getTodayDateStr()}-${prayer.key}`,
            renotify: true
        });
    } catch (e) {}
}

function unlockAudioOnFirstGesture() {
    const unlock = () => {
        audioUnlocked = true;
        getSharedAudioContext();
        requestNotificationPermissionSafe();
        document.removeEventListener('pointerdown', unlock);
        document.removeEventListener('keydown', unlock);
    };
    document.addEventListener('pointerdown', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });
}

function setSoundPreset(preset) { localStorage.setItem('prayer_sound_preset', preset); }

function handleCustomSoundUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    customAudioUrl = URL.createObjectURL(file);
    setSoundPreset('custom');
    const sel = document.getElementById('sound-preset-select');
    if (sel) sel.value = 'custom';
    playAlertTone();
}

function playAlertTone() {
    const preset = localStorage.getItem('prayer_sound_preset') || 'haramain';
    if (preset === 'custom' && customAudioUrl) {
        new Audio(customAudioUrl).play().catch(() => {});
        return;
    }
    try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const sequences = {
            haramain: [
                { f: 392.0, d: 0.45, g: 0.08 },
                { f: 440.0, d: 0.45, g: 0.08 },
                { f: 523.25, d: 0.65, g: 0.09 },
                { f: 587.33, d: 0.55, g: 0.08 },
                { f: 523.25, d: 0.85, g: 0.09 }
            ],
            fajr: [
                { f: 329.63, d: 0.6, g: 0.07 },
                { f: 392.0, d: 0.6, g: 0.07 },
                { f: 493.88, d: 0.9, g: 0.07 }
            ],
            chime: [
                { f: 523.25, d: 0.3, g: 0.08 },
                { f: 659.25, d: 0.3, g: 0.08 },
                { f: 783.99, d: 0.5, g: 0.08 }
            ]
        };
        let cursor = ctx.currentTime;
        (sequences[preset] || sequences.haramain).forEach(step => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(step.f, cursor);
            gain.gain.setValueAtTime(0.001, cursor);
            gain.gain.linearRampToValueAtTime(step.g, cursor + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, cursor + step.d);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(cursor);
            osc.stop(cursor + step.d + 0.04);
            cursor += step.d + 0.12;
        });
    } catch (e) {}
}

function getPrayerAckKey(key) { return `prayer_done_${getTodayDateStr()}_${key}`; }
function getLastReminderKey(key) { return `prayer_last_rem_${getTodayDateStr()}_${key}`; }

function showReminderBannerUI(prayer, extraNote = '') {
    const banner = document.getElementById('prayer-reminder-banner');
    const titleEl = document.getElementById('reminder-title');
    if (banner && titleEl) {
        banner.style.display = 'block';
        titleEl.textContent = `🔔 لم يتم تسجيل صلاة ${prayer.name} (${formatTo12Hour(prayer.time)})${extraNote ? ' — ' + extraNote : ''}`;
    }
}

function hideReminderBannerUI() {
    const banner = document.getElementById('prayer-reminder-banner');
    if (banner) banner.style.display = 'none';
}

function getNextPendingDuePrayer() {
    const fardPrayers = currentPrayerSchedule.filter(p => p.key !== 'Sunrise');
    if (!fardPrayers.length) return null;

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    for (const p of fardPrayers) {
        const clean = (p.time || '').slice(0, 5);
        const [h, m] = clean.split(':').map(Number);
        if (Number.isNaN(h) || Number.isNaN(m)) continue;
        const isDone = localStorage.getItem(getPrayerAckKey(p.key)) === 'true';
        if (nowMinutes >= h * 60 + m && !isDone) {
            return p;
        }
    }
    return null;
}

function checkPrayerScheduleTrigger() {
    if (!currentPrayerSchedule.length) return;

    const pendingPrayer = getNextPendingDuePrayer();
    if (!pendingPrayer) {
        activeAlertPrayer = null;
        hideReminderBannerUI();
        return;
    }

    activeAlertPrayer = pendingPrayer;
    const nowMs = Date.now();
    const lastSent = Number(localStorage.getItem(getLastReminderKey(pendingPrayer.key)) || 0);

    if (!lastSent || nowMs - lastSent >= REMINDER_REPEAT_MS) {
        localStorage.setItem(getLastReminderKey(pendingPrayer.key), String(nowMs));
        showReminderBannerUI(pendingPrayer, 'تذكير كل 15 دقيقة حتى يتم التسجيل');
        sendSystemPrayerNotification(pendingPrayer);
        if (audioUnlocked) playAlertTone();
    } else {
        const remain = Math.max(1, 15 - Math.floor((nowMs - lastSent) / 60000));
        showReminderBannerUI(pendingPrayer, `التذكير القادم خلال ${remain} دقيقة`);
    }
}

function testPrayerReminderNow() {
    audioUnlocked = true;
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const sample = getNextPendingDuePrayer() || currentPrayerSchedule.find(p => p.key !== 'Sunrise') || { key: 'Test', name: 'تجريبي', time: hm };
    activeAlertPrayer = { ...sample, key: `${sample.key}_test` };
    showReminderBannerUI(activeAlertPrayer, 'تجربة التنبيه');
    sendSystemPrayerNotification(activeAlertPrayer);
    playAlertTone();
}

function confirmPrayerDone() {
    if (activeAlertPrayer) {
        const realKey = activeAlertPrayer.key.replace('_test', '');
        localStorage.setItem(getPrayerAckKey(realKey), 'true');
    }
    updateDailyLog({ prayer: true });
    activeAlertPrayer = null;
    hideReminderBannerUI();
    checkPrayerScheduleTrigger();
}

setInterval(checkPrayerScheduleTrigger, 30000);

async function fetchPrayerTimes(city = 'Cairo') {
    const gridEl = document.getElementById('prayer-times-grid');
    const hijriEl = document.getElementById('hijri-date');
    if (!gridEl || !hijriEl) return;
    gridEl.innerHTML = '<p>جاري تحميل المواقيت...</p>';
    const isSaudi = city === 'Makkah' || city === 'Madinah';
    try {
        const res = await fetch(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${isSaudi ? 'SA' : 'EG'}&method=${isSaudi ? 4 : 5}`);
        const json = await res.json();
        const timings = json.data.timings;
        const hijri = json.data.date.hijri;
        currentHijriMonthEn = (hijri.month && hijri.month.en) || 'Rajab';
        if (CYCLE_MONTHS.some(m => m.key === currentHijriMonthEn)) selectedCertificateMonthKey = currentHijriMonthEn;
        hijriEl.textContent = `${hijri.weekday.ar}، ${hijri.day} ${hijri.month.ar} ${hijri.year} هـ`;
        currentPrayerSchedule = [
            { key: 'Fajr', name: 'الفجر', time: timings.Fajr },
            { key: 'Sunrise', name: 'الشروق', time: timings.Sunrise },
            { key: 'Dhuhr', name: 'الظهر', time: timings.Dhuhr },
            { key: 'Asr', name: 'العصر', time: timings.Asr },
            { key: 'Maghrib', name: 'المغرب', time: timings.Maghrib },
            { key: 'Isha', name: 'العشاء', time: timings.Isha }
        ];
        renderPrayersAndCountdown(currentPrayerSchedule);
        checkPrayerScheduleTrigger();
    } catch (e) { gridEl.innerHTML = '<p>تعذر تحميل المواقيت.</p>'; }
}

function renderPrayersAndCountdown(prayers) {
    const gridEl = document.getElementById('prayer-times-grid');
    const nextNameEl = document.getElementById('next-prayer-name');
    const countdownEl = document.getElementById('prayer-countdown');
    if (!gridEl || !nextNameEl || !countdownEl) return;
    if (countdownInterval) clearInterval(countdownInterval);
    function updateTimer() {
        const now = new Date();
        let nextPrayer = prayers[0], nextDate = null;
        for (const p of prayers) {
            const [h, m] = p.time.split(':').map(Number);
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
            if (d > now) { nextPrayer = p; nextDate = d; break; }
        }
        if (!nextDate) {
            const [h, m] = prayers[0].time.split(':').map(Number);
            nextDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h, m, 0);
        }
        nextNameEl.textContent = `${nextPrayer.name} (${formatTo12Hour(nextPrayer.time)})`;
        const diff = Math.max(0, nextDate - now);
        countdownEl.textContent = [
            String(Math.floor(diff / 3600000)).padStart(2, '0'),
            String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0'),
            String(Math.floor((diff % 60000) / 1000)).padStart(2, '0')
        ].join(':');
        gridEl.innerHTML = prayers.map(p => `<div class="prayer-card${p.key === nextPrayer.key ? ' next-active' : ''}"><div><strong>${p.name}</strong></div><div>${formatTo12Hour(p.time)}</div></div>`).join('');
    }
    updateTimer();
    countdownInterval = setInterval(updateTimer, 1000);
}

// ==========================================
// 2. المصحف الشريف
// ==========================================
const surahSelect = document.getElementById('surah-select');
async function fetchSurahList() {
    if (!surahSelect) return;
    try {
        const data = await (await fetch('https://api.alquran.cloud/v1/surah')).json();
        surahSelect.innerHTML = data.data.map(s => `<option value="${s.number}">${s.number}. ${s.name} (${s.numberOfAyahs} آية)</option>`).join('');
        const saved = localStorage.getItem('bookmarked_surah') || 1;
        surahSelect.value = saved;
        loadSurah(saved);
    } catch (e) {
        const el = document.getElementById('quran-content');
        if (el) el.textContent = 'تعذر تحميل المصحف.';
    }
}

async function loadSurah(num) {
    const contentEl = document.getElementById('quran-content');
    if (!contentEl) return;
    try {
        const surah = (await (await fetch(`https://api.alquran.cloud/v1/surah/${num}/quran-uthmani`)).json()).data;
        document.getElementById('surah-title').textContent = surah.name;
        document.getElementById('surah-meta').textContent = `${surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • ${surah.numberOfAyahs} آية`;
        const bism = document.getElementById('bismillah');
        if (bism) bism.style.display = (surah.number === 1 || surah.number === 9) ? 'none' : 'block';
        contentEl.innerHTML = surah.ayahs.map(a => `${a.text.replace('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ', '')} <span class="ayah-number">﴿${a.numberInSurah}﴾</span>`).join(' ');
        const audio = document.getElementById('surah-audio');
        if (audio) audio.src = `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${num}.mp3`;
    } catch (e) { contentEl.textContent = 'تعذر تحميل السورة.'; }
}

function saveBookmark() {
    if (!surahSelect) return;
    localStorage.setItem('bookmarked_surah', surahSelect.value);
    alert('تم حفظ علامة الوقوف 🔖');
}

const wirdBtn = document.getElementById('complete-wird-btn');
const todayWirdKey = 'wird_done_' + getTodayDateStr();
if (wirdBtn && localStorage.getItem(todayWirdKey) === 'true') { wirdBtn.textContent = 'تم إتمام الورد ✓'; wirdBtn.classList.add('completed'); }
function markWirdDone() { localStorage.setItem(todayWirdKey, 'true'); if (wirdBtn) { wirdBtn.textContent = 'تم إتمام الورد ✓'; wirdBtn.classList.add('completed'); } }

// ==========================================
// 3. الأحاديث
// ==========================================
let allBookHadiths = [], filteredHadiths = [], hadithIndex = 0;
const famousHadithsList = [
    { number: '1', text: 'قال رسول الله ﷺ: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى».', source: 'متفق عليه' },
    { number: '2', text: 'قالت عائشة رضي الله عنها: سُئل رسول الله ﷺ: أيُّ العمل أحبُّ إلى الله؟ قال: «أدومه وإن قلَّ».', source: 'متفق عليه' },
    { number: '3', text: 'قال رسول الله ﷺ: «من سلك طريقًا يلتمس فيه علمًا، سهَّل الله له به طريقًا إلى الجنة».', source: 'رواه مسلم' },
    { number: '4', text: 'قال رسول الله ﷺ: «المسلم من سلم المسلمون من لسانه ويده».', source: 'متفق عليه' },
    { number: '5', text: 'قال رسول الله ﷺ: «لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه».', source: 'متفق عليه' }
];
const bookUrls = {
    bukhari: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/v1.2.0/db/by_book/the_9_books/bukhari.json',
    muslim: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/v1.2.0/db/by_book/the_9_books/muslim.json'
};

async function changeHadithBook(bookKey = 'famous') {
    hadithIndex = 0;
    allBookHadiths = [...famousHadithsList];
    filteredHadiths = [...allBookHadiths];
    const info = document.getElementById('hadith-count-info');
    if (info) info.textContent = `الأحاديث الصحيحة المشهورة (${filteredHadiths.length})`;
    renderHadith();
    if (bookKey === 'famous') return;
    const label = bookKey === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم';
    if (info) info.textContent = `جاري تحميل ${label}...`;
    try {
        const raw = await (await fetch(bookUrls[bookKey])).json();
        const list = Array.isArray(raw) ? raw : (raw.hadiths || raw.data || []);
        const parsed = list.map((it, i) => ({ number: it.idInBook || i + 1, text: (it.arabic || it.arab || it.text || '').trim(), source: `${label} — حديث (${it.idInBook || i + 1})` })).filter(h => h.text);
        if (parsed.length) { allBookHadiths = parsed; filteredHadiths = [...parsed]; if (info) info.textContent = `${label} (${parsed.length} حديث)`; renderHadith(); }
    } catch (e) { if (info) info.textContent = `تعذر تحميل ${label} — تم عرض المشهورة`; }
}

function filterHadiths(q = '') {
    const clean = q.trim();
    hadithIndex = 0;
    filteredHadiths = !clean ? [...allBookHadiths] : allBookHadiths.filter(h => h.text.includes(clean) || String(h.number).includes(clean));
    renderHadith();
}
function renderHadith() {
    const t = document.getElementById('hadith-text'), s = document.getElementById('hadith-source');
    if (!t || !s) return;
    t.textContent = filteredHadiths[hadithIndex]?.text || 'لا توجد نتائج.';
    s.textContent = filteredHadiths[hadithIndex]?.source || '';
}
function nextHadith() { if (filteredHadiths.length) { hadithIndex = (hadithIndex + 1) % filteredHadiths.length; renderHadith(); } }
function prevHadith() { if (filteredHadiths.length) { hadithIndex = (hadithIndex - 1 + filteredHadiths.length) % filteredHadiths.length; renderHadith(); } }

// ==========================================
// 4. الأذكار
// ==========================================
const morningAzkarList = [
    { id: 'm1', text: 'قراءة آية الكرسي عند الصباح طلبًا للحفظ والسكينة', count: 1, note: 'مرة واحدة' },
    { id: 'm2', text: 'قراءة سور الإخلاص والفلق والناس', count: 3, note: '3 مرات لكل سورة' },
    { id: 'm3', text: 'اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور', count: 1, note: 'مرة واحدة' },
    { id: 'm4', text: 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري', count: 3, note: '3 مرات' },
    { id: 'm5', text: 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء', count: 3, note: '3 مرات' },
    { id: 'm6', text: 'رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد ﷺ نبيًا', count: 3, note: '3 مرات' },
    { id: 'm7', text: 'سبحان الله وبحمده', count: 100, note: '100 مرة' },
    { id: 'm8', text: 'اللهم صل وسلم على نبينا محمد', count: 10, note: '10 مرات' }
];
const eveningAzkarList = [
    { id: 'e1', text: 'قراءة آية الكرسي عند المساء طلبًا للحفظ والسكينة', count: 1, note: 'مرة واحدة' },
    { id: 'e2', text: 'قراءة سور الإخلاص والفلق والناس', count: 3, note: '3 مرات لكل سورة' },
    { id: 'e3', text: 'اللهم بك أمسينا وبك أصبحنا وبك نحيا وبك نموت وإليك المصير', count: 1, note: 'مرة واحدة' },
    { id: 'e4', text: 'أعوذ بكلمات الله التامات من شر ما خلق', count: 3, note: '3 مرات' },
    { id: 'e5', text: 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء', count: 3, note: '3 مرات' },
    { id: 'e6', text: 'سبحان الله وبحمده', count: 100, note: '100 مرة' }
];
let currentAzkarMode = 'morning', azkarFilterMode = 'all', azkarFontSizeRem = 1.08, azkarRemainingMap = {};

function switchAzkarTab(mode) {
    currentAzkarMode = mode;
    document.getElementById('azkar-heading').textContent = mode === 'morning' ? '☀️ أذكار الصباح' : '🌙 أذكار المساء';
    document.getElementById('btn-morning').className = 'btn ' + (mode === 'morning' ? 'btn-primary' : 'btn-soft');
    document.getElementById('btn-evening').className = 'btn ' + (mode === 'evening' ? 'btn-primary' : 'btn-soft');
    renderAzkarList();
}
function setAzkarFilter(mode) {
    azkarFilterMode = mode;
    document.getElementById('btn-azkar-filter-all').className = 'btn ' + (mode === 'all' ? 'btn-primary' : 'btn-soft');
    document.getElementById('btn-azkar-filter-pending').className = 'btn ' + (mode === 'pending' ? 'btn-primary' : 'btn-soft');
    renderAzkarList();
}
function changeAzkarFontSize(step) {
    azkarFontSizeRem = Math.min(1.55, Math.max(0.95, +(azkarFontSizeRem + step * 0.08).toFixed(2)));
    document.querySelectorAll('.azkar-text-item').forEach(el => { el.style.fontSize = `${azkarFontSizeRem}rem`; });
}
function resetCurrentAzkar() {
    const items = currentAzkarMode === 'morning' ? morningAzkarList : eveningAzkarList;
    azkarRemainingMap = Object.fromEntries(items.map(i => [i.id, i.count]));
    localStorage.setItem(`azkar_${getTodayDateStr()}_${currentAzkarMode}`, JSON.stringify(azkarRemainingMap));
    renderAzkarList();
}
function renderAzkarList() {
    const listEl = document.getElementById('azkar-list');
    if (!listEl) return;
    const items = currentAzkarMode === 'morning' ? morningAzkarList : eveningAzkarList;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(`azkar_${getTodayDateStr()}_${currentAzkarMode}`) || '{}'); } catch (e) {}
    azkarRemainingMap = Object.fromEntries(items.map(i => [i.id, typeof saved[i.id] === 'number' ? saved[i.id] : i.count]));

    const doneCount = items.filter(i => azkarRemainingMap[i.id] === 0).length;
    document.getElementById('azkar-progress-text').textContent = `تم إتمام ${doneCount} من ${items.length}`;
    document.getElementById('azkar-progress-fill').style.width = `${Math.round((doneCount / items.length) * 100)}%`;
    if (doneCount === items.length) updateDailyLog({ azkar: true });

    const visible = azkarFilterMode === 'pending' ? items.filter(i => azkarRemainingMap[i.id] > 0) : items;
    listEl.innerHTML = '';
    visible.forEach(item => {
        let rem = azkarRemainingMap[item.id];
        const row = document.createElement('div');
        row.className = 'item-card' + (rem === 0 ? ' completed-item' : '');
        row.innerHTML = `<div class="item-body"><div class="item-title-text azkar-text-item" style="font-size:${azkarFontSizeRem}rem">${item.text}</div><div class="item-sub">${item.note}</div></div>`;
        const grp = document.createElement('div'); grp.className = 'action-group';
        const cntBtn = document.createElement('button');
        cntBtn.className = 'btn btn-primary' + (rem === 0 ? ' completed' : '');
        cntBtn.textContent = rem === 0 ? 'تم ✓' : `عدّ (${rem})`;
        cntBtn.onclick = () => { if (rem <= 0) return; rem--; azkarRemainingMap[item.id] = rem; localStorage.setItem(`azkar_${getTodayDateStr()}_${currentAzkarMode}`, JSON.stringify(azkarRemainingMap)); renderAzkarList(); };
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn btn-soft'; copyBtn.textContent = 'نسخ';
        copyBtn.onclick = () => { navigator.clipboard?.writeText(item.text).catch(() => {}); copyBtn.textContent = 'نُسخ ✓'; };
        grp.append(cntBtn, copyBtn); row.appendChild(grp); listEl.appendChild(row);
    });
}

// ==========================================
// 5. رسائل من القرآن في أظرف (100 رسالة متنوعة)
// ==========================================
const quranLetterTopics = [
    { cat: 'general', label: 'الطمأنينة', verse: '«فَإِنَّ مَعَ الْعُسْرِ يُسْرًا»', message: 'مع كل ضيق يصحبه الفرج، ولا يغلب عسرٌ يُسرين.', surah: 'الشرح' },
    { cat: 'general', label: 'القرب', verse: '«وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ»', message: 'الله أقرب إليك من حبل الرجاء؛ فادعُه بلا حواجز.', surah: 'البقرة' },
    { cat: 'general', label: 'الرحمة', verse: '«لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ»', message: 'باب التوبة مفتوح مهما تعثرت خطواتك.', surah: 'الزمر' },
    { cat: 'general', label: 'التوكل', verse: '«وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ»', message: 'من سلّم أمره لله كفاه ما أهمّه.', surah: 'الطلاق' },
    { cat: 'women', label: 'مريم عليها السلام', verse: '«فَحَمَلَتْهُ فَانتَبَذَتْ بِهِ مَكَانًا قَصِيًّا»', message: 'الثبات عند الابتلاء يفتح أبواب الكرامة والرزق.', surah: 'مريم' },
    { cat: 'women', label: 'أم موسى', verse: '«وَلَا تَخَافِي وَلَا تَحْزَنِي»', message: 'أودعي مخاوفك في يد الله، فحفظه أبقى من حذرك.', surah: 'القصص' },
    { cat: 'women', label: 'آسية امرأة فرعون', verse: '«رَبِّ ابْنِ لِي عِندَكَ بَيْتًا فِي الْجَنَّةِ»', message: 'قد يضيق القصر وتتسع الجنة لمن صدق مع الله.', surah: 'التحريم' },
    { cat: 'women', label: 'بلقيس ملكة سبأ', verse: '«رَبِّ إِنِّي ظَلَمْتُ نَفْسِي وَأَسْلَمْتُ مَعَ سُلَيْمَانَ»', message: 'الرجوع إلى الحق شرف لا ينقص صاحبه.', surah: 'النمل' },
    { cat: 'women', label: 'امرأة العزيز', verse: '«الْآنَ حَصْحَصَ الْحَقُّ»', message: 'الحق يظهر ولو بعد حين، فاصبر على الأذى.', surah: 'يوسف' },
    { cat: 'prophets', label: 'يوسف عليه السلام', verse: '«إِنَّهُ مَن يَتَّقِ وَيَصْبِرْ فَإِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ»', message: 'من السجن والجب إلى التمكين؛ تدبير الله لا يتأخر.', surah: 'يوسف' },
    { cat: 'prophets', label: 'موسى عليه السلام', verse: '«كَلَّا إِنَّ مَعِيَ رَبِّي سَيَهْدِينِ»', message: 'حين يضيق الطريق أمامك، تذكّر أن معك ربّك.', surah: 'الشعراء' },
    { cat: 'prophets', label: 'إبراهيم عليه السلام', verse: '«يَا نَارُ كُونِي بَرْدًا وَسَلَامًا»', message: 'بأمر الله تنقلب المحن بردًا وسلامًا.', surah: 'الأنبياء' },
    { cat: 'prophets', label: 'يونس عليه السلام', verse: '«لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ»', message: 'كلمة صادقة في الظلمات تخرجك من كل كرب.', surah: 'الأنبياء' },
    { cat: 'prophets', label: 'أيوب عليه السلام', verse: '«أَنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ»', message: 'شكوى الأدب والرجاء تجلب الشفاء واللطف.', surah: 'الأنبياء' },
    { cat: 'prophets', label: 'نوح عليه السلام', verse: '«فَدَعَا رَبَّهُ أَنِّي مَغْلُوبٌ فَانتَصِرْ»', message: 'العبرة بصدق السعي والثبات لا بكثرة المخالفين.', surah: 'القمر' },
    { cat: 'prophets', label: 'زكريا عليه السلام', verse: '«رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنتَ خَيْرُ الْوَارِثِينَ»', message: 'لا تيأس من الدعاء وإن طال انتظاره.', surah: 'الأنبياء' },
    { cat: 'prophets', label: 'سليمان عليه السلام', verse: '«رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ»', message: 'الشكر قيد النعم وسبب زيادتها.', surah: 'النمل' },
    { cat: 'prophets', label: 'محمد ﷺ', verse: '«وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ»', message: 'وعدٌ بالرضا والفتح لمن صبر وبلّغ.', surah: 'الضحى' }
];

const quranAngles = [
    'تأمل في المعنى',
    'وقفة مع النفس',
    'دعاء مرتبط بالآية',
    'بشارة اليوم',
    'عمل عملي',
    'نور للقلب'
];

const quranLettersData = Array.from({ length: 100 }, (_, idx) => {
    const base = quranLetterTopics[idx % quranLetterTopics.length];
    const angle = quranAngles[Math.floor(idx / quranLetterTopics.length) % quranAngles.length];
    const num = idx + 1;
    return {
        id: `env-${num}`,
        cat: base.cat,
        label: `ظرف #${num} • ${base.label} (${angle})`,
        verse: base.verse,
        message: `${base.message} — ${angle}: اربط هذه الآية بيومك الآن.`,
        surah: base.surah
    };
});

const openEnvelopesSet = new Set();
let currentLetterFilter = 'all';

function setLetterFilter(cat) {
    currentLetterFilter = cat;
    renderQuranEnvelopes();
}

function closeAllEnvelopes() { openEnvelopesSet.clear(); renderQuranEnvelopes(); }

function renderQuranEnvelopes() {
    const grid = document.getElementById('quran-envelopes-grid');
    if (!grid) return;
    const filtered = currentLetterFilter === 'all'
        ? quranLettersData
        : quranLettersData.filter(item => item.cat === currentLetterFilter);

    grid.innerHTML = '';
    filtered.forEach(item => {
        const isOpen = openEnvelopesSet.has(item.id);
        const card = document.createElement('div');
        card.className = 'envelope-card' + (isOpen ? ' is-open' : '');
        const flap = document.createElement('div');
        flap.className = 'envelope-flap';
        flap.innerHTML = `<span class="envelope-tag">${isOpen ? '📂' : '✉️'} ${item.label}</span>`;
        const btn = document.createElement('button');
        btn.className = 'btn btn-soft';
        btn.textContent = isOpen ? 'إغلاق' : 'فتح';
        btn.onclick = () => { isOpen ? openEnvelopesSet.delete(item.id) : openEnvelopesSet.add(item.id); renderQuranEnvelopes(); };
        flap.appendChild(btn);
        card.appendChild(flap);
        if (isOpen) {
            card.innerHTML += `<div class="envelope-verse">${item.verse}</div><p>${item.message}</p><div class="item-sub">سورة ${item.surah}</div>`;
        }
        grid.appendChild(card);
    });
}

// ==========================================
// 6. الأدعية والجمعة
// ==========================================
const fridayDuasList = [
    { cat: 'relief', text: '«اللهم ربنا آتنا في الدنيا حسنة، وفي الآخرة حسنة، وقنا عذاب النار»', source: 'متفق عليه' },
    { cat: 'guidance', text: '«اللهم أعنا على شكرك، وذكرك، وحسن عبادتك»', source: 'أبو داود والنسائي' },
    { cat: 'forgiveness', text: '«اللهم اغفر لي، وارحمني، وعافني، وارزقني»', source: 'صحيح مسلم' },
    { cat: 'guidance', text: '«اللهم أصلح لي ديني الذي هو عصمة أمري، وأصلح لي دنياي وآخرتي»', source: 'صحيح مسلم' },
    { cat: 'guidance', text: '«اللهم إني أسألك الهدى، والتقى، والعفاف، والغنى»', source: 'صحيح مسلم' },
    { cat: 'guidance', text: '«يا مقلب القلوب ثبت قلبي على دينك»', source: 'الترمذي' },
    { cat: 'forgiveness', text: '«اللهم إنك عفوٌ تحب العفو فاعف عني»', source: 'الترمذي' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من العجز والكسل، والجبن والهرم والبخل، وعذاب القبر»', source: 'متفق عليه' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من جهد البلاء، ودرك الشقاء، وسوء القضاء»', source: 'متفق عليه' },
    { cat: 'forgiveness', text: '«اللهم إني ظلمت نفسي ظلمًا كثيرًا، ولا يغفر الذنوب إلا أنت، فاغفر لي»', source: 'متفق عليه' }
];

let currentDuaCategory = 'all';

function setDuaCategory(cat) {
    currentDuaCategory = cat;
    ['all', 'relief', 'guidance', 'forgiveness'].forEach(key => {
        const btn = document.getElementById(`btn-dua-${key}`);
        if (btn) btn.className = 'btn ' + (key === cat ? 'btn-primary' : 'btn-soft');
    });
    renderFridayDuas();
}

function renderFridayDuas() {
    const listEl = document.getElementById('friday-duas-list');
    if (!listEl) return;
    const query = (document.getElementById('dua-search-input')?.value || '').trim();
    const filtered = fridayDuasList.filter(d => {
        const matchCat = currentDuaCategory === 'all' || d.cat === currentDuaCategory;
        const matchQuery = !query || d.text.includes(query) || d.source.includes(query);
        return matchCat && matchQuery;
    });
    listEl.innerHTML = '';
    if (!filtered.length) {
        listEl.innerHTML = '<p class="muted-note">لا توجد أدعية مطابقة للبحث.</p>';
        return;
    }
    filtered.forEach(item => {
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `<div class="item-body"><div class="item-title-text">${item.text}</div><div class="item-sub">${item.source}</div></div>`;
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn btn-soft';
        copyBtn.textContent = 'نسخ';
        copyBtn.onclick = () => { navigator.clipboard?.writeText(item.text).catch(() => {}); copyBtn.textContent = 'نُسخ ✓'; };
        card.appendChild(copyBtn);
        listEl.appendChild(card);
    });
}

// ==========================================
// 7. الفيديوهات: 4 مقاطع لكل قسم (إجمالي 16 فيديو)
// ==========================================
const sheikhVideosData = [
    { id: 'dossary-1', category: 'dossary', tag: 'الشيخ ياسر الدوسري', title: 'تلاوة خاشعة — سورة الرحمن', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_DOSSARY_1' },
    { id: 'dossary-2', category: 'dossary', tag: 'الشيخ ياسر الدوسري', title: 'تلاوة مؤثرة — سورة يوسف', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_DOSSARY_2' },
    { id: 'dossary-3', category: 'dossary', tag: 'الشيخ ياسر الدوسري', title: 'دعاء القنوت من الحرم المكي', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_DOSSARY_3' },
    { id: 'dossary-4', category: 'dossary', tag: 'الشيخ ياسر الدوسري', title: 'تلاوة هادئة — سورة الملك', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_DOSSARY_4' },

    { id: 'amgad-1', category: 'amgad', tag: 'الشيخ أمجد سمير', title: 'خواطر إيمانية وتزكية القلب', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_AMGAD_1' },
    { id: 'amgad-2', category: 'amgad', tag: 'الشيخ أمجد سمير', title: 'كيف نحقق الطمأنينة والرضا؟', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_AMGAD_2' },
    { id: 'amgad-3', category: 'amgad', tag: 'الشيخ أمجد سمير', title: 'أهمية الصلاة في حياتنا اليومية', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_AMGAD_3' },
    { id: 'amgad-4', category: 'amgad', tag: 'الشيخ أمجد سمير', title: 'حسن الظن بالله عند البلاء', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_AMGAD_4' },

    { id: 'women-1', category: 'women', tag: 'قصص النساء في القرآن', title: 'قصة السيدة مريم عليها السلام', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_WOMEN_1' },
    { id: 'women-2', category: 'women', tag: 'قصص النساء في القرآن', title: 'قصة أم موسى والثبات عند الابتلاء', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_WOMEN_2' },
    { id: 'women-3', category: 'women', tag: 'قصص النساء في القرآن', title: 'قصة آسية امرأة فرعون', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_WOMEN_3' },
    { id: 'women-4', category: 'women', tag: 'قصص النساء في القرآن', title: 'قصة بلقيس ملكة سبأ', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_WOMEN_4' },

    { id: 'prophets-1', category: 'prophets', tag: 'قصص الأنبياء', title: 'قصة سيدنا يوسف عليه السلام', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_PROPHETS_1' },
    { id: 'prophets-2', category: 'prophets', tag: 'قصص الأنبياء', title: 'قصة سيدنا موسى عليه السلام', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_PROPHETS_2' },
    { id: 'prophets-3', category: 'prophets', tag: 'قصص الأنبياء', title: 'قصة سيدنا إبراهيم عليه السلام', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_PROPHETS_3' },
    { id: 'prophets-4', category: 'prophets', tag: 'قصص الأنبياء', title: 'قصة سيدنا يونس عليه السلام', embedUrl: 'https://www.youtube.com/embed/VIDEO_ID_PROPHETS_4' }
];

let currentVideoFilter = 'all';

function filterSheikhVideos(filterKey, btnEl) {
    currentVideoFilter = filterKey;
    document.querySelectorAll('[data-video-filter]').forEach(btn => {
        btn.className = 'btn ' + (btn.dataset.videoFilter === filterKey ? 'btn-primary' : 'btn-soft');
    });
    if (btnEl) btnEl.className = 'btn btn-primary';
    renderSheikhVideos();
}

function getOrCreateVideosGrid() {
    let grid = document.getElementById('videos-grid') || document.getElementById('sheikh-videos-grid');
    if (grid) return grid;
    const section = document.getElementById('videos');
    if (!section) return null;
    grid = document.createElement('div');
    grid.id = 'videos-grid';
    grid.className = 'videos-grid mt-16';
    section.appendChild(grid);
    return grid;
}

function renderSheikhVideos() {
    const grid = getOrCreateVideosGrid();
    if (!grid) return;

    const list = currentVideoFilter === 'all'
        ? sheikhVideosData
        : sheikhVideosData.filter(v => v.category === currentVideoFilter);

    grid.innerHTML = '';
    list.forEach(vid => {
        const card = document.createElement('div');
        card.className = 'video-card';
        card.innerHTML = `
            <div>
                <span class="video-tag">${vid.tag}</span>
                <h3>${vid.title}</h3>
            </div>
            <iframe
                class="video-frame"
                src="${vid.embedUrl}"
                title="${vid.title}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
                loading="lazy"></iframe>
        `;
        grid.appendChild(card);
    });
}

// ==========================================
// التهيئة عند التحميل
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    unlockAudioOnFirstGesture();
    requestNotificationPermissionSafe();

    const savedPreset = localStorage.getItem('prayer_sound_preset') || 'haramain';
    const sel = document.getElementById('sound-preset-select');
    if (sel) sel.value = savedPreset;

    updateUserGreetingUI();
    if (!getUserName()) openNameModal();

    syncDailyStatusButtons();
    fetchPrayerTimes(document.getElementById('city-select')?.value || 'Cairo');
    fetchSurahList();
    changeHadithBook('famous');
    renderAzkarList();
    renderQuranEnvelopes();
    renderFridayDuas();
    renderCertificateSection();
    renderSheikhVideos();
});
