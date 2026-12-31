(function () {
  "use strict";

  // =========================================================
  // 1. DOMAIN & API CONTRACTS (KONTRAK ABSTRAK / PORT)
  // =========================================================
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
  const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const VALID_FONTS = ["sans", "humanist", "editorial"];
  const STREAK_BADGES = [
    { days: 3, label: "Streak 3 hari" },
    { days: 7, label: "Streak 7 hari" },
    { days: 30, label: "Streak 30 hari" }
  ];

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getLevelInfo(totalXP) {
    const safeXP = Math.max(0, Number(totalXP) || 0);
    const level = Math.floor(safeXP / 100) + 1;
    const xpInLevel = safeXP % 100;
    const xpNeeded = 100;

    let rankTitle = "Tunas rajin";
    if (level >= 12) rankTitle = "Master konsisten";
    else if (level >= 8) rankTitle = "Penjaga rajin";
    else if (level >= 5) rankTitle = "Kawan bintang";
    else if (level >= 3) rankTitle = "Kawan penjelajah";

    return { level, xpInLevel, xpNeeded, rankTitle };
  }

  // =========================================================
  // 2. IMPLEMENTATIONS (:impl) — TERSEMBUNYI DI BALIK FACTORY
  // =========================================================

  // --- Impl A: ClockPort (Asia/Jakarta / WIB UTC+7) ---
  function createWIBClockService() {
    const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
    const DAY_FULL = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const MONTH_FULL = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    function pad2(n) {
      return String(n).padStart(2, "0");
    }

    function now() {
      const epochMs = Date.now();
      const wibMs = epochMs + WIB_OFFSET_MS;
      const d = new Date(wibMs);

      const year = d.getUTCFullYear();
      const month = d.getUTCMonth();
      const day = d.getUTCDate();
      const hours = d.getUTCHours();
      const minutes = d.getUTCMinutes();
      const seconds = d.getUTCSeconds();
      const weekday = d.getUTCDay();

      const dateKey = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      const timeFormatted = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)} WIB`;
      const dateFormatted = `${DAY_FULL[weekday]}, ${day} ${MONTH_FULL[month].slice(0, 3)} ${year}`;

      const nextMidnightMs = Date.UTC(year, month, day + 1, 0, 0, 0, 0);
      const totalSec = Math.max(0, Math.floor((nextMidnightMs - wibMs) / 1000));
      const remH = Math.floor(totalSec / 3600);
      const remM = Math.floor((totalSec % 3600) / 60);
      const remS = totalSec % 60;

      return {
        epochMs,
        weekday,
        dateKey,
        timeFormatted,
        dateFormatted,
        countdownFormatted: `${pad2(remH)}:${pad2(remM)}:${pad2(remS)}`
      };
    }

    function getWeekday(dateKey) {
      const [y, m, d] = dateKey.split("-").map(Number);
      return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    }

    function shiftDateKey(dateKey, deltaDays) {
      const [y, m, d] = dateKey.split("-").map(Number);
      const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
      return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
    }

    function formatShortDate(dateKey, todayKey) {
      if (dateKey === todayKey) return "Hari ini";
      if (dateKey === shiftDateKey(todayKey, -1)) return "Kemarin";
      const [y, m, d] = dateKey.split("-").map(Number);
      return `${d} ${MONTH_FULL[m - 1].slice(0, 3)} ${y}`;
    }

    function formatAxisDate(dateKey) {
      const [, m, d] = dateKey.split("-").map(Number);
      return `${d}/${m}`;
    }

    return Object.freeze({
      now,
      getWeekday,
      shiftDateKey,
      formatShortDate,
      formatAxisDate
    });
  }

  // --- Impl B: StoragePort (localStorage dengan try/catch) ---
  function createLocalStorageRepository(storageKey) {
    const DEFAULT_TEMPLATES = [
      { id: "tpl-1", title: "Merapikan tempat tidur", period: "pagi", days: [0, 1, 2, 3, 4, 5, 6], xp: 15, coins: 5 },
      { id: "tpl-2", title: "Sikat gigi pagi", period: "pagi", days: [0, 1, 2, 3, 4, 5, 6], xp: 10, coins: 5 },
      { id: "tpl-3", title: "Merapikan mainan", period: "siang", days: [0, 1, 2, 3, 4, 5, 6], xp: 15, coins: 5 },
      { id: "tpl-4", title: "Belajar dengan fokus", period: "siang", days: [1, 2, 3, 4, 5], xp: 20, coins: 10 },
      { id: "tpl-5", title: "Membantu orang tua", period: "siang", days: [0, 1, 2, 3, 4, 5, 6], xp: 20, coins: 10 },
      { id: "tpl-6", title: "Sikat gigi malam", period: "malam", days: [0, 1, 2, 3, 4, 5, 6], xp: 10, coins: 5 }
    ];

    const DEFAULT_REWARDS = [
      { id: "rew-1", name: "Pilih menu makan malam", cost: 15 },
      { id: "rew-2", name: "Main sepeda 30 menit", cost: 20 },
      { id: "rew-3", name: "Cerita tambahan sebelum tidur", cost: 10 }
    ];

    function createInitialState(wib) {
      return {
        parentPin: null,
        soundEnabled: true,
        darkMode: false,
        fontStyle: "sans",
        child: {
          name: "Bintang",
          totalXP: 0,
          coins: 0
        },
        streak: {
          current: 0,
          best: 0
        },
        taskTemplates: DEFAULT_TEMPLATES.map((t) => ({ ...t, days: [...t.days] })),
        dailyRecords: {},
        rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
        redemptions: [],
        meta: {
          lastActiveDateWIB: wib.dateKey,
          maxDateWIB: wib.dateKey,
          maxTimestampMs: wib.epochMs
        }
      };
    }

    function save(stateObj) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(stateObj));
        return true;
      } catch (err) {
        console.error("Gagal menyimpan ke localStorage:", err);
        return false;
      }
    }

    function load(wib) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) {
          const fresh = createInitialState(wib);
          save(fresh);
          return fresh;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.taskTemplates)) {
          return createInitialState(wib);
        }
        if (typeof parsed.darkMode !== "boolean") parsed.darkMode = false;
        if (typeof parsed.soundEnabled !== "boolean") parsed.soundEnabled = true;
        if (!VALID_FONTS.includes(parsed.fontStyle)) parsed.fontStyle = "sans";
        if (!parsed.streak || typeof parsed.streak !== "object") parsed.streak = { current: 0, best: 0 };
        if (!parsed.dailyRecords || typeof parsed.dailyRecords !== "object") parsed.dailyRecords = {};
        if (!Array.isArray(parsed.rewards)) parsed.rewards = [];
        if (!Array.isArray(parsed.redemptions)) parsed.redemptions = [];
        return parsed;
      } catch (err) {
        console.error("Gagal memuat dari localStorage:", err);
        return createInitialState(wib);
      }
    }

    return Object.freeze({
      createInitialState,
      load,
      save
    });
  }

  // --- Impl C: SoundPort (Web Audio API Offline) ---
  function createWebAudioSoundService() {
    function playLevelUp(enabled) {
      if (!enabled) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = freq;
          const start = ctx.currentTime + idx * 0.09;
          gain.gain.setValueAtTime(0.08, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.26);
        });
      } catch (err) {
        // Abaikan jika browser memblokir audio otomatis
      }
    }

    return Object.freeze({ playLevelUp });
  }

  // --- Impl D: HabitDomainPort (Aturan Harian & Streak Min. 1 Tugas) ---
  function createHabitDomainService(clock) {
    function ensureDayRecord(targetState, dateKey) {
      if (!targetState.dailyRecords) targetState.dailyRecords = {};
      if (targetState.dailyRecords[dateKey]) return;

      const weekday = clock.getWeekday(dateKey);
      const items = targetState.taskTemplates
        .filter((tpl) => Array.isArray(tpl.days) && tpl.days.includes(weekday))
        .map((tpl) => ({
          taskId: tpl.id,
          title: tpl.title,
          period: tpl.period,
          xp: clamp(Number(tpl.xp) || 15, 10, 20),
          coins: clamp(Number(tpl.coins) || 5, 5, 10),
          status: "pending",
          rewarded: false
        }));

      targetState.dailyRecords[dateKey] = { tasks: items };
    }

    function syncTodayWithTemplates(targetState, todayKey) {
      ensureDayRecord(targetState, todayKey);
      const record = targetState.dailyRecords[todayKey];
      const weekday = clock.getWeekday(todayKey);

      const activeTodayIds = new Set();
      targetState.taskTemplates.forEach((tpl) => {
        if (tpl.days.includes(weekday)) {
          activeTodayIds.add(tpl.id);
          const existing = record.tasks.find((item) => item.taskId === tpl.id);
          if (!existing) {
            record.tasks.push({
              taskId: tpl.id,
              title: tpl.title,
              period: tpl.period,
              xp: tpl.xp,
              coins: tpl.coins,
              status: "pending",
              rewarded: false
            });
          } else if (existing.status !== "approved") {
            existing.title = tpl.title;
            existing.period = tpl.period;
            existing.xp = tpl.xp;
            existing.coins = tpl.coins;
          }
        }
      });

      record.tasks = record.tasks.filter((item) => {
        if (activeTodayIds.has(item.taskId)) return true;
        return item.status === "approved" || item.status === "waiting";
      });
    }

    function isDayComplete(targetState, dateKey) {
      const rec = targetState.dailyRecords && targetState.dailyRecords[dateKey];
      if (!rec || !Array.isArray(rec.tasks) || rec.tasks.length === 0) return false;
      return rec.tasks.every((t) => t.status === "approved");
    }

    function isStreakDayEarned(targetState, dateKey) {
      const rec = targetState.dailyRecords && targetState.dailyRecords[dateKey];
      if (!rec || !Array.isArray(rec.tasks) || rec.tasks.length === 0) return false;
      return rec.tasks.some((t) => t.status === "approved");
    }

    function isRestDay(targetState, dateKey) {
      const rec = targetState.dailyRecords && targetState.dailyRecords[dateKey];
      if (rec && Array.isArray(rec.tasks)) return rec.tasks.length === 0;
      const weekday = clock.getWeekday(dateKey);
      return targetState.taskTemplates.every((tpl) => !Array.isArray(tpl.days) || !tpl.days.includes(weekday));
    }

    function recalculateStreak(targetState, todayKey) {
      let streak = 0;
      let cursor = isStreakDayEarned(targetState, todayKey)
        ? todayKey
        : clock.shiftDateKey(todayKey, -1);
      let consecutiveRestDays = 0;

      for (let i = 0; i < 365; i++) {
        const rec = targetState.dailyRecords[cursor];
        if (rec && Array.isArray(rec.tasks) && rec.tasks.length > 0 && isStreakDayEarned(targetState, cursor)) {
          streak += 1;
          consecutiveRestDays = 0;
          cursor = clock.shiftDateKey(cursor, -1);
        } else if (isRestDay(targetState, cursor) && consecutiveRestDays < 6) {
          consecutiveRestDays += 1;
          cursor = clock.shiftDateKey(cursor, -1);
        } else {
          break;
        }
      }

      targetState.streak.current = streak;
      if (streak > (targetState.streak.best || 0)) {
        targetState.streak.best = streak;
      }
    }

    function pruneOldRecords(targetState, todayKey) {
      const cutoff = clock.shiftDateKey(todayKey, -90);
      Object.keys(targetState.dailyRecords || {}).forEach((k) => {
        const tasks = (targetState.dailyRecords[k] && targetState.dailyRecords[k].tasks) || [];
        const hasWaiting = tasks.some((t) => t.status === "waiting");
        if (k < cutoff && !hasWaiting) {
          delete targetState.dailyRecords[k];
        }
      });
    }

    return Object.freeze({
      ensureDayRecord,
      syncTodayWithTemplates,
      isDayComplete,
      isStreakDayEarned,
      recalculateStreak,
      pruneOldRecords
    });
  }

  // --- Impl E: AnalyticsPort (Series, Tren, Kebiasaan, & Detail Harian) ---
  function createAnalyticsService(clock) {
    function collectSeries(targetState, daysCount) {
      const todayKey = clock.now().dateKey;
      const series = [];

      for (let offset = daysCount - 1; offset >= 0; offset--) {
        const dk = clock.shiftDateKey(todayKey, -offset);
        const rec = targetState.dailyRecords[dk];
        const tasks = rec ? rec.tasks : [];
        const approved = tasks.filter((t) => t.status === "approved");
        const total = tasks.length;
        const xp = approved.reduce((s, t) => s + (t.rewarded ? t.xp : 0), 0);
        const coins = approved.reduce((s, t) => s + (t.rewarded ? t.coins : 0), 0);
        const percent = total > 0 ? Math.round((approved.length / total) * 100) : 0;

        series.push({
          dateKey: dk,
          label: clock.formatShortDate(dk, todayKey),
          axisLabel: clock.formatAxisDate(dk),
          total,
          approved: approved.length,
          percent,
          xp,
          coins,
          isComplete: total > 0 && approved.length === total,
          isStreakActive: approved.length > 0
        });
      }

      return series;
    }

    function getDayTaskBreakdown(targetState, dateKey) {
      const todayKey = clock.now().dateKey;
      const rec = targetState.dailyRecords && targetState.dailyRecords[dateKey];
      const tasks = rec && Array.isArray(rec.tasks) ? rec.tasks : [];

      const doneTasks = tasks.filter((t) => t.status === "approved" || t.status === "waiting");
      const todoTasks = tasks.filter((t) => t.status === "pending" || t.status === "rejected");
      const approvedTasks = tasks.filter((t) => t.status === "approved");
      const xpEarned = approvedTasks.reduce((s, t) => s + (t.rewarded ? t.xp : 0), 0);
      const coinsEarned = approvedTasks.reduce((s, t) => s + (t.rewarded ? t.coins : 0), 0);

      return {
        dateKey,
        label: clock.formatShortDate(dateKey, todayKey),
        totalCount: tasks.length,
        approvedCount: approvedTasks.length,
        xpEarned,
        coinsEarned,
        doneTasks,
        todoTasks
      };
    }

    function buildReadingSummary(targetState, series) {
      const activeDays = series.filter((d) => d.total > 0);
      if (activeDays.length === 0) {
        return "Belum ada catatan tugas pada rentang ini. Mulai dengan menyelesaikan minimal satu tugas hari ini.";
      }

      const avgPct = Math.round(activeDays.reduce((s, d) => s + d.percent, 0) / activeDays.length);
      const half = Math.max(1, Math.floor(activeDays.length / 2));
      const earlyAvg = activeDays.slice(0, half).reduce((s, d) => s + d.percent, 0) / half;
      const recentSlice = activeDays.slice(-half);
      const lateAvg = recentSlice.reduce((s, d) => s + d.percent, 0) / recentSlice.length;
      const diff = Math.round(lateAvg - earlyAvg);

      let trendMsg = "Ritme kebiasaan anak terjaga stabil.";
      if (diff >= 10) {
        trendMsg = `Perkembangan naik +${diff}% dibanding awal periode.`;
      } else if (diff <= -10) {
        trendMsg = "Beberapa hari terakhir sedikit menurun, mari dampingi lagi secara bertahap.";
      }

      const periodStats = { pagi: { done: 0, total: 0 }, siang: { done: 0, total: 0 }, malam: { done: 0, total: 0 } };
      series.forEach((d) => {
        const rec = targetState.dailyRecords[d.dateKey];
        if (!rec) return;
        rec.tasks.forEach((t) => {
          if (periodStats[t.period]) {
            periodStats[t.period].total += 1;
            if (t.status === "approved") periodStats[t.period].done += 1;
          }
        });
      });

      let bestPeriod = "Pagi";
      let bestRate = -1;
      Object.keys(periodStats).forEach((p) => {
        const st = periodStats[p];
        if (st.total > 0) {
          const rate = st.done / st.total;
          if (rate > bestRate) {
            bestRate = rate;
            bestPeriod = p.charAt(0).toUpperCase() + p.slice(1);
          }
        }
      });

      return `Rata-rata penyelesaian ${avgPct}% dalam ${series.length} hari terakhir. ${trendMsg} Waktu paling konsisten berada pada kelompok ${bestPeriod}.`;
    }

    function getTopHabits(targetState, series) {
      const habitMap = {};
      series.forEach((d) => {
        const rec = targetState.dailyRecords[d.dateKey];
        if (!rec) return;
        rec.tasks.forEach((t) => {
          if (!habitMap[t.taskId]) {
            habitMap[t.taskId] = { title: t.title, total: 0, done: 0 };
          }
          habitMap[t.taskId].total += 1;
          if (t.status === "approved") habitMap[t.taskId].done += 1;
        });
      });

      return Object.values(habitMap)
        .map((h) => ({ ...h, pct: h.total > 0 ? Math.round((h.done / h.total) * 100) : 0 }))
        .sort((a, b) => b.pct - a.pct);
    }

    return Object.freeze({
      collectSeries,
      getDayTaskBreakdown,
      buildReadingSummary,
      getTopHabits
    });
  }

  // --- Impl F: BackupPort (Ekspor & Impor JSON) ---
  function createBackupService(clock) {
    function downloadJSON(filename, payloadObj) {
      const blob = new Blob([JSON.stringify(payloadObj, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    function exportFull(stateObj) {
      const wib = clock.now();
      downloadJSON(`tugas-harianku-lengkap-${wib.dateKey}.json`, {
        app: "TugasHarianku",
        backupType: "full",
        version: 3,
        exportedAtWIB: `${wib.dateKey} ${wib.timeFormatted}`,
        data: stateObj
      });
    }

    function exportProgressOnly(stateObj) {
      const wib = clock.now();
      downloadJSON(`progres-anak-${wib.dateKey}.json`, {
        app: "TugasHarianku",
        backupType: "progress",
        version: 3,
        exportedAtWIB: `${wib.dateKey} ${wib.timeFormatted}`,
        data: {
          child: { ...stateObj.child },
          streak: { ...stateObj.streak },
          dailyRecords: stateObj.dailyRecords,
          redemptions: stateObj.redemptions,
          meta: { ...stateObj.meta }
        }
      });
    }

    function sanitizeDailyRecords(recordsObj) {
      const clean = {};
      Object.keys(recordsObj || {}).forEach((dk) => {
        if (recordsObj[dk] && Array.isArray(recordsObj[dk].tasks)) {
          clean[dk] = {
            tasks: recordsObj[dk].tasks.map((t) => ({
              taskId: String(t.taskId || ""),
              title: String(t.title || "Tugas"),
              period: ["pagi", "siang", "malam"].includes(t.period) ? t.period : "pagi",
              xp: clamp(Number(t.xp) || 15, 10, 20),
              coins: clamp(Number(t.coins) || 5, 5, 10),
              status: ["pending", "waiting", "approved", "rejected"].includes(t.status) ? t.status : "pending",
              rewarded: Boolean(t.rewarded)
            }))
          };
        }
      });
      return clean;
    }

    function parseImportFile(file, currentState, onSuccess, onError) {
      const reader = new FileReader();
      reader.onload = function (ev) {
        try {
          const parsed = JSON.parse(String(ev.target.result));
          const backupType = parsed && parsed.backupType ? parsed.backupType : null;
          const imported = parsed && parsed.data ? parsed.data : parsed;

          if (!imported || typeof imported !== "object" || !imported.child || typeof imported.dailyRecords !== "object") {
            onError("Format file cadangan tidak sesuai");
            return;
          }

          const wib = clock.now();
          if (backupType === "progress" && !Array.isArray(imported.taskTemplates)) {
            const nextState = {
              ...currentState,
              child: {
                name: String(imported.child.name || currentState.child.name || "Bintang").slice(0, 24),
                totalXP: Math.max(0, Number(imported.child.totalXP) || 0),
                coins: Math.max(0, Number(imported.child.coins) || 0)
              },
              streak: {
                current: Math.max(0, Number(imported.streak && imported.streak.current) || 0),
                best: Math.max(0, Number(imported.streak && imported.streak.best) || 0)
              },
              dailyRecords: sanitizeDailyRecords(imported.dailyRecords),
              redemptions: Array.isArray(imported.redemptions) ? imported.redemptions : []
            };
            onSuccess(nextState, "progress");
            return;
          }

          if (!Array.isArray(imported.taskTemplates)) {
            onError("Format file cadangan tidak sesuai");
            return;
          }

          const validPin =
            typeof imported.parentPin === "string" && /^\d{4,6}$/.test(imported.parentPin)
              ? imported.parentPin
              : currentState.parentPin;

          const nextFullState = {
            ...imported,
            child: {
              name: String(imported.child.name || "Bintang").slice(0, 24),
              totalXP: Math.max(0, Number(imported.child.totalXP) || 0),
              coins: Math.max(0, Number(imported.child.coins) || 0)
            },
            darkMode: Boolean(imported.darkMode),
            soundEnabled: imported.soundEnabled !== false,
            fontStyle: VALID_FONTS.includes(imported.fontStyle) ? imported.fontStyle : "sans",
            parentPin: validPin,
            taskTemplates: imported.taskTemplates.map((t) => ({
              ...t,
              xp: clamp(Number(t.xp) || 15, 10, 20),
              coins: clamp(Number(t.coins) || 5, 5, 10),
              days: Array.isArray(t.days) && t.days.length ? t.days : [...ALL_DAYS]
            })),
            streak: {
              current: Math.max(0, Number(imported.streak && imported.streak.current) || 0),
              best: Math.max(0, Number(imported.streak && imported.streak.best) || 0)
            },
            dailyRecords: sanitizeDailyRecords(imported.dailyRecords),
            rewards: Array.isArray(imported.rewards) ? imported.rewards : [],
            redemptions: Array.isArray(imported.redemptions) ? imported.redemptions : [],
            meta: !imported.meta || typeof imported.meta !== "object"
              ? { lastActiveDateWIB: wib.dateKey, maxDateWIB: wib.dateKey, maxTimestampMs: wib.epochMs }
              : {
                  lastActiveDateWIB: imported.meta.lastActiveDateWIB || wib.dateKey,
                  maxDateWIB: imported.meta.maxDateWIB || wib.dateKey,
                  maxTimestampMs: Number(imported.meta.maxTimestampMs) || wib.epochMs
                }
          };
          onSuccess(nextFullState, "full");
        } catch (err) {
          onError("Gagal membaca file JSON");
        }
      };
      reader.readAsText(file);
    }

    return Object.freeze({
      exportFull,
      exportProgressOnly,
      parseImportFile
    });
  }

  // --- Impl G: ShareCardPort (Render Kartu PNG Canvas 2D Offline & Clipboard) ---
  function createShareCardService() {
    function drawRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function wrapLines(ctx, text, maxWidth) {
      const words = String(text).split(/\s+/);
      const lines = [];
      let current = "";
      words.forEach((word) => {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      });
      if (current) lines.push(current);
      return lines.slice(0, 3);
    }

    function drawCharacterOnCanvas(ctx, ox, oy, level) {
      const hasScarf = level >= 3;
      const hasHeadband = level >= 5;
      const hasWings = level >= 8;
      const hasCrown = level >= 8;
      const isMaster = level >= 12;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(1.25, 1.25);

      if (hasWings) {
        ctx.fillStyle = "#ccfbf1";
        ctx.strokeStyle = "#0f766e";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(16, 44);
        ctx.bezierCurveTo(6, 36, 6, 52, 18, 54);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(64, 44);
        ctx.bezierCurveTo(74, 36, 74, 52, 62, 54);
        ctx.fill();
        ctx.stroke();
      }

      if (isMaster) {
        ctx.fillStyle = "#99f6e4";
        ctx.strokeStyle = "#0f766e";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(22, 48);
        ctx.lineTo(14, 70);
        ctx.lineTo(66, 70);
        ctx.lineTo(58, 48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (hasCrown) {
        ctx.fillStyle = "#ccfbf1";
        ctx.strokeStyle = "#0f766e";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(28, 20);
        ctx.lineTo(32, 10);
        ctx.lineTo(40, 16);
        ctx.lineTo(48, 10);
        ctx.lineTo(52, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = "#0f766e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 20);
        ctx.lineTo(40, 11);
        ctx.stroke();

        ctx.fillStyle = "#99f6e4";
        ctx.beginPath();
        ctx.moveTo(40, 13);
        ctx.bezierCurveTo(45, 7, 52, 10, 46, 16);
        ctx.bezierCurveTo(43, 18, 40, 15, 40, 13);
        ctx.fill();
        ctx.stroke();

        if (hasScarf) {
          ctx.beginPath();
          ctx.moveTo(40, 13);
          ctx.bezierCurveTo(35, 7, 28, 10, 34, 16);
          ctx.bezierCurveTo(37, 18, 40, 15, 40, 13);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Badan karakter
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 20, 20, 40, 44, 18);
      ctx.fill();
      ctx.stroke();

      if (hasHeadband) {
        ctx.fillStyle = "#0f766e";
        ctx.fillRect(20, 26, 40, 6);
      }

      // Mata & senyum
      ctx.fillStyle = "#1c1917";
      ctx.beginPath();
      ctx.arc(32, 39, 2.6, 0, Math.PI * 2);
      ctx.arc(48, 39, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(35, 46);
      ctx.quadraticCurveTo(40, 50, 45, 46);
      ctx.stroke();

      if (hasScarf) {
        ctx.fillStyle = "#0f766e";
        ctx.beginPath();
        ctx.moveTo(22, 52);
        ctx.quadraticCurveTo(40, 58, 58, 52);
        ctx.lineTo(56, 58);
        ctx.quadraticCurveTo(40, 63, 24, 58);
        ctx.closePath();
        ctx.fill();
      }

      if (isMaster) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#0f766e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(40, 61, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Kaki
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(31, 64);
      ctx.lineTo(31, 70);
      ctx.moveTo(49, 64);
      ctx.lineTo(49, 70);
      ctx.stroke();

      ctx.restore();
    }

    function downloadCardPNG(cardData) {
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 560;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;

      const dark = cardData.isDark;
      const bgPage = dark ? "#141415" : "#fafaf9";
      const bgCard = dark ? "#1c1c1e" : "#ffffff";
      const bgSubtle = dark ? "#242427" : "#f4f4f2";
      const borderColor = dark ? "rgba(255,255,255,0.16)" : "rgba(28,25,23,0.14)";
      const textPrimary = dark ? "#f5f5f4" : "#1c1917";
      const textSecondary = dark ? "#a8a29e" : "#57534e";
      const accent = dark ? "#2dd4bf" : "#0f766e";
      const accentBg = dark ? "rgba(45,212,191,0.14)" : "rgba(15,118,110,0.1)";

      // Latar belakang & kartu utama
      ctx.fillStyle = bgPage;
      ctx.fillRect(0, 0, 960, 560);

      ctx.fillStyle = bgCard;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 28, 28, 904, 504, 24);
      ctx.fill();
      ctx.stroke();

      // Baris atas
      ctx.fillStyle = accent;
      ctx.font = "600 20px system-ui, -apple-system, sans-serif";
      ctx.fillText("Tugas Harianku", 64, 78);

      ctx.fillStyle = textSecondary;
      ctx.font = "500 18px monospace";
      ctx.textAlign = "right";
      ctx.fillText(cardData.dateText, 896, 78);
      ctx.textAlign = "left";

      // Kotak avatar + karakter vektor
      ctx.fillStyle = bgSubtle;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 64, 108, 128, 128, 18);
      ctx.fill();
      ctx.stroke();
      drawCharacterOnCanvas(ctx, 78, 122, cardData.level);

      // Nama, level & streak
      ctx.fillStyle = textPrimary;
      ctx.font = "600 34px system-ui, -apple-system, sans-serif";
      ctx.fillText(cardData.name, 218, 148);

      ctx.fillStyle = textSecondary;
      ctx.font = "500 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(`Level ${cardData.level} • ${cardData.rankTitle}`, 218, 182);

      // Pil streak
      const streakLabel = `${cardData.streakDays} hari streak`;
      ctx.font = "600 19px monospace";
      const pillW = Math.max(190, ctx.measureText(streakLabel).width + 44);
      ctx.fillStyle = cardData.streakActive ? accentBg : bgSubtle;
      ctx.strokeStyle = cardData.streakActive ? accent : borderColor;
      drawRoundedRect(ctx, 218, 198, pillW, 38, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cardData.streakActive ? accent : textSecondary;
      ctx.fillText(streakLabel, 238, 224);

      // Kotak kata-kata
      ctx.fillStyle = bgSubtle;
      ctx.strokeStyle = borderColor;
      drawRoundedRect(ctx, 64, 268, 832, 118, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textPrimary;
      ctx.font = "500 23px Georgia, system-ui, serif";
      const lines = wrapLines(ctx, cardData.quote, 776);
      lines.forEach((line, idx) => {
        ctx.fillText(line, 92, 314 + idx * 32);
      });

      // 3 Stat bawah
      const stats = [
        { label: "Total XP", val: `${cardData.totalXP} XP` },
        { label: "Koin", val: `${cardData.coins}` },
        { label: "Hari ini", val: cardData.todayText }
      ];
      stats.forEach((st, i) => {
        const bx = 64 + i * 284;
        ctx.fillStyle = bgSubtle;
        ctx.strokeStyle = borderColor;
        drawRoundedRect(ctx, bx, 414, 264, 88, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = textSecondary;
        ctx.font = "500 17px system-ui, sans-serif";
        ctx.fillText(st.label, bx + 20, 446);

        ctx.fillStyle = textPrimary;
        ctx.font = "600 24px monospace";
        ctx.fillText(st.val, bx + 20, 482);
      });

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `kartu-streak-${cardData.dateKey}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return true;
    }

    function copyText(text, onDone) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => onDone(true),
          () => fallbackCopy(text, onDone)
        );
      } else {
        fallbackCopy(text, onDone);
      }
    }

    function fallbackCopy(text, onDone) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        onDone(true);
      } catch (err) {
        onDone(false);
      }
    }

    return Object.freeze({
      downloadCardPNG,
      copyText
    });
  }

  // =========================================================
  // 3. CLIENT UI LAYER — HANYA BERGANTUNG PADA KONTRAK/PORT
  // =========================================================
  function createAppClient(ports) {
    const { storage, clock, sound, domain, analytics, backup, shareCard } = ports;

    const PARENT_PAGES = ["persetujuan", "analisis", "kelola"];
    const PAGE_BREADCRUMBS = {
      tugas: "Anak / Tugas harian",
      toko: "Anak / Toko hadiah",
      bagikan: "Anak / Bagikan kartu",
      persetujuan: "Orang tua / Persetujuan",
      analisis: "Orang tua / Analisis perkembangan",
      kelola: "Orang tua / Kelola tugas & hadiah",
      pengaturan: "Preferensi / Pengaturan"
    };

    let state = storage.load(clock.now());
    let currentPage = "tugas";
    let lastRenderedPage = null;
    let pendingTargetPage = null;
    let isParentUnlocked = false;
    let isClockTampered = false;
    let selectedTaskDays = [...ALL_DAYS];
    let wasTodayStreakAlive = domain.isStreakDayEarned(state, clock.now().dateKey);
    let pendingStreakCelebration = false;
    let streakAnimTimer = null;

    let analyticsRange = 7;
    let analyticsMetric = "percent";
    let selectedChartIndex = null;
    let selectedDayKey = null;

    let shareCardDark = false;

    const el = {
      appShell: document.getElementById("app-shell"),
      setupOverlay: document.getElementById("setup-overlay"),
      formFirstSetup: document.getElementById("form-first-setup"),
      setupChildName: document.getElementById("setup-child-name"),
      setupPin: document.getElementById("setup-pin"),
      setupPinConfirm: document.getElementById("setup-pin-confirm"),
      setupError: document.getElementById("setup-error"),

      levelupOverlay: document.getElementById("levelup-overlay"),
      levelupCharacter: document.getElementById("levelup-character"),
      levelupNum: document.getElementById("levelup-num"),
      levelupMessage: document.getElementById("levelup-message"),
      btnCloseLevelup: document.getElementById("btn-close-levelup"),

      dayDetailOverlay: document.getElementById("day-detail-overlay"),
      dayDetailTitle: document.getElementById("day-detail-title"),
      dayDetailSummary: document.getElementById("day-detail-summary"),
      dayDetailDoneCount: document.getElementById("day-detail-done-count"),
      dayDetailDoneList: document.getElementById("day-detail-done-list"),
      dayDetailTodoCount: document.getElementById("day-detail-todo-count"),
      dayDetailTodoList: document.getElementById("day-detail-todo-list"),
      btnCloseDayDetail: document.getElementById("btn-close-day-detail"),

      sidebar: document.getElementById("sidebar"),
      sidebarBackdrop: document.getElementById("sidebar-backdrop"),
      btnOpenSidebar: document.getElementById("btn-open-sidebar"),
      btnCloseSidebar: document.getElementById("btn-close-sidebar"),
      navItems: document.querySelectorAll(".nav-item[data-page]"),
      badgeWaitingCount: document.getElementById("badge-waiting-count"),
      sidebarAvatar: document.getElementById("sidebar-avatar"),
      sidebarChildName: document.getElementById("sidebar-child-name"),
      sidebarChildLevel: document.getElementById("sidebar-child-level"),
      sidebarLockIndicator: document.getElementById("sidebar-lock-indicator"),

      topbarBreadcrumb: document.getElementById("topbar-breadcrumb"),
      wibClock: document.getElementById("wib-clock"),
      wibDate: document.getElementById("wib-date"),
      resetCountdown: document.getElementById("reset-countdown"),
      btnThemeToggle: document.getElementById("btn-theme-toggle"),
      themeIconSlot: document.getElementById("theme-icon-slot"),
      themeLabel: document.getElementById("theme-label"),
      btnSoundToggle: document.getElementById("btn-sound-toggle"),
      soundIconSlot: document.getElementById("sound-icon-slot"),
      soundLabel: document.getElementById("sound-label"),

      clockWarning: document.getElementById("clock-warning"),
      maxDateInfo: document.getElementById("max-date-info"),

      pageTugas: document.getElementById("page-tugas"),
      pageToko: document.getElementById("page-toko"),
      pageBagikan: document.getElementById("page-bagikan"),
      pagePinGate: document.getElementById("page-pin-gate"),
      pagePersetujuan: document.getElementById("page-persetujuan"),
      pageAnalisis: document.getElementById("page-analisis"),
      pageKelola: document.getElementById("page-kelola"),
      pagePengaturan: document.getElementById("page-pengaturan"),

      characterStage: document.getElementById("character-stage"),
      childName: document.getElementById("child-name"),
      childLevelBadge: document.getElementById("child-level-badge"),
      childRankTitle: document.getElementById("child-rank-title"),
      xpText: document.getElementById("xp-text"),
      xpTrack: document.getElementById("xp-track"),
      xpBarFill: document.getElementById("xp-bar-fill"),
      childCoins: document.getElementById("child-coins"),
      streakTile: document.getElementById("streak-tile"),
      childStreak: document.getElementById("child-streak"),
      streakStatusText: document.getElementById("streak-status-text"),
      todayProgressText: document.getElementById("today-progress-text"),
      streakBadges: document.getElementById("streak-badges"),

      childCarryoverNote: document.getElementById("child-carryover-note"),
      encouragementBanner: document.getElementById("encouragement-banner"),
      tasksPagi: document.getElementById("tasks-pagi"),
      tasksSiang: document.getElementById("tasks-siang"),
      tasksMalam: document.getElementById("tasks-malam"),
      countPagi: document.getElementById("count-pagi"),
      countSiang: document.getElementById("count-siang"),
      countMalam: document.getElementById("count-malam"),

      shopAvailableCoins: document.getElementById("shop-available-coins"),
      childRewardShop: document.getElementById("child-reward-shop"),
      childRedemptionHistory: document.getElementById("child-redemption-history"),

      shareCardPreview: document.getElementById("share-card-preview"),
      shareCardDate: document.getElementById("share-card-date"),
      shareCardAvatar: document.getElementById("share-card-avatar"),
      shareCardName: document.getElementById("share-card-name"),
      shareCardLevel: document.getElementById("share-card-level"),
      shareStreakPill: document.getElementById("share-streak-pill"),
      shareCardStreak: document.getElementById("share-card-streak"),
      shareCardQuote: document.getElementById("share-card-quote"),
      shareCardXp: document.getElementById("share-card-xp"),
      shareCardCoins: document.getElementById("share-card-coins"),
      shareCardToday: document.getElementById("share-card-today"),
      shareQuoteSelect: document.getElementById("share-quote-select"),
      shareCustomQuoteGroup: document.getElementById("share-custom-quote-group"),
      shareQuoteInput: document.getElementById("share-quote-input"),
      shareCardThemeToggle: document.getElementById("share-card-theme-toggle"),
      btnDownloadShareCard: document.getElementById("btn-download-share-card"),
      btnCopyShareText: document.getElementById("btn-copy-share-text"),
      btnNativeShare: document.getElementById("btn-native-share"),

      formUnlockParent: document.getElementById("form-unlock-parent"),
      pinInput: document.getElementById("pin-input"),
      pinError: document.getElementById("pin-error"),

      approvalList: document.getElementById("approval-list"),
      approvalEmpty: document.getElementById("approval-empty"),
      btnApproveAll: document.getElementById("btn-approve-all"),
      redemptionApprovalList: document.getElementById("redemption-approval-list"),
      redemptionApprovalEmpty: document.getElementById("redemption-approval-empty"),

      rangeButtons: document.querySelectorAll(".seg-btn[data-range]"),
      metricButtons: document.querySelectorAll(".metric-btn[data-metric]"),
      kpiTotalXp: document.getElementById("kpi-total-xp"),
      kpiLevelSub: document.getElementById("kpi-level-sub"),
      kpiApprovedTasks: document.getElementById("kpi-approved-tasks"),
      kpiPeriodSub: document.getElementById("kpi-period-sub"),
      kpiConsistency: document.getElementById("kpi-consistency"),
      kpiCompleteDays: document.getElementById("kpi-complete-days"),
      kpiBestStreak: document.getElementById("kpi-best-streak"),
      kpiCurrentStreak: document.getElementById("kpi-current-streak"),
      chartTooltipBar: document.getElementById("chart-tooltip-bar"),
      lineChartContainer: document.getElementById("line-chart-container"),
      chartDayDetail: document.getElementById("chart-day-detail"),
      progressReadingText: document.getElementById("progress-reading-text"),
      topHabitsList: document.getElementById("top-habits-list"),
      analyticsTableBody: document.getElementById("analytics-table-body"),

      taskFormTitle: document.getElementById("task-form-title"),
      btnCancelEditTask: document.getElementById("btn-cancel-edit-task"),
      formTask: document.getElementById("form-task"),
      editTaskId: document.getElementById("edit-task-id"),
      taskTitleInput: document.getElementById("task-title-input"),
      taskPeriodInput: document.getElementById("task-period-input"),
      taskXpInput: document.getElementById("task-xp-input"),
      taskCoinsInput: document.getElementById("task-coins-input"),
      taskDaysPicker: document.getElementById("task-days-picker"),
      manageTaskList: document.getElementById("manage-task-list"),

      rewardFormTitle: document.getElementById("reward-form-title"),
      btnCancelEditReward: document.getElementById("btn-cancel-edit-reward"),
      formReward: document.getElementById("form-reward"),
      editRewardId: document.getElementById("edit-reward-id"),
      rewardNameInput: document.getElementById("reward-name-input"),
      rewardCostInput: document.getElementById("reward-cost-input"),
      manageRewardList: document.getElementById("manage-reward-list"),

      prefDarkmodeToggle: document.getElementById("pref-darkmode-toggle"),
      prefSoundToggle: document.getElementById("pref-sound-toggle"),
      prefFontSelect: document.getElementById("pref-font-select"),
      btnLockParent: document.getElementById("btn-lock-parent"),
      settingsParentLockedNote: document.getElementById("settings-parent-locked-note"),
      settingsParentControls: document.getElementById("settings-parent-controls"),
      btnUnlockFromSettings: document.getElementById("btn-unlock-from-settings"),
      formProfile: document.getElementById("form-profile"),
      inputChildName: document.getElementById("input-child-name"),
      formChangePin: document.getElementById("form-change-pin"),
      inputNewPin: document.getElementById("input-new-pin"),
      btnExportJson: document.getElementById("btn-export-json"),
      btnExportProgressJson: document.getElementById("btn-export-progress-json"),
      btnImportJson: document.getElementById("btn-import-json"),
      inputImportJson: document.getElementById("input-import-json"),
      btnResetProgress: document.getElementById("btn-reset-progress"),
      btnResetAll: document.getElementById("btn-reset-all"),

      toastContainer: document.getElementById("toast-container")
    };

    function buildCharacterSVG(level) {
      const hasScarf = level >= 3;
      const hasHeadband = level >= 5;
      const hasWings = level >= 8;
      const hasCrown = level >= 8;
      const isMaster = level >= 12;

      return `
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          ${hasWings ? `
            <path d="M16 44 C6 36, 6 52, 18 54" fill="#ccfbf1" stroke="#0f766e" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M64 44 C74 36, 74 52, 62 54" fill="#ccfbf1" stroke="#0f766e" stroke-width="1.8" stroke-linecap="round"/>
          ` : ""}
          ${isMaster ? `
            <path d="M22 48 L14 70 L66 70 L58 48 Z" fill="#99f6e4" stroke="#0f766e" stroke-width="1.8" stroke-linejoin="round"/>
          ` : ""}
          ${hasCrown ? `
            <path d="M28 20 L32 10 L40 16 L48 10 L52 20 Z" fill="#ccfbf1" stroke="#0f766e" stroke-width="1.8" stroke-linejoin="round"/>
          ` : `
            <path d="M40 20 V11" stroke="#0f766e" stroke-width="2" stroke-linecap="round"/>
            <path d="M40 13 C45 7, 52 10, 46 16 C43 18, 40 15, 40 13 Z" fill="#99f6e4" stroke="#0f766e" stroke-width="1.8"/>
            ${hasScarf ? `<path d="M40 13 C35 7, 28 10, 34 16 C37 18, 40 15, 40 13 Z" fill="#99f6e4" stroke="#0f766e" stroke-width="1.8"/>` : ""}
          `}
          <rect x="20" y="20" width="40" height="44" rx="18" fill="#ffffff" stroke="#1c1917" stroke-width="2"/>
          ${hasHeadband ? `
            <rect x="20" y="26" width="40" height="6" fill="#0f766e"/>
            <polygon points="40,24 42,28 46,28 43,30 44,34 40,32 36,34 37,30 34,28 38,28" fill="#ffffff"/>
          ` : ""}
          <circle cx="32" cy="39" r="2.6" fill="#1c1917"/>
          <circle cx="48" cy="39" r="2.6" fill="#1c1917"/>
          <path d="M35 46 Q40 50 45 46" stroke="#1c1917" stroke-width="2" stroke-linecap="round" fill="none"/>
          ${hasScarf ? `
            <path d="M22 52 Q40 58 58 52 L56 58 Q40 63 24 58 Z" fill="#0f766e"/>
          ` : ""}
          ${isMaster ? `
            <circle cx="40" cy="61" r="4" fill="#ffffff" stroke="#0f766e" stroke-width="1.5"/>
          ` : ""}
          <path d="M31 64 V70" stroke="#1c1917" stroke-width="2" stroke-linecap="round"/>
          <path d="M49 64 V70" stroke="#1c1917" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }

    function applyThemeAndFont() {
      document.documentElement.setAttribute("data-theme", state.darkMode ? "dark" : "light");
      const fontKey = VALID_FONTS.includes(state.fontStyle) ? state.fontStyle : "sans";
      document.documentElement.setAttribute("data-font", fontKey);
    }

    function updateClockDisplay(wib) {
      el.wibClock.textContent = wib.timeFormatted;
      el.wibDate.textContent = wib.dateFormatted;
      el.resetCountdown.textContent = wib.countdownFormatted;
    }

    function updateClockWarningUI(show) {
      if (show) {
        el.clockWarning.classList.remove("hidden");
        el.maxDateInfo.textContent = state.meta.maxDateWIB || "-";
      } else {
        el.clockWarning.classList.add("hidden");
      }
    }

    function checkTimeAndReset(isLiveTick) {
      const wib = clock.now();

      if (!state.meta) {
        state.meta = {
          lastActiveDateWIB: wib.dateKey,
          maxDateWIB: wib.dateKey,
          maxTimestampMs: wib.epochMs
        };
      }

      const dateRolledBack = wib.dateKey < state.meta.maxDateWIB;
      const timeRolledBack = wib.epochMs < state.meta.maxTimestampMs - 60000;

      if (dateRolledBack || timeRolledBack) {
        isClockTampered = true;
        updateClockWarningUI(true);
        updateClockDisplay(wib);
        return;
      }

      if (isClockTampered) {
        isClockTampered = false;
        updateClockWarningUI(false);
      }

      state.meta.maxTimestampMs = Math.max(state.meta.maxTimestampMs, wib.epochMs);
      if (wib.dateKey > state.meta.maxDateWIB) {
        state.meta.maxDateWIB = wib.dateKey;
      }

      if (wib.dateKey > state.meta.lastActiveDateWIB) {
        domain.ensureDayRecord(state, wib.dateKey);
        domain.recalculateStreak(state, wib.dateKey);
        domain.pruneOldRecords(state, wib.dateKey);
        state.meta.lastActiveDateWIB = wib.dateKey;
        wasTodayStreakAlive = false;
        pendingStreakCelebration = false;
        storage.save(state);
        renderAll();

        if (isLiveTick) {
          showToast("Hari baru WIB dimulai, daftar tugas siap dikerjakan");
        }
      } else {
        domain.ensureDayRecord(state, wib.dateKey);
      }

      updateClockDisplay(wib);
    }

    // ==========================================
    // AKSI ANAK & ORANG TUA
    // ==========================================
    function markTaskDoneByChild(taskId) {
      if (isClockTampered) {
        showToast("Sesuaikan tanggal perangkat terlebih dahulu");
        return;
      }
      const todayKey = clock.now().dateKey;
      domain.ensureDayRecord(state, todayKey);
      const task = state.dailyRecords[todayKey].tasks.find((t) => t.taskId === taskId);
      if (!task) return;

      if (task.status === "pending" || task.status === "rejected") {
        task.status = "waiting";
        storage.save(state);
        renderAll();
        showToast("Tugas dikirim untuk diperiksa orang tua");
      }
    }

    function cancelWaitingTask(taskId) {
      const todayKey = clock.now().dateKey;
      const rec = state.dailyRecords[todayKey];
      if (!rec) return;
      const task = rec.tasks.find((t) => t.taskId === taskId);
      if (!task || task.status !== "waiting") return;
      task.status = "pending";
      storage.save(state);
      renderAll();
    }

    function approveTask(dateKey, taskId) {
      const wib = clock.now();
      if (isClockTampered || wib.dateKey < state.meta.maxDateWIB) {
        showToast("Tidak dapat menyetujui saat tanggal perangkat mundur");
        return;
      }

      const rec = state.dailyRecords[dateKey];
      if (!rec) return;
      const task = rec.tasks.find((t) => t.taskId === taskId);
      if (!task || task.status !== "waiting") return;

      const oldLevel = getLevelInfo(state.child.totalXP).level;
      task.status = "approved";

      if (!task.rewarded) {
        task.rewarded = true;
        state.child.totalXP += Number(task.xp) || 0;
        state.child.coins += Number(task.coins) || 0;
      }

      domain.recalculateStreak(state, wib.dateKey);
      storage.save(state);
      renderAll();

      const newLevel = getLevelInfo(state.child.totalXP).level;
      if (newLevel > oldLevel) {
        triggerLevelUpCelebration(newLevel);
      } else {
        showToast(`Disetujui: +${task.xp} XP dan +${task.coins} koin`);
      }
    }

    function rejectTask(dateKey, taskId) {
      const rec = state.dailyRecords[dateKey];
      if (!rec) return;
      const task = rec.tasks.find((t) => t.taskId === taskId);
      if (!task || task.status !== "waiting") return;

      task.status = "rejected";
      storage.save(state);
      renderAll();
      showToast("Dikembalikan untuk dicoba lagi pelan-pelan");
    }

    function approveAllWaiting() {
      const wib = clock.now();
      if (isClockTampered) {
        showToast("Sesuaikan tanggal perangkat terlebih dahulu");
        return;
      }
      const oldLevel = getLevelInfo(state.child.totalXP).level;
      let count = 0;

      Object.keys(state.dailyRecords)
        .sort()
        .forEach((dateKey) => {
          state.dailyRecords[dateKey].tasks.forEach((task) => {
            if (task.status === "waiting") {
              task.status = "approved";
              if (!task.rewarded) {
                task.rewarded = true;
                state.child.totalXP += Number(task.xp) || 0;
                state.child.coins += Number(task.coins) || 0;
              }
              count += 1;
            }
          });
        });

      if (count === 0) return;
      domain.recalculateStreak(state, wib.dateKey);
      storage.save(state);
      renderAll();

      const newLevel = getLevelInfo(state.child.totalXP).level;
      if (newLevel > oldLevel) {
        triggerLevelUpCelebration(newLevel);
      } else {
        showToast(`${count} tugas disetujui`);
      }
    }

    function getAvailableCoinsForChild() {
      const pendingCost = (state.redemptions || [])
        .filter((r) => r.status === "waiting")
        .reduce((sum, r) => sum + (Number(r.cost) || 0), 0);
      return Math.max(0, state.child.coins - pendingCost);
    }

    function requestRewardRedemption(rewardId) {
      if (isClockTampered) {
        showToast("Sesuaikan tanggal perangkat terlebih dahulu");
        return;
      }
      const reward = state.rewards.find((r) => r.id === rewardId);
      if (!reward) return;

      const available = getAvailableCoinsForChild();
      if (available < reward.cost) {
        showToast("Koin belum cukup, kumpulkan lagi dari tugas");
        return;
      }

      state.redemptions.unshift({
        id: "red-" + Date.now(),
        rewardName: reward.name,
        cost: reward.cost,
        dateKey: clock.now().dateKey,
        status: "waiting"
      });
      storage.save(state);
      renderAll();
      showToast("Permintaan hadiah dikirim ke orang tua");
    }

    function approveRedemption(redemptionId) {
      const req = state.redemptions.find((r) => r.id === redemptionId);
      if (!req || req.status !== "waiting") return;

      if (state.child.coins < req.cost) {
        showToast("Koin anak tidak mencukupi");
        req.status = "rejected";
        storage.save(state);
        renderAll();
        return;
      }

      state.child.coins = Math.max(0, state.child.coins - req.cost);
      req.status = "approved";
      storage.save(state);
      renderAll();
      showToast(`Hadiah "${req.rewardName}" disetujui`);
    }

    function rejectRedemption(redemptionId) {
      const req = state.redemptions.find((r) => r.id === redemptionId);
      if (!req || req.status !== "waiting") return;
      req.status = "rejected";
      storage.save(state);
      renderAll();
      showToast("Penukaran hadiah belum disetujui kali ini");
    }

    // ==========================================
    // RENDER NAVIGASI, SIDEBAR & ANIMASI MENU
    // ==========================================
    function renderThemeSoundFontUI() {
      const isDark = Boolean(state.darkMode);
      el.btnThemeToggle.setAttribute("aria-pressed", String(isDark));
      el.themeLabel.textContent = isDark ? "Terang" : "Gelap";
      el.themeIconSlot.innerHTML = isDark
        ? `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`
        : `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

      const isSound = Boolean(state.soundEnabled);
      el.btnSoundToggle.setAttribute("aria-pressed", String(isSound));
      el.soundLabel.textContent = isSound ? "Suara" : "Senyap";
      el.soundIconSlot.innerHTML = isSound
        ? `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`
        : `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;

      el.prefDarkmodeToggle.classList.toggle("active", isDark);
      el.prefDarkmodeToggle.setAttribute("aria-pressed", String(isDark));
      el.prefSoundToggle.classList.toggle("active", isSound);
      el.prefSoundToggle.setAttribute("aria-pressed", String(isSound));
      el.prefFontSelect.value = VALID_FONTS.includes(state.fontStyle) ? state.fontStyle : "sans";
    }

    function renderSidebarMeta() {
      const lvl = getLevelInfo(state.child.totalXP);
      el.sidebarAvatar.innerHTML = buildCharacterSVG(lvl.level);
      el.sidebarChildName.textContent = state.child.name;
      el.sidebarChildLevel.textContent = `Level ${lvl.level}`;

      el.sidebarLockIndicator.classList.toggle("unlocked", isParentUnlocked);
      el.sidebarLockIndicator.title = isParentUnlocked ? "Menu orang tua terbuka" : "Menu orang tua terkunci";

      let waitingCount = 0;
      Object.keys(state.dailyRecords || {}).forEach((dk) => {
        waitingCount += state.dailyRecords[dk].tasks.filter((t) => t.status === "waiting").length;
      });
      waitingCount += (state.redemptions || []).filter((r) => r.status === "waiting").length;

      if (waitingCount > 0) {
        el.badgeWaitingCount.textContent = waitingCount;
        el.badgeWaitingCount.classList.remove("hidden");
      } else {
        el.badgeWaitingCount.classList.add("hidden");
      }

      el.navItems.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.page === currentPage);
      });
      el.topbarBreadcrumb.textContent = PAGE_BREADCRUMBS[currentPage] || "Tugas Harianku";
    }

    function showActivePage() {
      const allPages = [
        el.pageTugas,
        el.pageToko,
        el.pageBagikan,
        el.pagePinGate,
        el.pagePersetujuan,
        el.pageAnalisis,
        el.pageKelola,
        el.pagePengaturan
      ];
      allPages.forEach((p) => p.classList.add("hidden"));

      let activeSection = null;
      let resolvedKey = currentPage;

      if (PARENT_PAGES.includes(currentPage) && !isParentUnlocked) {
        pendingTargetPage = currentPage;
        el.pinError.classList.add("hidden");
        el.pinInput.value = "";
        activeSection = el.pagePinGate;
        resolvedKey = "pin-gate";
      } else if (currentPage === "tugas") activeSection = el.pageTugas;
      else if (currentPage === "toko") activeSection = el.pageToko;
      else if (currentPage === "bagikan") activeSection = el.pageBagikan;
      else if (currentPage === "persetujuan") activeSection = el.pagePersetujuan;
      else if (currentPage === "analisis") activeSection = el.pageAnalisis;
      else if (currentPage === "kelola") activeSection = el.pageKelola;
      else if (currentPage === "pengaturan") activeSection = el.pagePengaturan;

      if (activeSection) {
        activeSection.classList.remove("hidden");
        if (lastRenderedPage !== resolvedKey) {
          activeSection.classList.remove("page-enter");
          void activeSection.offsetWidth;
          activeSection.classList.add("page-enter");
          lastRenderedPage = resolvedKey;
        }
      }
    }

    function isMobileViewport() {
      return window.innerWidth <= 960;
    }

    function syncSidebarAria() {
      const isOpen = isMobileViewport()
        ? el.sidebar.classList.contains("open")
        : !el.appShell.classList.contains("sidebar-collapsed");
      el.btnOpenSidebar.setAttribute("aria-expanded", String(isOpen));
    }

    function toggleSidebar() {
      if (isMobileViewport()) {
        const willOpen = !el.sidebar.classList.contains("open");
        if (willOpen) {
          el.sidebar.classList.add("open");
          el.sidebarBackdrop.classList.add("visible");
        } else {
          el.sidebar.classList.remove("open");
          el.sidebarBackdrop.classList.remove("visible");
        }
      } else {
        el.appShell.classList.toggle("sidebar-collapsed");
      }
      syncSidebarAria();
    }

    function closeSidebar() {
      if (isMobileViewport()) {
        el.sidebar.classList.remove("open");
        el.sidebarBackdrop.classList.remove("visible");
      } else {
        el.appShell.classList.add("sidebar-collapsed");
      }
      syncSidebarAria();
    }

    function navigateTo(page) {
      currentPage = page;
      if (!PARENT_PAGES.includes(page) && page !== "pengaturan") {
        pendingTargetPage = null;
      }
      if (isMobileViewport()) {
        closeSidebar();
      }
      renderAll();
    }

    // ==========================================
    // RENDER HALAMAN ANAK, STREAK, TOKO & BAGIKAN
    // ==========================================
    function animateStreakNumber(targetDays) {
      if (streakAnimTimer) {
        clearInterval(streakAnimTimer);
        streakAnimTimer = null;
      }
      if (targetDays <= 1) {
        el.childStreak.textContent = `${targetDays} hari`;
        return;
      }
      let current = 0;
      const stepMs = Math.max(35, Math.floor(380 / targetDays));
      el.childStreak.textContent = "0 hari";
      streakAnimTimer = setInterval(() => {
        current += 1;
        el.childStreak.textContent = `${current} hari`;
        if (current >= targetDays) {
          clearInterval(streakAnimTimer);
          streakAnimTimer = null;
        }
      }, stepMs);
    }

    function renderStreakStatus(todayKey) {
      const isAliveToday = domain.isStreakDayEarned(state, todayKey) && state.streak.current > 0;

      if (isAliveToday) {
        if (!wasTodayStreakAlive) {
          pendingStreakCelebration = true;
        }
        wasTodayStreakAlive = true;

        el.streakTile.classList.remove("streak-inactive");
        el.streakTile.classList.add("streak-active");
        el.streakStatusText.textContent = `Hidup ${state.streak.current} hari berturut-turut`;

        if (pendingStreakCelebration && currentPage === "tugas") {
          pendingStreakCelebration = false;
          el.streakTile.classList.remove("streak-animate");
          void el.streakTile.offsetWidth;
          el.streakTile.classList.add("streak-animate");
          animateStreakNumber(state.streak.current);
        } else {
          el.childStreak.textContent = `${state.streak.current} hari`;
        }
      } else {
        wasTodayStreakAlive = false;
        pendingStreakCelebration = false;
        el.streakTile.classList.remove("streak-active", "streak-animate");
        el.streakTile.classList.add("streak-inactive");
        el.childStreak.textContent = `${state.streak.current} hari`;
        el.streakStatusText.textContent =
          state.streak.current > 0
            ? "Selesaikan min. 1 tugas hari ini agar menyala"
            : "Selesaikan minimal 1 tugas hari ini";
      }
    }

    function renderHeroAndBadges() {
      const todayKey = clock.now().dateKey;
      const lvl = getLevelInfo(state.child.totalXP);

      el.characterStage.innerHTML = buildCharacterSVG(lvl.level);
      el.childName.textContent = state.child.name;
      el.childLevelBadge.textContent = `Level ${lvl.level}`;
      el.childRankTitle.textContent = lvl.rankTitle;
      el.xpText.textContent = `${lvl.xpInLevel} / ${lvl.xpNeeded} XP`;
      el.xpBarFill.style.width = `${lvl.xpInLevel}%`;
      el.xpTrack.setAttribute("aria-valuenow", String(lvl.xpInLevel));
      el.childCoins.textContent = state.child.coins;

      renderStreakStatus(todayKey);

      const todayRec = state.dailyRecords[todayKey] || { tasks: [] };
      const approvedCount = todayRec.tasks.filter((t) => t.status === "approved").length;
      el.todayProgressText.textContent = `${approvedCount} / ${todayRec.tasks.length}`;

      const bestStreak = Math.max(state.streak.current || 0, state.streak.best || 0);
      el.streakBadges.innerHTML = "";
      STREAK_BADGES.forEach((b) => {
        const unlocked = bestStreak >= b.days;
        const chip = document.createElement("span");
        chip.className = `badge-chip ${unlocked ? "unlocked" : ""}`;
        chip.innerHTML = `
          <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="6"></circle>
            <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"></path>
          </svg>
          <span>${b.label}</span>
        `;
        el.streakBadges.appendChild(chip);
      });
    }

    function renderChildTasks() {
      const todayKey = clock.now().dateKey;
      domain.ensureDayRecord(state, todayKey);
      const todayTasks = state.dailyRecords[todayKey].tasks;

      let pastWaitingCount = 0;
      Object.keys(state.dailyRecords).forEach((dk) => {
        if (dk < todayKey) {
          pastWaitingCount += state.dailyRecords[dk].tasks.filter((t) => t.status === "waiting").length;
        }
      });

      if (pastWaitingCount > 0) {
        el.childCarryoverNote.classList.remove("hidden");
        el.childCarryoverNote.textContent = `Ada ${pastWaitingCount} tugas dari hari sebelumnya yang masih menunggu persetujuan orang tua.`;
      } else {
        el.childCarryoverNote.classList.add("hidden");
      }

      const approvedToday = todayTasks.filter((t) => t.status === "approved").length;
      if (todayTasks.length > 0 && approvedToday === todayTasks.length) {
        el.encouragementBanner.textContent = "Semua tugas hari ini sudah disetujui";
      } else if (approvedToday > 0) {
        el.encouragementBanner.textContent = "Streak hari ini sudah menyala, lanjutkan satu per satu";
      } else {
        el.encouragementBanner.textContent = "Langkah kecil setiap hari menjaga kebiasaan tetap hidup";
      }

      const periods = [
        { key: "pagi", box: el.tasksPagi, count: el.countPagi },
        { key: "siang", box: el.tasksSiang, count: el.countSiang },
        { key: "malam", box: el.tasksMalam, count: el.countMalam }
      ];

      periods.forEach(({ key, box, count }) => {
        const list = todayTasks.filter((t) => t.period === key);
        const done = list.filter((t) => t.status === "approved").length;
        count.textContent = `${done}/${list.length}`;
        box.innerHTML = "";

        if (list.length === 0) {
          box.innerHTML = `<p class="empty-box">Tidak ada tugas hari ini</p>`;
          return;
        }

        list.forEach((task) => {
          const card = document.createElement("div");
          card.className = `task-card ${task.status === "approved" ? "is-approved" : ""}`;

          let statusClass = "";
          let statusLabel = "Belum dikerjakan";
          if (task.status === "waiting") {
            statusClass = "waiting";
            statusLabel = "Menunggu persetujuan";
          } else if (task.status === "approved") {
            statusClass = "approved";
            statusLabel = "Disetujui";
          } else if (task.status === "rejected") {
            statusLabel = "Coba lagi pelan-pelan";
          }

          card.innerHTML = `
            <div class="task-name">${escapeHTML(task.title)}</div>
            <div class="task-rewards mono-num">
              <span>+${task.xp} XP</span>
              <span>+${task.coins} koin</span>
            </div>
            <div class="task-bottom">
              <span class="status-tag ${statusClass}">${statusLabel}</span>
              <div class="task-btn-slot"></div>
            </div>
          `;

          const slot = card.querySelector(".task-btn-slot");
          if (task.status === "pending" || task.status === "rejected") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-primary btn-sm";
            btn.textContent = "Sudah selesai";
            btn.addEventListener("click", () => markTaskDoneByChild(task.taskId));
            slot.appendChild(btn);
          } else if (task.status === "waiting") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-neutral btn-sm";
            btn.textContent = "Batalkan";
            btn.addEventListener("click", () => cancelWaitingTask(task.taskId));
            slot.appendChild(btn);
          }

          box.appendChild(card);
        });
      });
    }

    function renderChildShop() {
      const availableCoins = getAvailableCoinsForChild();
      el.shopAvailableCoins.textContent = `${availableCoins} koin`;
      el.childRewardShop.innerHTML = "";

      if (state.rewards.length === 0) {
        el.childRewardShop.innerHTML = `<p class="empty-box">Belum ada hadiah tersedia</p>`;
      } else {
        state.rewards.forEach((reward) => {
          const card = document.createElement("div");
          card.className = "reward-card";
          card.innerHTML = `
            <div>
              <div class="reward-title">${escapeHTML(reward.name)}</div>
              <div class="reward-cost mono-num">${reward.cost} koin</div>
            </div>
          `;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn btn-primary btn-full";
          btn.textContent = "Tukar koin";
          btn.disabled = availableCoins < reward.cost || isClockTampered;
          btn.addEventListener("click", () => requestRewardRedemption(reward.id));
          card.appendChild(btn);
          el.childRewardShop.appendChild(card);
        });
      }

      el.childRedemptionHistory.innerHTML = "";
      const recentRedemptions = (state.redemptions || []).slice(0, 8);
      if (recentRedemptions.length === 0) {
        el.childRedemptionHistory.innerHTML = `<p class="empty-box">Belum ada riwayat penukaran hadiah</p>`;
      } else {
        const todayKey = clock.now().dateKey;
        recentRedemptions.forEach((req) => {
          const row = document.createElement("div");
          row.className = "row-item";
          let statusLabel = "Menunggu persetujuan";
          let statusCls = "waiting";
          if (req.status === "approved") {
            statusLabel = "Disetujui";
            statusCls = "approved";
          } else if (req.status === "rejected") {
            statusLabel = "Belum disetujui";
            statusCls = "";
          }
          row.innerHTML = `
            <div>
              <strong>${escapeHTML(req.rewardName)}</strong>
              <div class="muted-text mono-num">${req.cost} koin • ${clock.formatShortDate(req.dateKey, todayKey)}</div>
            </div>
            <span class="status-tag ${statusCls}">${statusLabel}</span>
          `;
          el.childRedemptionHistory.appendChild(row);
        });
      }
    }

    function getActiveShareQuote() {
      if (el.shareQuoteSelect.value === "custom") {
        const custom = el.shareQuoteInput.value.trim();
        return custom || "Terus berlatih menjaga kebiasaan baik setiap hari.";
      }
      return el.shareQuoteSelect.value;
    }

    function getShareCardSnapshot() {
      const wib = clock.now();
      const lvl = getLevelInfo(state.child.totalXP);
      const todayRec = state.dailyRecords[wib.dateKey] || { tasks: [] };
      const approvedToday = todayRec.tasks.filter((t) => t.status === "approved").length;
      const streakActive = domain.isStreakDayEarned(state, wib.dateKey) && state.streak.current > 0;

      return {
        dateKey: wib.dateKey,
        dateText: wib.dateFormatted,
        name: state.child.name,
        level: lvl.level,
        rankTitle: lvl.rankTitle,
        streakDays: state.streak.current || 0,
        streakActive,
        totalXP: state.child.totalXP,
        coins: state.child.coins,
        todayText: `${approvedToday} / ${todayRec.tasks.length}`,
        quote: getActiveShareQuote(),
        isDark: shareCardDark
      };
    }

    function renderSharePage() {
      const data = getShareCardSnapshot();

      el.shareCardPreview.classList.toggle("share-card-dark", data.isDark);
      el.shareCardThemeToggle.classList.toggle("active", data.isDark);
      el.shareCardThemeToggle.setAttribute("aria-pressed", String(data.isDark));

      el.shareCardDate.textContent = data.dateText;
      el.shareCardAvatar.innerHTML = buildCharacterSVG(data.level);
      el.shareCardName.textContent = data.name;
      el.shareCardLevel.textContent = `Level ${data.level} • ${data.rankTitle}`;

      el.shareStreakPill.classList.toggle("active", data.streakActive);
      el.shareCardStreak.textContent = `${data.streakDays} hari streak`;

      el.shareCardQuote.textContent = data.quote;
      el.shareCardXp.textContent = `${data.totalXP} XP`;
      el.shareCardCoins.textContent = String(data.coins);
      el.shareCardToday.textContent = data.todayText;
    }

    // ==========================================
    // RENDER HALAMAN ORANG TUA: PERSETUJUAN & KELOLA
    // ==========================================
    function renderApprovalPage() {
      if (!isParentUnlocked) return;
      const todayKey = clock.now().dateKey;

      const waitingItems = [];
      Object.keys(state.dailyRecords)
        .sort()
        .reverse()
        .forEach((dk) => {
          state.dailyRecords[dk].tasks.forEach((t) => {
            if (t.status === "waiting") {
              waitingItems.push({ dateKey: dk, task: t });
            }
          });
        });

      el.approvalList.innerHTML = "";
      if (waitingItems.length === 0) {
        el.approvalEmpty.classList.remove("hidden");
        el.btnApproveAll.classList.add("hidden");
      } else {
        el.approvalEmpty.classList.add("hidden");
        el.btnApproveAll.classList.remove("hidden");

        waitingItems.forEach(({ dateKey, task }) => {
          const periodLabel = task.period.charAt(0).toUpperCase() + task.period.slice(1);
          const row = document.createElement("div");
          row.className = "row-item";
          row.innerHTML = `
            <div>
              <strong>${escapeHTML(task.title)}</strong>
              <div class="muted-text mono-num">${clock.formatShortDate(dateKey, todayKey)} • ${periodLabel} • +${task.xp} XP • +${task.coins} koin</div>
            </div>
            <div class="row-actions"></div>
          `;
          const actions = row.querySelector(".row-actions");

          const btnOk = document.createElement("button");
          btnOk.type = "button";
          btnOk.className = "btn btn-primary btn-sm";
          btnOk.textContent = "Setujui";
          btnOk.addEventListener("click", () => approveTask(dateKey, task.taskId));

          const btnNo = document.createElement("button");
          btnNo.type = "button";
          btnNo.className = "btn btn-neutral btn-sm";
          btnNo.textContent = "Tolak";
          btnNo.addEventListener("click", () => rejectTask(dateKey, task.taskId));

          actions.appendChild(btnOk);
          actions.appendChild(btnNo);
          el.approvalList.appendChild(row);
        });
      }

      const waitingRedemptions = (state.redemptions || []).filter((r) => r.status === "waiting");
      el.redemptionApprovalList.innerHTML = "";
      if (waitingRedemptions.length === 0) {
        el.redemptionApprovalEmpty.classList.remove("hidden");
      } else {
        el.redemptionApprovalEmpty.classList.add("hidden");
        waitingRedemptions.forEach((req) => {
          const row = document.createElement("div");
          row.className = "row-item";
          row.innerHTML = `
            <div>
              <strong>${escapeHTML(req.rewardName)}</strong>
              <div class="muted-text mono-num">${req.cost} koin • ${clock.formatShortDate(req.dateKey, todayKey)}</div>
            </div>
            <div class="row-actions"></div>
          `;
          const actions = row.querySelector(".row-actions");

          const btnOk = document.createElement("button");
          btnOk.type = "button";
          btnOk.className = "btn btn-primary btn-sm";
          btnOk.textContent = "Setujui";
          btnOk.addEventListener("click", () => approveRedemption(req.id));

          const btnNo = document.createElement("button");
          btnNo.type = "button";
          btnNo.className = "btn btn-neutral btn-sm";
          btnNo.textContent = "Tolak";
          btnNo.addEventListener("click", () => rejectRedemption(req.id));

          actions.appendChild(btnOk);
          actions.appendChild(btnNo);
          el.redemptionApprovalList.appendChild(row);
        });
      }
    }

    function renderTaskDaysPicker() {
      el.taskDaysPicker.innerHTML = "";
      DAY_SHORT.forEach((label, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `day-btn ${selectedTaskDays.includes(idx) ? "selected" : ""}`;
        btn.textContent = label;
        btn.addEventListener("click", () => {
          if (selectedTaskDays.includes(idx)) {
            if (selectedTaskDays.length > 1) {
              selectedTaskDays = selectedTaskDays.filter((d) => d !== idx);
            }
          } else {
            selectedTaskDays.push(idx);
            selectedTaskDays.sort((a, b) => a - b);
          }
          renderTaskDaysPicker();
        });
        el.taskDaysPicker.appendChild(btn);
      });
    }

    function renderManagePage() {
      if (!isParentUnlocked) return;

      el.manageTaskList.innerHTML = "";
      if (state.taskTemplates.length === 0) {
        el.manageTaskList.innerHTML = `<p class="empty-box">Belum ada tugas terdaftar</p>`;
      } else {
        state.taskTemplates.forEach((tpl) => {
          const periodLabel = tpl.period.charAt(0).toUpperCase() + tpl.period.slice(1);
          const daysLabel = tpl.days.length === 7 ? "Setiap hari" : tpl.days.map((d) => DAY_SHORT[d]).join(", ");
          const row = document.createElement("div");
          row.className = "row-item";
          row.innerHTML = `
            <div>
              <strong>${escapeHTML(tpl.title)}</strong>
              <div class="muted-text mono-num">${periodLabel} • ${daysLabel} • +${tpl.xp} XP • +${tpl.coins} koin</div>
            </div>
            <div class="row-actions"></div>
          `;
          const actions = row.querySelector(".row-actions");

          const btnEdit = document.createElement("button");
          btnEdit.type = "button";
          btnEdit.className = "btn btn-neutral btn-sm";
          btnEdit.textContent = "Ubah";
          btnEdit.addEventListener("click", () => startEditTask(tpl));

          const btnDel = document.createElement("button");
          btnDel.type = "button";
          btnDel.className = "btn btn-neutral btn-sm";
          btnDel.textContent = "Hapus";
          btnDel.addEventListener("click", () => deleteTaskTemplate(tpl.id));

          actions.appendChild(btnEdit);
          actions.appendChild(btnDel);
          el.manageTaskList.appendChild(row);
        });
      }

      el.manageRewardList.innerHTML = "";
      if (state.rewards.length === 0) {
        el.manageRewardList.innerHTML = `<p class="empty-box">Belum ada hadiah</p>`;
      } else {
        state.rewards.forEach((rew) => {
          const row = document.createElement("div");
          row.className = "row-item";
          row.innerHTML = `
            <div>
              <strong>${escapeHTML(rew.name)}</strong>
              <div class="muted-text mono-num">${rew.cost} koin</div>
            </div>
            <div class="row-actions"></div>
          `;
          const actions = row.querySelector(".row-actions");

          const btnEdit = document.createElement("button");
          btnEdit.type = "button";
          btnEdit.className = "btn btn-neutral btn-sm";
          btnEdit.textContent = "Ubah";
          btnEdit.addEventListener("click", () => startEditReward(rew));

          const btnDel = document.createElement("button");
          btnDel.type = "button";
          btnDel.className = "btn btn-neutral btn-sm";
          btnDel.textContent = "Hapus";
          btnDel.addEventListener("click", () => deleteReward(rew.id));

          actions.appendChild(btnEdit);
          actions.appendChild(btnDel);
          el.manageRewardList.appendChild(row);
        });
      }

      renderTaskDaysPicker();
    }

    // ==========================================
    // ANALISIS, GRAFIK GARIS 2 VERSI, TABEL & MODAL DETAIL
    // ==========================================
    function renderInlineChartDayDetail(dateKey) {
      const info = analytics.getDayTaskBreakdown(state, dateKey);
      const doneText = info.doneTasks.length
        ? info.doneTasks.map((t) => t.title).join(", ")
        : "Belum ada tugas yang dikerjakan";
      const todoText = info.todoTasks.length
        ? info.todoTasks.map((t) => t.title).join(", ")
        : "Semua tugas sudah dikerjakan";

      el.chartDayDetail.innerHTML = `
        <div class="chart-detail-head">
          <strong>${escapeHTML(info.label)} (${info.dateKey})</strong>
          <button type="button" id="btn-open-chart-modal" class="btn btn-neutral btn-sm">Lihat rincian</button>
        </div>
        <div class="chart-detail-grid">
          <div class="chart-detail-col">
            <strong>Sudah dikerjakan (${info.doneTasks.length})</strong>
            <p>${escapeHTML(doneText)}</p>
          </div>
          <div class="chart-detail-col">
            <strong>Belum dikerjakan (${info.todoTasks.length})</strong>
            <p>${escapeHTML(todoText)}</p>
          </div>
        </div>
      `;

      const openBtn = document.getElementById("btn-open-chart-modal");
      if (openBtn) {
        openBtn.addEventListener("click", () => openDayDetailModal(dateKey));
      }
    }

    function openDayDetailModal(dateKey) {
      selectedDayKey = dateKey;
      const info = analytics.getDayTaskBreakdown(state, dateKey);

      el.dayDetailTitle.textContent = `${info.label} (${info.dateKey})`;
      el.dayDetailSummary.textContent = `${info.approvedCount} / ${info.totalCount} disetujui • +${info.xpEarned} XP • +${info.coinsEarned} koin`;
      el.dayDetailDoneCount.textContent = String(info.doneTasks.length);
      el.dayDetailTodoCount.textContent = String(info.todoTasks.length);

      el.dayDetailDoneList.innerHTML = "";
      if (info.doneTasks.length === 0) {
        el.dayDetailDoneList.innerHTML = `<li class="detail-list-empty">Tidak ada tugas yang dikerjakan pada hari ini</li>`;
      } else {
        info.doneTasks.forEach((t) => {
          const li = document.createElement("li");
          li.className = "detail-list-item";
          const statusText = t.status === "approved" ? "Disetujui" : "Menunggu";
          const statusCls = t.status === "approved" ? "approved" : "waiting";
          li.innerHTML = `
            <span>${escapeHTML(t.title)}</span>
            <span class="status-tag ${statusCls}">${statusText}</span>
          `;
          el.dayDetailDoneList.appendChild(li);
        });
      }

      el.dayDetailTodoList.innerHTML = "";
      if (info.todoTasks.length === 0) {
        el.dayDetailTodoList.innerHTML = `<li class="detail-list-empty">Tidak ada tugas yang tertinggal pada hari ini</li>`;
      } else {
        info.todoTasks.forEach((t) => {
          const li = document.createElement("li");
          li.className = "detail-list-item";
          const statusText = t.status === "rejected" ? "Coba lagi" : "Belum dikerjakan";
          li.innerHTML = `
            <span>${escapeHTML(t.title)}</span>
            <span class="status-tag">${statusText}</span>
          `;
          el.dayDetailTodoList.appendChild(li);
        });
      }

      el.analyticsTableBody.querySelectorAll("tr.clickable-row").forEach((tr) => {
        tr.classList.toggle("selected-row", tr.dataset.dateKey === dateKey);
      });

      el.dayDetailOverlay.classList.remove("hidden");
      el.btnCloseDayDetail.focus();
    }

    function closeDayDetailModal() {
      el.dayDetailOverlay.classList.add("hidden");
    }

    function renderLineChart(series) {
      const W = 640;
      const H = 240;
      const padL = 44;
      const padR = 20;
      const padT = 20;
      const padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const isPercent = analyticsMetric === "percent";
      // Versi 1: 0% - 100%; Versi 2: diukur jumlah tugas selesai (misal 5 -> tinggi 5 garis)
      const maxApproved = Math.max(5, ...series.map((d) => d.approved));
      const maxY = isPercent ? 100 : maxApproved;
      const gridSteps = isPercent ? 4 : (maxY <= 8 ? maxY : 5);

      const coords = series.map((item, idx) => {
        const x = series.length === 1 ? padL + plotW / 2 : padL + (idx / (series.length - 1)) * plotW;
        const val = isPercent ? item.percent : item.approved;
        const y = padT + plotH - (val / maxY) * plotH;
        return { x, y, val, item, idx };
      });

      let gridSVG = "";
      for (let step = 0; step <= gridSteps; step++) {
        const ratio = step / gridSteps;
        const yPos = padT + plotH - ratio * plotH;
        const tickVal = Math.round(maxY * ratio);
        const tickLabel = isPercent ? `${tickVal}%` : `${tickVal}`;
        gridSVG += `
          <line class="chart-grid-line" x1="${padL}" y1="${yPos}" x2="${W - padR}" y2="${yPos}" />
          <text class="chart-axis-text" x="${padL - 8}" y="${yPos + 4}" text-anchor="end">${tickLabel}</text>
        `;
      }

      const labelEvery = series.length <= 7 ? 1 : series.length <= 14 ? 2 : 5;
      let xLabelsSVG = "";
      coords.forEach((pt, idx) => {
        if (idx % labelEvery === 0 || idx === coords.length - 1) {
          xLabelsSVG += `<text class="chart-axis-text" x="${pt.x}" y="${H - 10}" text-anchor="middle">${pt.item.axisLabel}</text>`;
        }
      });

      const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      const baseY = (padT + plotH).toFixed(1);
      const areaPoints = `${coords[0].x.toFixed(1)},${baseY} ${linePoints} ${coords[coords.length - 1].x.toFixed(1)},${baseY}`;

      const radius = series.length > 14 ? 3.5 : 4.5;
      const activeIdx = selectedChartIndex !== null && selectedChartIndex < coords.length
        ? selectedChartIndex
        : coords.length - 1;

      let pointsSVG = "";
      coords.forEach((pt) => {
        const isActive = pt.idx === activeIdx;
        const pointLabel = `${pt.item.label}, ${pt.item.approved} dari ${pt.item.total} tugas (${pt.item.percent}%)`;
        pointsSVG += `
          <circle
            class="chart-point ${isActive ? "active" : ""}"
            cx="${pt.x.toFixed(1)}"
            cy="${pt.y.toFixed(1)}"
            r="${isActive ? radius + 1.5 : radius}"
            data-idx="${pt.idx}"
            tabindex="0"
            role="button"
            aria-label="${escapeHTML(pointLabel)}"
          />
        `;
      });

      el.lineChartContainer.innerHTML = `
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik garis perkembangan anak">
          ${gridSVG}
          ${xLabelsSVG}
          <polygon class="chart-area" points="${areaPoints}" />
          <polyline class="chart-line" points="${linePoints}" />
          ${pointsSVG}
        </svg>
      `;

      function highlightPoint(idx) {
        const d = series[idx];
        if (!d) return;
        selectedChartIndex = idx;
        el.chartTooltipBar.textContent = `${d.label} (${d.dateKey}) • ${d.approved}/${d.total} tugas selesai (${d.percent}%) • +${d.xp} XP`;
        el.lineChartContainer.querySelectorAll(".chart-point").forEach((c) => {
          const cIdx = parseInt(c.getAttribute("data-idx"), 10);
          c.classList.toggle("active", cIdx === idx);
          c.setAttribute("r", cIdx === idx ? String(radius + 1.5) : String(radius));
        });
        renderInlineChartDayDetail(d.dateKey);
      }

      highlightPoint(activeIdx);

      el.lineChartContainer.querySelectorAll(".chart-point").forEach((circle) => {
        const idx = parseInt(circle.getAttribute("data-idx"), 10);
        circle.addEventListener("mouseenter", () => highlightPoint(idx));
        circle.addEventListener("focus", () => highlightPoint(idx));
        circle.addEventListener("click", () => {
          highlightPoint(idx);
          openDayDetailModal(series[idx].dateKey);
        });
        circle.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            highlightPoint(idx);
            openDayDetailModal(series[idx].dateKey);
          }
        });
      });
    }

    function renderAnalyticsPage() {
      if (!isParentUnlocked) return;

      el.rangeButtons.forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.range) === analyticsRange);
      });
      el.metricButtons.forEach((b) => {
        b.classList.toggle("active", b.dataset.metric === analyticsMetric);
      });

      const series = analytics.collectSeries(state, analyticsRange);
      const lvl = getLevelInfo(state.child.totalXP);

      const totalApprovedPeriod = series.reduce((s, d) => s + d.approved, 0);
      const totalScheduledPeriod = series.reduce((s, d) => s + d.total, 0);
      const activeDays = series.filter((d) => d.isStreakActive).length;
      const consistencyPct = totalScheduledPeriod > 0
        ? Math.round((totalApprovedPeriod / totalScheduledPeriod) * 100)
        : 0;

      el.kpiTotalXp.textContent = `${state.child.totalXP} XP`;
      el.kpiLevelSub.textContent = `Level ${lvl.level} • ${lvl.rankTitle}`;
      el.kpiApprovedTasks.textContent = `${totalApprovedPeriod} / ${totalScheduledPeriod}`;
      el.kpiPeriodSub.textContent = `Dalam ${analyticsRange} hari`;
      el.kpiConsistency.textContent = `${consistencyPct}%`;
      el.kpiCompleteDays.textContent = `${activeDays} hari streak aktif`;
      el.kpiBestStreak.textContent = `${state.streak.best || 0} hari`;
      el.kpiCurrentStreak.textContent = `Saat ini: ${state.streak.current || 0} hari`;

      renderLineChart(series);
      el.progressReadingText.textContent = analytics.buildReadingSummary(state, series);

      const habits = analytics.getTopHabits(state, series);
      el.topHabitsList.innerHTML = "";
      if (habits.length === 0) {
        el.topHabitsList.innerHTML = `<p class="empty-box">Belum ada data kebiasaan</p>`;
      } else {
        habits.slice(0, 6).forEach((h) => {
          const item = document.createElement("div");
          item.className = "habit-item";
          item.innerHTML = `
            <div class="habit-head">
              <span>${escapeHTML(h.title)}</span>
              <strong>${h.pct}% (${h.done}/${h.total})</strong>
            </div>
            <div class="habit-track">
              <div class="habit-fill" style="width: ${h.pct}%"></div>
            </div>
          `;
          el.topHabitsList.appendChild(item);
        });
      }

      el.analyticsTableBody.innerHTML = "";
      [...series].reverse().forEach((d) => {
        const tr = document.createElement("tr");
        tr.className = `clickable-row ${selectedDayKey === d.dateKey ? "selected-row" : ""}`;
        tr.dataset.dateKey = d.dateKey;
        tr.tabIndex = 0;
        tr.setAttribute("role", "button");
        tr.setAttribute("aria-label", `Lihat rincian tugas ${d.label} (${d.dateKey})`);

        let statusLabel = "Tidak ada jadwal";
        let statusCls = "";
        if (d.total > 0) {
          if (d.isComplete) {
            statusLabel = "Lengkap";
            statusCls = "approved";
          } else if (d.approved > 0) {
            statusLabel = "Streak aktif";
            statusCls = "waiting";
          } else {
            statusLabel = "Belum selesai";
          }
        }

        tr.innerHTML = `
          <td><strong>${escapeHTML(d.label)}</strong> <span class="muted-text mono-num">(${d.dateKey})</span></td>
          <td class="num-col">${d.approved} / ${d.total}</td>
          <td class="num-col">${d.percent}%</td>
          <td class="num-col">+${d.xp} XP</td>
          <td class="num-col">+${d.coins}</td>
          <td><span class="status-tag ${statusCls}">${statusLabel}</span></td>
        `;

        tr.addEventListener("click", () => openDayDetailModal(d.dateKey));
        tr.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openDayDetailModal(d.dateKey);
          }
        });
        el.analyticsTableBody.appendChild(tr);
      });
    }

    function renderSettingsPage() {
      el.inputChildName.value = state.child.name;
      if (isParentUnlocked) {
        el.btnLockParent.classList.remove("hidden");
        el.settingsParentLockedNote.classList.add("hidden");
        el.settingsParentControls.classList.remove("hidden");
      } else {
        el.btnLockParent.classList.add("hidden");
        el.settingsParentLockedNote.classList.remove("hidden");
        el.settingsParentControls.classList.add("hidden");
      }
    }

    function renderAll() {
      applyThemeAndFont();
      renderThemeSoundFontUI();
      renderSidebarMeta();
      syncSidebarAria();
      showActivePage();

      renderHeroAndBadges();
      renderChildTasks();
      renderChildShop();
      renderSharePage();
      renderApprovalPage();
      renderAnalyticsPage();
      renderManagePage();
      renderSettingsPage();
    }

    // ==========================================
    // FORM EDIT, RESET PROGRES, TOAST & LEVEL UP
    // ==========================================
    function startEditTask(tpl) {
      el.editTaskId.value = tpl.id;
      el.taskTitleInput.value = tpl.title;
      el.taskPeriodInput.value = tpl.period;
      el.taskXpInput.value = tpl.xp;
      el.taskCoinsInput.value = tpl.coins;
      selectedTaskDays = [...tpl.days];
      el.taskFormTitle.textContent = "Ubah tugas";
      el.btnCancelEditTask.classList.remove("hidden");
      renderTaskDaysPicker();
      el.taskTitleInput.focus();
    }

    function resetTaskForm() {
      el.editTaskId.value = "";
      el.formTask.reset();
      el.taskXpInput.value = 15;
      el.taskCoinsInput.value = 5;
      selectedTaskDays = [...ALL_DAYS];
      el.taskFormTitle.textContent = "Tambah tugas";
      el.btnCancelEditTask.classList.add("hidden");
      renderTaskDaysPicker();
    }

    function deleteTaskTemplate(taskId) {
      if (el.editTaskId.value === taskId) {
        resetTaskForm();
      }
      state.taskTemplates = state.taskTemplates.filter((t) => t.id !== taskId);
      const todayKey = clock.now().dateKey;
      domain.syncTodayWithTemplates(state, todayKey);
      domain.recalculateStreak(state, todayKey);
      storage.save(state);
      renderAll();
      showToast("Tugas dihapus");
    }

    function startEditReward(rew) {
      el.editRewardId.value = rew.id;
      el.rewardNameInput.value = rew.name;
      el.rewardCostInput.value = rew.cost;
      el.rewardFormTitle.textContent = "Ubah hadiah";
      el.btnCancelEditReward.classList.remove("hidden");
      el.rewardNameInput.focus();
    }

    function resetRewardForm() {
      el.editRewardId.value = "";
      el.formReward.reset();
      el.rewardCostInput.value = 15;
      el.rewardFormTitle.textContent = "Atur daftar hadiah";
      el.btnCancelEditReward.classList.add("hidden");
    }

    function deleteReward(rewardId) {
      if (el.editRewardId.value === rewardId) {
        resetRewardForm();
      }
      state.rewards = state.rewards.filter((r) => r.id !== rewardId);
      storage.save(state);
      renderAll();
      showToast("Hadiah dihapus");
    }

    function resetChildProgress() {
      const ok = window.confirm(
        "Reset semua progres dan perkembangan anak (Level, XP, Koin, Streak, lencana, grafik, dan riwayat harian) ke 0? Daftar tugas, hadiah, nama anak, dan PIN tetap tersimpan."
      );
      if (!ok) return;

      const wib = clock.now();
      state.child.totalXP = 0;
      state.child.coins = 0;
      state.streak = { current: 0, best: 0 };
      state.dailyRecords = {};
      state.redemptions = [];
      state.meta = {
        lastActiveDateWIB: wib.dateKey,
        maxDateWIB: wib.dateKey,
        maxTimestampMs: wib.epochMs
      };
      domain.ensureDayRecord(state, wib.dateKey);

      wasTodayStreakAlive = false;
      pendingStreakCelebration = false;
      selectedChartIndex = null;
      selectedDayKey = null;

      storage.save(state);
      renderAll();
      showToast("Progres dan perkembangan anak direset");
    }

    function triggerLevelUpCelebration(newLevel) {
      el.levelupNum.textContent = newLevel;
      el.levelupCharacter.innerHTML = buildCharacterSVG(newLevel);
      el.levelupMessage.textContent = `Selamat ${state.child.name}, karaktermu berkembang ke Level ${newLevel}.`;
      el.levelupOverlay.classList.remove("hidden");
      sound.playLevelUp(state.soundEnabled);
    }

    function showToast(message) {
      const toast = document.createElement("div");
      toast.className = "toast";
      toast.textContent = message;
      el.toastContainer.appendChild(toast);
      setTimeout(() => {
        toast.remove();
      }, 3200);
    }

    function buildShareSummaryText(data) {
      return [
        `Tugas Harianku — ${data.name}`,
        `Level ${data.level} (${data.rankTitle})`,
        `Streak: ${data.streakDays} hari | Total XP: ${data.totalXP} XP | Tugas hari ini: ${data.todayText}`,
        `"${data.quote}"`
      ].join("\n");
    }

    // ==========================================
    // EVENT LISTENERS & BINDING
    // ==========================================
    function bindEvents() {
      el.formFirstSetup.addEventListener("submit", (e) => {
        e.preventDefault();
        const pin = el.setupPin.value.trim();
        const confirmPin = el.setupPinConfirm.value.trim();
        const name = el.setupChildName.value.trim() || "Bintang";

        if (!/^\d{6}$/.test(pin) || pin !== confirmPin) {
          el.setupError.classList.remove("hidden");
          return;
        }

        el.setupError.classList.add("hidden");
        state.parentPin = pin;
        state.child.name = name;
        storage.save(state);
        el.setupOverlay.classList.add("hidden");
        renderAll();
        showToast("PIN 6 angka orang tua siap digunakan");
      });

      el.btnCloseLevelup.addEventListener("click", () => {
        el.levelupOverlay.classList.add("hidden");
      });

      el.btnCloseDayDetail.addEventListener("click", closeDayDetailModal);
      el.dayDetailOverlay.addEventListener("click", (e) => {
        if (e.target === el.dayDetailOverlay) {
          closeDayDetailModal();
        }
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (!el.dayDetailOverlay.classList.contains("hidden")) {
            closeDayDetailModal();
          } else if (!el.levelupOverlay.classList.contains("hidden")) {
            el.levelupOverlay.classList.add("hidden");
          } else if (isMobileViewport() && el.sidebar.classList.contains("open")) {
            closeSidebar();
          }
        }
      });

      el.btnOpenSidebar.addEventListener("click", toggleSidebar);
      el.btnCloseSidebar.addEventListener("click", closeSidebar);
      el.sidebarBackdrop.addEventListener("click", closeSidebar);
      window.addEventListener("resize", () => {
        if (!isMobileViewport()) {
          el.sidebar.classList.remove("open");
          el.sidebarBackdrop.classList.remove("visible");
        }
        syncSidebarAria();
      });

      el.navItems.forEach((btn) => {
        btn.addEventListener("click", () => navigateTo(btn.dataset.page));
      });

      function toggleTheme() {
        state.darkMode = !state.darkMode;
        storage.save(state);
        applyThemeAndFont();
        renderThemeSoundFontUI();
      }

      function toggleSound() {
        state.soundEnabled = !state.soundEnabled;
        storage.save(state);
        renderThemeSoundFontUI();
      }

      el.btnThemeToggle.addEventListener("click", toggleTheme);
      el.prefDarkmodeToggle.addEventListener("click", toggleTheme);
      el.btnSoundToggle.addEventListener("click", toggleSound);
      el.prefSoundToggle.addEventListener("click", toggleSound);

      el.prefFontSelect.addEventListener("change", (e) => {
        const val = e.target.value;
        state.fontStyle = VALID_FONTS.includes(val) ? val : "sans";
        storage.save(state);
        applyThemeAndFont();
        showToast("Gaya huruf diperbarui");
      });

      // Menu Bagikan
      el.shareQuoteSelect.addEventListener("change", () => {
        const isCustom = el.shareQuoteSelect.value === "custom";
        el.shareCustomQuoteGroup.classList.toggle("hidden", !isCustom);
        renderSharePage();
        if (isCustom) el.shareQuoteInput.focus();
      });

      el.shareQuoteInput.addEventListener("input", renderSharePage);

      el.shareCardThemeToggle.addEventListener("click", () => {
        shareCardDark = !shareCardDark;
        renderSharePage();
      });

      el.btnDownloadShareCard.addEventListener("click", () => {
        const ok = shareCard.downloadCardPNG(getShareCardSnapshot());
        showToast(ok ? "Kartu pencapaian PNG diunduh" : "Gagal membuat gambar kartu");
      });

      el.btnCopyShareText.addEventListener("click", () => {
        const text = buildShareSummaryText(getShareCardSnapshot());
        shareCard.copyText(text, (ok) => {
          showToast(ok ? "Teks pencapaian disalin" : "Tidak dapat menyalin teks");
        });
      });

      el.btnNativeShare.addEventListener("click", () => {
        const data = getShareCardSnapshot();
        const text = buildShareSummaryText(data);
        if (navigator.share) {
          navigator.share({
            title: `Tugas Harianku — ${data.name}`,
            text
          }).catch(() => {});
        } else {
          shareCard.copyText(text, (ok) => {
            showToast(ok ? "Teks pencapaian disalin untuk dibagikan" : "Bagikan tidak tersedia di browser ini");
          });
        }
      });

      // PIN & Pengaturan Orang Tua
      el.formUnlockParent.addEventListener("submit", (e) => {
        e.preventDefault();
        if (el.pinInput.value.trim() === state.parentPin) {
          isParentUnlocked = true;
          el.pinInput.value = "";
          el.pinError.classList.add("hidden");
          if (pendingTargetPage) {
            currentPage = pendingTargetPage;
            pendingTargetPage = null;
          }
          renderAll();
        } else {
          el.pinError.classList.remove("hidden");
        }
      });

      el.btnUnlockFromSettings.addEventListener("click", () => {
        pendingTargetPage = "pengaturan";
        el.pinError.classList.add("hidden");
        el.pinInput.value = "";
        el.pagePengaturan.classList.add("hidden");
        el.pagePinGate.classList.remove("hidden");
        el.pagePinGate.classList.remove("page-enter");
        void el.pagePinGate.offsetWidth;
        el.pagePinGate.classList.add("page-enter");
        lastRenderedPage = "pin-gate";
        el.pinInput.focus();
      });

      el.btnLockParent.addEventListener("click", () => {
        isParentUnlocked = false;
        pendingTargetPage = null;
        renderAll();
        showToast("Menu orang tua dikunci");
      });

      el.btnApproveAll.addEventListener("click", approveAllWaiting);
      el.btnCancelEditTask.addEventListener("click", resetTaskForm);
      el.btnCancelEditReward.addEventListener("click", resetRewardForm);

      el.rangeButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          analyticsRange = Number(btn.dataset.range) || 7;
          selectedChartIndex = null;
          renderAnalyticsPage();
        });
      });

      el.metricButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          analyticsMetric = btn.dataset.metric === "count" ? "count" : "percent";
          renderAnalyticsPage();
        });
      });

      el.formTask.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = el.taskTitleInput.value.trim();
        if (!title) return;

        const period = el.taskPeriodInput.value;
        const xp = clamp(parseInt(el.taskXpInput.value, 10) || 15, 10, 20);
        const coins = clamp(parseInt(el.taskCoinsInput.value, 10) || 5, 5, 10);
        const editId = el.editTaskId.value;

        if (editId) {
          const target = state.taskTemplates.find((t) => t.id === editId);
          if (target) {
            target.title = title;
            target.period = period;
            target.xp = xp;
            target.coins = coins;
            target.days = [...selectedTaskDays];
          }
          showToast("Tugas diperbarui");
        } else {
          state.taskTemplates.push({
            id: "tpl-" + Date.now(),
            title,
            period,
            xp,
            coins,
            days: [...selectedTaskDays]
          });
          showToast("Tugas baru ditambahkan");
        }

        const todayKey = clock.now().dateKey;
        domain.syncTodayWithTemplates(state, todayKey);
        domain.recalculateStreak(state, todayKey);
        storage.save(state);
        resetTaskForm();
        renderAll();
      });

      el.formReward.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = el.rewardNameInput.value.trim();
        const cost = clamp(parseInt(el.rewardCostInput.value, 10) || 15, 1, 500);
        if (!name) return;

        const editId = el.editRewardId.value;
        if (editId) {
          const target = state.rewards.find((r) => r.id === editId);
          if (target) {
            target.name = name;
            target.cost = cost;
          }
          showToast("Hadiah diperbarui");
        } else {
          state.rewards.push({
            id: "rew-" + Date.now(),
            name,
            cost
          });
          showToast("Hadiah baru ditambahkan");
        }

        storage.save(state);
        resetRewardForm();
        renderAll();
      });

      el.formProfile.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = el.inputChildName.value.trim();
        if (!name) return;
        state.child.name = name;
        storage.save(state);
        renderAll();
        showToast("Nama anak diperbarui");
      });

      el.formChangePin.addEventListener("submit", (e) => {
        e.preventDefault();
        const newPin = el.inputNewPin.value.trim();
        if (!/^\d{6}$/.test(newPin)) {
          showToast("PIN harus terdiri dari 6 angka");
          return;
        }
        state.parentPin = newPin;
        storage.save(state);
        el.formChangePin.reset();
        showToast("PIN 6 angka baru disimpan");
      });

      el.btnExportJson.addEventListener("click", () => {
        backup.exportFull(state);
        showToast("Cadangan progres dan menu orang tua diekspor");
      });

      el.btnExportProgressJson.addEventListener("click", () => {
        backup.exportProgressOnly(state);
        showToast("Cadangan progres anak diekspor");
      });

      el.btnImportJson.addEventListener("click", () => {
        el.inputImportJson.click();
      });

      el.inputImportJson.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        backup.parseImportFile(
          file,
          state,
          (nextState, kind) => {
            state = nextState;
            const todayKey = clock.now().dateKey;
            selectedChartIndex = null;
            selectedDayKey = null;
            domain.ensureDayRecord(state, todayKey);
            domain.syncTodayWithTemplates(state, todayKey);
            domain.recalculateStreak(state, todayKey);
            wasTodayStreakAlive = domain.isStreakDayEarned(state, todayKey);
            pendingStreakCelebration = false;
            storage.save(state);
            renderAll();
            showToast(
              kind === "progress"
                ? "Progres dan perkembangan anak berhasil diimpor"
                : "Cadangan progres dan menu orang tua diimpor"
            );
          },
          (errMsg) => showToast(errMsg)
        );
        e.target.value = "";
      });

      el.btnResetProgress.addEventListener("click", resetChildProgress);

      el.btnResetAll.addEventListener("click", () => {
        const ok = window.confirm("Atur ulang seluruh data progres, tugas, dan hadiah ke awal?");
        if (!ok) return;
        const oldPin = state.parentPin;
        const oldDark = state.darkMode;
        const oldSound = state.soundEnabled;
        const oldFont = state.fontStyle;
        state = storage.createInitialState(clock.now());
        state.parentPin = oldPin;
        state.darkMode = oldDark;
        state.soundEnabled = oldSound;
        state.fontStyle = oldFont;
        domain.ensureDayRecord(state, clock.now().dateKey);
        wasTodayStreakAlive = false;
        pendingStreakCelebration = false;
        selectedChartIndex = null;
        selectedDayKey = null;
        resetTaskForm();
        resetRewardForm();
        storage.save(state);
        renderAll();
        showToast("Semua data diatur ulang ke awal");
      });
    }

    function start() {
      bindEvents();
      checkTimeAndReset(false);
      if (!state.parentPin) {
        el.setupOverlay.classList.remove("hidden");
      }
      renderAll();

      setInterval(() => {
        checkTimeAndReset(true);
      }, 1000);
    }

    return Object.freeze({ start });
  }

  // =========================================================
  // 4. COMPOSITION ROOT (:app) — SATU-SATUNYA TEMPAT WIRING
  // =========================================================
  function bootstrapApp() {
    const clock = createWIBClockService();
    const storage = createLocalStorageRepository("tugas_harianku_v2");
    const sound = createWebAudioSoundService();
    const domain = createHabitDomainService(clock);
    const analytics = createAnalyticsService(clock);
    const backup = createBackupService(clock);
    const shareCard = createShareCardService();

    const appClient = createAppClient({
      storage,
      clock,
      sound,
      domain,
      analytics,
      backup,
      shareCard
    });

    appClient.start();
  }

  bootstrapApp();
})();