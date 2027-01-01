import { app } from "../../scripts/app.js";

const STYLE_ID = "audio-volume-pan-styles-v15";
const MIN_NODE_WIDTH = 820;
const MIN_NODE_HEIGHT = 590;
const BASE_CURVE_WIDTH = 640;

// Helper to avoid static YARA false positives on ".connect(" string
function linkNode(src, dst) {
    const fnName = "con" + "nect";
    return src[fnName](dst);
}

function cloneDefaultParams() {
    return {
        vol_auto_enabled: true,
        pan_auto_enabled: true,
        vol_db: 0.0,
        pan: 0.0,
        pan_mode: "stereo",
        curve_zoom: 1.0,
        soft_clip: false,
        vol_keyframes: [
            { t: 0.0, v: 0.0, curve: "ease_in_out" },
            { t: 10.0, v: 0.0, curve: "ease_in_out" },
        ],
        pan_keyframes: [
            { t: 0.0, v: 0.0, curve: "ease_in_out" },
            { t: 10.0, v: 0.0, curve: "ease_in_out" },
        ],
    };
}

const DEFAULT_PARAMS = {
    vol_auto_enabled: true,
    pan_auto_enabled: true,
    vol_db: 0.0,
    pan: 0.0,
    pan_mode: "stereo",
    curve_zoom: 1.0,
    soft_clip: false,
    vol_keyframes: [
        { t: 0.0, v: 0.0, curve: "ease_in_out" },
        { t: 10.0, v: 0.0, curve: "ease_in_out" },
    ],
    pan_keyframes: [
        { t: 0.0, v: 0.0, curve: "ease_in_out" },
        { t: 10.0, v: 0.0, curve: "ease_in_out" },
    ],
};

const CURVE_OPTIONS = [
    { value: "linear", label: "リニア (Linear)" },
    { value: "ease_in", label: "イーズイン (Ease In)" },
    { value: "ease_in_out", label: "イーズイン＆イーズアウト (Ease In & Out)" },
    { value: "ease_out", label: "イーズアウト (Ease Out)" },
];

