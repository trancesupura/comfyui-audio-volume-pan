import json
import math
import os
import re
import uuid
import wave

import numpy as np
import torch
import folder_paths


VALID_CURVES = {"linear", "ease_in", "ease_out", "ease_in_out"}


def _safe_float(val, default, lo, hi):
    try:
        n = float(val)
        if not math.isfinite(n):
            return default
        return max(lo, min(hi, n))
    except Exception:
        return default


def _parse_keyframes(raw_kfs, val_default, lo, hi):
    if not isinstance(raw_kfs, list):
        return []
    kfs = []
    for item in raw_kfs:
        if not isinstance(item, dict):
            continue
        t = _safe_float(item.get("t", 0.0), 0.0, 0.0, 86400.0)
        v = _safe_float(item.get("v", val_default), val_default, lo, hi)
        curve = str(item.get("curve", "linear"))
        if curve not in VALID_CURVES:
            curve = "linear"
        kfs.append({"t": t, "v": v, "curve": curve})
    kfs.sort(key=lambda x: x["t"])
    return kfs


def _parse_params(raw_json):
    defaults = {
        "vol_auto_enabled": True,
        "pan_auto_enabled": True,
        "vol_db": 0.0,           # static dB (-60..+12)
        "pan": 0.0,              # static pan (-100..+100)
        "pan_mode": "stereo",    # "stereo" (relative) | "mono" (mono-sum then pan)
        "vol_keyframes": [
            {"t": 0.0, "v": 0.0, "curve": "ease_in_out"},
            {"t": 10.0, "v": 0.0, "curve": "ease_in_out"},
        ],
        "pan_keyframes": [
            {"t": 0.0, "v": 0.0, "curve": "ease_in_out"},
            {"t": 10.0, "v": 0.0, "curve": "ease_in_out"},
        ],
        "curve_zoom": 1.0,
        "soft_clip": False,
    }
    if not raw_json:
        return defaults
    try:
        obj = json.loads(raw_json) if isinstance(raw_json, str) else raw_json
        if not isinstance(obj, dict):
            return defaults
    except Exception:
        return defaults

    return {
        "vol_auto_enabled": bool(obj.get("vol_auto_enabled", defaults["vol_auto_enabled"])),
        "pan_auto_enabled": bool(obj.get("pan_auto_enabled", defaults["pan_auto_enabled"])),
        "vol_db": _safe_float(obj.get("vol_db", defaults["vol_db"]), defaults["vol_db"], -60.0, 12.0),
        "pan": _safe_float(obj.get("pan", defaults["pan"]), defaults["pan"], -100.0, 100.0),
        "pan_mode": "mono" if str(obj.get("pan_mode", "stereo")) == "mono" else "stereo",
        "vol_keyframes": _parse_keyframes(obj.get("vol_keyframes", []), 0.0, -60.0, 12.0),
        "pan_keyframes": _parse_keyframes(obj.get("pan_keyframes", []), 0.0, -100.0, 100.0),
        "curve_zoom": _safe_float(obj.get("curve_zoom", defaults["curve_zoom"]), defaults["curve_zoom"], 1.0, 8.0),
        "soft_clip": bool(obj.get("soft_clip", defaults["soft_clip"])),
    }


def _apply_easing_np(u, curve):
    if curve == "ease_in":
        return u * u
    if curve == "ease_out":
        return 1.0 - (1.0 - u) * (1.0 - u)
    if curve == "ease_in_out":
        return np.where(u < 0.5, 2.0 * u * u, 1.0 - ((-2.0 * u + 2.0) ** 2) * 0.5)
    return u


