'use strict';

/**
 * CyanLabel v6.8 — Armoury & Tech Sales Thermal Label Suite
 * Pure Vanilla JS • 100% Offline • Scannable SVG Code 128B & ISO QR Engine
 */

const CyanLabel = (() => {
    const STORAGE_KEYS = {
        settings: 'cyanlabel_v68_settings',
        activeModule: 'cyanlabel_v68_module',
        armDraft: 'cyanlabel_v68_draft_armoury',
        techDraft: 'cyanlabel_v68_draft_tech',
        history: 'cyanlabel_v68_history',
        batch: 'cyanlabel_v68_batch',
        presets: 'cyanlabel_v68_presets',
        lastArm: 'cyanlabel_v68_last_arm',
        lastTech: 'cyanlabel_v68_last_tech',
        skuSeq: 'cyanlabel_v68_sku_seq'
    };

    const ROLL_PROFILES = {
        '62x100': { pageWidth: '62mm', pageHeight: '100mm', canvasWidth: '56mm', hint: 'Brother QL-700 (62mm × 100mm • 56mm printable)', cls: 'roll-62x100' },
        '62x80':  { pageWidth: '62mm', pageHeight: '80mm',  canvasWidth: '56mm', hint: 'Brother QL-700 (62mm × 80mm • 56mm printable)',  cls: 'roll-62x80' },
        '72x80':  { pageWidth: '72mm', pageHeight: '80mm',  canvasWidth: '68mm', hint: 'Thermal Receipt (72mm × 80mm • 68mm printable)', cls: 'roll-72-receipt' },
        '72x100': { pageWidth: '72mm', pageHeight: '100mm', canvasWidth: '68mm', hint: 'Thermal Receipt (72mm × 100mm • 68mm printable)', cls: 'roll-72x100' }
    };

    const DEFAULT_SETTINGS = {
        sys_theme: 'light',
        sys_store_header: 'TENTERFIELD FIREARMS',
        sys_tech_header: 'CYAN TECH',
        sys_staff_footer: '',
        sys_tax_mode: 'inc',
        sys_roll_profile: '62x100',
        sys_label_style: 'style-standard',
        sys_text_size: '1',
        sys_font_family: 'font-clean',
        sys_darkness: 'normal',
        sys_default_copies: 1,
        sys_preview_zoom: 1,
        sys_offset_x: 0,
        sys_offset_y: 0,
        sys_discount_steps: '-10%, -15%, -20%, -$50, -$100',
        sys_barcode_payload: 'serial',
        sys_arm_barcode_type: 'code128',
        sys_tech_barcode_type: 'code128',
        sys_barcode_height: 'standard',
        toggle_show_category: true,
        toggle_show_condition: true,
        toggle_show_rego: true,
        toggle_show_book: true,
        toggle_show_ribbon: true,
        toggle_show_barcode: true,
        toggle_show_notes: true,
        toggle_receipt_dual: true,
        toggle_auto_upper: true,
        toggle_auto_title: false,
        toggle_scanner_wedge: true,
        toggle_smart_prefix: true,
        toggle_cost_tracking: false,
        toggle_bundle_mode: false,
        toggle_dup_warn: true,
        toggle_unsaved_guard: true,
        toggle_pc_specs: true
    };

    const ARM_FIELDS = [
        'arm_item_type', 'arm_category', 'arm_manufacturer', 'arm_model',
        'arm_calibre', 'arm_action', 'arm_barrel', 'arm_shot_capacity',
        'arm_thermal_sensor', 'arm_thermal_mag', 'arm_thermal_lens',
        'arm_optic_mag', 'arm_optic_tube', 'arm_optic_reticle',
        'arm_ammo_calibre', 'arm_ammo_qty',
        'arm_notes', 'arm_internal_notes',
        'arm_serial', 'arm_rego', 'arm_book', 'arm_sku', 'arm_bundle_suffix',
        'arm_cost_price', 'arm_supplier',
        'arm_price', 'arm_chk_on_sale', 'arm_was_price',
        'arm_ribbon', 'arm_condition', 'arm_condition_custom', 'arm_copies',
        'arm_consignor_name', 'arm_consignor_phone'
    ];

    const TECH_FIELDS = [
        'tech_device_type', 'tech_manufacturer', 'tech_model',
        'tech_storage', 'tech_ram', 'tech_network', 'tech_battery',
        'tech_cpu', 'tech_gpu',
        'tech_notes', 'tech_internal_notes',
        'tech_imei', 'tech_sku', 'tech_bundle_suffix',
        'tech_cost_price', 'tech_supplier',
        'tech_price', 'tech_chk_on_sale', 'tech_was_price',
        'tech_ribbon', 'tech_condition', 'tech_condition_custom', 'tech_copies'
    ];

    let state = {
        activeModule: 'armoury',
        settings: { ...DEFAULT_SETTINGS },
        history: [],
        batch: [],
        presets: []
    };

    let toastTimer = null;
    let scannerBuffer = '';
    let scannerLastTime = 0;

    // -----------------------------------------------------------------
    // SAFE STORAGE & STRING HELPERS
    // -----------------------------------------------------------------
    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function writeJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            /* Storage full or blocked */
        }
    }

    function $(id) {
        return document.getElementById(id);
    }

    function val(id) {
        const el = $(id);
        if (!el) return '';
        return el.type === 'checkbox' ? el.checked : (el.value || '');
    }

    function setVal(id, value) {
        const el = $(id);
        if (!el) return;
        if (el.type === 'checkbox') el.checked = Boolean(value);
        else el.value = value == null ? '' : String(value);
    }

    function escapeHtml(str) {
        return String(str || '').replace(/[&<>"']/g, ch => ({
            '&': '&',
            '<': '<',
            '>': '>',
            '"': '"',
            "'": '''
        }[ch]));
    }

    function parseMoney(raw) {
        const cleaned = String(raw || '').replace(/[^0-9.]/g, '');
        if (!cleaned) return NaN;
        const num = parseFloat(cleaned);
        return Number.isFinite(num) ? num : NaN;
    }

    function formatDisplayPrice(raw) {
        const text = String(raw || '').trim();
        if (!text) return '';
        // Preserve non-standard strings such as "$15/wk" or "POA"
        if (/[a-zA-Z/]/.test(text)) return text.toUpperCase();
        const num = parseMoney(text);
        if (!Number.isFinite(num)) return text;
        const hasDecimals = Math.abs(num % 1) > 0.001;
        return '$' + num.toLocaleString('en-AU', {
            minimumFractionDigits: hasDecimals ? 2 : 0,
            maximumFractionDigits: hasDecimals ? 2 : 0
        });
    }

    function formatAuPhone(raw) {
        const digits = String(raw || '').replace(/\D/g, '');
        if (digits.length === 10 && digits.startsWith('04')) {
            return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
        }
        if (digits.length === 10 && digits.startsWith('0')) {
            return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
        }
        return String(raw || '').trim();
    }

    function toTitleCase(str) {
        return String(str || '').replace(/\b([a-z])/gi, (m, c, offset, full) => {
            if (offset > 0 && /[A-Z0-9-]/.test(full[offset - 1])) return m;
            return c.toUpperCase();
        }).replace(/\b([A-Za-z])([A-Za-z]*)\b/g, (m, first, rest) => {
            // Preserve short uppercase acronyms (e.g. SCSA, HP, MSI, CZ, RTX)
            if (m.length <= 4 && m === m.toUpperCase()) return m;
            return first.toUpperCase() + rest.toLowerCase();
        });
    }

    function showToast(msg, type = '') {
        const el = $('toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'toast-notification no-print show' + (type ? ` toast-${type}` : '');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.classList.remove('show');
        }, 2400);
    }

    function nextSkuCode(prefix) {
        const current = parseInt(localStorage.getItem(STORAGE_KEYS.skuSeq) || '100', 10) || 100;
        const next = current + 1;
        localStorage.setItem(STORAGE_KEYS.skuSeq, String(next));
        const rand = Math.floor(10 + Math.random() * 90);
        return `${prefix}-${String(next).slice(-4)}${rand}`;
    }

    function getSizeClass(scaleVal) {
        const n = parseFloat(scaleVal) || 1;
        if (n <= 0.92) return 'lbl-size-sm';
        if (n <= 1.05) return 'lbl-size-md';
        if (n <= 1.2) return 'lbl-size-lg';
        if (n <= 1.33) return 'lbl-size-xl';
        return 'lbl-size-xxl';
    }

    function getConditionClass(condRaw) {
        const c = String(condRaw || '').toLowerCase();
        if (c.includes('gun storage')) return 'cond-storage lbl-badge-storage';
        if (c.includes('consign')) return 'cond-consignment';
        if (c.includes('as is')) return 'cond-asis';
        if (c.includes('part')) return 'cond-parts';
        if (c.includes('ex-demo') || c.includes('demo')) return 'cond-exdemo';
        if (c.includes('new')) return 'cond-new';
        return 'cond-used';
    }

    // -----------------------------------------------------------------
    // REAL OFFLINE BARCODE ENGINE: CODE 128B & ISO/IEC 18004 QR (SVG)
    // -----------------------------------------------------------------
    const Barcode = {
        CODE128_PATTERNS: [
            "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
            "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
            "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
            "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
            "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
            "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
            "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
            "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
            "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
            "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
            "114131","311141","411131","211412","211214","211232","2331112"
        ],

        // GF(256) helpers for real QR Reed-Solomon ECC
        _gfReady: false,
        _gfExp: new Uint8Array(512),
        _gfLog: new Uint8Array(256),
        initGF() {
            if (this._gfReady) return;
            let x = 1;
            for (let i = 0; i < 255; i++) {
                this._gfExp[i] = x;
                this._gfLog[x] = i;
                x <<= 1;
                if (x & 0x100) x ^= 0x11d;
            }
            for (let i = 255; i < 512; i++) this._gfExp[i] = this._gfExp[i - 255];
            this._gfReady = true;
        },
        gfMul(a, b) {
            if (a === 0 || b === 0) return 0;
            return this._gfExp[this._gfLog[a] + this._gfLog[b]];
        },
        rsEncode(data, ecCount) {
            this.initGF();
            let gen = [1];
            for (let i = 0; i < ecCount; i++) {
                const next = new Array(gen.length + 1).fill(0);
                const root = this._gfExp[i];
                for (let j = 0; j < gen.length; j++) {
                    next[j] ^= gen[j];
                    next[j + 1] ^= this.gfMul(gen[j], root);
                }
                gen = next;
            }
            const rem = new Array(ecCount).fill(0);
            for (let i = 0; i < data.length; i++) {
                const factor = data[i] ^ rem[0];
                rem.shift();
                rem.push(0);
                if (factor !== 0) {
                    for (let j = 0; j < ecCount; j++) {
                        rem[j] ^= this.gfMul(gen[j + 1], factor);
                    }
                }
            }
            return rem;
        },

        encodeQRMatrix(rawText) {
            // Byte-mode QR Versions 1..4, ECC Level M (real scannable output)
            const specs = [
                null,
                { size: 21, dataCw: 16, ecCw: 10, blocks: 1, align: [] },
                { size: 25, dataCw: 28, ecCw: 16, blocks: 1, align: [6, 18] },
                { size: 29, dataCw: 44, ecCw: 26, blocks: 1, align: [6, 22] },
                { size: 33, dataCw: 64, ecCw: 18, blocks: 2, align: [6, 26] }
            ];

            let bytes = new TextEncoder().encode(rawText);
            if (bytes.length > 62) bytes = bytes.slice(0, 62);

            let ver = 1;
            while (ver <= 4 && bytes.length + 2 > specs[ver].dataCw) ver++;
            if (ver > 4) ver = 4;
            const spec = specs[ver];

            // Build bit stream: Byte mode (0100), len (8 bits), data, terminator, padding
            const bits = [];
            const pushBits = (num, count) => {
                for (let i = count - 1; i >= 0; i--) bits.push((num >> i) & 1);
            };
            pushBits(0b0100, 4);
            pushBits(bytes.length, 8);
            for (const b of bytes) pushBits(b, 8);
            const maxBits = spec.dataCw * 8;
            const term = Math.min(4, maxBits - bits.length);
            pushBits(0, term);
            while (bits.length % 8 !== 0) bits.push(0);

            const dataBytes = [];
            for (let i = 0; i < bits.length; i += 8) {
                let v = 0;
                for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
                dataBytes.push(v);
            }
            const padSeq = [0xec, 0x11];
            let pIdx = 0;
            while (dataBytes.length < spec.dataCw) {
                dataBytes.push(padSeq[pIdx % 2]);
                pIdx++;
            }

            // Split into blocks, compute RS EC, interleave
            const blkSize = spec.dataCw / spec.blocks;
            const dataBlocks = [];
            const ecBlocks = [];
            for (let b = 0; b < spec.blocks; b++) {
                const slice = dataBytes.slice(b * blkSize, (b + 1) * blkSize);
                dataBlocks.push(slice);
                ecBlocks.push(this.rsEncode(slice, spec.ecCw));
            }
            const codewords = [];
            for (let i = 0; i < blkSize; i++) {
                for (let b = 0; b < spec.blocks; b++) codewords.push(dataBlocks[b][i]);
            }
            for (let i = 0; i < spec.ecCw; i++) {
                for (let b = 0; b < spec.blocks; b++) codewords.push(ecBlocks[b][i]);
            }

            const stream = [];
            for (const cw of codewords) {
                for (let i = 7; i >= 0; i--) stream.push((cw >> i) & 1);
            }

            // Build base matrix + reserved map
            const size = spec.size;
            const base = Array.from({ length: size }, () => new Uint8Array(size));
            const reserved = Array.from({ length: size }, () => new Uint8Array(size));

            const setMod = (r, c, val) => {
                if (r >= 0 && r < size && c >= 0 && c < size) {
                    base[r][c] = val ? 1 : 0;
                    reserved[r][c] = 1;
                }
            };

            const drawFinder = (r0, c0) => {
                for (let r = -1; r <= 7; r++) {
                    for (let c = -1; c <= 7; c++) {
                        const isSep = r === -1 || r === 7 || c === -1 || c === 7;
                        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
                        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
                        setMod(r0 + r, c0 + c, !isSep && (isBorder || isCenter) ? 1 : 0);
                    }
                }
            };

            drawFinder(0, 0);
            drawFinder(0, size - 7);
            drawFinder(size - 7, 0);

            // Alignment patterns
            for (const rC of spec.align) {
                for (const cC of spec.align) {
                    if (reserved[rC][cC]) continue;
                    for (let dr = -2; dr <= 2; dr++) {
                        for (let dc = -2; dc <= 2; dc++) {
                            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                            setMod(rC + dr, cC + dc, dark ? 1 : 0);
                        }
                    }
                }
            }

            // Timing patterns
            for (let i = 8; i < size - 8; i++) {
                setMod(6, i, i % 2 === 0 ? 1 : 0);
                setMod(i, 6, i % 2 === 0 ? 1 : 0);
            }

            // Reserve format info modules + dark module
            for (let i = 0; i <= 8; i++) {
                if (!reserved[8][i]) setMod(8, i, 0);
                if (!reserved[i][8]) setMod(i, 8, 0);
            }
            for (let i = size - 8; i < size; i++) {
                if (!reserved[8][i]) setMod(8, i, 0);
                if (!reserved[i][8]) setMod(i, 8, 0);
            }
            setMod(size - 8, 8, 1);

            // Place data zigzag
            let sIdx = 0;
            let upward = true;
            for (let c = size - 1; c > 0; c -= 2) {
                if (c === 6) c--;
                for (let step = 0; step < size; step++) {
                    const r = upward ? size - 1 - step : step;
                    for (let dx = 0; dx < 2; dx++) {
                        const cc = c - dx;
                        if (!reserved[r][cc]) {
                            base[r][cc] = sIdx < stream.length ? stream[sIdx++] : 0;
                        }
                    }
                }
                upward = !upward;
            }

            // Evaluate all 8 masks and apply best format info (ECC M = 00)
            const maskFn = [
                (r, c) => (r + c) % 2 === 0,
                (r) => r % 2 === 0,
                (_, c) => c % 3 === 0,
                (r, c) => (r + c) % 3 === 0,
                (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
                (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
                (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
                (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
            ];

            const calcFormat = (mask) => {
                // ECC M = 0b00
                const data = mask & 0x07;
                let b = data << 10;
                for (let i = 14; i >= 10; i--) {
                    if ((b >> i) & 1) b ^= 0x537 << (i - 10);
                }
                return ((data << 10) | b) ^ 0x5412;
            };

            const applyFormat = (mat, mask) => {
                const fmt = calcFormat(mask);
                for (let i = 14; i >= 0; i--) {
                    const bit = (fmt >> i) & 1;
                    // Copy 1 (top-left)
                    if (i >= 9) mat[8][14 - i] = bit;
                    else if (i === 8) mat[8][7] = bit;
                    else if (i === 7) mat[8][8] = bit;
                    else if (i === 6) mat[7][8] = bit;
                    else mat[i][8] = bit;
                    // Copy 2 (bottom-left & top-right)
                    if (i >= 8) mat[size - 1 - (14 - i)][8] = bit;
                    else mat[8][size - 8 + (7 - i)] = bit;
                }
            };

            const scoreMatrix = (mat) => {
                let score = 0;
                let dark = 0;
                for (let r = 0; r < size; r++) {
                    let runR = 1, runC = 1;
                    for (let c = 0; c < size; c++) {
                        dark += mat[r][c];
                        if (c > 0) {
                            if (mat[r][c] === mat[r][c - 1]) runR++;
                            else { if (runR >= 5) score += runR - 2; runR = 1; }
                            if (mat[c][r] === mat[c - 1][r]) runC++;
                            else { if (runC >= 5) score += runC - 2; runC = 1; }
                        }
                    }
                    if (runR >= 5) score += runR - 2;
                    if (runC >= 5) score += runC - 2;
                }
                const pct = Math.abs((dark * 100) / (size * size) - 50);
                score += Math.floor(pct / 5) * 10;
                return score;
            };

            let bestMat = null;
            let bestScore = Infinity;
            for (let m = 0; m < 8; m++) {
                const candidate = base.map(row => Uint8Array.from(row));
                for (let r = 0; r < size; r++) {
                    for (let c = 0; c < size; c++) {
                        if (!reserved[r][c] && maskFn[m](r, c)) candidate[r][c] ^= 1;
                    }
                }
                applyFormat(candidate, m);
                const s = scoreMatrix(candidate);
                if (s < bestScore) {
                    bestScore = s;
                    bestMat = candidate;
                }
            }
            return bestMat;
        },

        render(containerId, rawText, mode = 'code128', compact = false) {
            const container = $(containerId);
            if (!container) return;

            const safeText = String(rawText || '').replace(/[^\x20-\x7E]/g, '').trim();
            if (!safeText) {
                container.innerHTML = '';
                return;
            }

            if (mode === 'qr') {
                const mat = this.encodeQRMatrix(safeText);
                const size = mat.length;
                const q = 4;
                const total = size + q * 2;
                let path = '';
                for (let r = 0; r < size; r++) {
                    for (let c = 0; c < size; c++) {
                        if (mat[r][c]) path += `M${c + q},${r + q}h1v1h-1z`;
                    }
                }
                container.innerHTML = `<svg class="lbl-barcode-svg qr-mode" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR code ${escapeHtml(safeText)}"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${path}" fill="#000000"/></svg>`;
                return;
            }

            // Code 128B with 10-module quiet zones
            let checksum = 104;
            let pattern = this.CODE128_PATTERNS[104];
            for (let i = 0; i < safeText.length; i++) {
                const code = Math.max(0, Math.min(94, safeText.charCodeAt(i) - 32));
                checksum += code * (i + 1);
                pattern += this.CODE128_PATTERNS[code];
            }
            pattern += this.CODE128_PATTERNS[checksum % 103];
            pattern += this.CODE128_PATTERNS[106];

            const quiet = 10;
            let x = quiet;
            let rects = '';
            for (let i = 0; i < pattern.length; i++) {
                const w = parseInt(pattern[i], 10);
                if (i % 2 === 0) {
                    rects += `<rect x="${x}" y="0" width="${w}" height="40" fill="#000000"/>`;
                }
                x += w;
            }
            const totalW = x + quiet;
            const cls = 'lbl-barcode-svg' + (compact ? ' barcode-compact' : '');
            container.innerHTML = `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 40" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barcode ${escapeHtml(safeText)}"><rect width="${totalW}" height="40" fill="#ffffff"/>${rects}</svg>`;
        }
    };

    // -----------------------------------------------------------------
    // DYNAMIC @PAGE & CSS VARIABLE SYNC (ZERO BLANK-TAPE FIX)
    // -----------------------------------------------------------------
    function applyThermalPageRules() {
        const s = state.settings;
        const roll = ROLL_PROFILES[s.sys_roll_profile] || ROLL_PROFILES['62x100'];
        const root = document.documentElement;

        root.style.setProperty('--page-width', roll.pageWidth);
        root.style.setProperty('--page-height', roll.pageHeight);
        root.style.setProperty('--label-canvas-width', roll.canvasWidth);
        root.style.setProperty('--label-canvas-height', roll.pageHeight);
        root.style.setProperty('--lbl-text-scale', String(s.sys_text_size || '1'));
        root.style.setProperty('--print-offset-x', `${s.sys_offset_x || 0}mm`);
        root.style.setProperty('--print-offset-y', `${s.sys_offset_y || 0}mm`);
        root.style.setProperty('--preview-zoom', String(s.sys_preview_zoom || 1));

        document.body.classList.toggle('dark-theme', s.sys_theme === 'dark');
        document.body.dataset.darkness = s.sys_darkness || 'normal';

        let styleEl = $('dynamic-page-size');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'dynamic-page-size';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `@media print { @page { size: ${roll.pageWidth} ${roll.pageHeight}; margin: 0mm !important; } }`;

        const sizeCls = getSizeClass(s.sys_text_size);
        const dualReceiptCls = (s.sys_roll_profile.startsWith('72') && s.toggle_receipt_dual) ? ' style-receipt-dual' : '';

        [$('arm-preview-wrapper'), $('tech-preview-wrapper')].forEach(w => {
            if (w) w.className = `preview-wrapper ${roll.cls}`;
        });
        if ($('preview-armoury')) {
            $('preview-armoury').className = `label-canvas ${s.sys_label_style} ${s.sys_font_family} ${sizeCls}${dualReceiptCls}`;
        }
        if ($('preview-tech')) {
            $('preview-tech').className = `label-canvas tech-theme ${s.sys_label_style} ${s.sys_font_family} ${sizeCls}${dualReceiptCls}`;
        }
        if ($('arm-preview-hint')) $('arm-preview-hint').textContent = roll.hint;
        if ($('tech-preview-hint')) $('tech-preview-hint').textContent = roll.hint;

        // Toggle optional form groups controlled by Settings
        $('arm_cost_row')?.classList.toggle('hidden', !s.toggle_cost_tracking);
        $('tech_cost_row')?.classList.toggle('hidden', !s.toggle_cost_tracking);
        $('arm_bundle_row')?.classList.toggle('hidden', !s.toggle_bundle_mode);
        $('tech_bundle_row')?.classList.toggle('hidden', !s.toggle_bundle_mode);
        $('tech_pc_specs')?.classList.toggle('hidden', !s.toggle_pc_specs);

        renderDiscountButtons('arm');
        renderDiscountButtons('tech');
    }

    // -----------------------------------------------------------------
    // QUICK DISCOUNTS & MARGIN CALCULATOR
    // -----------------------------------------------------------------
    function renderDiscountButtons(mod) {
        const container = $(mod === 'arm' ? 'arm_discount_presets' : 'tech_discount_presets');
        const onSale = Boolean(val(mod === 'arm' ? 'arm_chk_on_sale' : 'tech_chk_on_sale'));
        if (!container) return;

        container.classList.toggle('hidden', !onSale);
        const rawSteps = String(state.settings.sys_discount_steps || '-10%, -15%, -20%, -$50, -$100')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);

        container.innerHTML = rawSteps.map(step =>
            `<button type="button" class="btn-discount" data-mod="${mod}" data-step="${escapeHtml(step)}">${escapeHtml(step)}</button>`
        ).join('') + `<button type="button" class="btn-discount" data-mod="${mod}" data-step="reset">Reset Price</button>`;

        container.querySelectorAll('.btn-discount').forEach(btn => {
            btn.addEventListener('click', () => applyDiscount(mod, btn.dataset.step));
        });
    }

    function applyDiscount(mod, step) {
        const priceId = mod === 'arm' ? 'arm_price' : 'tech_price';
        const wasId = mod === 'arm' ? 'arm_was_price' : 'tech_was_price';
        const curNum = parseMoney(val(priceId));
        const wasNum = parseMoney(val(wasId));

        if (step === 'reset') {
            if (Number.isFinite(wasNum)) {
                setVal(priceId, formatDisplayPrice(wasNum));
                setVal(wasId, '');
                updatePreview(mod);
                saveDraft(mod);
            }
            return;
        }

        // Always calculate from original Was Price when present so clicks don't compound unexpectedly
        const base = Number.isFinite(wasNum) ? wasNum : curNum;
        if (!Number.isFinite(base) || base <= 0) {
            showToast('Enter a numeric price first', 'error');
            return;
        }
        if (!Number.isFinite(wasNum)) setVal(wasId, formatDisplayPrice(base));

        let next = base;
        if (step.includes('%')) {
            const pct = Math.abs(parseFloat(step.replace(/[^0-9.]/g, ''))) || 0;
            next = base * (1 - pct / 100);
        } else {
            const amt = Math.abs(parseFloat(step.replace(/[^0-9.]/g, ''))) || 0;
            next = Math.max(0, base - amt);
        }
        setVal(priceId, '$' + Math.round(next).toLocaleString('en-AU'));
        updatePreview(mod);
        saveDraft(mod);
    }

    function updateMargin(mod) {
        const costEl = mod === 'arm' ? 'arm_cost_price' : 'tech_cost_price';
        const priceEl = mod === 'arm' ? 'arm_price' : 'tech_price';
        const outEl = $(mod === 'arm' ? 'arm_margin_value' : 'tech_margin_value');
        if (!outEl) return;

        const cost = parseMoney(val(costEl));
        const retail = parseMoney(val(priceEl));
        if (!Number.isFinite(cost) || !Number.isFinite(retail) || retail <= 0) {
            outEl.textContent = '—';
            outEl.className = '';
            return;
        }
        const profit = retail - cost;
        const pct = (profit / retail) * 100;
        outEl.textContent = `${profit >= 0 ? '+' : '-'}$${Math.abs(profit).toFixed(2)} (${pct.toFixed(1)}%)`;
        outEl.className = profit >= 0 ? 'margin-positive' : 'margin-negative';
    }

    // -----------------------------------------------------------------
    // MODULE SWITCHER (STICKY MEMORY)
    // -----------------------------------------------------------------
    function switchModule(mod, save = true) {
        state.activeModule = mod === 'tech' ? 'tech' : 'armoury';
        setVal('module-selector', state.activeModule);

        $('form-wrap-armoury')?.classList.toggle('active', state.activeModule === 'armoury');
        $('preview-wrap-armoury')?.classList.toggle('active', state.activeModule === 'armoury');
        $('form-wrap-tech')?.classList.toggle('active', state.activeModule === 'tech');
        $('preview-wrap-tech')?.classList.toggle('active', state.activeModule === 'tech');

        if (save) localStorage.setItem(STORAGE_KEYS.activeModule, state.activeModule);
        adaptArmourySections();
        adaptTechSections();
        updatePreview('arm');
        updatePreview('tech');
        refreshPresetDropdown();
    }

    // -----------------------------------------------------------------
    // DYNAMIC SECTION ADAPTING
    // -----------------------------------------------------------------
    function adaptArmourySections(conditionChanged = false) {
        const type = val('arm_item_type');
        const isFirearm = type === 'Firearm';
        const isThermal = type === 'Thermal / Night Vision';
        const isOptic = type === 'Optics / Scope';
        const isAmmo = type === 'Ammunition';

        $('arm_specs_firearm')?.classList.toggle('hidden', !isFirearm);
        $('arm_specs_thermal')?.classList.toggle('hidden', !isThermal);
        $('arm_specs_optics')?.classList.toggle('hidden', !isOptic);
        $('arm_specs_ammo')?.classList.toggle('hidden', !isAmmo);
        $('arm_group_category')?.classList.toggle('hidden', !isFirearm);
        $('arm_group_rego')?.classList.toggle('hidden', !isFirearm);

        const cond = val('arm_condition').toLowerCase();
        const isCsg = cond === 'consignment';
        const isStorage = cond === 'gun storage';
        const isCustom = cond === 'custom';

        $('arm_custom_cond_row')?.classList.toggle('hidden', !isCustom);
        $('arm_consignment_group')?.classList.toggle('hidden', !(isCsg || isStorage));

        if ($('arm_owner_name_lbl')) $('arm_owner_name_lbl').textContent = isStorage ? 'Owner Name' : 'Consignor Name';
        if ($('arm_owner_phone_lbl')) $('arm_owner_phone_lbl').textContent = isStorage ? 'Owner Phone' : 'Consignor Phone';

        if (conditionChanged) {
            if (isStorage && !val('arm_ribbon')) setVal('arm_ribbon', 'GUN STORAGE');
            else if (isCsg && !val('arm_ribbon')) setVal('arm_ribbon', 'CONSIGNMENT');
        }

        const onSale = Boolean(val('arm_chk_on_sale'));
        if ($('arm_was_row')) $('arm_was_row').style.display = onSale ? 'block' : 'none';
        $('arm_discount_presets')?.classList.toggle('hidden', !onSale);
    }

    function adaptTechSections() {
        const isCustom = val('tech_condition').toLowerCase() === 'custom';
        $('tech_custom_cond_row')?.classList.toggle('hidden', !isCustom);
        const onSale = Boolean(val('tech_chk_on_sale'));
        if ($('tech_was_row')) $('tech_was_row').style.display = onSale ? 'block' : 'none';
        $('tech_discount_presets')?.classList.toggle('hidden', !onSale);
    }

    // -----------------------------------------------------------------
    // PAYLOAD BUILDER (CyanStock Serial vs Hike SKU vs Combined)
    // -----------------------------------------------------------------
    function buildBarcodePayload(serial, sku, price, fallback) {
        const mode = state.settings.sys_barcode_payload || 'serial';
        const s = String(serial || '').trim().toUpperCase();
        const k = String(sku || '').trim().toUpperCase();
        if (mode === 'sku') return k || s || fallback;
        if (mode === 'combined') {
            const parts = [k, s, String(price || '').trim()].filter(Boolean);
            return parts.length ? parts.join('|') : fallback;
        }
        return s || k || fallback;
    }

    // -----------------------------------------------------------------
    // LIVE PREVIEW RENDERERS
    // -----------------------------------------------------------------
    function updatePreview(mod) {
        const s = state.settings;
        const compactBC = s.sys_barcode_height === 'compact';

        if (mod === 'arm' || mod === 'armoury') {
            $('lbl-arm-header').textContent = (s.sys_store_header || 'TENTERFIELD FIREARMS').toUpperCase();

            const itemType = val('arm_item_type');
            const catVal = itemType === 'Firearm' ? val('arm_category').trim() : '';
            const rawCond = val('arm_condition');
            const condVal = rawCond === 'Custom' ? val('arm_condition_custom').trim() : rawCond.trim();

            const catEl = $('lbl-arm-category');
            const condEl = $('lbl-arm-condition');
            catEl.style.display = (s.toggle_show_category && catVal) ? 'inline-block' : 'none';
            catEl.textContent = catVal;
            condEl.style.display = (s.toggle_show_condition && condVal) ? 'inline-block' : 'none';
            condEl.textContent = condVal;
            condEl.className = 'lbl-badge-cond' + (condVal ? ` ${getConditionClass(condVal)}` : '');
            $('lbl-arm-top-badges').style.display =
                (catEl.style.display === 'none' && condEl.style.display === 'none') ? 'none' : 'flex';

            $('lbl-arm-manufacturer').textContent = val('arm_manufacturer').trim().toUpperCase();
            $('lbl-arm-model').textContent = val('arm_model').trim().toUpperCase();

            const specs = [];
            if (itemType === 'Firearm') {
                if (val('arm_calibre').trim()) specs.push(val('arm_calibre').trim());
                if (val('arm_action').trim()) specs.push(val('arm_action').trim());
                if (val('arm_barrel').trim()) specs.push(val('arm_barrel').trim());
                if (val('arm_shot_capacity').trim()) specs.push(val('arm_shot_capacity').trim());
            } else if (itemType === 'Thermal / Night Vision') {
                if (val('arm_thermal_sensor').trim()) specs.push(val('arm_thermal_sensor').trim());
                if (val('arm_thermal_mag').trim()) specs.push(val('arm_thermal_mag').trim());
                if (val('arm_thermal_lens').trim()) specs.push(val('arm_thermal_lens').trim());
            } else if (itemType === 'Optics / Scope') {
                if (val('arm_optic_mag').trim()) specs.push(val('arm_optic_mag').trim());
                if (val('arm_optic_tube').trim()) specs.push(val('arm_optic_tube').trim());
                if (val('arm_optic_reticle').trim()) specs.push(val('arm_optic_reticle').trim());
            } else if (itemType === 'Ammunition') {
                if (val('arm_ammo_calibre').trim()) specs.push(val('arm_ammo_calibre').trim());
                if (val('arm_ammo_qty').trim()) specs.push(val('arm_ammo_qty').trim());
            }
            const specsEl = $('lbl-arm-specs');
            specsEl.textContent = specs.join(' • ');
            specsEl.style.display = specs.length ? 'block' : 'none';

            const notesText = val('arm_notes').trim();
            const notesEl = $('lbl-arm-notes');
            notesEl.textContent = notesText;
            notesEl.style.display = (s.toggle_show_notes && notesText) ? 'block' : 'none';

            const serialVal = val('arm_serial').trim().toUpperCase();
            const regoVal = itemType === 'Firearm' ? val('arm_rego').trim().toUpperCase() : '';
            const bookVal = val('arm_book').trim().toUpperCase();
            const bundleVal = s.toggle_bundle_mode ? val('arm_bundle_suffix').trim().toUpperCase() : '';
            const rawSku = val('arm_sku').trim().toUpperCase();
            const finalSku = rawSku + bundleVal;

            const isCsg = rawCond.toLowerCase() === 'consignment';
            const isStorage = rawCond.toLowerCase() === 'gun storage';
            const ownerName = val('arm_consignor_name').trim();
            const ownerPhone = val('arm_consignor_phone').trim();
            const showOwner = (isCsg || isStorage) && (ownerName || ownerPhone);

            $('row-arm-serial').style.display = serialVal ? 'block' : 'none';
            $('lbl-arm-serial').textContent = serialVal;
            $('row-arm-rego').style.display = (s.toggle_show_rego && regoVal) ? 'block' : 'none';
            $('lbl-arm-rego').textContent = regoVal;
            $('row-arm-book').style.display = (s.toggle_show_book && bookVal) ? 'block' : 'none';
            $('lbl-arm-book').textContent = bookVal;
            $('row-arm-bundle').style.display = bundleVal ? 'block' : 'none';
            $('lbl-arm-bundle').textContent = bundleVal;
            $('row-arm-owner').style.display = showOwner ? 'block' : 'none';
            $('lbl-arm-owner-prefix').textContent = isStorage ? 'STORAGE:' : 'CSG:';
            $('lbl-arm-owner').textContent = [ownerName, ownerPhone].filter(Boolean).join(' • ');

            const hasIdRows = serialVal || (s.toggle_show_rego && regoVal) || (s.toggle_show_book && bookVal) || bundleVal || showOwner;
            $('lbl-arm-id-group').style.display = hasIdRows ? 'block' : 'none';

            const onSale = Boolean(val('arm_chk_on_sale'));
            const wasText = formatDisplayPrice(val('arm_was_price'));
            const priceText = formatDisplayPrice(val('arm_price'));
            $('lbl-arm-was-price').style.display = (onSale && wasText) ? 'block' : 'none';
            $('lbl-arm-was-price').textContent = wasText ? `WAS ${wasText}` : '';
            $('lbl-arm-price').textContent = priceText;

            const taxEl = $('lbl-arm-tax');
            if (priceText && s.sys_tax_mode !== 'none') {
                taxEl.style.display = 'block';
                taxEl.textContent = s.sys_tax_mode === 'ex' ? 'EX. GST' : 'INC. GST';
            } else {
                taxEl.style.display = 'none';
            }

            const ribbonVal = val('arm_ribbon').trim();
            const ribbonEl = $('lbl-arm-ribbon');
            ribbonEl.style.display = (s.toggle_show_ribbon && ribbonVal) ? 'inline-block' : 'none';
            ribbonEl.textContent = ribbonVal;

            const payload = buildBarcodePayload(serialVal, finalSku, priceText, 'TF-PENDING');
            const bcWrap = $('container-arm-barcode');
            bcWrap.style.display = s.toggle_show_barcode ? 'flex' : 'none';
            if (s.toggle_show_barcode) {
                Barcode.render('render-arm-barcode', payload, s.sys_arm_barcode_type, compactBC);
                $('lbl-arm-sku').textContent = (s.sys_barcode_payload === 'serial' ? (serialVal || finalSku) : (finalSku || serialVal)) || 'TF-PENDING';
            }

            const footerEl = $('lbl-arm-footer-note');
            const footerTxt = String(s.sys_staff_footer || '').trim();
            footerEl.textContent = footerTxt;
            footerEl.style.display = footerTxt ? 'block' : 'none';

            updateMargin('arm');
            return;
        }

        // Tech Sales preview
        $('lbl-tech-header').textContent = (s.sys_tech_header || 'CYAN TECH').toUpperCase();

        const devType = val('tech_device_type').trim();
        const rawCond = val('tech_condition');
        const condVal = rawCond === 'Custom' ? val('tech_condition_custom').trim() : rawCond.trim();

        const typeEl = $('lbl-tech-type');
        const condEl = $('lbl-tech-condition');
        typeEl.style.display = (s.toggle_show_category && devType) ? 'inline-block' : 'none';
        typeEl.textContent = devType;
        condEl.style.display = (s.toggle_show_condition && condVal) ? 'inline-block' : 'none';
        condEl.textContent = condVal;
        condEl.className = 'lbl-badge-cond' + (condVal ? ` ${getConditionClass(condVal)}` : '');
        $('lbl-tech-top-badges').style.display =
            (typeEl.style.display === 'none' && condEl.style.display === 'none') ? 'none' : 'flex';

        $('lbl-tech-manufacturer').textContent = val('tech_manufacturer').trim().toUpperCase();
        $('lbl-tech-model').textContent = val('tech_model').trim().toUpperCase();

        const tSpecs = [];
        if (s.toggle_pc_specs && val('tech_cpu').trim()) tSpecs.push(val('tech_cpu').trim());
        if (s.toggle_pc_specs && val('tech_gpu').trim()) tSpecs.push(val('tech_gpu').trim());
        if (val('tech_storage').trim()) tSpecs.push(val('tech_storage').trim());
        if (val('tech_ram').trim()) tSpecs.push(val('tech_ram').trim());
        if (val('tech_network').trim()) tSpecs.push(val('tech_network').trim());
        if (val('tech_battery').trim()) tSpecs.push(val('tech_battery').trim());
        const tSpecsEl = $('lbl-tech-specs');
        tSpecsEl.textContent = tSpecs.join(' • ');
        tSpecsEl.style.display = tSpecs.length ? 'block' : 'none';

        const tNotes = val('tech_notes').trim();
        const tNotesEl = $('lbl-tech-notes');
        tNotesEl.textContent = tNotes;
        tNotesEl.style.display = (s.toggle_show_notes && tNotes) ? 'block' : 'none';

        const imeiVal = val('tech_imei').trim().toUpperCase();
        const bundleVal = s.toggle_bundle_mode ? val('tech_bundle_suffix').trim().toUpperCase() : '';
        const rawSku = val('tech_sku').trim().toUpperCase();
        const finalSku = rawSku + bundleVal;

        $('row-tech-imei').style.display = imeiVal ? 'block' : 'none';
        $('lbl-tech-imei').textContent = imeiVal;
        $('row-tech-sku-id').style.display = finalSku ? 'block' : 'none';
        $('lbl-tech-sku-id').textContent = finalSku;
        $('row-tech-bundle').style.display = bundleVal ? 'block' : 'none';
        $('lbl-tech-bundle').textContent = bundleVal;
        $('lbl-tech-id-group').style.display = (imeiVal || finalSku || bundleVal) ? 'block' : 'none';

        const onSale = Boolean(val('tech_chk_on_sale'));
        const wasText = formatDisplayPrice(val('tech_was_price'));
        const priceText = formatDisplayPrice(val('tech_price'));
        $('lbl-tech-was-price').style.display = (onSale && wasText) ? 'block' : 'none';
        $('lbl-tech-was-price').textContent = wasText ? `WAS ${wasText}` : '';
        $('lbl-tech-price').textContent = priceText;

        const taxEl = $('lbl-tech-tax');
        if (priceText && s.sys_tax_mode !== 'none') {
            taxEl.style.display = 'block';
            taxEl.textContent = s.sys_tax_mode === 'ex' ? 'EX. GST' : 'INC. GST';
        } else {
            taxEl.style.display = 'none';
        }

        const ribbonVal = val('tech_ribbon').trim();
        const ribbonEl = $('lbl-tech-ribbon');
        ribbonEl.style.display = (s.toggle_show_ribbon && ribbonVal) ? 'inline-block' : 'none';
        ribbonEl.textContent = ribbonVal;

        const payload = buildBarcodePayload(imeiVal, finalSku, priceText, 'CT-PENDING');
        const bcWrap = $('container-tech-barcode');
        bcWrap.style.display = s.toggle_show_barcode ? 'flex' : 'none';
        if (s.toggle_show_barcode) {
            Barcode.render('render-tech-barcode', payload, s.sys_tech_barcode_type, compactBC);
            $('lbl-tech-sku').textContent = (s.sys_barcode_payload === 'serial' ? (imeiVal || finalSku) : (finalSku || imeiVal)) || 'CT-PENDING';
        }

        const footerEl = $('lbl-tech-footer-note');
        const footerTxt = String(s.sys_staff_footer || '').trim();
        footerEl.textContent = footerTxt;
        footerEl.style.display = footerTxt ? 'block' : 'none';

        updateMargin('tech');
    }

    // -----------------------------------------------------------------
    // FORM SERIALIZATION, DRAFTS, VALIDATION & SAMPLES
    // -----------------------------------------------------------------
    function captureForm(mod) {
        const ids = mod === 'tech' ? TECH_FIELDS : ARM_FIELDS;
        const data = {};
        ids.forEach(id => { data[id] = val(id); });
        return data;
    }

    function populateForm(mod, data) {
        const ids = mod === 'tech' ? TECH_FIELDS : ARM_FIELDS;
        ids.forEach(id => {
            if (Object.prototype.hasOwnProperty.call(data, id)) {
                setVal(id, data[id]);
            } else {
                const el = $(id);
                if (!el) return;
                if (el.type === 'checkbox') el.checked = false;
                else if (id.endsWith('_copies')) el.value = String(state.settings.sys_default_copies || 1);
                else if (id === 'arm_item_type') el.value = 'Firearm';
                else if (id === 'tech_device_type') el.value = 'Phone';
                else el.value = '';
            }
        });
        clearValidation(mod);
        if (mod === 'tech') adaptTechSections();
        else adaptArmourySections(false);
        updatePreview(mod);
        saveDraft(mod);
    }

    function saveDraft(mod) {
        const m = mod === 'tech' ? 'tech' : 'armoury';
        writeJSON(m === 'tech' ? STORAGE_KEYS.techDraft : STORAGE_KEYS.armDraft, captureForm(m));
    }

    function clearValidation(mod) {
        const ids = mod === 'tech' ? ['tech_manufacturer', 'tech_model'] : ['arm_manufacturer', 'arm_model'];
        ids.forEach(id => $(id)?.classList.remove('input-invalid'));
    }

    function validateForPrint(mod) {
        // Relaxed v6.3+ validation: only Brand and Model are required
        clearValidation(mod);
        const brandId = mod === 'tech' ? 'tech_manufacturer' : 'arm_manufacturer';
        const modelId = mod === 'tech' ? 'tech_model' : 'arm_model';
        const missing = [];
        if (!val(brandId).trim()) { $(brandId)?.classList.add('input-invalid'); missing.push('Brand'); }
        if (!val(modelId).trim()) { $(modelId)?.classList.add('input-invalid'); missing.push('Model'); }
        if (missing.length) {
            showToast(`Enter ${missing.join(' & ')} before printing`, 'error');
            return false;
        }
        return true;
    }

    function clearForm(mod, skipConfirm = false) {
        const hasContent = val(mod === 'tech' ? 'tech_manufacturer' : 'arm_manufacturer').trim() ||
                           val(mod === 'tech' ? 'tech_model' : 'tech_model').trim() ||
                           val(mod === 'tech' ? 'tech_imei' : 'arm_serial').trim();
        if (!skipConfirm && state.settings.toggle_unsaved_guard && hasContent) {
            if (!confirm('Clear the current form?')) return;
        }
        populateForm(mod, {});
        showToast('Form cleared');
    }

    function checkDuplicateSerial(mod) {
        if (!state.settings.toggle_dup_warn) return;
        const code = (mod === 'tech' ? val('tech_imei') : val('arm_serial')).trim().toUpperCase();
        if (!code || code.length < 3) return;
        const match = state.history.find(h => (h.serial || '').toUpperCase() === code);
        if (match) {
            showToast(`Heads up: ${code} was printed before (${match.title})`, 'error');
        }
    }

    // -----------------------------------------------------------------
    // HISTORY, BATCH QUEUE & CSV IMPORT/EXPORT
    // -----------------------------------------------------------------
    function recordHistory(mod, data) {
        const brand = (mod === 'tech' ? data.tech_manufacturer : data.arm_manufacturer) || '';
        const model = (mod === 'tech' ? data.tech_model : data.arm_model) || '';
        const serial = (mod === 'tech' ? data.tech_imei : data.arm_serial) || '';
        const sku = (mod === 'tech' ? data.tech_sku : data.arm_sku) || '';
        const price = formatDisplayPrice(mod === 'tech' ? data.tech_price : data.arm_price);

        const entry = {
            id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            ts: new Date().toISOString(),
            module: mod,
            title: `${brand} ${model}`.trim(),
            serial: serial.trim().toUpperCase(),
            sku: sku.trim().toUpperCase(),
            price,
            data
        };
        state.history.unshift(entry);
        state.history = state.history.slice(0, 25);
        writeJSON(STORAGE_KEYS.history, state.history);
        localStorage.setItem(mod === 'tech' ? STORAGE_KEYS.lastTech : STORAGE_KEYS.lastArm, JSON.stringify(data));
        renderHistory();
    }

    function renderHistory() {
        const list = $('history-list');
        if ($('history-count')) $('history-count').textContent = String(state.history.length);
        if (!list) return;

        if (!state.history.length) {
            list.innerHTML = '<p class="history-empty">No recently printed labels yet.</p>';
            return;
        }
        list.innerHTML = state.history.map((item, idx) => {
            const sub = [
                item.module === 'tech' ? 'TECH' : 'ARMOURY',
                item.serial ? `SN: ${item.serial}` : '',
                item.sku ? `SKU: ${item.sku}` : '',
                item.price || ''
            ].filter(Boolean).join(' • ');
            return `<div class="history-item" data-idx="${idx}" title="Click to reload into editor">
                <div class="history-meta">
                    <div class="history-title">${escapeHtml(item.title)}</div>
                    <div class="history-sub">${escapeHtml(sub)}</div>
                </div>
                <span class="btn-text">LOAD</span>
            </div>`;
        }).join('');

        list.querySelectorAll('.history-item').forEach(el => {
            el.addEventListener('click', () => {
                const entry = state.history[parseInt(el.dataset.idx, 10)];
                if (!entry) return;
                switchModule(entry.module);
                populateForm(entry.module, entry.data);
                showToast(`Loaded "${entry.title}"`);
            });
        });
    }

    function addToBatch(mod) {
        if (!validateForPrint(mod)) return;
        updatePreview(mod);

        const data = captureForm(mod);
        const previewEl = $(mod === 'tech' ? 'preview-tech' : 'preview-armoury');
        const copies = Math.max(1, parseInt(val(mod === 'tech' ? 'tech_copies' : 'arm_copies'), 10) || 1);
        const title = `${mod === 'tech' ? data.tech_manufacturer : data.arm_manufacturer} ${mod === 'tech' ? data.tech_model : data.arm_model}`.trim();
        const serial = ((mod === 'tech' ? data.tech_imei : data.arm_serial) || '').trim().toUpperCase();
        const sku = ((mod === 'tech' ? data.tech_sku : data.arm_sku) || '').trim().toUpperCase();
        const price = formatDisplayPrice(mod === 'tech' ? data.tech_price : data.arm_price);

        const clone = previewEl.cloneNode(true);
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));

        state.batch.push({
            id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            module: mod,
            title,
            serial,
            sku,
            price,
            copies,
            data,
            html: clone.outerHTML
        });
        writeJSON(STORAGE_KEYS.batch, state.batch);
        renderBatch();
        showToast(`Added "${title}" (×${copies}) to batch`, 'success');
    }

    function renderBatch() {
        const list = $('batch-list');
        const totalLabels = state.batch.reduce((acc, item) => acc + (item.copies || 1), 0);
        if ($('batch-count')) $('batch-count').textContent = String(totalLabels);

        [$('arm-batch-badge'), $('tech-batch-badge')].forEach(badge => {
            if (!badge) return;
            badge.textContent = String(state.batch.length);
            badge.classList.toggle('hidden', state.batch.length === 0);
        });

        if (!list) return;
        if (!state.batch.length) {
            list.innerHTML = '<p class="history-empty">Queue is empty. Click "Add to Batch" to print multiple items together.</p>';
            return;
        }

        list.innerHTML = state.batch.map((item, idx) => {
            const sub = [item.module === 'tech' ? 'TECH' : 'ARMOURY', item.serial || item.sku, item.price].filter(Boolean).join(' • ');
            return `<div class="batch-item" data-idx="${idx}">
                <div class="history-meta">
                    <div class="history-title">${escapeHtml(item.title)}</div>
                    <div class="history-sub">${escapeHtml(sub)}</div>
                </div>
                <div class="batch-item-controls">
                    <input type="number" class="batch-qty-input" min="1" max="50" value="${item.copies || 1}" data-idx="${idx}" title="Copies">
                    <button type="button" class="btn-text btn-batch-clone" data-idx="${idx}" title="Duplicate row">Clone</button>
                    <button type="button" class="btn-text btn-text-danger btn-batch-del" data-idx="${idx}" title="Remove">✕</button>
                </div>
            </div>`;
        }).join('');

        list.querySelectorAll('.batch-qty-input').forEach(inp => {
            inp.addEventListener('change', (e) => {
                e.stopPropagation();
                const i = parseInt(inp.dataset.idx, 10);
                state.batch[i].copies = Math.max(1, Math.min(50, parseInt(inp.value, 10) || 1));
                writeJSON(STORAGE_KEYS.batch, state.batch);
                renderBatch();
            });
        });
        list.querySelectorAll('.btn-batch-clone').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const i = parseInt(btn.dataset.idx, 10);
                const copy = { ...state.batch[i], id: `${Date.now()}-${Math.floor(Math.random() * 1000)}` };
                state.batch.splice(i + 1, 0, copy);
                writeJSON(STORAGE_KEYS.batch, state.batch);
                renderBatch();
                showToast('Queued item cloned');
            });
        });
        list.querySelectorAll('.btn-batch-del').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const i = parseInt(btn.dataset.idx, 10);
                state.batch.splice(i, 1);
                writeJSON(STORAGE_KEYS.batch, state.batch);
                renderBatch();
            });
        });
    }

    function csvCell(v) {
        return `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    }

    function downloadCSV(filename, headers, rows) {
        const lines = [headers.map(csvCell).join(',')];
        rows.forEach(r => lines.push(r.map(csvCell).join(',')));
        const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function exportHistoryCSV() {
        if (!state.history.length) return showToast('History is empty', 'error');
        const rows = state.history.map(h => [
            h.ts, h.module, h.title, h.serial, h.sku, h.price, JSON.stringify(h.data || {})
        ]);
        downloadCSV(`cyanlabel-history-${new Date().toISOString().slice(0, 10)}.csv`,
            ['Timestamp', 'Module', 'Title', 'Serial_IMEI', 'SKU', 'Price', 'RawJSON'], rows);
        showToast('History CSV exported', 'success');
    }

    function exportBatchCSV() {
        if (!state.batch.length) return showToast('Batch queue is empty', 'error');
        const rows = state.batch.map(b => [b.module, b.title, b.serial, b.sku, b.price, b.copies]);
        downloadCSV(`cyanlabel-batch-${new Date().toISOString().slice(0, 10)}.csv`,
            ['Module', 'Title', 'Serial_IMEI', 'SKU', 'Price', 'Copies'], rows);
        showToast('Batch manifest CSV exported', 'success');
    }

    function parseCsvLine(line) {
        const out = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (inQuotes) {
                if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
                else if (ch === '"') inQuotes = false;
                else cur += ch;
            } else if (ch === '"') inQuotes = true;
            else if (ch === ',') { out.push(cur); cur = ''; }
            else cur += ch;
        }
        out.push(cur);
        return out;
    }

    function importHistoryCSV(file) {
        const reader = new FileReader();
        reader.onload = () => {
            const lines = String(reader.result || '').split(/\r?\n/).filter(Boolean);
            let added = 0;
            for (let i = 1; i < lines.length; i++) {
                const cols = parseCsvLine(lines[i]);
                if (cols.length < 7) continue;
                try {
                    const data = JSON.parse(cols[6]);
                    state.history.push({
                        id: `imp-${Date.now()}-${i}`,
                        ts: cols[0],
                        module: cols[1] === 'tech' ? 'tech' : 'armoury',
                        title: cols[2],
                        serial: cols[3],
                        sku: cols[4],
                        price: cols[5],
                        data
                    });
                    added++;
                } catch { /* skip malformed row */ }
            }
            state.history = state.history.slice(0, 25);
            writeJSON(STORAGE_KEYS.history, state.history);
            renderHistory();
            showToast(`Imported ${added} history record(s)`, 'success');
        };
        reader.readAsText(file);
    }

    // -----------------------------------------------------------------
    // PRINT ENGINE (BULLETPROOF ASYNC SPOOLING + ZERO BLANK LEAD)
    // -----------------------------------------------------------------
    function executeSinglePrint(mod) {
        if (!validateForPrint(mod)) return;
        updatePreview(mod);
        applyThermalPageRules();

        const data = captureForm(mod);
        const copies = Math.max(1, Math.min(50, parseInt(val(mod === 'tech' ? 'tech_copies' : 'arm_copies'), 10) || 1));
        const previewEl = $(mod === 'tech' ? 'preview-tech' : 'preview-armoury');
        const printRoot = $('print-root');
        if (!previewEl || !printRoot) return;

        printRoot.innerHTML = '';
        for (let i = 0; i < copies; i++) {
            const page = document.createElement('div');
            page.className = 'print-page';
            const clone = previewEl.cloneNode(true);
            clone.removeAttribute('id');
            clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
            page.appendChild(clone);
            printRoot.appendChild(page);
        }

        recordHistory(mod, data);
        showToast(`Sending ${copies} label${copies > 1 ? 's' : ''} to printer...`, 'success');
        setTimeout(() => window.print(), 120);
    }

    function executeBatchPrint() {
        if (!state.batch.length) {
            showToast('Batch queue is empty', 'error');
            return;
        }
        applyThermalPageRules();
        const printRoot = $('print-root');
        printRoot.innerHTML = '';

        let total = 0;
        state.batch.forEach(item => {
            const count = Math.max(1, item.copies || 1);
            for (let i = 0; i < count; i++) {
                const page = document.createElement('div');
                page.className = 'print-page';
                page.innerHTML = item.html;
                printRoot.appendChild(page);
                total++;
            }
            recordHistory(item.module, item.data);
        });

        showToast(`Sending batch (${total} label${total > 1 ? 's' : ''}) to printer...`, 'success');
        setTimeout(() => window.print(), 120);
    }

    // -----------------------------------------------------------------
    // SETTINGS MODAL & PRESETS
    // -----------------------------------------------------------------
    function syncSettingsUI() {
        Object.keys(DEFAULT_SETTINGS).forEach(key => {
            setVal(key, state.settings[key]);
        });
        updateRangeLabels();
        refreshPresetDropdown();
    }

    function updateRangeLabels() {
        if ($('sys_preview_zoom_val')) $('sys_preview_zoom_val').textContent = `${parseFloat(val('sys_preview_zoom') || 1).toFixed(2)}×`;
        if ($('sys_offset_x_val')) $('sys_offset_x_val').textContent = `${val('sys_offset_x') || 0}mm`;
        if ($('sys_offset_y_val')) $('sys_offset_y_val').textContent = `${val('sys_offset_y') || 0}mm`;
    }

    function readSettingsFromUI() {
        const next = { ...DEFAULT_SETTINGS };
        Object.keys(DEFAULT_SETTINGS).forEach(key => {
            const el = $(key);
            if (!el) return;
            if (el.type === 'checkbox') next[key] = el.checked;
            else if (el.type === 'number') next[key] = Math.max(1, parseInt(el.value, 10) || 1);
            else next[key] = el.value;
        });
        return next;
    }

    function openSettings() {
        syncSettingsUI();
        $('settings-modal').style.display = 'flex';
    }

    function closeSettings() {
        $('settings-modal').style.display = 'none';
    }

    function saveSettingsAndClose() {
        state.settings = readSettingsFromUI();
        writeJSON(STORAGE_KEYS.settings, state.settings);
        applyThermalPageRules();
        setVal('arm_copies', state.settings.sys_default_copies || 1);
        setVal('tech_copies', state.settings.sys_default_copies || 1);
        updatePreview('arm');
        updatePreview('tech');
        closeSettings();
        showToast('Settings applied!', 'success');
    }

    function refreshPresetDropdown() {
        const sel = $('preset_select');
        if (!sel) return;
        const list = state.presets.filter(p => p.module === state.activeModule);
        if (!list.length) {
            sel.innerHTML = '<option value="">-- No saved presets --</option>';
            return;
        }
        sel.innerHTML = list.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('');
    }

    // -----------------------------------------------------------------
    // GLOBAL HID BARCODE SCANNER WEDGE LISTENER
    // -----------------------------------------------------------------
    function initScannerWedge() {
        window.addEventListener('keydown', (e) => {
            if (!state.settings.toggle_scanner_wedge) return;
            const tag = (document.activeElement?.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;

            const now = Date.now();
            if (now - scannerLastTime > 80) scannerBuffer = '';
            scannerLastTime = now;

            if (e.key === 'Enter' && scannerBuffer.length >= 4) {
                const code = scannerBuffer.trim().toUpperCase();
                scannerBuffer = '';
                const hit = state.history.find(h =>
                    (h.serial || '').toUpperCase() === code ||
                    (h.sku || '').toUpperCase() === code
                );
                if (hit) {
                    switchModule(hit.module);
                    populateForm(hit.module, hit.data);
                    showToast(`Scanner recalled: ${hit.title}`, 'success');
                    $(hit.module === 'tech' ? 'btn-print-tech' : 'btn-print-armoury')?.focus();
                } else {
                    showToast(`Scanned "${code}" — not found in recent history`, 'error');
                }
            } else if (e.key.length === 1) {
                scannerBuffer += e.key;
            }
        });
    }

    // -----------------------------------------------------------------
    // BIND EVENTS & BOOT
    // -----------------------------------------------------------------
    function bindFormEvents(mod, fieldIds) {
        fieldIds.forEach(id => {
            const el = $(id);
            if (!el) return;

            el.addEventListener('input', () => {
                if (state.settings.toggle_auto_upper && el.classList.contains('uppercase-field')) {
                    const pos = el.selectionStart;
                    el.value = el.value.toUpperCase();
                    if (typeof pos === 'number' && el.setSelectionRange) {
                        try { el.setSelectionRange(pos, pos); } catch { /* ignore */ }
                    }
                }
                el.classList.remove('input-invalid');
                updatePreview(mod);
                saveDraft(mod);
            });

            el.addEventListener('change', () => {
                if (mod === 'armoury') adaptArmourySections(id === 'arm_condition');
                else adaptTechSections();
                updatePreview(mod);
                saveDraft(mod);
            });

            if (id === 'arm_manufacturer' || id === 'arm_model' || id === 'tech_manufacturer' || id === 'tech_model') {
                el.addEventListener('blur', () => {
                    if (state.settings.toggle_auto_title && el.value.trim()) {
                        el.value = toTitleCase(el.value.trim());
                        updatePreview(mod);
                        saveDraft(mod);
                    }
                });
            }

            if (id === 'arm_consignor_phone') {
                el.addEventListener('blur', () => {
                    el.value = formatAuPhone(el.value);
                    updatePreview(mod);
                    saveDraft(mod);
                });
            }

            if (id === 'arm_serial' || id === 'tech_imei') {
                el.addEventListener('blur', () => checkDuplicateSerial(mod));
            }

            // Enter moves focus forward cleanly in single-line inputs
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && el.tagName === 'INPUT') {
                    e.preventDefault();
                    const focusable = fieldIds
                        .map(fid => $(fid))
                        .filter(node => node && node.offsetParent !== null && !node.disabled);
                    const idx = focusable.indexOf(el);
                    if (idx >= 0 && idx < focusable.length - 1) focusable[idx + 1].focus();
                }
            });
        });
    }

    function bindSamples() {
        $('btn-test-firearm')?.addEventListener('click', () => populateForm('armoury', {
            arm_item_type: 'Firearm',
            arm_category: 'Cat B',
            arm_manufacturer: 'SCSA',
            arm_model: 'Taipan Evo',
            arm_calibre: '.223 Rem',
            arm_action: 'Straight Pull',
            arm_barrel: '16.5"',
            arm_shot_capacity: '10-Shot',
            arm_notes: 'Incl. M-LOK Rail & Hard Case',
            arm_serial: 'SCSA-08412',
            arm_rego: '11048293',
            arm_book: 'BK-4029',
            arm_sku: 'TF-08412',
            arm_price: '$1,895',
            arm_chk_on_sale: false,
            arm_was_price: '',
            arm_ribbon: 'STAFF PICK',
            arm_condition: 'Consignment',
            arm_consignor_name: 'M. Campbell',
            arm_consignor_phone: '0418 721 903'
        }));

        $('btn-test-thermal')?.addEventListener('click', () => populateForm('armoury', {
            arm_item_type: 'Thermal / Night Vision',
            arm_manufacturer: 'Guide Sensmart',
            arm_model: 'TU425S SE 3.0',
            arm_thermal_sensor: '400x300 @ 12μm',
            arm_thermal_mag: '3.1x - 12.4x',
            arm_thermal_lens: '25mm F/1.0 • <20mK • 50Hz',
            arm_notes: 'Extra Battery Pack Included',
            arm_serial: 'GD-TU425-9914',
            arm_sku: 'TF-TU425S',
            arm_price: '$2,299',
            arm_chk_on_sale: true,
            arm_was_price: '$2,599',
            arm_ribbon: 'CLEARANCE',
            arm_condition: 'Ex-Demo'
        }));

        $('btn-test-optic')?.addEventListener('click', () => populateForm('armoury', {
            arm_item_type: 'Optics / Scope',
            arm_manufacturer: 'ZeroTech',
            arm_model: 'Trace 4.5-27x',
            arm_optic_mag: '4.5-27x50mm',
            arm_optic_tube: '30mm Tube',
            arm_optic_reticle: 'R3 Reticle • SFP',
            arm_notes: 'AAA Lifetime Warranty',
            arm_serial: 'ZT-TR427-3310',
            arm_sku: 'OPT-TR427',
            arm_price: '$999',
            arm_condition: 'New'
        }));

        $('btn-test-ammo')?.addEventListener('click', () => populateForm('armoury', {
            arm_item_type: 'Ammunition',
            arm_manufacturer: 'Federal',
            arm_model: 'Power-Shok 55gr JSP',
            arm_ammo_calibre: '.223 Rem',
            arm_ammo_qty: '20-Rnd Box',
            arm_notes: 'Brass Case • Soft Point',
            arm_serial: '',
            arm_sku: 'AMMO-223PS20',
            arm_price: '$28',
            arm_condition: 'New'
        }));

        $('btn-test-storage')?.addEventListener('click', () => populateForm('armoury', {
            arm_item_type: 'Firearm',
            arm_category: 'Cat B',
            arm_manufacturer: 'Lithgow Arms',
            arm_model: 'LA102 Crossover',
            arm_calibre: '.308 Win',
            arm_action: 'Bolt Action',
            arm_barrel: '22"',
            arm_shot_capacity: '3-Shot',
            arm_notes: 'Includes Vortex Scope & Bag • Bay 4',
            arm_serial: 'L102-09482',
            arm_rego: '10984721',
            arm_book: 'STR-104',
            arm_sku: 'STR-09482',
            arm_price: '$15/wk',
            arm_ribbon: 'GUN STORAGE',
            arm_condition: 'Gun Storage',
            arm_consignor_name: 'D. Harrison',
            arm_consignor_phone: '0412 345 678'
        }));

        $('btn-test-iphone')?.addEventListener('click', () => populateForm('tech', {
            tech_device_type: 'Phone',
            tech_manufacturer: 'Apple',
            tech_model: 'iPhone 14 Pro',
            tech_storage: '256GB',
            tech_ram: '6GB RAM',
            tech_network: '5G Unlocked',
            tech_battery: '91% Battery',
            tech_notes: 'USB-C Cable & 6m Warranty',
            tech_imei: '356938035643809',
            tech_sku: 'CT-IP14P-256',
            tech_price: '$949',
            tech_chk_on_sale: true,
            tech_was_price: '$1,099',
            tech_ribbon: 'REFURBISHED',
            tech_condition: 'Grade A'
        }));

        $('btn-test-samsung')?.addEventListener('click', () => populateForm('tech', {
            tech_device_type: 'Phone',
            tech_manufacturer: 'Samsung',
            tech_model: 'Galaxy S23 Ultra',
            tech_storage: '512GB',
            tech_ram: '12GB RAM',
            tech_network: '5G Dual-SIM Unlocked',
            tech_battery: '95% Battery',
            tech_notes: 'S-Pen Included',
            tech_imei: '359128044219002',
            tech_sku: 'CT-S23U-512',
            tech_price: '$1,199',
            tech_condition: 'Grade A'
        }));

        $('btn-test-lenovo')?.addEventListener('click', () => populateForm('tech', {
            tech_device_type: 'Laptop',
            tech_manufacturer: 'Lenovo',
            tech_model: 'ThinkPad X1 Carbon Gen 11',
            tech_cpu: 'Intel Core i7-1365U',
            tech_gpu: 'Intel Iris Xe',
            tech_storage: '1TB NVMe',
            tech_ram: '16GB LPDDR5',
            tech_network: 'Wi-Fi 6E',
            tech_battery: '14" IPS • Win 11 Pro',
            tech_notes: '65W USB-C Charger Included',
            tech_imei: 'PF4X9K2M',
            tech_sku: 'CT-X1C-G11',
            tech_price: '$1,490',
            tech_ribbon: 'STAFF PICK',
            tech_condition: 'Refurbished'
        }));
    }

    function boot() {
        state.settings = { ...DEFAULT_SETTINGS, ...readJSON(STORAGE_KEYS.settings, {}) };
        state.history = readJSON(STORAGE_KEYS.history, []);
        state.batch = readJSON(STORAGE_KEYS.batch, []);
        state.presets = readJSON(STORAGE_KEYS.presets, []);

        applyThermalPageRules();

        // Restore drafts
        const armDraft = readJSON(STORAGE_KEYS.armDraft, null);
        const techDraft = readJSON(STORAGE_KEYS.techDraft, null);
        if (armDraft) populateForm('armoury', armDraft);
        else setVal('arm_copies', state.settings.sys_default_copies || 1);
        if (techDraft) populateForm('tech', techDraft);
        else setVal('tech_copies', state.settings.sys_default_copies || 1);

        // Bind forms & actions
        bindFormEvents('armoury', ARM_FIELDS);
        bindFormEvents('tech', TECH_FIELDS);
        bindSamples();

        $('module-selector')?.addEventListener('change', (e) => switchModule(e.target.value));

        // SKU / Serial helpers
        $('btn-copy-serial-arm')?.addEventListener('click', () => {
            setVal('arm_sku', val('arm_serial').trim().toUpperCase());
            updatePreview('armoury');
            saveDraft('armoury');
            showToast('Serial copied to SKU');
        });
        $('btn-auto-sku-arm')?.addEventListener('click', () => {
            let prefix = 'TF';
            if (state.settings.toggle_smart_prefix) {
                const t = val('arm_item_type');
                if (t === 'Ammunition') prefix = 'AMMO';
                else if (t === 'Optics / Scope' || t === 'Thermal / Night Vision') prefix = 'OPT';
            }
            setVal('arm_sku', nextSkuCode(prefix));
            updatePreview('armoury');
            saveDraft('armoury');
        });
        $('btn-copy-imei-tech')?.addEventListener('click', () => {
            setVal('tech_sku', val('tech_imei').trim().toUpperCase());
            updatePreview('tech');
            saveDraft('tech');
            showToast('IMEI/SN copied to SKU');
        });
        $('btn-auto-sku-tech')?.addEventListener('click', () => {
            setVal('tech_sku', nextSkuCode(state.settings.toggle_smart_prefix ? 'CT' : 'SKU'));
            updatePreview('tech');
            saveDraft('tech');
        });

        // Print, Batch, Repeat, Clear
        $('btn-print-armoury')?.addEventListener('click', () => executeSinglePrint('armoury'));
        $('btn-print-tech')?.addEventListener('click', () => executeSinglePrint('tech'));
        $('btn-batch-armoury')?.addEventListener('click', () => addToBatch('armoury'));
        $('btn-batch-tech')?.addEventListener('click', () => addToBatch('tech'));
        $('btn-repeat-armoury')?.addEventListener('click', () => {
            const last = readJSON(STORAGE_KEYS.lastArm, null);
            if (!last) return showToast('No previous Armoury label', 'error');
            populateForm('armoury', last);
            showToast('Reloaded last Armoury label');
        });
        $('btn-repeat-tech')?.addEventListener('click', () => {
            const last = readJSON(STORAGE_KEYS.lastTech, null);
            if (!last) return showToast('No previous Tech label', 'error');
            populateForm('tech', last);
            showToast('Reloaded last Tech label');
        });
        $('btn-clear-armoury')?.addEventListener('click', () => clearForm('armoury'));
        $('btn-clear-tech')?.addEventListener('click', () => clearForm('tech'));

        // Batch & History controls
        $('btn-print-batch')?.addEventListener('click', executeBatchPrint);
        $('btn-export-batch')?.addEventListener('click', exportBatchCSV);
        $('btn-clear-batch')?.addEventListener('click', () => {
            if (!state.batch.length) return;
            state.batch = [];
            writeJSON(STORAGE_KEYS.batch, state.batch);
            renderBatch();
            showToast('Batch queue cleared');
        });
        $('btn-export-history')?.addEventListener('click', exportHistoryCSV);
        $('btn-import-history')?.addEventListener('click', () => $('input-import-history')?.click());
        $('input-import-history')?.addEventListener('change', (e) => {
            if (e.target.files?.[0]) importHistoryCSV(e.target.files[0]);
            e.target.value = '';
        });
        $('btn-clear-history')?.addEventListener('click', () => {
            if (!state.history.length) return;
            if (!confirm('Clear all recent label history?')) return;
            state.history = [];
            writeJSON(STORAGE_KEYS.history, state.history);
            renderHistory();
            showToast('History cleared');
        });

        // Settings modal controls
        $('btn-open-settings')?.addEventListener('click', openSettings);
        $('btn-close-settings')?.addEventListener('click', closeSettings);
        $('btn-cancel-settings')?.addEventListener('click', closeSettings);
        $('btn-save-settings')?.addEventListener('click', saveSettingsAndClose);
        $('btn-reset-settings')?.addEventListener('click', () => {
            if (!confirm('Reset all settings to defaults?')) return;
            state.settings = { ...DEFAULT_SETTINGS };
            writeJSON(STORAGE_KEYS.settings, state.settings);
            syncSettingsUI();
            applyThermalPageRules();
            updatePreview('armoury');
            updatePreview('tech');
            showToast('Settings reset');
        });
        $('settings-modal')?.addEventListener('click', (e) => {
            if (e.target === $('settings-modal')) closeSettings();
        });
        ['sys_preview_zoom', 'sys_offset_x', 'sys_offset_y'].forEach(id => {
            $(id)?.addEventListener('input', updateRangeLabels);
        });

        // Presets manager
        $('btn-save-preset')?.addEventListener('click', () => {
            const name = val('preset_name').trim();
            if (!name) return showToast('Enter a preset name', 'error');
            state.presets.push({
                id: `p-${Date.now()}`,
                module: state.activeModule,
                name,
                data: captureForm(state.activeModule)
            });
            writeJSON(STORAGE_KEYS.presets, state.presets);
            setVal('preset_name', '');
            refreshPresetDropdown();
            showToast(`Saved preset "${name}"`, 'success');
        });
        $('btn-load-preset')?.addEventListener('click', () => {
            const id = val('preset_select');
            const preset = state.presets.find(p => p.id === id);
            if (!preset) return showToast('Select a preset first', 'error');
            populateForm(preset.module, preset.data);
            closeSettings();
            showToast(`Loaded "${preset.name}"`, 'success');
        });
        $('btn-delete-preset')?.addEventListener('click', () => {
            const id = val('preset_select');
            if (!id) return;
            state.presets = state.presets.filter(p => p.id !== id);
            writeJSON(STORAGE_KEYS.presets, state.presets);
            refreshPresetDropdown();
            showToast('Preset deleted');
        });

        // Clear #print-root only AFTER the browser print dialog finishes
        window.addEventListener('afterprint', () => {
            const printRoot = $('print-root');
            if (printRoot) printRoot.innerHTML = '';
        });

        // Keyboard shortcuts
        window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                executeSinglePrint(state.activeModule);
            } else if (e.key === 'Escape') {
                if ($('settings-modal')?.style.display === 'flex') closeSettings();
                else clearForm(state.activeModule);
            }
        });

        initScannerWedge();
        renderHistory();
        renderBatch();

        // Boot into sticky saved module
        const savedMod = localStorage.getItem(STORAGE_KEYS.activeModule) || 'armoury';
        switchModule(savedMod, false);
    }

    return { boot };
})();

document.addEventListener('DOMContentLoaded', () => CyanLabel.boot());