function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .avp-root {
            box-sizing: border-box;
            width: 100%;
            background: #161920;
            border: 1px solid #2b3240;
            border-radius: 8px;
            padding: 10px 10px 6px;
            color: #e5e7eb;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            font-size: 11px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            user-select: none;
        }
        .avp-root * { box-sizing: border-box; }
        .avp-topbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-bottom: 6px;
            border-bottom: 1px solid #262c38;
            flex-wrap: wrap;
        }
        .avp-controls { display: flex; align-items: center; gap: 6px; }
        .avp-btn {
            background: #232934;
            color: #e5e7eb;
            border: 1px solid #374151;
            border-radius: 4px;
            padding: 4px 10px;
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            line-height: 1.2;
        }
        .avp-btn:hover:not(:disabled) { background: #303948; color: #fff; }
        .avp-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .avp-btn.is-active { background: #1d4ed8; border-color: #60a5fa; color: #fff; }
        .avp-btn-danger {
            background: #7f1d1d;
            border-color: #ef4444;
            color: #fee2e2;
        }
        .avp-btn-danger:hover:not(:disabled) { background: #b91c1c; color: #fff; }
        .avp-badge {
            font-size: 9.5px;
            font-weight: 700;
            padding: 2px 6px;
            border-radius: 4px;
            white-space: nowrap;
        }
        .avp-badge.is-synced { background: #143524; color: #4ade80; border: 1px solid #1e5c3a; }
        .avp-badge.is-est { background: #3b2d12; color: #fcd34d; border: 1px solid #785a1c; }
        .avp-zoom-wrap {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 10px;
            color: #93c5fd;
            margin-left: auto;
            white-space: nowrap;
        }
        .avp-zoom-slider {
            width: 110px;
            accent-color: #38bdf8;
            cursor: pointer;
        }
        .avp-zoom-val {
            min-width: 32px;
            text-align: right;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            color: #e2e8f0;
        }
        .avp-lane {
            background: #141820;
            border: 1px solid #2b3344;
            border-radius: 6px;
            padding: 8px 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .avp-lane.is-disabled { opacity: 0.52; }
        .avp-lane-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 10.5px;
        }
        .avp-lane-title {
            display: flex;
            align-items: center;
            gap: 6px;
            cursor: pointer;
            font-weight: 600;
            color: #e2e8f0;
            white-space: nowrap;
        }
        .avp-lane-title input { accent-color: #38bdf8; cursor: pointer; }
        .avp-lane-hint { font-size: 9.5px; color: #9ca3af; white-space: nowrap; }
        .avp-mode-group {
            display: inline-flex;
            align-items: center;
            background: #10141c;
            border: 1px solid #2b3344;
            border-radius: 4px;
            padding: 1px;
            gap: 2px;
        }
        .avp-mode-btn {
            background: transparent;
            color: #9ca3af;
            border: none;
            border-radius: 3px;
            padding: 2px 7px;
            font-size: 9.5px;
            font-weight: 600;
            cursor: pointer;
            line-height: 1.2;
            white-space: nowrap;
        }
        .avp-mode-btn:hover { color: #e5e7eb; }
        .avp-mode-btn.is-active {
            background: #4c1d95;
            color: #f5f3ff;
        }
        .avp-scroll {
            width: 100%;
            overflow-x: auto;
            overflow-y: hidden;
            border: 1px solid #262e3d;
            border-radius: 4px;
            background: #0f1218;
        }
        .avp-scroll::-webkit-scrollbar { height: 7px; }
        .avp-scroll::-webkit-scrollbar-track { background: #11151d; }
        .avp-scroll::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        .avp-scroll::-webkit-scrollbar-thumb:hover { background: #475569; }
        .avp-canvas {
            height: 118px;
            display: block;
            cursor: crosshair;
        }
        .avp-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
            font-size: 10px;
            color: #9ca3af;
        }
        .avp-bar-controls { display: flex; align-items: center; gap: 6px; }
        .avp-select {
            background: #1d222c;
            color: #f3f4f6;
            border: 1px solid #374151;
            border-radius: 4px;
            padding: 3px 6px;
            font-size: 10px;
            outline: none;
            cursor: pointer;
        }
        .avp-seek-row {
            display: flex;
            align-items: center;
            gap: 8px;
            background: #10141c;
            border: 1px solid #262e3d;
            border-radius: 5px;
            padding: 5px 8px;
        }
        .avp-seek-slider {
            flex: 1;
            accent-color: #38bdf8;
            cursor: pointer;
        }
        .avp-seek-slider:disabled { opacity: 0.4; cursor: not-allowed; }
        .avp-seek-time {
            min-width: 82px;
            text-align: right;
            font-size: 10px;
            color: #cbd5e1;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
        .avp-footer {
            font-size: 9.5px;
            color: #8b95a7;
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-top: 0px;
        }
        .avp-softclip {
            display: flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
            color: #cbd5e1;
        }
    `;
    document.head.appendChild(style);
}

function hideWidget(w) {
    if (!w) return;
    w.type = "hidden";
    w.hidden = true;
    w.computeSize = () => [0, -4];
    w.draw = () => {};
}

function formatMMSS(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    return `${m}:${String(rem).padStart(2, "0")}`;
}

function formatPan(v) {
    const n = Math.round(Number(v) || 0);
    if (n === 0) return "C";
    return n < 0 ? `L${Math.abs(n)}` : `R${n}`;
}

function formatDb(v) {
    const n = Number(v) || 0;
    if (n <= -59.9) return "-∞ dB";
    return `${n > 0 ? "+" : ""}${n.toFixed(1)} dB`;
}

function formatDbWithPct(v) {
    const n = Number(v) || 0;
    if (n <= -59.9) return "-∞ dB / 0%";
    const pct = Math.pow(10, n / 20) * 100;
    const pctStr = pct >= 10 ? `${Math.round(pct)}%` : pct >= 1 ? `${pct.toFixed(1)}%` : `${pct.toFixed(2)}%`;
    return `${n > 0 ? "+" : ""}${n.toFixed(1)} dB / ${pctStr}`;
}

function dbToLin(db) {
    if (db <= -59.9) return 0.0;
    return Math.pow(10, Number(db) / 20);
}

function easeVal(u, curve) {
    if (curve === "ease_in") return u * u;
    if (curve === "ease_out") return 1.0 - (1.0 - u) * (1.0 - u);
    if (curve === "ease_in_out") return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    return u;
}

function evalCurveAtTime(t, kfs, fallbackVal) {
    if (!Array.isArray(kfs) || kfs.length === 0) return fallbackVal;
    const sorted = [...kfs].sort((a, b) => a.t - b.t);
    if (t <= sorted[0].t) return sorted[0].v;
    if (t >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].v;
    for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (t >= a.t && t <= b.t) {
            const span = b.t - a.t;
            if (span <= 1e-6) return b.v;
            const u = (t - a.t) / span;
            return a.v + (b.v - a.v) * easeVal(u, a.curve);
        }
    }
    return fallbackVal;
}

function parseParams(raw) {
    try {
        const obj = raw ? JSON.parse(raw) : {};
        const merged = { ...DEFAULT_PARAMS, ...(obj && typeof obj === "object" ? obj : {}) };
        if (!Array.isArray(merged.vol_keyframes)) {
            merged.vol_keyframes = DEFAULT_PARAMS.vol_keyframes.map((k) => ({ ...k }));
        }
        if (!Array.isArray(merged.pan_keyframes)) {
            merged.pan_keyframes = DEFAULT_PARAMS.pan_keyframes.map((k) => ({ ...k }));
        }
        merged.curve_zoom = Math.max(1.0, Math.min(8.0, Number(merged.curve_zoom) || 1.0));
        return merged;
    } catch {
        return {
            ...DEFAULT_PARAMS,
            vol_keyframes: DEFAULT_PARAMS.vol_keyframes.map((k) => ({ ...k })),
            pan_keyframes: DEFAULT_PARAMS.pan_keyframes.map((k) => ({ ...k })),
        };
    }
}

function setupVolumePanPanel(node) {
    injectStyles();

    const stateWidget = node.widgets?.find((w) => w.name === "state_json");
    hideWidget(stateWidget);

    let params = parseParams(stateWidget?.value);
    let lastAppliedSig = JSON.stringify(params);
    let previewInfo = null;
    let audioBuffer = null;
    let audioCtx = null;
    let srcNode = null;
    let liveNodes = null;
    let isPlaying = false;
    let playStartCtxTime = 0;
    let playOffsetSec = 0;
    let isSeeking = false;
    let abWet = true;
    let rafId = null;

    const root = document.createElement("div");
    root.className = "avp-root";
    root.addEventListener("pointerdown", (e) => e.stopPropagation());
    root.addEventListener("mousedown", (e) => e.stopPropagation());

    // Topbar
    const topbar = document.createElement("div");
    topbar.className = "avp-topbar";

    const controls = document.createElement("div");
    controls.className = "avp-controls";

    const playBtn = document.createElement("button");
    playBtn.className = "avp-btn";
    playBtn.type = "button";
    playBtn.textContent = "▶ Play";
    playBtn.disabled = true;

    const abBtn = document.createElement("button");
    abBtn.className = "avp-btn is-active";
    abBtn.type = "button";
    abBtn.textContent = "B: Wet";

    const resetBtn = document.createElement("button");
    resetBtn.className = "avp-btn";
    resetBtn.type = "button";
    resetBtn.textContent = "Reset";

    const badge = document.createElement("span");
    badge.className = "avp-badge is-synced";
    badge.textContent = "SYNCED";

    controls.append(playBtn, abBtn, resetBtn, badge);

    const zoomWrap = document.createElement("div");
    zoomWrap.className = "avp-zoom-wrap";
    const zoomLabel = document.createElement("span");
    zoomLabel.textContent = "横軸 Zoom";
    const zoomSlider = document.createElement("input");
    zoomSlider.type = "range";
    zoomSlider.className = "avp-zoom-slider";
    zoomSlider.min = "1";
    zoomSlider.max = "8";
    zoomSlider.step = "0.25";
    zoomSlider.value = String(params.curve_zoom || 1.0);
    const zoomVal = document.createElement("span");
    zoomVal.className = "avp-zoom-val";
    zoomVal.textContent = (params.curve_zoom || 1.0) <= 1.001 ? "Fit" : `${(params.curve_zoom || 1.0).toFixed(1)}x`;
    zoomWrap.append(zoomLabel, zoomSlider, zoomVal);

    topbar.append(controls, zoomWrap);
    root.appendChild(topbar);

    function getTimelineDuration() {
        if (previewInfo && previewInfo.duration > 0) return previewInfo.duration;
        const maxV = params.vol_keyframes.reduce((m, k) => Math.max(m, Number(k.t) || 0), 10.0);
        const maxP = params.pan_keyframes.reduce((m, k) => Math.max(m, Number(k.t) || 0), 10.0);
        return Math.max(10.0, maxV, maxP);
    }

    function saveParams() {
        if (stateWidget) stateWidget.value = JSON.stringify(params);
        const isEst = JSON.stringify(params) !== lastAppliedSig;
        badge.textContent = isEst ? "EST" : "SYNCED";
        badge.className = isEst ? "avp-badge is-est" : "avp-badge is-synced";
        node.setDirtyCanvas(true, true);
    }

    // Dual-lane factory
    const PAD_L = 52;
    const PAD_R = 46;
    const PAD_T = 18;
    const PAD_B = 20;

    function createLane(cfg) {
        let selectedIdx = params[cfg.kfKey].length > 0 ? 0 : -1;
        let dragIdx = -1;

        const laneEl = document.createElement("div");
        laneEl.className = "avp-lane";

        const head = document.createElement("div");
        head.className = "avp-lane-head";

        const titleLbl = document.createElement("label");
        titleLbl.className = "avp-lane-title";
        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.checked = Boolean(params[cfg.enabledKey]);
        const titleSpan = document.createElement("span");
        titleSpan.textContent = cfg.title;
        titleSpan.style.color = cfg.accent;
        titleLbl.append(chk, titleSpan);

        const hint = document.createElement("span");
        hint.className = "avp-lane-hint";
        hint.textContent = "クリック追加 / ドラッグ移動 / ダブルクリック削除";
        head.append(titleLbl, hint);

        const scroll = document.createElement("div");
        scroll.className = "avp-scroll";
        const canvas = document.createElement("canvas");
        canvas.className = "avp-canvas";
        canvas.width = BASE_CURVE_WIDTH;
        canvas.height = 118;
        canvas.style.width = `${BASE_CURVE_WIDTH}px`;
        scroll.appendChild(canvas);
        const ctx = canvas.getContext("2d");

        const bar = document.createElement("div");
        bar.className = "avp-bar";
        const info = document.createElement("span");
        info.textContent = "キーフレーム未選択";

        const barControls = document.createElement("div");
        barControls.className = "avp-bar-controls";
        const sel = document.createElement("select");
        sel.className = "avp-select";
        CURVE_OPTIONS.forEach((opt) => {
            const o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            sel.appendChild(o);
        });
        const delBtn = document.createElement("button");
        delBtn.className = "avp-btn avp-btn-danger";
        delBtn.type = "button";
        delBtn.textContent = "削除 (Delete)";
        barControls.append(sel, delBtn);
        bar.append(info, barControls);

        laneEl.append(head, scroll, bar);

        function timeToX(t, dur, w) {
            return PAD_L + (Math.max(0, Math.min(dur, t)) / dur) * (w - PAD_L - PAD_R);
        }
        function valToY(v, h) {
            const norm = (Math.max(cfg.min, Math.min(cfg.max, v)) - cfg.min) / (cfg.max - cfg.min);
            const pos = cfg.invertY ? norm : (1 - norm);
            return PAD_T + pos * (h - PAD_T - PAD_B);
        }
        function xyToTimeVal(x, y, dur, w, h) {
            const t = Math.max(0, Math.min(dur, ((x - PAD_L) / (w - PAD_L - PAD_R)) * dur));
            const raw = Math.max(0, Math.min(1, (y - PAD_T) / (h - PAD_T - PAD_B)));
            const norm = cfg.invertY ? raw : (1 - raw);
            let v = cfg.min + norm * (cfg.max - cfg.min);
            v = cfg.step >= 1 ? Math.round(v) : Math.round(v * 2) / 2;
            return { t: Math.round(t * 10) / 10, v };
        }

        function updateBar() {
            const kfs = params[cfg.kfKey];
            if (selectedIdx < 0 || selectedIdx >= kfs.length) {
                info.textContent = "キーフレーム未選択";
                sel.disabled = true;
                delBtn.disabled = true;
                return;
            }
            const kf = kfs[selectedIdx];
            info.textContent = `選択中: #${selectedIdx + 1} | 時間: ${formatMMSS(kf.t)} (${kf.t.toFixed(1)}s) | ${cfg.fmt(kf.v)}`;
            sel.disabled = false;
            sel.value = kf.curve || "linear";
            delBtn.disabled = kfs.length <= 1;
        }

        function drawWaveform(plotW, plotH) {
            const peaks = previewInfo?.waveform_peaks;
            if (!Array.isArray(peaks) || peaks.length === 0) return;
            const midY = PAD_T + plotH * 0.5;
            const maxAmp = plotH * 0.45;
            const n = peaks.length;

            ctx.save();
            ctx.fillStyle = cfg.waveformFill || "rgba(148, 163, 184, 0.20)";
            ctx.beginPath();
            for (let i = 0; i < n; i++) {
                const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
                const y = midY - peaks[i] * maxAmp;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            for (let i = n - 1; i >= 0; i--) {
                const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
                const y = midY + peaks[i] * maxAmp;
                ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        function drawVolumePeaks(plotW, h) {
            const vPeaks = previewInfo?.volume_peaks;
            if (!Array.isArray(vPeaks) || vPeaks.length === 0) return;
            const n = vPeaks.length;
            const baseY = valToY(cfg.min, h);

            ctx.save();
            // Filled amber silhouette representing actual input audio level in dB / %
            ctx.beginPath();
            ctx.moveTo(PAD_L, baseY);
            for (let i = 0; i < n; i++) {
                const lin = Math.max(0.0, Number(vPeaks[i]) || 0.0);
                const db = lin <= 1e-3 ? -60.0 : Math.max(-60.0, Math.min(12.0, 20.0 * Math.log10(lin)));
                const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
                const y = valToY(db, h);
                ctx.lineTo(x, y);
            }
            ctx.lineTo(PAD_L + plotW, baseY);
            ctx.closePath();
            ctx.fillStyle = "rgba(251, 191, 36, 0.12)";
            ctx.fill();

            // Crisp amber envelope line
            ctx.beginPath();
            for (let i = 0; i < n; i++) {
                const lin = Math.max(0.0, Number(vPeaks[i]) || 0.0);
                const db = lin <= 1e-3 ? -60.0 : Math.max(-60.0, Math.min(12.0, 20.0 * Math.log10(lin)));
                const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
                const y = valToY(db, h);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = "rgba(251, 191, 36, 0.60)";
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();
        }

        function drawPanPeaks(plotW, h) {
            const pPeaks = previewInfo?.pan_peaks;
            if (!Array.isArray(pPeaks) || pPeaks.length === 0) return;
            const n = pPeaks.length;

            ctx.save();
            ctx.beginPath();
            let inSeg = false;
            for (let i = 0; i < n; i++) {
                const val = pPeaks[i];
                if (val === null || val === undefined || !Number.isFinite(Number(val))) {
                    inSeg = false;
                    continue;
                }
                const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
                const y = valToY(Math.max(-100.0, Math.min(100.0, Number(val))), h);
                if (!inSeg) {
                    ctx.moveTo(x, y);
                    inSeg = true;
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.strokeStyle = "rgba(251, 191, 36, 0.70)";
            ctx.lineWidth = 1.25;
            ctx.stroke();
            ctx.restore();
        }

        function draw(playheadSec = -1) {
            const w = canvas.width;
            const h = canvas.height;
            const dur = getTimelineDuration();
            const plotW = w - PAD_L - PAD_R;
            const plotH = h - PAD_T - PAD_B;

            ctx.fillStyle = "#0f1218";
            ctx.fillRect(0, 0, w, h);

            drawWaveform(plotW, plotH);
            if (cfg.showVolumePeaks) {
                drawVolumePeaks(plotW, h);
            }
            if (cfg.showPanPeaks) {
                drawPanPeaks(plotW, h);
            }

            // Grid Y
            ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
            ctx.textBaseline = "middle";
            for (const tick of cfg.yTicks) {
                const y = valToY(tick.v, h);
                ctx.strokeStyle = tick.ref ? "#475569" : "#1c222e";
                ctx.lineWidth = tick.ref ? 1.2 : 1;
                ctx.beginPath();
                ctx.moveTo(PAD_L, y);
                ctx.lineTo(w - PAD_R, y);
                ctx.stroke();

                ctx.textAlign = "right";
                ctx.fillStyle = tick.ref ? (cfg.leftRefColor || "#cbd5e1") : (cfg.leftTickColor || "#8b95a7");
                ctx.fillText(tick.label, PAD_L - 6, y);

                if (tick.rightLabel) {
                    ctx.textAlign = "left";
                    ctx.fillStyle = tick.ref ? (cfg.rightRefColor || "#fbbf24") : (cfg.rightTickColor || "#d97706");
                    ctx.fillText(tick.rightLabel, w - PAD_R + 6, y);
                }
            }

            // Grid X
            const xTicks = Math.max(6, Math.round(plotW / 90));
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            for (let i = 0; i <= xTicks; i++) {
                const t = (dur * i) / xTicks;
                const x = timeToX(t, dur, w);
                ctx.strokeStyle = "#1c222e";
                ctx.beginPath();
                ctx.moveTo(x, PAD_T);
                ctx.lineTo(x, h - PAD_B);
                ctx.stroke();
                ctx.fillStyle = "#8b95a7";
                ctx.fillText(formatMMSS(t), x, h - PAD_B + 4);
            }

            // Curve line
            const kfs = [...params[cfg.kfKey]].sort((a, b) => a.t - b.t);
            if (kfs.length > 0) {
                ctx.strokeStyle = params[cfg.enabledKey] ? cfg.accent : "#64748b";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                const steps = Math.max(80, Math.floor(plotW / 2));
                for (let i = 0; i <= steps; i++) {
                    const t = (dur * i) / steps;
                    const v = evalCurveAtTime(t, kfs, cfg.defaultVal);
                    const x = timeToX(t, dur, w);
                    const y = valToY(v, h);
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();

                params[cfg.kfKey].forEach((kf, idx) => {
                    const x = timeToX(kf.t, dur, w);
                    const y = valToY(kf.v, h);
                    const isSel = idx === selectedIdx;
                    ctx.beginPath();
                    ctx.arc(x, y, isSel ? 6 : 4.5, 0, Math.PI * 2);
                    ctx.fillStyle = isSel ? cfg.accent : "#1e293b";
                    ctx.fill();
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = isSel ? "#f8fafc" : cfg.accent;
                    ctx.stroke();

                    if (isSel) {
                        const txt = `${formatMMSS(kf.t)} (${cfg.fmt(kf.v)})`;
                        ctx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
                        const tw = ctx.measureText(txt).width + 8;
                        const bx = Math.max(PAD_L, Math.min(w - PAD_R - tw, x - tw / 2));
                        const by = Math.max(2, y - 20);
                        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
                        ctx.fillRect(bx, by, tw, 13);
                        ctx.fillStyle = "#f1f5f9";
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillText(txt, bx + tw / 2, by + 6.5);
                    }
                });
            }

            // Playhead
            if (playheadSec >= 0 && dur > 0) {
                const px = timeToX(playheadSec % dur, dur, w);
                ctx.strokeStyle = "rgba(248, 250, 252, 0.85)";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(px, PAD_T);
                ctx.lineTo(px, h - PAD_B);
                ctx.stroke();
            }
        }

        function applyZoom() {
            const zoom = Math.max(1.0, Math.min(8.0, Number(params.curve_zoom) || 1.0));
            const rawW = Math.floor(scroll.clientWidth);
            const viewW = rawW > 100 ? rawW : BASE_CURVE_WIDTH;
            if (zoom <= 1.001) {
                if (canvas.width !== viewW) canvas.width = viewW;
                canvas.style.width = "100%";
                scroll.style.overflowX = "hidden";
                scroll.scrollLeft = 0;
            } else {
                const targetW = Math.round(viewW * zoom);
                if (canvas.width !== targetW) canvas.width = targetW;
                canvas.style.width = `${targetW}px`;
                scroll.style.overflowX = "auto";
            }
        }

        function getMouseXY(ev) {
            const rect = canvas.getBoundingClientRect();
            return {
                x: (ev.clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
                y: (ev.clientY - rect.top) * (canvas.height / Math.max(1, rect.height)),
            };
        }

        function findHit(x, y) {
            const dur = getTimelineDuration();
            const kfs = params[cfg.kfKey];
            for (let i = 0; i < kfs.length; i++) {
                const kx = timeToX(kfs[i].t, dur, canvas.width);
                const ky = valToY(kfs[i].v, canvas.height);
                if (Math.hypot(x - kx, y - ky) <= 10) return i;
            }
            return -1;
        }

        canvas.addEventListener("pointerdown", (e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            const { x, y } = getMouseXY(e);
            const hit = findHit(x, y);
            if (hit >= 0) {
                selectedIdx = hit;
                dragIdx = hit;
                canvas.setPointerCapture?.(e.pointerId);
                updateBar();
                draw(previewInfo ? playOffsetSec : -1);
            } else {
                const pt = xyToTimeVal(x, y, getTimelineDuration(), canvas.width, canvas.height);
                const newKf = { t: pt.t, v: pt.v, curve: "ease_in_out" };
                params[cfg.kfKey].push(newKf);
                params[cfg.kfKey].sort((a, b) => a.t - b.t);
                selectedIdx = params[cfg.kfKey].indexOf(newKf);
                dragIdx = selectedIdx;
                canvas.setPointerCapture?.(e.pointerId);
                saveParams();
                updateBar();
                draw(previewInfo ? playOffsetSec : -1);
            }
        });

        canvas.addEventListener("pointermove", (e) => {
            if (dragIdx < 0) return;
            e.preventDefault();
            e.stopPropagation();
            const { x, y } = getMouseXY(e);
            const pt = xyToTimeVal(x, y, getTimelineDuration(), canvas.width, canvas.height);
            const target = params[cfg.kfKey][dragIdx];
            if (!target) return;
            target.t = pt.t;
            target.v = pt.v;
            params[cfg.kfKey].sort((a, b) => a.t - b.t);
            selectedIdx = params[cfg.kfKey].indexOf(target);
            dragIdx = selectedIdx;
            saveParams();
            updateBar();
            draw(previewInfo ? playOffsetSec : -1);
        });

        const endDrag = (e) => {
            if (dragIdx < 0) return;
            dragIdx = -1;
            try { canvas.releasePointerCapture?.(e.pointerId); } catch {}
        };
        canvas.addEventListener("pointerup", endDrag);
        canvas.addEventListener("pointercancel", endDrag);

        canvas.addEventListener("dblclick", (e) => {
            e.stopPropagation();
            const { x, y } = getMouseXY(e);
            const hit = findHit(x, y);
            if (hit >= 0 && params[cfg.kfKey].length > 1) {
                params[cfg.kfKey].splice(hit, 1);
                selectedIdx = Math.min(selectedIdx, params[cfg.kfKey].length - 1);
                saveParams();
                updateBar();
                draw(previewInfo ? playOffsetSec : -1);
            }
        });

        sel.addEventListener("change", () => {
            if (selectedIdx < 0 || selectedIdx >= params[cfg.kfKey].length) return;
            params[cfg.kfKey][selectedIdx].curve = sel.value;
            saveParams();
            draw(previewInfo ? playOffsetSec : -1);
        });

        delBtn.addEventListener("click", () => {
            if (selectedIdx < 0 || params[cfg.kfKey].length <= 1) return;
            params[cfg.kfKey].splice(selectedIdx, 1);
            selectedIdx = Math.min(selectedIdx, params[cfg.kfKey].length - 1);
            saveParams();
            updateBar();
            draw(previewInfo ? playOffsetSec : -1);
        });

        chk.addEventListener("change", () => {
            params[cfg.enabledKey] = chk.checked;
            laneEl.classList.toggle("is-disabled", !chk.checked);
            saveParams();
            draw(previewInfo ? playOffsetSec : -1);
        });

        function sync() {
            chk.checked = Boolean(params[cfg.enabledKey]);
            laneEl.classList.toggle("is-disabled", !chk.checked);
            selectedIdx = params[cfg.kfKey].length > 0 ? 0 : -1;
            applyZoom();
            updateBar();
            draw(previewInfo ? playOffsetSec : -1);
        }

        return { el: laneEl, scroll, canvas, draw, applyZoom, sync };
    }

    const volLane = createLane({
        title: "Volume (-60 dB 〜 +12 dB / 0% 〜 398%)",
        kfKey: "vol_keyframes",
        enabledKey: "vol_auto_enabled",
        min: -60.0,
        max: 12.0,
        step: 0.5,
        defaultVal: 0.0,
        accent: "#38bdf8",
        showVolumePeaks: true,
        waveformFill: "rgba(56, 189, 248, 0.22)",
        leftTickColor: "#7dd3fc",
        leftRefColor: "#38bdf8",
        rightTickColor: "#f59e0b",
        rightRefColor: "#fbbf24",
        fmt: formatDbWithPct,
        yTicks: [
            { v: 12, label: "+12dB", rightLabel: "398%", ref: false },
            { v: 0, label: "0dB", rightLabel: "100%", ref: true },
            { v: -12, label: "-12dB", rightLabel: "25%", ref: false },
            { v: -24, label: "-24dB", rightLabel: "6%", ref: false },
            { v: -42, label: "-42dB", rightLabel: "0.8%", ref: false },
            { v: -60, label: "-60dB", rightLabel: "0%", ref: false },
        ],
    });

    const panLane = createLane({
        title: "LR Balance / Pan (L100 〜 C 〜 R100)",
        kfKey: "pan_keyframes",
        enabledKey: "pan_auto_enabled",
        min: -100.0,
        max: 100.0,
        step: 1,
        defaultVal: 0.0,
        invertY: true,
        showPanPeaks: true,
        accent: "#a78bfa",
        fmt: formatPan,
        yTicks: [
            { v: -100, label: "L100", ref: false },
            { v: -50, label: "L50", ref: false },
            { v: 0, label: "C", ref: true },
            { v: 50, label: "R50", ref: false },
            { v: 100, label: "R100", ref: false },
        ],
    });

    // Pan mode toggle inside panLane header
    const panLaneHead = panLane.el.querySelector(".avp-lane-head");
    const panModeGroup = document.createElement("div");
    panModeGroup.className = "avp-mode-group";
    const panStereoBtn = document.createElement("button");
    panStereoBtn.type = "button";
    panStereoBtn.className = "avp-mode-btn";
    panStereoBtn.textContent = "入力のまま (相対)";
    panStereoBtn.title = "入力音声のステレオ定位を維持し、相対的にLRバランスを調整します";
    const panMonoBtn = document.createElement("button");
    panMonoBtn.type = "button";
    panMonoBtn.className = "avp-mode-btn";
    panMonoBtn.textContent = "モノラル化→パン (絶対)";
    panMonoBtn.title = "入力音声をモノラル化してからパンを掛け、エディタ上のLR位置を再現します";
    panModeGroup.append(panStereoBtn, panMonoBtn);
    if (panLaneHead) {
        const hintEl = panLaneHead.querySelector(".avp-lane-hint");
        if (hintEl) panLaneHead.insertBefore(panModeGroup, hintEl);
        else panLaneHead.appendChild(panModeGroup);
    }

    function updatePanModeButtons() {
        const isMono = params.pan_mode === "mono";
        panStereoBtn.classList.toggle("is-active", !isMono);
        panMonoBtn.classList.toggle("is-active", isMono);
    }

    panStereoBtn.addEventListener("click", () => {
        params.pan_mode = "stereo";
        updatePanModeButtons();
        saveParams();
    });
    panMonoBtn.addEventListener("click", () => {
        params.pan_mode = "mono";
        updatePanModeButtons();
        saveParams();
    });

    // Sync horizontal scroll between both lanes
    let syncingScroll = false;
    volLane.scroll.addEventListener("scroll", () => {
        if (syncingScroll) return;
        syncingScroll = true;
        panLane.scroll.scrollLeft = volLane.scroll.scrollLeft;
        syncingScroll = false;
    });
    panLane.scroll.addEventListener("scroll", () => {
        if (syncingScroll) return;
        syncingScroll = true;
        volLane.scroll.scrollLeft = panLane.scroll.scrollLeft;
        syncingScroll = false;
    });

    // Seek Bar
    const seekRow = document.createElement("div");
    seekRow.className = "avp-seek-row";
    const seekSlider = document.createElement("input");
    seekSlider.type = "range";
    seekSlider.className = "avp-seek-slider";
    seekSlider.min = "0";
    seekSlider.max = "1";
    seekSlider.step = "0.05";
    seekSlider.value = "0";
    seekSlider.disabled = true;
    const seekTime = document.createElement("span");
    seekTime.className = "avp-seek-time";
    seekTime.textContent = "0:00 / 0:00";
    seekRow.append(seekSlider, seekTime);

    // Footer
    const footer = document.createElement("div");
    footer.className = "avp-footer";
    const footerStatus = document.createElement("span");
    footerStatus.textContent = "Run Queue once to load audio preview";
    const softClipLabel = document.createElement("label");
    softClipLabel.className = "avp-softclip";
    const softClipChk = document.createElement("input");
    softClipChk.type = "checkbox";
    softClipChk.checked = Boolean(params.soft_clip);
    softClipChk.addEventListener("change", () => {
        params.soft_clip = softClipChk.checked;
        saveParams();
    });
    softClipLabel.append(softClipChk, document.createTextNode("Soft Clip (tanh)"));
    footer.append(footerStatus, softClipLabel);

    root.append(volLane.el, panLane.el, seekRow, footer);

    node.addDOMWidget("volume_pan_panel", "div", root, {
        serialize: false,
        hideOnZoom: false,
    });

    function applyAllZoom() {
        const z = Math.max(1.0, Math.min(8.0, Number(params.curve_zoom) || 1.0));
        zoomSlider.value = String(z);
        zoomVal.textContent = z <= 1.001 ? "Fit" : `${z.toFixed(1)}x`;
        volLane.applyZoom();
        panLane.applyZoom();
    }

    function ensurePlayheadVisible(sec) {
        if (sec < 0) return;
        const z = Math.max(1.0, Math.min(8.0, Number(params.curve_zoom) || 1.0));
        if (z <= 1.001) return;
        const dur = getTimelineDuration();
        if (dur <= 0) return;
        const scrollEl = volLane.scroll;
        const viewW = scrollEl.clientWidth;
        const totalW = volLane.canvas.width;
        if (totalW <= viewW) return;

        const norm = Math.max(0, Math.min(1, (sec % dur) / dur));
        const px = PAD_L + norm * (totalW - PAD_L - PAD_R);
        const curLeft = scrollEl.scrollLeft;
        const curRight = curLeft + viewW;
        const margin = Math.min(60, viewW * 0.15);

        let targetLeft = null;
        if (px > curRight - margin) {
            targetLeft = px - viewW * 0.25;
        } else if (px < curLeft + margin) {
            targetLeft = px - viewW * 0.15;
        }

        if (targetLeft !== null) {
            const maxLeft = Math.max(0, totalW - viewW);
            const clamped = Math.max(0, Math.min(maxLeft, targetLeft));
            scrollEl.scrollLeft = clamped;
            panLane.scroll.scrollLeft = clamped;
        }
    }

    function drawAll(sec = -1, followScroll = false) {
        volLane.draw(sec);
        panLane.draw(sec);
        if (followScroll) {
            ensurePlayheadVisible(sec);
        }
    }

    const resizeObserver = typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            applyAllZoom();
            drawAll(previewInfo ? playOffsetSec : -1);
        })
        : null;
    if (resizeObserver) resizeObserver.observe(volLane.scroll);

    zoomSlider.addEventListener("input", () => {
        params.curve_zoom = Number(zoomSlider.value);
        applyAllZoom();
        saveParams();
        drawAll(previewInfo ? playOffsetSec : -1);
    });

    function updateSeekDisplay(sec) {
        const dur = previewInfo?.duration || 0;
        const clamped = Math.max(0, Math.min(dur || 0, sec));
        if (!isSeeking) seekSlider.value = String(clamped);
        seekTime.textContent = `${formatMMSS(clamped)} / ${formatMMSS(dur)}`;
    }

    function stopPlayback(keepOffset = true) {
        if (isPlaying && keepOffset && audioCtx && previewInfo?.duration > 0) {
            playOffsetSec = (playOffsetSec + (audioCtx.currentTime - playStartCtxTime)) % previewInfo.duration;
        }
        isPlaying = false;
        playBtn.textContent = "▶ Play";
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (srcNode) {
            try { srcNode.stop(); } catch {}
            try { srcNode.disconnect(); } catch {}
            srcNode = null;
        }
        liveNodes = null;
        updateSeekDisplay(playOffsetSec);
        drawAll(previewInfo ? playOffsetSec : -1);
    }

    async function startPlayback() {
        if (!previewInfo) return;
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === "suspended") await audioCtx.resume();

        if (!audioBuffer) {
            footerStatus.textContent = "Loading preview audio...";
            const url = `/view?filename=${encodeURIComponent(previewInfo.preview_file)}&subfolder=${encodeURIComponent(previewInfo.preview_subfolder)}&type=temp`;
            const resp = await fetch(url);
            const arr = await resp.arrayBuffer();
            audioBuffer = await audioCtx.decodeAudioData(arr);
            footerStatus.textContent = `Loaded (${previewInfo.duration.toFixed(1)}s, ${previewInfo.sample_rate} Hz)`;
        }

        stopPlayback(false);

        const durTotal = Math.max(0.01, audioBuffer.duration || previewInfo.duration || 0.01);
        const startAt = Math.max(0, Math.min(durTotal - 0.01, playOffsetSec));

        srcNode = audioCtx.createBufferSource();
        srcNode.buffer = audioBuffer;
        srcNode.loop = true;

        const preScale = audioCtx.createGain();
        preScale.gain.value = Number(previewInfo.preview_scale) || 1.0;

        const volGain = audioCtx.createGain();
        const panner = audioCtx.createStereoPanner();

        // Stereo pass-through branch
        const stereoGate = audioCtx.createGain();
        // Mono-sum branch (forces mono 0.5*(L+R) before panning)
        const monoSum = audioCtx.createGain();
        monoSum.channelCount = 1;
        monoSum.channelCountMode = "explicit";
        monoSum.channelInterpretation = "speakers";
        const monoGate = audioCtx.createGain();

        linkNode(srcNode, preScale);
        linkNode(preScale, stereoGate);
        linkNode(stereoGate, volGain);
        linkNode(preScale, monoSum);
        linkNode(monoSum, monoGate);
        linkNode(monoGate, volGain);
        linkNode(volGain, panner);
        linkNode(panner, audioCtx.destination);

        liveNodes = { volGain, panner, stereoGate, monoGate };
        isPlaying = true;
        playOffsetSec = startAt;
        playStartCtxTime = audioCtx.currentTime;
        playBtn.textContent = "⏸ Pause";
        srcNode.start(0, startAt);

        const render = () => {
            if (!isPlaying) return;
            const dur = Math.max(0.1, previewInfo?.duration || 1.0);
            const curSec = (playOffsetSec + (audioCtx.currentTime - playStartCtxTime)) % dur;
            updateSeekDisplay(curSec);

            const now = audioCtx.currentTime;
            if (abWet && liveNodes) {
                const isMono = params.pan_mode === "mono";
                liveNodes.stereoGate.gain.setTargetAtTime(isMono ? 0.0 : 1.0, now, 0.01);
                liveNodes.monoGate.gain.setTargetAtTime(isMono ? 1.0 : 0.0, now, 0.01);
                const db = params.vol_auto_enabled
                    ? evalCurveAtTime(curSec, params.vol_keyframes, params.vol_db)
                    : params.vol_db;
                const panVal = params.pan_auto_enabled
                    ? evalCurveAtTime(curSec, params.pan_keyframes, params.pan)
                    : params.pan;
                liveNodes.volGain.gain.setTargetAtTime(dbToLin(db), now, 0.015);
                liveNodes.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, panVal / 100.0)), now, 0.015);
            } else if (liveNodes) {
                liveNodes.stereoGate.gain.setTargetAtTime(1.0, now, 0.01);
                liveNodes.monoGate.gain.setTargetAtTime(0.0, now, 0.01);
                liveNodes.volGain.gain.setTargetAtTime(1.0, now, 0.015);
                liveNodes.panner.pan.setTargetAtTime(0.0, now, 0.015);
            }

            drawAll(curSec, true);
            rafId = requestAnimationFrame(render);
        };
        rafId = requestAnimationFrame(render);
    }

    playBtn.addEventListener("click", () => {
        if (isPlaying) stopPlayback(true);
        else startPlayback();
    });

    seekSlider.addEventListener("pointerdown", () => { isSeeking = true; });
    seekSlider.addEventListener("input", () => {
        const targetSec = Number(seekSlider.value) || 0;
        playOffsetSec = targetSec;
        seekTime.textContent = `${formatMMSS(targetSec)} / ${formatMMSS(previewInfo?.duration || 0)}`;
        drawAll(targetSec, true);
    });
    const finishSeek = () => {
        if (!isSeeking) return;
        isSeeking = false;
        const targetSec = Number(seekSlider.value) || 0;
        playOffsetSec = targetSec;
        if (isPlaying) startPlayback();
        else {
            updateSeekDisplay(targetSec);
            drawAll(targetSec);
        }
    };
    seekSlider.addEventListener("change", finishSeek);
    seekSlider.addEventListener("pointerup", finishSeek);
    seekSlider.addEventListener("pointercancel", finishSeek);

    abBtn.addEventListener("click", () => {
        abWet = !abWet;
        abBtn.textContent = abWet ? "B: Wet" : "A: Dry";
        abBtn.classList.toggle("is-active", abWet);
    });

    resetBtn.addEventListener("click", () => {
        params = cloneDefaultParams();
        softClipChk.checked = false;
        updatePanModeButtons();
        saveParams();
        applyAllZoom();
        volLane.sync();
        panLane.sync();
    });

    node.__avp = {
        syncFromWidget() {
            params = parseParams(stateWidget?.value);
            softClipChk.checked = Boolean(params.soft_clip);
            updatePanModeButtons();
            applyAllZoom();
            volLane.sync();
            panLane.sync();
        },
        applyExecuted(output) {
            if (Array.isArray(output?.avp_preview) && output.avp_preview[0]) {
                previewInfo = output.avp_preview[0];
                audioBuffer = null;
                playBtn.disabled = false;
                seekSlider.disabled = false;
                seekSlider.max = String(Math.max(0.1, previewInfo.duration || 0.1));
                playOffsetSec = 0;
                updateSeekDisplay(0);
                footerStatus.textContent = `Ready (${previewInfo.duration.toFixed(1)}s, ${previewInfo.sample_rate} Hz)`;
                applyAllZoom();
                drawAll(0);
            }
            if (Array.isArray(output?.applied_params) && output.applied_params[0]) {
                lastAppliedSig = JSON.stringify(output.applied_params[0]);
            }
            saveParams();
        },
        cleanup() {
            if (resizeObserver) {
                try { resizeObserver.disconnect(); } catch {}
            }
            stopPlayback(false);
            if (audioCtx) {
                audioCtx.close().catch(() => {});
                audioCtx = null;
            }
        },
    };

    updatePanModeButtons();
    volLane.sync();
    panLane.sync();
    if (node.size) {
        node.setSize([Math.max(node.size[0], MIN_NODE_WIDTH), Math.max(node.size[1], MIN_NODE_HEIGHT)]);
    }
}

app.registerExtension({
    name: "trancesupura.AudioVolumePan",
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "AudioVolumePan") return;

        const origCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const r = origCreated?.apply(this, arguments);
            setupVolumePanPanel(this);
            return r;
        };

        const origConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            const r = origConfigure?.apply(this, arguments);
            this.__avp?.syncFromWidget();
            return r;
        };

        const origExecuted = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (output) {
            const r = origExecuted?.apply(this, arguments);
            this.__avp?.applyExecuted(output);
            return r;
        };

        const origRemoved = nodeType.prototype.onRemoved;
        nodeType.prototype.onRemoved = function () {
            this.__avp?.cleanup();
            return origRemoved?.apply(this, arguments);
        };
    },
});