def _build_curve(t_len, sr, keyframes, fallback_val):
    if t_len <= 0:
        return np.zeros((0,), dtype=np.float32)
    if not keyframes:
        return np.full((t_len,), float(fallback_val), dtype=np.float32)

    kfs = sorted(keyframes, key=lambda x: x["t"])
    times = np.arange(t_len, dtype=np.float64) / float(sr)
    out = np.empty((t_len,), dtype=np.float32)

    out[times <= kfs[0]["t"]] = float(kfs[0]["v"])
    out[times >= kfs[-1]["t"]] = float(kfs[-1]["v"])

    for i in range(len(kfs) - 1):
        t0 = kfs[i]["t"]
        v0 = float(kfs[i]["v"])
        curve = kfs[i]["curve"]
        t1 = kfs[i + 1]["t"]
        v1 = float(kfs[i + 1]["v"])
        if t1 <= t0:
            continue
        mask = (times > t0) & (times < t1)
        if not np.any(mask):
            continue
        u = ((times[mask] - t0) / (t1 - t0)).astype(np.float32)
        eased = _apply_easing_np(u, curve)
        out[mask] = v0 + (v1 - v0) * eased

    return out


def _db_to_lin_np(db_arr):
    # Treat <= -59.9 dB as true silence
    lin = np.power(10.0, db_arr / 20.0).astype(np.float32)
    return np.where(db_arr <= -59.9, 0.0, lin).astype(np.float32)


def _apply_pan_gains(pan_curve):
    """Equal-power balance/pan mapping from pan in [-100..+100] to (gain_l, gain_r)."""
    # p in [-1, 1] -> angle in [0, pi/2]
    p = np.clip(pan_curve / 100.0, -1.0, 1.0)
    angle = (p + 1.0) * (np.pi * 0.25)
    # Scale by sqrt(2) so center (angle=pi/4) has unity gain (1.0, 1.0)
    scale = math.sqrt(2.0)
    gain_l = (np.cos(angle) * scale).astype(np.float32)
    gain_r = (np.sin(angle) * scale).astype(np.float32)
    return gain_l, gain_r


def _compute_waveform_peaks(audio_2ch, num_bins=1024):
    left = audio_2ch[0]
    right = audio_2ch[1]
    mono = 0.5 * (left + right)
    t_len = mono.shape[0]
    if t_len == 0:
        return [], [], []
    bins = min(num_bins, t_len)
    edges = np.linspace(0, t_len, bins + 1, dtype=np.int64)
    abs_mono = np.abs(mono)
    peaks = np.zeros(bins, dtype=np.float32)
    pan_list = []
    for i in range(bins):
        s, e = edges[i], edges[i + 1]
        if e > s:
            peaks[i] = float(np.max(abs_mono[s:e]))
            rms_l = float(np.sqrt(np.mean(left[s:e] * left[s:e])))
            rms_r = float(np.sqrt(np.mean(right[s:e] * right[s:e])))
            denom = rms_l + rms_r
            if denom > 0.002:
                bal = ((rms_r - rms_l) / denom) * 100.0
                pan_list.append(round(float(max(-100.0, min(100.0, bal))), 1))
            else:
                pan_list.append(None)
        else:
            pan_list.append(None)
    raw_list = [round(float(x), 4) for x in peaks]
    max_p = float(np.max(peaks))
    if max_p > 1e-6:
        norm_peaks = peaks / max_p
    else:
        norm_peaks = peaks
    norm_list = [round(float(x), 3) for x in norm_peaks]
    return norm_list, raw_list, pan_list


def _sanitize_node_id(raw_id):
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "_", str(raw_id or "0"))
    return cleaned[:64] if cleaned else "0"


