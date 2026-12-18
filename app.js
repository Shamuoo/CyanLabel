document.addEventListener('DOMContentLoaded', () => {

    let activeModule = localStorage.getItem('cyan_module_state') || 'armoury';
    
    // --- 1. DOM Lookups ---
    const F_ARM = {
        itemType: document.getElementById('item_type'),
        category: document.getElementById('category'),
        manufacturer: document.getElementById('manufacturer'),
        model: document.getElementById('model'),
        calibre: document.getElementById('calibre'),
        action: document.getElementById('action'),
        barrel: document.getElementById('barrel'),
        shotCapacity: document.getElementById('shot_capacity'),
        ammoCalibre: document.getElementById('ammo_calibre'),
        ammoQty: document.getElementById('ammo_qty'),
        thermalSensor: document.getElementById('thermal_sensor'),
        thermalMag: document.getElementById('thermal_mag'),
        thermalLens: document.getElementById('thermal_lens'),
        opticMagObj: document.getElementById('optic_mag_obj'),
        opticTube: document.getElementById('optic_tube'),
        opticReticle: document.getElementById('optic_reticle'),
        printedNotes: document.getElementById('printed_notes'),
        serial: document.getElementById('serial'),
        registration: document.getElementById('registration'),
        bookNo: document.getElementById('book_no'),
        sku: document.getElementById('sku'),
        price: document.getElementById('price'),
        wasPrice: document.getElementById('was_price'),
        costPrice: document.getElementById('cost_price'),
        supplierName: document.getElementById('supplier_name'),
        bundleSuffix: document.getElementById('bundle_suffix'),
        chkOnSale: document.getElementById('chk-on-sale'),
        tagRibbon: document.getElementById('tag_ribbon'),
        condition: document.getElementById('condition'),
        customCondition: document.getElementById('custom_condition'),
        consignorName: document.getElementById('consignor_name'),
        consignorPhone: document.getElementById('consignor_phone'),
        printCopies: document.getElementById('print_copies')
    };

    const F_TECH = {
        deviceType: document.getElementById('tech_device_type'),
        manufacturer: document.getElementById('tech_manufacturer'),
        model: document.getElementById('tech_model'),
        cpu: document.getElementById('tech_cpu'),
        gpu: document.getElementById('tech_gpu'),
        storage: document.getElementById('tech_storage'),
        ram: document.getElementById('tech_ram'),
        network: document.getElementById('tech_network'),
        notes: document.getElementById('tech_notes'),
        condition: document.getElementById('tech_condition'),
        customCondition: document.getElementById('tech_custom_condition'),
        imei: document.getElementById('tech_imei'),
        sku: document.getElementById('tech_sku'),
        price: document.getElementById('tech_price'),
        wasPrice: document.getElementById('tech_was_price'),
        costPrice: document.getElementById('tech_cost_price'),
        supplier: document.getElementById('tech_supplier'),
        bundleSuffix: document.getElementById('tech_bundle_suffix'),
        chkOnSale: document.getElementById('tech_chk_on_sale'),
        copies: document.getElementById('tech_copies')
    };

    const S = {
        storeHeader: document.getElementById('store_header'),
        labelLength: document.getElementById('setting_label_length'),
        showRego: document.getElementById('toggle_show_rego'),
        showBook: document.getElementById('toggle_show_book'),
        showRibbon: document.getElementById('toggle_show_ribbon'),
        showBarcode: document.getElementById('toggle_show_barcode'),
        barcodeType: document.getElementById('setting_barcode_type'),
        barcodeHeight: document.getElementById('setting_barcode_height'),
        barcodePayload: document.getElementById('setting_barcode_payload'),
        taxMode: document.getElementById('setting_tax_mode'),
        autoUppercase: document.getElementById('setting_auto_uppercase'),
        scannerRecall: document.getElementById('setting_scanner_recall'),
        duplicateWarn: document.getElementById('setting_duplicate_warn'),
        unsavedGuard: document.getElementById('setting_unsaved_guard'),
        enableCost: document.getElementById('setting_enable_cost'),
        enableBundle: document.getElementById('setting_enable_bundle'),
        defaultCopies: document.getElementById('setting_default_copies'),
        footerNote: document.getElementById('setting_footer_note'),
        offsetX: document.getElementById('setting_offset_x'),
        offsetY: document.getElementById('setting_offset_y')
    };

    const C = {
        toast: document.getElementById('toast'),
        moduleSelector: document.getElementById('module-selector'),
        formArmoury: document.getElementById('form-container-armoury'),
        formTech: document.getElementById('form-container-tech'),
        previewArmoury: document.getElementById('label-preview-armoury'),
        previewTech: document.getElementById('label-preview-tech'),
        batchContainer: document.getElementById('batch-container'),
        batchList: document.getElementById('batch-list'),
        batchBadge: document.getElementById('batch-badge'),
        historyList: document.getElementById('history-list'),
        settingsModal: document.getElementById('settings-modal'),
        previewHint: document.getElementById('preview-hint-text')
    };

    let batchQueue = [];

    const showToast = (msg) => {
        if (!C.toast) return;
        C.toast.textContent = msg;
        C.toast.classList.add('show');
        setTimeout(() => C.toast.classList.remove('show'), 2200);
    };

    const toTitleCase = (str) => str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    
    const applyUppercaseRule = (el) => {
        if (S.autoUppercase && S.autoUppercase.checked) {
            el.value = el.value.toUpperCase();
        }
    };

    const checkDuplicate = (val, fieldName) => {
        if (!val || !S.duplicateWarn || !S.duplicateWarn.checked) return;
        const historyData = JSON.parse(localStorage.getItem('label_history') || '[]');
        const exists = historyData.some(item => 
            (item.serial && item.serial.toLowerCase() === val.toLowerCase()) || 
            (item.imei && item.imei.toLowerCase() === val.toLowerCase())
        );
        if (exists) {
            showToast(`⚠️ Warning: Duplicate ${fieldName} in history!`);
        }
    };

    if (F_ARM.manufacturer) F_ARM.manufacturer.addEventListener('blur', (e) => { e.target.value = toTitleCase(e.target.value); updatePreview(); });
    if (F_ARM.model) F_ARM.model.addEventListener('blur', (e) => { e.target.value = toTitleCase(e.target.value); updatePreview(); });
    if (F_TECH.manufacturer) F_TECH.manufacturer.addEventListener('blur', (e) => { e.target.value = toTitleCase(e.target.value); updatePreview(); });
    if (F_TECH.model) F_TECH.model.addEventListener('blur', (e) => { e.target.value = toTitleCase(e.target.value); updatePreview(); });

    // --- 2. MODULE SWITCHER ---
    const switchModule = (mod) => {
        activeModule = mod;
        localStorage.setItem('cyan_module_state', mod);
        if(C.moduleSelector) C.moduleSelector.value = mod;

        if (mod === 'armoury') {
            if(C.formArmoury) C.formArmoury.style.display = 'block';
            if(C.formTech) C.formTech.style.display = 'none';
            if(C.previewArmoury) C.previewArmoury.style.display = 'flex';
            if(C.previewTech) C.previewTech.style.display = 'none';
        } else {
            if(C.formArmoury) C.formArmoury.style.display = 'none';
            if(C.formTech) C.formTech.style.display = 'block';
            if(C.previewArmoury) C.previewArmoury.style.display = 'none';
            if(C.previewTech) C.previewTech.style.display = 'flex';
        }

        updatePreview();
    };

    if (C.moduleSelector) C.moduleSelector.addEventListener('change', (e) => switchModule(e.target.value));

    // --- 3. DOM BARCODE ENGINE ---
    const svgNS = "http://www.w3.org/2000/svg";
    const drawBarcode = (text, targetId, forceQr = false) => {
        const svg = document.getElementById(targetId);
        if (!svg) return;
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        if (!text) return;

        const isQr = forceQr || (S.barcodeType && S.barcodeType.value === 'qr');

        if (isQr) {
            svg.classList.add('qr-mode');
            svg.classList.remove('barcode-compact');
            const size = 21;
            let m = Array(size).fill(0).map(() => Array(size).fill(0));
            const finder = (x, y) => {
                for (let r = 0; r < 7; r++) {
                    for (let c = 0; c < 7; c++) {
                        if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) m[y + r][x + c] = 1;
                    }
                }
            };
            finder(0, 0); finder(14, 0); finder(0, 14);
            for (let i = 8; i < 13; i++) { m[6][i] = m[i][6] = (i % 2 === 0) ? 1 : 0; }
            let hash = 0;
            for (let i = 0; i < text.length; i++) hash = (hash << 5) - hash + text.charCodeAt(i) | 0;
            for (let r = 1; r < size - 1; r++) {
                for (let c = 1; c < size - 1; c++) {
                    if (m[r][c] === 0 && !((r < 8 && (c < 8 || c > 13)) || (r > 13 && c < 8))) {
                        m[r][c] = ((hash ^ (r * c + r + c)) % 3 === 0) ? 1 : 0;
                    }
                }
            }
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (m[r][c] === 1) {
                        let rect = document.createElementNS(svgNS, 'rect');
                        rect.setAttribute('x', c);
                        rect.setAttribute('y', r);
                        rect.setAttribute('width', 1.05);
                        rect.setAttribute('height', 1.05);
                        rect.setAttribute('fill', '#000');
                        svg.appendChild(rect);
                    }
                }
            }
            svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
        } else {
            svg.classList.remove('qr-mode');
            const isCompact = S.barcodeHeight && S.barcodeHeight.value === 'compact';
            if (isCompact) svg.classList.add('barcode-compact');
            else svg.classList.remove('barcode-compact');

            const h = isCompact ? 20 : 32;
            const patterns = [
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
            ];
            let valSum = 104;
            let str = patterns[104];
            for (let i = 0; i < text.length; i++) {
                let a = text.charCodeAt(i);
                let v = a >= 32 && a <= 126 ? a - 32 : 0;
                valSum += v * (i + 1);
                str += patterns[v];
            }
            str += patterns[valSum % 103];
            str += patterns[106];

            let x = 4;
            for (let i = 0; i < str.length; i++) {
                let w = parseInt(str[i], 10) * 1.5;
                if (i % 2 === 0) {
                    let rect = document.createElementNS(svgNS, 'rect');
                    rect.setAttribute('x', x);
                    rect.setAttribute('y', 0);
                    rect.setAttribute('width', w);
                    rect.setAttribute('height', h); 
                    rect.setAttribute('fill', '#000');
                    svg.appendChild(rect);
                }
                x += w;
            }
            svg.setAttribute('viewBox', `0 0 ${x + 4} 32`);
        }
    };

    // --- 4. RENDER ENGINE ---
    const updatePreview = () => {
        const profile = S.labelLength ? S.labelLength.value : '80mm';
        
        let canvasWidth = '56mm';
        let canvasHeight = '80mm';
        
        if (profile === '100mm') {
            canvasWidth = '56mm';
            canvasHeight = '100mm';
        } else if (profile === '72mm') {
            canvasWidth = '72mm'; 
            canvasHeight = '80mm'; 
        } else {
            canvasWidth = '56mm';
            canvasHeight = '80mm';
        }

        document.documentElement.style.setProperty('--label-canvas-width', canvasWidth);
        document.documentElement.style.setProperty('--label-canvas-height', canvasHeight);
        
        const offX = S.offsetX ? S.offsetX.value : 0;
        const offY = S.offsetY ? S.offsetY.value : 0;
        document.documentElement.style.setProperty('--print-offset-x', `${offX}mm`);
        document.documentElement.style.setProperty('--print-offset-y', `${offY}mm`);
        
        if (C.previewHint) {
            C.previewHint.textContent = profile === '72mm' ? 'POS Thermal Receipt (72mm x 80mm).' : `Brother QL-700 (62mm x ${profile}).`;
        }

        const barcodePayloadSource = S.barcodePayload ? S.barcodePayload.value : 'serial';

        if (activeModule === 'armoury') {
            if (C.previewArmoury) C.previewArmoury.className = `style-standard label-canvas`;

            if(document.getElementById('lbl-header')) document.getElementById('lbl-header').textContent = (S.storeHeader.value || 'TENTERFIELD FIREARMS').toUpperCase();

            const cat = F_ARM.category ? F_ARM.category.value.trim() : '';
            if (document.getElementById('lbl-category')) { 
                document.getElementById('lbl-category').style.display = cat ? 'inline-block' : 'none'; 
                document.getElementById('lbl-category').textContent = cat; 
            }

            // Condition badge determination (Selected vs Custom)
            const rawCond = F_ARM.condition ? F_ARM.condition.value.trim() : '';
            let finalCond = rawCond;
            if (rawCond.toLowerCase() === 'custom' && F_ARM.customCondition) {
                finalCond = F_ARM.customCondition.value.trim();
            }

            if (document.getElementById('lbl-condition')) { 
                document.getElementById('lbl-condition').style.display = finalCond ? 'inline-block' : 'none'; 
                document.getElementById('lbl-condition').textContent = finalCond; 
            }

            if(document.getElementById('lbl-manufacturer')) document.getElementById('lbl-manufacturer').textContent = (F_ARM.manufacturer.value || '').toUpperCase();
            if(document.getElementById('lbl-model')) document.getElementById('lbl-model').textContent = (F_ARM.model.value || '').toUpperCase();

            let specArr = [];
            const type = F_ARM.itemType ? F_ARM.itemType.value : 'Firearm';
            if (type === 'Firearm') {
                if (F_ARM.calibre && F_ARM.calibre.value.trim()) specArr.push(F_ARM.calibre.value.trim());
                if (F_ARM.action && F_ARM.action.value.trim()) specArr.push(F_ARM.action.value.trim());
                if (F_ARM.barrel && F_ARM.barrel.value.trim()) specArr.push(F_ARM.barrel.value.trim());
                if (F_ARM.shotCapacity && F_ARM.shotCapacity.value.trim()) specArr.push(F_ARM.shotCapacity.value.trim());
            } else if (type === 'Ammunition') {
                if (F_ARM.ammoCalibre && F_ARM.ammoCalibre.value.trim()) specArr.push(F_ARM.ammoCalibre.value.trim());
                if (F_ARM.ammoQty && F_ARM.ammoQty.value.trim()) specArr.push(F_ARM.ammoQty.value.trim());
            } else if (type === 'Thermal / Night Vision') {
                if (F_ARM.thermalSensor && F_ARM.thermalSensor.value.trim()) specArr.push(F_ARM.thermalSensor.value.trim());
                if (F_ARM.thermalMag && F_ARM.thermalMag.value.trim()) specArr.push(F_ARM.thermalMag.value.trim());
                if (F_ARM.thermalLens && F_ARM.thermalLens.value.trim()) specArr.push(F_ARM.thermalLens.value.trim());
            } else if (type === 'Optics / Scope') {
                if (F_ARM.opticMagObj && F_ARM.opticMagObj.value.trim()) specArr.push(F_ARM.opticMagObj.value.trim());
                if (F_ARM.opticTube && F_ARM.opticTube.value.trim()) specArr.push(F_ARM.opticTube.value.trim());
                if (F_ARM.opticReticle && F_ARM.opticReticle.value.trim()) specArr.push(F_ARM.opticReticle.value.trim());
            }
            if(document.getElementById('lbl-specs')) document.getElementById('lbl-specs').textContent = specArr.join(' • ');

            let notes = F_ARM.printedNotes ? F_ARM.printedNotes.value.trim() : '';
            const footerNote = S.footerNote ? S.footerNote.value.trim() : '';
            if (footerNote) {
                notes = notes ? `${notes} • ${footerNote}` : footerNote;
            }
            if(document.getElementById('lbl-printed-notes')) {
                document.getElementById('lbl-printed-notes').style.display = notes ? 'block' : 'none';
                document.getElementById('lbl-printed-notes').textContent = notes;
            }

            const ser = F_ARM.serial ? F_ARM.serial.value.trim() : '';
            if(document.getElementById('lbl-serial-row')) document.getElementById('lbl-serial-row').style.display = ser ? 'block' : 'none';
            if(document.getElementById('lbl-serial')) document.getElementById('lbl-serial').textContent = ser;

            const rego = F_ARM.registration ? F_ARM.registration.value.trim() : '';
            const showRego = S.showRego ? S.showRego.checked : true;
            if(document.getElementById('lbl-rego-row')) document.getElementById('lbl-rego-row').style.display = (showRego && rego) ? 'block' : 'none';
            if(document.getElementById('lbl-rego')) document.getElementById('lbl-rego').textContent = rego;

            const book = F_ARM.bookNo ? F_ARM.bookNo.value.trim() : '';
            const showBook = S.showBook ? S.showBook.checked : true;
            if(document.getElementById('lbl-book-row')) document.getElementById('lbl-book-row').style.display = (showBook && book) ? 'block' : 'none';
            if(document.getElementById('lbl-book')) document.getElementById('lbl-book').textContent = book;

            // Consignment & Storage Details Line
            const condLower = rawCond.toLowerCase();
            const isCsg = condLower === 'consignment';
            const isStorage = condLower === 'storage' || condLower === 'gun storage';
            const cName = F_ARM.consignorName ? F_ARM.consignorName.value.trim() : '';
            const cPhone = F_ARM.consignorPhone ? F_ARM.consignorPhone.value.trim() : '';
            const csgRow = document.getElementById('lbl-consignment-row');
            const csgPrefix = document.getElementById('lbl-csg-prefix');
            const csgVal = document.getElementById('lbl-consignment');

            if (csgRow && csgVal) {
                if ((isCsg || isStorage) && (cName || cPhone)) {
                    let a = [];
                    if (cName) a.push(cName);
                    if (cPhone) a.push(cPhone);
                    csgVal.textContent = a.join(' • ');
                    if (csgPrefix) csgPrefix.textContent = isStorage ? 'STORAGE:' : 'CSG:';
                    csgRow.style.display = 'block';
                } else {
                    csgRow.style.display = 'none';
                }
            }

            const onSale = F_ARM.chkOnSale ? F_ARM.chkOnSale.checked : false;
            const wPrice = F_ARM.wasPrice ? F_ARM.wasPrice.value.trim() : '';
            if (document.getElementById('lbl-was-price')) {
                if (onSale && wPrice) {
                    document.getElementById('lbl-was-price').textContent = `WAS ${wPrice}`;
                    document.getElementById('lbl-was-price').style.display = 'block';
                } else {
                    document.getElementById('lbl-was-price').style.display = 'none';
                }
            }
            if(document.getElementById('lbl-price')) document.getElementById('lbl-price').textContent = F_ARM.price ? F_ARM.price.value : '';

            const pNum = parseInt((F_ARM.price ? F_ARM.price.value : '').replace(/[^0-9]/g, ''), 10);
            const tMode = S.taxMode ? S.taxMode.value : 'none';
            if (document.getElementById('lbl-tax-line')) {
                if (pNum && tMode === 'inc_gst') {
                    document.getElementById('lbl-tax-line').textContent = 'INC. GST';
                    document.getElementById('lbl-tax-line').style.display = 'block';
                } else if (pNum && tMode === 'ex_gst') {
                    document.getElementById('lbl-tax-line').textContent = `EX GST: $${Math.round(pNum / 1.1).toLocaleString()}`;
                    document.getElementById('lbl-tax-line').style.display = 'block';
                } else {
                    document.getElementById('lbl-tax-line').style.display = 'none';
                }
            }

            const rib = F_ARM.tagRibbon ? F_ARM.tagRibbon.value.trim() : '';
            const showRib = S.showRibbon ? S.showRibbon.checked : true;
            if (document.getElementById('lbl-ribbon')) {
                if (showRib && rib) {
                    document.getElementById('lbl-ribbon').textContent = rib;
                    document.getElementById('lbl-ribbon').style.display = 'inline-block';
                } else {
                    document.getElementById('lbl-ribbon').style.display = 'none';
                }
            }

            let skuVal = F_ARM.sku ? F_ARM.sku.value.trim() : '';
            if (!skuVal) skuVal = ser || 'TF-0000';
            const bundle = F_ARM.bundleSuffix && F_ARM.bundleSuffix.value.trim() ? F_ARM.bundleSuffix.value.trim() : '';
            if (bundle && S.enableBundle && S.enableBundle.checked) {
                skuVal += `-${bundle}`;
            }

            // Encode payload selection: Serial (for CyanStock) vs SKU
            let barcodeVal = '';
            let barcodeSubtext = '';
            if (barcodePayloadSource === 'serial' && ser) {
                barcodeVal = ser;
                barcodeSubtext = `SN: ${ser}`;
            } else {
                barcodeVal = skuVal;
                barcodeSubtext = skuVal;
            }

            if(document.getElementById('lbl-sku')) document.getElementById('lbl-sku').textContent = barcodeSubtext.toUpperCase();

            const showBC = S.showBarcode ? S.showBarcode.checked : true;
            const bcc = document.getElementById('lbl-barcode-container-armoury');
            if(bcc) bcc.style.display = showBC ? 'flex' : 'none';
            drawBarcode(barcodeVal || 'TF-0000', 'lbl-barcode-armoury', false);

            const payload = {};
            Object.keys(F_ARM).forEach(k => { 
                if(F_ARM[k]) payload[k] = F_ARM[k].type === 'checkbox' ? F_ARM[k].checked : F_ARM[k].value; 
            });
            localStorage.setItem('armoury_session_state', JSON.stringify(payload));

        } else if (activeModule === 'tech') {
            if (C.previewTech) C.previewTech.className = `style-standard label-canvas`;

            const rawTechCond = F_TECH.condition ? F_TECH.condition.value.trim() : '';
            let finalTechCond = rawTechCond;
            if (rawTechCond.toLowerCase() === 'custom' && F_TECH.customCondition) {
                finalTechCond = F_TECH.customCondition.value.trim();
            }

            if (document.getElementById('lbl-tech-condition')) { 
                document.getElementById('lbl-tech-condition').style.display = finalTechCond ? 'inline-block' : 'none'; 
                document.getElementById('lbl-tech-condition').textContent = finalTechCond; 
            }

            if(document.getElementById('lbl-tech-manufacturer')) document.getElementById('lbl-tech-manufacturer').textContent = (F_TECH.manufacturer.value || '').toUpperCase();
            if(document.getElementById('lbl-tech-model')) document.getElementById('lbl-tech-model').textContent = (F_TECH.model.value || '').toUpperCase();

            let techSpecs = [];
            if (F_TECH.cpu && F_TECH.cpu.value.trim()) techSpecs.push(F_TECH.cpu.value.trim());
            if (F_TECH.gpu && F_TECH.gpu.value.trim()) techSpecs.push(F_TECH.gpu.value.trim());
            if (F_TECH.storage && F_TECH.storage.value.trim()) techSpecs.push(F_TECH.storage.value.trim());
            if (F_TECH.ram && F_TECH.ram.value.trim()) techSpecs.push(F_TECH.ram.value.trim());
            if (F_TECH.network && F_TECH.network.value.trim()) techSpecs.push(F_TECH.network.value.trim());
            if(document.getElementById('lbl-tech-specs')) document.getElementById('lbl-tech-specs').textContent = techSpecs.join(' • ');

            let notes = F_TECH.notes ? F_TECH.notes.value.trim() : '';
            const footerNote = S.footerNote ? S.footerNote.value.trim() : '';
            if (footerNote) {
                notes = notes ? `${notes} • ${footerNote}` : footerNote;
            }
            if(document.getElementById('lbl-tech-notes')) {
                document.getElementById('lbl-tech-notes').style.display = notes ? 'block' : 'none';
                document.getElementById('lbl-tech-notes').textContent = notes;
            }

            const imeiVal = F_TECH.imei ? F_TECH.imei.value.trim() : '';
            if(document.getElementById('lbl-tech-imei')) document.getElementById('lbl-tech-imei').textContent = imeiVal.toUpperCase();
            
            const onSale = F_TECH.chkOnSale ? F_TECH.chkOnSale.checked : false;
            const wPrice = F_TECH.wasPrice ? F_TECH.wasPrice.value.trim() : '';
            if(document.getElementById('lbl-tech-was-price')) {
                if (onSale && wPrice) {
                    document.getElementById('lbl-tech-was-price').textContent = `WAS ${wPrice}`;
                    document.getElementById('lbl-tech-was-price').style.display = 'block';
                } else {
                    document.getElementById('lbl-tech-was-price').style.display = 'none';
                }
            }
            
            if(document.getElementById('lbl-tech-price')) document.getElementById('lbl-tech-price').textContent = F_TECH.price ? F_TECH.price.value : '';

            const pNum = parseInt((F_TECH.price ? F_TECH.price.value : '').replace(/[^0-9]/g, ''), 10);
            const tMode = S.taxMode ? S.taxMode.value : 'none';
            if(document.getElementById('lbl-tech-tax-line')) {
                if (pNum && tMode === 'inc_gst') {
                    document.getElementById('lbl-tech-tax-line').textContent = 'INC. GST';
                    document.getElementById('lbl-tech-tax-line').style.display = 'block';
                } else if (pNum && tMode === 'ex_gst') {
                    document.getElementById('lbl-tech-tax-line').textContent = `EX GST: $${Math.round(pNum / 1.1).toLocaleString()}`;
                    document.getElementById('lbl-tech-tax-line').style.display = 'block';
                } else {
                    document.getElementById('lbl-tech-tax-line').style.display = 'none';
                }
            }

            let skuVal = F_TECH.sku ? F_TECH.sku.value.trim() : '';
            if(!skuVal) skuVal = imeiVal || 'CT-0000';
            const bundle = F_TECH.bundleSuffix && F_TECH.bundleSuffix.value.trim() ? F_TECH.bundleSuffix.value.trim() : '';
            if (bundle && S.enableBundle && S.enableBundle.checked) {
                skuVal += `-${bundle}`;
            }

            // Tech Barcode Payload
            let barcodeVal = '';
            let barcodeSubtext = '';
            if (barcodePayloadSource === 'serial' && imeiVal) {
                barcodeVal = imeiVal;
                barcodeSubtext = `SN: ${imeiVal}`;
            } else {
                barcodeVal = skuVal;
                barcodeSubtext = skuVal;
            }

            if(document.getElementById('lbl-tech-sku')) document.getElementById('lbl-tech-sku').textContent = barcodeSubtext.toUpperCase();

            const showBC = S.showBarcode ? S.showBarcode.checked : true;
            const bct = document.getElementById('lbl-barcode-container-tech');
            if(bct) bct.style.display = showBC ? 'flex' : 'none';
            
            drawBarcode(barcodeVal || 'CT-0000', 'lbl-barcode-tech', false);

            const payload = {};
            Object.keys(F_TECH).forEach(k => { 
                if(F_TECH[k]) payload[k] = F_TECH[k].type === 'checkbox' ? F_TECH[k].checked : F_TECH[k].value; 
            });
            localStorage.setItem('tech_session_state', JSON.stringify(payload));
        }
    };

    const adaptSections = () => {
        const showCost = S.enableCost && S.enableCost.checked;
        const costRowArm = document.getElementById('cost-tracking-row');
        const costRowTech = document.getElementById('tech-cost-row');
        if (costRowArm) costRowArm.style.display = showCost ? 'flex' : 'none';
        if (costRowTech) costRowTech.style.display = showCost ? 'flex' : 'none';

        const showBundle = S.enableBundle && S.enableBundle.checked;
        const bundleRowArm = document.getElementById('bundle-row');
        const bundleRowTech = document.getElementById('tech-bundle-row');
        if (bundleRowArm) bundleRowArm.style.display = showBundle ? 'block' : 'none';
        if (bundleRowTech) bundleRowTech.style.display = showBundle ? 'block' : 'none';

        if (activeModule === 'armoury') {
            const type = F_ARM.itemType ? F_ARM.itemType.value : 'Firearm';
            if(document.getElementById('specs-firearm')) document.getElementById('specs-firearm').style.display = type === 'Firearm' ? 'block' : 'none';
            if(document.getElementById('specs-ammo')) document.getElementById('specs-ammo').style.display = type === 'Ammunition' ? 'block' : 'none';
            if(document.getElementById('specs-thermal')) document.getElementById('specs-thermal').style.display = type === 'Thermal / Night Vision' ? 'block' : 'none';
            if(document.getElementById('specs-optics')) document.getElementById('specs-optics').style.display = type === 'Optics / Scope' ? 'block' : 'none';
            
            const isReg = (type === 'Firearm');
            if(document.getElementById('group-category')) document.getElementById('group-category').style.display = isReg ? 'block' : 'none';
            if(document.getElementById('group-rego')) document.getElementById('group-rego').style.display = isReg ? 'block' : 'none';
            
            // Custom Condition Field Visibility
            const rawCond = F_ARM.condition ? F_ARM.condition.value.trim().toLowerCase() : '';
            const isCustomCond = rawCond === 'custom';
            const customCondGroup = document.getElementById('group-custom-condition');
            if (customCondGroup) customCondGroup.style.display = isCustomCond ? 'block' : 'none';

            // Consignment & Storage Details Visibility & Dynamic Labeling
            const isCsg = rawCond === 'consignment';
            const isStorage = rawCond === 'storage' || rawCond === 'gun storage';
            const csgGroup = document.getElementById('consignment-group');
            if (csgGroup) csgGroup.style.display = (isCsg || isStorage) ? 'block' : 'none';

            const nameInputLabel = document.getElementById('lbl-consignor-name-input');
            const phoneInputLabel = document.getElementById('lbl-consignor-phone-input');
            if (nameInputLabel) nameInputLabel.textContent = isStorage ? 'Storage Owner Name' : 'Consignor Name';
            if (phoneInputLabel) phoneInputLabel.textContent = isStorage ? 'Storage Owner Phone' : 'Consignor Phone';

            if (isStorage && F_ARM.tagRibbon && !F_ARM.tagRibbon.value) {
                F_ARM.tagRibbon.value = 'GUN STORAGE';
            } else if (isCsg && F_ARM.tagRibbon && !F_ARM.tagRibbon.value) {
                F_ARM.tagRibbon.value = 'CONSIGNMENT';
            }

            const onSale = F_ARM.chkOnSale ? F_ARM.chkOnSale.checked : false;
            if(document.getElementById('group-was-price')) document.getElementById('group-was-price').style.display = onSale ? 'block' : 'none';
            if(document.getElementById('quick-discounts')) document.getElementById('quick-discounts').style.display = onSale ? 'flex' : 'none';
        } else {
            const rawTechCond = F_TECH.condition ? F_TECH.condition.value.trim().toLowerCase() : '';
            const isTechCustom = rawTechCond === 'custom';
            const techCustomGroup = document.getElementById('group-tech-custom-condition');
            if (techCustomGroup) techCustomGroup.style.display = isTechCustom ? 'block' : 'none';

            const onSale = F_TECH.chkOnSale ? F_TECH.chkOnSale.checked : false;
            if(document.getElementById('tech_group_was_price')) document.getElementById('tech_group_was_price').style.display = onSale ? 'block' : 'none';
            if(document.getElementById('tech-quick-discounts')) document.getElementById('tech-quick-discounts').style.display = onSale ? 'flex' : 'none';
        }
        updatePreview();
    };

    // --- 5. INITIALIZATION & SETTINGS ---
    const loadSettings = () => {
        const saved = JSON.parse(localStorage.getItem('label_app_settings') || '{}');
        Object.keys(S).forEach(key => {
            if (S[key] && saved[key] !== undefined) {
                if (S[key].type === 'checkbox') S[key].checked = saved[key];
                else S[key].value = saved[key];
            }
        });
        if (saved['toggle_show_rego'] !== undefined && S.showRego) S.showRego.checked = saved['toggle_show_rego'];
        if (saved['toggle_show_book'] !== undefined && S.showBook) S.showBook.checked = saved['toggle_show_book'];
        if (saved['toggle_show_ribbon'] !== undefined && S.showRibbon) S.showRibbon.checked = saved['toggle_show_ribbon'];
        if (saved['toggle_show_barcode'] !== undefined && S.showBarcode) S.showBarcode.checked = saved['toggle_show_barcode'];
        if (saved['setting_barcode_payload'] !== undefined && S.barcodePayload) S.barcodePayload.value = saved['setting_barcode_payload'];

        const savedHeader = localStorage.getItem('label_store_header');
        if (savedHeader && F_ARM.storeHeader) F_ARM.storeHeader.value = savedHeader;

        const theme = localStorage.getItem('armoury_theme');
        if (theme === 'dark') document.body.classList.add('dark-theme');
        else document.body.classList.remove('dark-theme');

        adaptSections();
        updatePreview();
    };

    if (document.getElementById('btn-open-settings')) document.getElementById('btn-open-settings').addEventListener('click', () => { if(C.settingsModal) C.settingsModal.style.display = 'flex'; });
    const closeSettings = () => { if (C.settingsModal) C.settingsModal.style.display = 'none'; };
    if (document.getElementById('btn-close-settings')) document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
    
    if (document.getElementById('btn-save-settings')) {
        document.getElementById('btn-save-settings').addEventListener('click', () => {
            const payload = {};
            Object.keys(S).forEach(key => {
                if (S[key]) payload[key] = S[key].type === 'checkbox' ? S[key].checked : S[key].value;
            });
            localStorage.setItem('label_app_settings', JSON.stringify(payload));
            if (F_ARM.storeHeader) localStorage.setItem('label_store_header', F_ARM.storeHeader.value);
            
            closeSettings();
            adaptSections();
            updatePreview();
            showToast("Settings Applied & Saved!");
        });
    }

    if (document.getElementById('btn-theme-toggle')) {
        document.getElementById('btn-theme-toggle').addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const newTheme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
            localStorage.setItem('armoury_theme', newTheme);
        });
    }

    // --- 6. EVENT BINDINGS & GUARDRAILS ---
    Object.keys(F_ARM).forEach(k => {
        if (F_ARM[k]) {
            F_ARM[k].addEventListener('input', () => {
                if (['serial', 'registration', 'bookNo', 'sku', 'bundleSuffix'].includes(k)) {
                    applyUppercaseRule(F_ARM[k]);
                    if (k === 'serial') checkDuplicate(F_ARM[k].value.trim(), 'Serial Number');
                }
                F_ARM[k].classList.remove('input-error');
                updatePreview();
            });
            F_ARM[k].addEventListener('change', adaptSections);
        }
    });

    Object.keys(F_TECH).forEach(k => {
        if (F_TECH[k]) {
            F_TECH[k].addEventListener('input', () => {
                if (['imei', 'sku', 'bundleSuffix'].includes(k)) {
                    applyUppercaseRule(F_TECH[k]);
                    if (k === 'imei') checkDuplicate(F_TECH[k].value.trim(), 'IMEI');
                }
                F_TECH[k].classList.remove('input-error');
                updatePreview();
            });
            F_TECH[k].addEventListener('change', adaptSections);
        }
    });

    let scannerBuffer = '';
    let scannerTimer = null;
    window.addEventListener('keypress', (e) => {
        if (!S.scannerRecall || !S.scannerRecall.checked) return;
        if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
        clearTimeout(scannerTimer);
        if (e.key === 'Enter') {
            if (scannerBuffer.trim().length > 2) {
                const historyData = JSON.parse(localStorage.getItem('label_history') || '[]');
                const code = scannerBuffer.trim();
                const found = historyData.find(item => 
                    (item.sku && item.sku.toLowerCase() === code.toLowerCase()) || 
                    (item.serial && item.serial.toLowerCase() === code.toLowerCase()) ||
                    (item.imei && item.imei.toLowerCase() === code.toLowerCase())
                );
                if (found) {
                    switchModule(found._module || 'armoury');
                    populateForm(found, found._module === 'tech');
                    showToast(`Scanned match recalled: ${found.sku || found.imei}`);
                } else {
                    showToast(`Scanned code not found in history`);
                }
            }
            scannerBuffer = '';
            return;
        }
        scannerBuffer += e.key;
        scannerTimer = setTimeout(() => { scannerBuffer = ''; }, 100);
    });

    window.addEventListener('beforeunload', (e) => {
        if (!S.unsavedGuard || !S.unsavedGuard.checked) return;
        let hasData = false;
        Object.keys(F_ARM).forEach(k => { if (F_ARM[k] && F_ARM[k].value && F_ARM[k].value.trim && F_ARM[k].value.trim()) hasData = true; });
        Object.keys(F_TECH).forEach(k => { if (F_TECH[k] && F_TECH[k].value && F_TECH[k].value.trim && F_TECH[k].value.trim()) hasData = true; });
        if (hasData) {
            e.preventDefault();
            e.returnValue = '';
        }
    });

    if (document.getElementById('btn-auto-sku')) {
        document.getElementById('btn-auto-sku').addEventListener('click', () => {
            const num = Math.floor(10000 + Math.random() * 90000); 
            if(F_ARM.sku) {
                F_ARM.sku.value = `TF-${num}`;
                applyUppercaseRule(F_ARM.sku);
                F_ARM.sku.classList.remove('input-error');
                updatePreview();
                showToast("Auto SKU Generated");
            }
        });
    }
    if (document.getElementById('btn-copy-serial-to-sku')) {
        document.getElementById('btn-copy-serial-to-sku').addEventListener('click', () => {
            if (F_ARM.serial && F_ARM.serial.value.trim() && F_ARM.sku) {
                F_ARM.sku.value = F_ARM.serial.value.trim();
                applyUppercaseRule(F_ARM.sku);
                F_ARM.sku.classList.remove('input-error');
                updatePreview();
                showToast("Copied Serial to SKU");
            }
        });
    }

    if (document.getElementById('btn-auto-sku-tech')) {
        document.getElementById('btn-auto-sku-tech').addEventListener('click', () => {
            const num = Math.floor(10000 + Math.random() * 90000); 
            if(F_TECH.sku) {
                F_TECH.sku.value = `CT-${num}`;
                applyUppercaseRule(F_TECH.sku);
                F_TECH.sku.classList.remove('input-error');
                updatePreview();
                showToast("Auto SKU Generated");
            }
        });
    }
    if (document.getElementById('btn-copy-imei-to-sku')) {
        document.getElementById('btn-copy-imei-to-sku').addEventListener('click', () => {
            if (F_TECH.imei && F_TECH.imei.value.trim() && F_TECH.sku) {
                F_TECH.sku.value = F_TECH.imei.value.trim();
                applyUppercaseRule(F_TECH.sku);
                F_TECH.sku.classList.remove('input-error');
                updatePreview();
                showToast("Copied IMEI to SKU");
            }
        });
    }

    if (F_ARM.consignorPhone) F_ARM.consignorPhone.addEventListener('blur', (e) => {
        let raw = e.target.value.replace(/[^0-9]/g, '');
        if (raw.length === 10 && raw.startsWith('04')) { e.target.value = `${raw.slice(0, 4)} ${raw.slice(4, 7)} ${raw.slice(7)}`; updatePreview(); }
    });

    const applyDiscount = (btn, priceEl, wasPriceEl) => {
        const currentPrice = parseInt(priceEl.value.replace(/[^0-9]/g, ''), 10) || parseInt(wasPriceEl.value.replace(/[^0-9]/g, ''), 10);
        if (!currentPrice) { priceEl.classList.add('input-error'); showToast("Enter a retail price first."); return; }
        if (!wasPriceEl.value.trim()) wasPriceEl.value = `$${currentPrice.toLocaleString()}`;
        const basePrice = parseInt(wasPriceEl.value.replace(/[^0-9]/g, ''), 10);
        let discounted = basePrice;
        if (btn.dataset.pct) discounted = Math.round(basePrice * (1 - parseInt(btn.dataset.pct, 10) / 100));
        else if (btn.dataset.amt) discounted = Math.max(0, basePrice - parseInt(btn.dataset.amt, 10));
        priceEl.value = `$${discounted.toLocaleString()}`;
        updatePreview();
    };
    
    document.querySelectorAll('.arm-disc').forEach(btn => btn.addEventListener('click', () => applyDiscount(btn, F_ARM.price, F_ARM.wasPrice)));
    document.querySelectorAll('.tech-disc').forEach(btn => btn.addEventListener('click', () => applyDiscount(btn, F_TECH.price, F_TECH.wasPrice)));

    const formatCurrency = (el) => {
        let val = el.value.replace(/[^0-9]/g, '');
        el.value = val ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(parseInt(val, 10)) : '';
    };
    if (F_ARM.price) F_ARM.price.addEventListener('input', (e) => { formatCurrency(e.target); updatePreview(); });
    if (F_ARM.wasPrice) F_ARM.wasPrice.addEventListener('input', (e) => { formatCurrency(e.target); updatePreview(); });
    if (F_ARM.costPrice) F_ARM.costPrice.addEventListener('input', (e) => { formatCurrency(e.target); });
    if (F_TECH.price) F_TECH.price.addEventListener('input', (e) => { formatCurrency(e.target); updatePreview(); });
    if (F_TECH.wasPrice) F_TECH.wasPrice.addEventListener('input', (e) => { formatCurrency(e.target); updatePreview(); });
    if (F_TECH.costPrice) F_TECH.costPrice.addEventListener('input', (e) => { formatCurrency(e.target); });


    // --- 7. SAMPLES ENGINE ---
    const populateForm = (data, isTech = false) => {
        const formObj = isTech ? F_TECH : F_ARM;
        Object.keys(data).forEach(k => {
            if (formObj[k]) {
                if (formObj[k].type === 'checkbox') formObj[k].checked = data[k];
                else formObj[k].value = data[k] || '';
                formObj[k].classList.remove('input-error');
            }
        });
        adaptSections();
    };

    if (document.getElementById('btn-test-firearm')) document.getElementById('btn-test-firearm').addEventListener('click', () => populateForm({ itemType: "Firearm", category: "Cat B", manufacturer: "Southern Cross Small Arms", model: "Taipan Evo", calibre: ".223 Rem", action: "Straight Pull", barrel: '16.5"', shotCapacity: "10-Rnd", ammoCalibre: "", ammoQty: "", printedNotes: "Flared Magwell • 10-Rnd PMAG", serial: "SCSA-08412", registration: "29481104", bookNo: "BK-4091", tagRibbon: "STAFF PICK", condition: "New", customCondition: "", consignorName: "", consignorPhone: "", chkOnSale: false, wasPrice: "", price: "$2,195", sku: "TF-SCSA01" }, false));
    if (document.getElementById('btn-test-thermal')) document.getElementById('btn-test-thermal').addEventListener('click', () => populateForm({ itemType: "Thermal / Night Vision", category: "", manufacturer: "Guide Sensmart", model: "TU425S Thermal Scope", thermalSensor: "400x300 @ 12μm", thermalMag: "3.1x - 12.4x", thermalLens: "25mm F/1.0 • <20mK • 50Hz", ammoCalibre: "", ammoQty: "", printedNotes: "Quick Release QR Mount Included", serial: "GDE-4250091", registration: "", bookNo: "NV-312", tagRibbon: "CLEARANCE", condition: "New", customCondition: "", consignorName: "", consignorPhone: "", chkOnSale: true, wasPrice: "$2,599", price: "$2,299", sku: "TF-G425S" }, false));
    if (document.getElementById('btn-test-optic')) document.getElementById('btn-test-optic').addEventListener('click', () => populateForm({ itemType: "Optics / Scope", category: "", manufacturer: "ZeroTech", model: "Trace Advanced 4.5-27x50mm", opticMagObj: "4.5-27x50mm", opticTube: "30mm Tube", opticReticle: "R3 Reticle • SFP", ammoCalibre: "", ammoQty: "", printedNotes: "Precision Turrets • Sunshade & Caps", serial: "ZT-941042", registration: "", bookNo: "OP-205", tagRibbon: "HOT DEAL", condition: "New", customCondition: "", consignorName: "", consignorPhone: "", chkOnSale: false, wasPrice: "", price: "$899", sku: "TF-ZT4527" }, false));
    if (document.getElementById('btn-test-ammo')) document.getElementById('btn-test-ammo').addEventListener('click', () => populateForm({ itemType: "Ammunition", category: "", manufacturer: "Winchester", model: "9mm Luger 115gr FMJ", ammoCalibre: "9mm Luger", ammoQty: "50-Rnd Box", printedNotes: "115gr FMJ • Target Load", serial: "LOT-84920", registration: "", bookNo: "", tagRibbon: "", condition: "New", customCondition: "", consignorName: "", consignorPhone: "", chkOnSale: false, wasPrice: "", price: "$45", sku: "WIN-9MM-115" }, false));
    if (document.getElementById('btn-test-storage')) document.getElementById('btn-test-storage').addEventListener('click', () => populateForm({ itemType: "Firearm", category: "Cat B", manufacturer: "Lithgow Arms", model: "LA102 Crossover", calibre: ".308 Win", action: "Bolt Action", barrel: '22"', shotCapacity: "3-Shot", serial: "L102-09482", registration: "10984721", bookNo: "STR-104", tagRibbon: "GUN STORAGE", condition: "Gun Storage", customCondition: "", consignorName: "D. Harrison", consignorPhone: "0412 345 678", printedNotes: "Includes Vortex Scope & Gun Bag • Bay 4", chkOnSale: false, wasPrice: "", price: "$15/wk", sku: "STR-09482" }, false));

    if (document.getElementById('btn-test-tech-1')) document.getElementById('btn-test-tech-1').addEventListener('click', () => populateForm({ deviceType: "Phone", manufacturer: "Apple", model: "iPhone 15 Pro Titanium", cpu: "", gpu: "", storage: "256GB", ram: "8GB RAM", network: "5G Unlocked", notes: "Battery Health 98% • Includes Cable", condition: "Grade A", customCondition: "", imei: "3541239990102", sku: "CT-IP15P-256", price: "$1,399", wasPrice: "", chkOnSale: false, copies: 1 }, true));
    if (document.getElementById('btn-test-tech-2')) document.getElementById('btn-test-tech-2').addEventListener('click', () => populateForm({ deviceType: "Laptop", manufacturer: "Lenovo", model: "ThinkPad T14 Gen 2", cpu: "Intel i7-1165G7", gpu: "Intel Iris Xe", storage: "512GB NVMe", ram: "16GB RAM", network: "Wi-Fi 6", notes: "Windows 11 Pro • 65W USB-C Charger", condition: "Refurbished", customCondition: "", imei: "PF3A49B2", sku: "CT-T14-G2", price: "$650", wasPrice: "", chkOnSale: false, copies: 1 }, true));
    if (document.getElementById('btn-test-tech-3')) document.getElementById('btn-test-tech-3').addEventListener('click', () => populateForm({ deviceType: "Desktop", manufacturer: "Custom", model: "Apex Gaming Workstation", cpu: "AMD Ryzen 7 7800X3D", gpu: "NVIDIA RTX 4070 Ti", storage: "2TB NVMe SSD", ram: "32GB DDR5", network: "2.5GbE • Wi-Fi 6E", notes: "Tempered Glass Case • Windows 11 Home", condition: "Brand New", customCondition: "", imei: "APEX-PC-991", sku: "CT-PC-APEX", price: "$2,899", wasPrice: "$3,199", chkOnSale: true, copies: 1 }, true));


    // --- 8. BATCH ENGINE ---
    const updateBatchUI = () => {
        if (!C.batchCount || !C.batchContainer || !C.batchList) return;
        C.batchCount.textContent = batchQueue.length;
        
        if (batchQueue.length > 0) {
            if(C.batchBadge) { C.batchBadge.textContent = batchQueue.length; C.batchBadge.classList.remove('hidden'); }
            C.batchContainer.style.display = 'block';
        } else {
            if(C.batchBadge) C.batchBadge.classList.add('hidden');
            C.batchContainer.style.display = 'none';
        }

        C.batchList.innerHTML = '';
        batchQueue.forEach((item, idx) => {
            const div = document.createElement('div');
            div.className = 'history-item';
            
            let skuDisplay = item.sku || '';
            if (item.bundleSuffix && S.enableBundle && S.enableBundle.checked) {
                skuDisplay += `-${item.bundleSuffix}`;
            }

            const title = `${item.manufacturer || ''} ${item.model || ''}`;
            const sub = `${skuDisplay} • ${item.price || ''}`;

            div.innerHTML = `
                <div style="flex:1;">
                    <div class="history-title">${title}</div>
                    <div class="history-sub">${sub}</div>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    <input type="number" class="batch-qty-input" value="${item.printCopies || 1}" min="1" style="width:40px; padding:2px; height:24px; text-align:center;">
                    <button type="button" class="btn-text btn-batch-clone" style="color:var(--accent);font-weight:bold;" title="Clone Item">COPY</button>
                    <button type="button" class="btn-text btn-batch-rm" style="color:#ef4444;font-weight:bold;">RM</button>
                </div>
            `;
            
            div.querySelector('.batch-qty-input').addEventListener('change', (e) => { batchQueue[idx].printCopies = e.target.value; });
            
            div.querySelector('.btn-batch-clone').addEventListener('click', (e) => {
                e.stopPropagation();
                const clone = JSON.parse(JSON.stringify(batchQueue[idx]));
                clone.sku = `${clone.sku}-2`;
                batchQueue.splice(idx + 1, 0, clone);
                updateBatchUI();
                showToast("Item cloned in queue");
            });

            div.querySelector('.btn-batch-rm').addEventListener('click', (e) => {
                e.stopPropagation();
                batchQueue.splice(idx, 1);
                updateBatchUI();
            });
            
            C.batchList.appendChild(div);
        });
    };

    if (document.getElementById('btn-add-batch')) {
        document.getElementById('btn-add-batch').addEventListener('click', () => {
            const isArm = activeModule === 'armoury';
            let req = ['manufacturer', 'model'];

            let isValid = true;
            for (let key of req) {
                const el = isArm ? F_ARM[key] : F_TECH[key];
                if (!el || !el.value.trim()) {
                    if(el) el.classList.add('input-error');
                    isValid = false;
                }
            }
            if (!isValid) { showToast("Missing Manufacturer or Model!"); return; }

            const payload = { _module: activeModule };
            if (isArm) {
                Object.keys(F_ARM).forEach(k => { if(F_ARM[k]) payload[k] = F_ARM[k].type === 'checkbox' ? F_ARM[k].checked : F_ARM[k].value; });
                payload.printCopies = F_ARM.printCopies ? F_ARM.printCopies.value : 1;
            } else {
                Object.keys(F_TECH).forEach(k => { if(F_TECH[k]) payload[k] = F_TECH[k].type === 'checkbox' ? F_TECH[k].checked : F_TECH[k].value; });
                payload.printCopies = F_TECH.copies ? F_TECH.copies.value : 1;
            }

            batchQueue.push(payload);
            updateBatchUI();
            showToast(`Added to batch (${batchQueue.length} queued)`);
        });
    }

    if (document.getElementById('btn-clear-batch')) document.getElementById('btn-clear-batch').addEventListener('click', () => { batchQueue = []; updateBatchUI(); });

    if (document.getElementById('btn-print-batch')) {
        document.getElementById('btn-print-batch').addEventListener('click', () => {
            if (batchQueue.length === 0) return;
            
            const headers = ["Module","Manufacturer","Model","SKU","Price","Serial/IMEI"];
            const rows = batchQueue.map(item => [
                item._module,
                `"${item.manufacturer || ''}"`,
                `"${item.model || ''}"`,
                `"${item.sku || ''}"`,
                `"${item.price || ''}"`,
                `"${item.serial || item.imei || ''}"`
            ]);
            const csv = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
            const a = document.createElement("a");
            a.href = encodeURI(csv);
            a.download = `BatchManifest_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();

            const printRoot = document.getElementById('print-root');
            if (!printRoot) return;
            printRoot.innerHTML = '';

            const origMod = activeModule;

            batchQueue.forEach(item => {
                const isArm = item._module === 'armoury';
                switchModule(item._module); 
                
                if (isArm) {
                    Object.keys(item).forEach(k => {
                        if (F_ARM[k]) {
                            if (F_ARM[k].type === 'checkbox') F_ARM[k].checked = item[k];
                            else F_ARM[k].value = item[k] || '';
                        }
                    });
                } else {
                    Object.keys(item).forEach(k => {
                        if (F_TECH[k]) {
                            if (F_TECH[k].type === 'checkbox') F_TECH[k].checked = item[k];
                            else F_TECH[k].value = item[k] || '';
                        }
                    });
                }
                
                adaptSections();
                const copies = parseInt(item.printCopies, 10) || 1;
                const prevEl = isArm ? C.previewArmoury : C.previewTech;
                
                for (let c = 0; c < copies; c++) {
                    const page = document.createElement('div');
                    page.className = 'print-page';
                    page.appendChild(prevEl.cloneNode(true));
                    printRoot.appendChild(page);
                }
            });

            showToast(`Printing batch & exporting manifest...`);
            
            window.print();
            
            batchQueue = [];
            updateBatchUI();
            switchModule(origMod);
        });
    }

    // --- 9. PRINT ENGINE ---
    window.addEventListener('afterprint', () => {
        const printRoot = document.getElementById('print-root');
        if (printRoot) printRoot.innerHTML = '';
    });

    const executePrint = () => {
        const isArm = activeModule === 'armoury';
        
        let req = ['manufacturer', 'model'];

        let isValid = true;
        for (let key of req) {
            const el = isArm ? F_ARM[key] : F_TECH[key];
            if (!el || !el.value.trim()) {
                if(el) el.classList.add('input-error');
                isValid = false;
            }
        }

        if (!isValid) {
            showToast("Missing Manufacturer or Model!");
            return;
        }

        const payload = { _module: activeModule };
        if (isArm) {
            Object.keys(F_ARM).forEach(k => { if(F_ARM[k]) payload[k] = F_ARM[k].type === 'checkbox' ? F_ARM[k].checked : F_ARM[k].value; });
        } else {
            Object.keys(F_TECH).forEach(k => { if(F_TECH[k]) payload[k] = F_TECH[k].type === 'checkbox' ? F_TECH[k].checked : F_TECH[k].value; });
        }
        
        let historyData = JSON.parse(localStorage.getItem('label_history') || '[]');
        historyData = historyData.filter(i => i.sku !== payload.sku);
        historyData.unshift(payload);
        if (historyData.length > 25) historyData.pop();
        localStorage.setItem('label_history', JSON.stringify(historyData));

        const printRoot = document.getElementById('print-root');
        if (!printRoot) return;
        printRoot.innerHTML = ''; 
        
        const previewEl = isArm ? C.previewArmoury : C.previewTech;
        const copies = parseInt(isArm ? (F_ARM.printCopies ? F_ARM.printCopies.value : 1) : (F_TECH.copies ? F_TECH.copies.value : 1), 10) || 1;

        for (let c = 0; c < copies; c++) {
            const page = document.createElement('div');
            page.className = 'print-page';
            page.appendChild(previewEl.cloneNode(true));
            printRoot.appendChild(page);
        }

        showToast(`Printing ${copies} ${copies > 1 ? 'copies' : 'copy'}...`);
        
        window.print();
    };

    if (document.getElementById('btn-print')) document.getElementById('btn-print').addEventListener('click', executePrint);

    window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            executePrint();
        } else if (e.key === 'Escape') {
            if (C.settingsModal && C.settingsModal.style.display === 'flex') {
                closeSettings();
            } else if (document.getElementById('btn-clear')) {
                document.getElementById('btn-clear').click();
            }
        }
    });

    if (document.getElementById('btn-clear')) {
        document.getElementById('btn-clear').addEventListener('click', () => {
            if (activeModule === 'armoury') {
                const curHeader = F_ARM.storeHeader ? F_ARM.storeHeader.value : '';
                if(document.getElementById('label-form-armoury')) document.getElementById('label-form-armoury').reset();
                if(F_ARM.storeHeader) F_ARM.storeHeader.value = curHeader;
                if(F_ARM.printCopies) F_ARM.printCopies.value = S.defaultCopies ? S.defaultCopies.value : 1;
                Object.keys(F_ARM).forEach(k => { if(F_ARM[k]) F_ARM[k].classList.remove('input-error'); });
            } else {
                if(document.getElementById('label-form-tech')) document.getElementById('label-form-tech').reset();
                if(F_TECH.copies) F_TECH.copies.value = S.defaultCopies ? S.defaultCopies.value : 1;
                Object.keys(F_TECH).forEach(k => { if(F_TECH[k]) F_TECH[k].classList.remove('input-error'); });
            }
            adaptSections();
        });
    }

    // --- 10. BOOT ---
    loadSettings();
    
    const armSaved = JSON.parse(localStorage.getItem('armoury_session_state') || '{}');
    if (Object.keys(armSaved).length > 0) {
        Object.keys(armSaved).forEach(k => {
            if (F_ARM[k]) {
                if (F_ARM[k].type === 'checkbox') F_ARM[k].checked = armSaved[k];
                else F_ARM[k].value = armSaved[k];
            }
        });
    }
    const techSaved = JSON.parse(localStorage.getItem('tech_session_state') || '{}');
    if (Object.keys(techSaved).length > 0) {
        Object.keys(techSaved).forEach(k => {
            if (F_TECH[k]) {
                if (F_TECH[k].type === 'checkbox') F_TECH[k].checked = techSaved[k];
                else F_TECH[k].value = techSaved[k];
            }
        });
    }
    
    if (S.defaultCopies && F_ARM.printCopies && F_ARM.printCopies.value === '1') {
        F_ARM.printCopies.value = S.defaultCopies.value;
    }
    if (S.defaultCopies && F_TECH.copies && F_TECH.copies.value === '1') {
        F_TECH.copies.value = S.defaultCopies.value;
    }

    switchModule(activeModule);
});
