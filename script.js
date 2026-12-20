const sectionTitlesMap = {
    prayer: '🕌 مواقيت الصلاة',
    quran: '📖 المصحف الشريف',
    hadith: '📜 الأحاديث النبوية',
    azkar: '☀️ الأذكار',
    letters: '✉️ رسائل القرآن',
    friday: '🤲 الأدعية والجمعة',
    certificates: '🏆 شهادة إتمام الدورة الكاملة',
    videos: '🎥 مقاطع الشيخ ياسر الدوسري والشيخ أمجد سمير'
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
// تتبع الدورة الكاملة (رجب + شعبان + رمضان = 90 يومًا)
// ==========================================
const CYCLE_MONTHS = [
    { key: 'Rajab', arName: 'رجب', targetDays: 30 },
    { key: 'Shaban', arName: 'شعبان', targetDays: 30 },
    { key: 'Ramadan', arName: 'رمضان', targetDays: 30 }
];
let currentHijriMonthEn = 'Rajab';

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

function renderCertificateSection() {
    const summaryGrid = document.getElementById('cycle-summary-grid');
    const stage = document.getElementById('certificate-stage');
    if (!summaryGrid || !stage) return;

    const name = getUserName() || 'رفيق الطاعة';
    let totalDone = 0;
    let totalTarget = 0;
    summaryGrid.innerHTML = '';

    const monthsCompleted = CYCLE_MONTHS.map(m => {
        let days = [];
        try { days = JSON.parse(localStorage.getItem(`completed_days_${m.key}`) || '[]'); } catch (e) {}
        const count = Math.min(m.targetDays, Array.isArray(days) ? days.length : 0);
        totalDone += count;
        totalTarget += m.targetDays;

        const box = document.createElement('div');
        box.className = 'prayer-card' + (count >= m.targetDays ? ' next-active' : '');
        box.innerHTML = `<div><strong>${m.arName}</strong></div><div>${count} / ${m.targetDays} يوم</div>`;
        summaryGrid.appendChild(box);
        return count >= m.targetDays;
    });

    const isCycleCompleted = monthsCompleted.every(Boolean);

    if (!isCycleCompleted) {
        stage.innerHTML = `
            <div class="locked-cert-box">
                <h3>🔒 الشهادة مقفولة حتى إتمام الدورة الكاملة</h3>
                <p class="muted-note mt-16">
                    الإنجاز الحالي: <strong>${totalDone}</strong> من <strong>${totalTarget}</strong> يومًا في رجب وشعبان ورمضان.
                    <br>كل يوم يُحسب بعد إتمام: الصلاة + الأذكار + الأدعية + قراءة الحديث.
                </p>
            </div>
        `;
        return;
    }

    const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    stage.innerHTML = `
        <div class="certificate-sheet">
            <div class="cert-kicker">برنامج رفيق الطاعة • إتمام الدورة الإيمانية الكاملة</div>
            <h2 class="cert-heading">شهادة تقدير وإتمام</h2>
            <p class="muted-note">تُمنح هذه الشهادة بكل اعتزاز إلى</p>
            <div class="cert-recipient">${name}</div>
            <p class="friday-dua-text">
                وذلك لإتمام الدورة الكاملة في أشهر <strong>رجب وشعبان ورمضان</strong> (90 يومًا) بالمواظبة اليومية على الصلوات والأذكار والأدعية وقراءة الحديث النبوي الشريف.
            </p>
            <div class="cert-footer-row">
                <div><strong>التاريخ:</strong> ${today}</div>
                <div class="cert-seal">ختم<br>رفيق الطاعة</div>
                <div><button class="btn btn-primary" onclick="window.print()">طباعة / حفظ PDF</button></div>
            </div>
        </div>
    `;
}

// ==========================================
// 1. مواقيت الصلاة + نغمات تذكير محسّنة
// ==========================================
let countdownInterval = null, currentPrayerSchedule = [], activeAlertPrayer = null, reminderRepeatTimer = null, lastTriggeredSlot = '';
let customAudioUrl = null;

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
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') ctx.resume();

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

function showReminderBannerUI(prayer) {
    const banner = document.getElementById('prayer-reminder-banner');
    const titleEl = document.getElementById('reminder-title');
    if (banner && titleEl) {
        banner.style.display = 'block';
        titleEl.textContent = `🔔 حان موعد صلاة ${prayer.name} (${formatTo12Hour(prayer.time)})`;
    }
}

function startRepeatReminderLoop() {
    if (reminderRepeatTimer) clearInterval(reminderRepeatTimer);
    reminderRepeatTimer = setInterval(() => {
        if (!activeAlertPrayer) { clearInterval(reminderRepeatTimer); return; }
        if (localStorage.getItem(getPrayerAckKey(activeAlertPrayer.key)) === 'true') { confirmPrayerDone(); return; }
        playAlertTone();
    }, 60000);
}

function triggerPrayerReminder(prayer, forceTest = false) {
    if (!forceTest && localStorage.getItem(getPrayerAckKey(prayer.key)) === 'true') return;
    const slotId = `${getTodayDateStr()}_${prayer.key}_${prayer.time.slice(0, 5)}`;
    if (!forceTest && lastTriggeredSlot === slotId && activeAlertPrayer) return;
    lastTriggeredSlot = slotId;
    activeAlertPrayer = prayer;
    showReminderBannerUI(prayer);
    playAlertTone();
    startRepeatReminderLoop();
}

function testPrayerReminderNow() {
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const sample = currentPrayerSchedule.find(p => p.key !== 'Sunrise') || { key: 'Test', name: 'تجريبي', time: hm };
    triggerPrayerReminder({ ...sample, key: `${sample.key}_test` }, true);
}

function confirmPrayerDone() {
    if (activeAlertPrayer) localStorage.setItem(getPrayerAckKey(activeAlertPrayer.key.replace('_test', '')), 'true');
    updateDailyLog({ prayer: true });
    activeAlertPrayer = null;
    if (reminderRepeatTimer) { clearInterval(reminderRepeatTimer); reminderRepeatTimer = null; }
    const banner = document.getElementById('prayer-reminder-banner');
    if (banner) banner.style.display = 'none';
}

function checkPrayerScheduleTrigger() {
    if (!currentPrayerSchedule.length) return;
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    for (const p of currentPrayerSchedule) {
        if (p.key !== 'Sunrise' && (p.time || '').slice(0, 5) === hm) { triggerPrayerReminder(p, false); break; }
    }
}
setInterval(checkPrayerScheduleTrigger, 15000);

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
    } catch (e) {
        gridEl.innerHTML = '<p>تعذر تحميل المواقيت.</p>';
    }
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
// 5. رسائل من القرآن في أظرف
// ==========================================
const quranLettersData = [
    { id: 'env-1', label: 'ظرف الطمأنينة', verse: '«فَإِنَّ مَعَ الْعُسْرِ يُسْرًا»', message: 'مع كل ضيق يصحبه الفرج.', surah: 'الشرح' },
    { id: 'env-2', label: 'ظرف القرب', verse: '«وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ»', message: 'الله قريب يسمع رجاءك في كل حين.', surah: 'البقرة' },
    { id: 'env-3', label: 'ظرف الرحمة', verse: '«لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ»', message: 'رحمة الله أوسع من كل تعثر.', surah: 'الزمر' },
    { id: 'env-4', label: 'ظرف التوكل', verse: '«وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ»', message: 'من فوّض أمره لله كفاه.', surah: 'الطلاق' }
];
const openEnvelopesSet = new Set();
function closeAllEnvelopes() { openEnvelopesSet.clear(); renderQuranEnvelopes(); }
function renderQuranEnvelopes() {
    const grid = document.getElementById('quran-envelopes-grid');
    if (!grid) return;
    grid.innerHTML = '';
    quranLettersData.forEach(item => {
        const isOpen = openEnvelopesSet.has(item.id);
        const card = document.createElement('div'); card.className = 'envelope-card' + (isOpen ? ' is-open' : '');
        const flap = document.createElement('div'); flap.className = 'envelope-flap';
        flap.innerHTML = `<span class="envelope-tag">${isOpen ? '📂' : '✉️'} ${item.label}</span>`;
        const btn = document.createElement('button'); btn.className = 'btn btn-soft'; btn.textContent = isOpen ? 'إغلاق' : 'فتح';
        btn.onclick = () => { isOpen ? openEnvelopesSet.delete(item.id) : openEnvelopesSet.add(item.id); renderQuranEnvelopes(); };
        flap.appendChild(btn); card.appendChild(flap);
        if (isOpen) card.innerHTML += `<div class="envelope-verse">${item.verse}</div><p>${item.message}</p><div class="item-sub">سورة ${item.surah}</div>`;
        grid.appendChild(card);
    });
}