def _save_preview_wav(audio_2ch, sr, unique_id):
    temp_dir = folder_paths.get_temp_directory()
    sub = "avp_preview"
    out_dir = os.path.realpath(os.path.join(temp_dir, sub))
    os.makedirs(out_dir, exist_ok=True)

    safe_id = _sanitize_node_id(unique_id)
    prefix = f"avp_{safe_id}_"
    for fn in os.listdir(out_dir):
        if fn.startswith(prefix) and fn.endswith(".wav"):
            old_path = os.path.realpath(os.path.join(out_dir, fn))
            if os.path.commonpath([out_dir, old_path]) == out_dir:
                try:
                    os.remove(old_path)
                except OSError:
                    pass

    peak = float(np.max(np.abs(audio_2ch))) if audio_2ch.size > 0 else 0.0
    scale = 1.0
    data = audio_2ch
    if peak > 1.0:
        scale = peak
        data = audio_2ch / scale

    filename = f"{prefix}{uuid.uuid4().hex[:8]}.wav"
    filepath = os.path.realpath(os.path.join(out_dir, filename))
    if os.path.commonpath([out_dir, filepath]) != out_dir:
        raise ValueError("Invalid preview file path.")

    interleaved = np.clip(data.T, -1.0, 1.0)
    pcm16 = (interleaved * 32767.0).astype(np.int16)

    with wave.open(filepath, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(int(sr))
        wf.writeframes(pcm16.tobytes())

    return filename, sub, float(scale)


class AudioVolumePan:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "audio": ("AUDIO",),
            },
            "optional": {
                "state_json": ("STRING", {"default": "", "multiline": False}),
            },
            "hidden": {
                "unique_id": "UNIQUE_ID",
            },
        }

    RETURN_TYPES = ("AUDIO",)
    RETURN_NAMES = ("audio",)
    FUNCTION = "process"
    CATEGORY = "audio/effects"
    OUTPUT_NODE = False

    def process(self, audio, state_json="", unique_id="0"):
        waveform = audio["waveform"]
        sr = int(audio["sample_rate"])
        params = _parse_params(state_json)

        b_size, ch_count, t_len = waveform.shape
        out_list = []
        preview_info = None

        use_vol_auto = params["vol_auto_enabled"] and len(params["vol_keyframes"]) > 0
        use_pan_auto = params["pan_auto_enabled"] and len(params["pan_keyframes"]) > 0

        if use_vol_auto:
            vol_db_curve = _build_curve(t_len, sr, params["vol_keyframes"], params["vol_db"])
        else:
            vol_db_curve = np.full((t_len,), params["vol_db"], dtype=np.float32)

        vol_lin_curve = _db_to_lin_np(vol_db_curve)

        if use_pan_auto:
            pan_curve = _build_curve(t_len, sr, params["pan_keyframes"], params["pan"])
        else:
            pan_curve = np.full((t_len,), params["pan"], dtype=np.float32)

        gain_l, gain_r = _apply_pan_gains(pan_curve)

        for b in range(b_size):
            w_np = waveform[b].detach().cpu().numpy().astype(np.float32)
            if ch_count == 1:
                dry_2ch = np.stack([w_np[0], w_np[0]], axis=0)
            else:
                dry_2ch = w_np[:2]

            if b == 0:
                p_file, p_sub, p_scale = _save_preview_wav(dry_2ch, sr, str(unique_id))
                peaks, raw_peaks, pan_peaks = _compute_waveform_peaks(dry_2ch, num_bins=1024)
                preview_info = {
                    "preview_file": p_file,
                    "preview_subfolder": p_sub,
                    "preview_scale": p_scale,
                    "sample_rate": sr,
                    "duration": float(t_len / max(1, sr)),
                    "waveform_peaks": peaks,
                    "volume_peaks": raw_peaks,
                    "pan_peaks": pan_peaks,
                }

            if params["pan_mode"] == "mono":
                mono = 0.5 * (dry_2ch[0] + dry_2ch[1])
                out_l = mono * vol_lin_curve * gain_l
                out_r = mono * vol_lin_curve * gain_r
            else:
                out_l = dry_2ch[0] * vol_lin_curve * gain_l
                out_r = dry_2ch[1] * vol_lin_curve * gain_r
            processed = np.stack([out_l, out_r], axis=0).astype(np.float32)

            if params["soft_clip"]:
                processed = np.tanh(processed).astype(np.float32)

            out_list.append(torch.from_numpy(processed))

        out_tensor = torch.stack(out_list, dim=0).to(waveform.device, dtype=waveform.dtype)
        out_audio = {"waveform": out_tensor, "sample_rate": sr}

        return {
            "ui": {
                "avp_preview": [preview_info] if preview_info else [],
                "applied_params": [params],
            },
            "result": (out_audio,),
        }


NODE_CLASS_MAPPINGS = {
    "AudioVolumePan": AudioVolumePan,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "AudioVolumePan": "Audio Volume & Pan Automation",
}