// ==========================================
// 6. الأدعية والجمعة (42 دعاءً + تصنيف + بحث)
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
    { cat: 'forgiveness', text: '«اللهم إني ظلمت نفسي ظلمًا كثيرًا، ولا يغفر الذنوب إلا أنت، فاغفر لي»', source: 'متفق عليه' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من فتنة النار وعذاب النار، ومن شر الغنى والفقر»', source: 'صحيح البخاري' },
    { cat: 'guidance', text: '«اللهم إني أعوذ بك من قلب لا يخشع، ودعاء لا يُسمع، ونفس لا تشبع»', source: 'صحيح مسلم' },
    { cat: 'guidance', text: '«اللهم مصرف القلوب صرف قلوبنا على طاعتك»', source: 'صحيح مسلم' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من زوال نعمتك، وتحول عافيتك، وفجاءة نقمتك»', source: 'صحيح مسلم' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من الهم والحزن، وضلع الدين وغلبة الرجال»', source: 'صحيح البخاري' },
    { cat: 'guidance', text: '«اللهم اجعل في قلبي نورًا، وفي لساني نورًا، وفي سمعي نورًا، وفي بصري نورًا»', source: 'متفق عليه' },
    { cat: 'guidance', text: '«اللهم آت نفسي تقواها، وزكها أنت خير من زكاها»', source: 'صحيح مسلم' },
    { cat: 'forgiveness', text: '«اللهم اغفر لي خطيئتي وجهلي، وإسرافي في أمري»', source: 'متفق عليه' },
    { cat: 'guidance', text: '«اللهم لك أسلمت، وبك آمنت، وعليك توكلت، وإليك أنبت»', source: 'متفق عليه' },
    { cat: 'guidance', text: '«اللهم إني أسألك من خير ما سألك منه نبيك محمد ﷺ»', source: 'صحيح مسلم' },
    { cat: 'relief', text: '«اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري»', source: 'أبو داود' },
    { cat: 'forgiveness', text: '«رب اغفر لي وتب علي إنك أنت التواب الرحيم»', source: 'أبو داود' },
    { cat: 'relief', text: '«حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم»', source: 'مأثور' },
    { cat: 'guidance', text: '«اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبلًا»', source: 'ابن ماجه' },
    { cat: 'relief', text: '«اللهم اكفني بحلالك عن حرامك، وأغنني بفضلك عمن سواك»', source: 'الترمذي' },
    { cat: 'forgiveness', text: '«اللهم إني أسألك الجنة وما قرب إليها من قول أو عمل»', source: 'أحمد' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من منكرات الأخلاق والأعمال والأهواء»', source: 'الترمذي' },
    { cat: 'guidance', text: '«اللهم حبب إلينا الإيمان وزينه في قلوبنا»', source: 'مأثور' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من شماتة الأعداء وعضال الداء»', source: 'أبو داود' },
    { cat: 'forgiveness', text: '«اللهم اغفر لحيينا وميتنا وشاهدنا وغائبنا»', source: 'أبو داود' },
    { cat: 'guidance', text: '«اللهم اهدني فيمن هديت، وعافني فيمن عافيت»', source: 'الترمذي' },
    { cat: 'relief', text: '«اللهم أصلح ذات بيننا وألف بين قلوبنا»', source: 'مأثور' },
    { cat: 'guidance', text: '«اللهم ارزقني حبك وحب من ينفعني حبه عندك»', source: 'الترمذي' },
    { cat: 'relief', text: '«اللهم إني أعوذ بك من غلبة الدين وقهر الرجال»', source: 'أبو داود' },
    { cat: 'forgiveness', text: '«اللهم إني استغفرك لكل ذنب يمحق الحسنات»', source: 'مأثور' },
    { cat: 'guidance', text: '«اللهم اجعلني مقيم الصلاة ومن ذريتي»', source: 'القرآن الكريم' },
    { cat: 'relief', text: '«رب اشرح لي صدري ويسر لي أمري»', source: 'القرآن الكريم' },
    { cat: 'forgiveness', text: '«ربنا ظلمنا أنفسنا وإن لم تغفر لنا وترحمنا لنكونن من الخاسرين»', source: 'القرآن الكريم' },
    { cat: 'guidance', text: '«رب زدني علمًا»', source: 'القرآن الكريم' },
    { cat: 'relief', text: '«رب إني لما أنزلت إلي من خير فقير»', source: 'القرآن الكريم' },
    { cat: 'forgiveness', text: '«اللهم اغفر ذنبي، ووسع لي في داري، وبارك لي في رزقي»', source: 'الترمذي' },
    { cat: 'guidance', text: '«اللهم ثبتني بالقول الثابت في الحياة الدنيا وفي الآخرة»', source: 'متفق عليه' }
];

let fridayFontSizeRem = 1.05, duaCategory = 'all', duaSearchTerm = '';

function changeFridayFontSize(step) {
    fridayFontSizeRem = Math.min(1.5, Math.max(0.95, +(fridayFontSizeRem + step * 0.08).toFixed(2)));
    document.querySelectorAll('.friday-dua-text').forEach(el => { el.style.fontSize = `${fridayFontSizeRem}rem`; });
}

function setDuaCategory(cat) {
    duaCategory = cat;
    ['all', 'forgiveness', 'relief', 'guidance'].forEach(k => {
        const b = document.getElementById(`btn-dua-${k}`);
        if (b) b.className = 'btn ' + (k === cat ? 'btn-primary' : 'btn-soft');
    });
    renderFridaySection();
}

function filterDuas(q = '') { duaSearchTerm = q.trim(); renderFridaySection(); }

function renderFridaySection() {
    const listEl = document.getElementById('friday-duas-list');
    if (!listEl) return;
    const items = fridayDuasList.filter(d => (duaCategory === 'all' || d.cat === duaCategory) && (!duaSearchTerm || d.text.includes(duaSearchTerm) || d.source.includes(duaSearchTerm)));
    const badge = document.getElementById('duas-count-badge');
    if (badge) badge.textContent = `المعروض: ${items.length} من ${fridayDuasList.length} دعاء`;

    listEl.innerHTML = '';
    items.forEach((item, idx) => {
        const row = document.createElement('div'); row.className = 'item-card';
        row.innerHTML = `<div class="item-body"><div class="item-title-text friday-dua-text" style="font-size:${fridayFontSizeRem}rem">﴿ ${idx + 1} ﴾ ${item.text}</div><div class="item-sub">${item.source}</div></div>`;
        const copyBtn = document.createElement('button'); copyBtn.className = 'btn btn-soft'; copyBtn.textContent = 'نسخ';
        copyBtn.onclick = () => { navigator.clipboard?.writeText(item.text).catch(() => {}); copyBtn.textContent = 'نُسخ ✓'; };
        row.appendChild(copyBtn); listEl.appendChild(row);
    });
}

// ==========================================
// 7. مقاطع يوتيوب (ياسر الدوسري من الحرم المكي + أمجد سمير بالعامية)
// ==========================================
const youtubeVideosCatalog = [
    { id: 'd1', cat: 'dosari', label: 'الشيخ ياسر الدوسري • الحرم المكي', title: 'صلاة العشاء من المسجد الحرام بمكة المكرمة', videoId: 'KriN1kXYI7s' },
    { id: 'd2', cat: 'dosari', label: 'الشيخ ياسر الدوسري • الحرم المكي', title: 'صلاة الفجر من الحرم المكي', videoId: 'GWgGsZasXHY' },
    { id: 'd3', cat: 'dosari', label: 'الشيخ ياسر الدوسري • الحرم المكي', title: 'تلاوة من المسجد الحرام بمكة المكرمة', videoId: 'I3RrCND_a1A' },
    { id: 'a1', cat: 'amjad', label: 'الشيخ أمجد سمير • عامية', title: 'فاهم 54 | سلسلة لازم تتحرر - التحرر من الغفلة', videoId: 'agFMbV32JIc' },
    { id: 'a2', cat: 'amjad', label: 'الشيخ أمجد سمير • عامية', title: 'إبليس والحرام المزيّن | ديوانية محفوف', videoId: '2SRqTCd3UkY' },
    { id: 'a3', cat: 'amjad', label: 'الشيخ أمجد سمير • عامية', title: 'تأملات الإيمان والدنيا | سورة الحديد', videoId: 'nXyyaUk68ZY' }
];

function filterVideosCategory(cat) {
    ['all', 'dosari', 'amjad'].forEach(k => {
        const btn = document.getElementById(`btn-vid-${k}`);
        if (btn) btn.className = 'btn ' + (k === cat ? 'btn-primary' : 'btn-soft');
    });
    renderVideosList(cat);
}

function renderVideosList(cat = 'all') {
    const listEl = document.getElementById('videos-list');
    if (!listEl) return;
    const items = cat === 'all' ? youtubeVideosCatalog : youtubeVideosCatalog.filter(v => v.cat === cat);
    listEl.innerHTML = items.map(v => `
        <div class="video-card">
            <div><span class="video-tag">${v.label}</span><h3>${v.title}</h3></div>
            <iframe class="video-frame" src="https://www.youtube.com/embed/${v.videoId}" title="${v.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            <a class="btn btn-soft" href="https://www.youtube.com/watch?v=${v.videoId}" target="_blank" rel="noopener noreferrer">فتح في يوتيوب ↗</a>
        </div>
    `).join('');
}

// تهيئة التطبيق
if (!getUserName()) openNameModal();
updateUserGreetingUI();
syncDailyStatusButtons();
fetchPrayerTimes('Cairo');
fetchSurahList();
changeHadithBook('famous');
renderAzkarList();
renderQuranEnvelopes();
renderFridaySection();
renderCertificateSection();
renderVideosList('all');