/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/format', 'N/file'],
    function (search, record, runtime, log, format, file) {
        var _cntMatch = 0;
        var _cntNoMatch = 0;
        var globalRules10_2 = null;

        function getColValue(result, cols, idx) {
            try {
                if (!cols || !cols[idx]) return '';
                return result.getValue(cols[idx]) || '';
            } catch (e) {
                var c = (cols && cols[idx]) ? cols[idx] : null;
                if (!c || !c.name) return '';
                return result.getValue({
                    name: c.name,
                    join: c.join || null,
                    summary: c.summary || null,
                    formula: c.formula || null
                }) || '';
            }
        }

        function toNumber(val) {
            if (val === null || val === '' || val === undefined) return 0;
            var n = Number(String(val).replace(/,/g, ''));
            return isNaN(n) ? 0 : n;
        }



        function getInputData() {

            var scriptObj = runtime.getCurrentScript();

            var filterPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_10_2'
            });

            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_10_2'
            });

            // ===== CREAR LOG INICIAL =====
            var logId = GenerarLogInicial(filterPeriod, filterSubsidiary);
            log.audit('logId', logId)

            // ===== LOOKUP DEL PERIODO (SOLO PARA SACAR EL AÑO) =====
            var periodLookUp = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['startdate']
            });

            var startDatePeriod = format.parse({
                value: periodLookUp.startdate,
                type: format.Type.DATE
            });

            var year = startDatePeriod.getFullYear();

            // ===== FECHAS DEL AÑO =====
            var startDate = format.format({
                value: new Date(year, 0, 1),   // 01/01/YYYY
                type: format.Type.DATE
            });

            var endDate = format.format({
                value: new Date(year, 11, 31), // 31/12/YYYY
                type: format.Type.DATE
            });

            // ===== CARGAR BÚSQUEDA =====
            var ss = search.load({
                id: 'customsearch_ns_pe_costo_10_2_v2'
            });

            // ===== FILTROS (PUSH UNO POR UNO) =====
            var filters = ss.filters || [];

            ss.filters.push(search.createFilter({
                name: 'startdate',
                join: 'accountingperiod',
                operator: search.Operator.ONORAFTER,
                values: startDate
            }));

            ss.filters.push(search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: endDate
            }));

            ss.filters.push(search.createFilter({
                name: 'subsidiary',
                operator: search.Operator.ANYOF,
                values: filterSubsidiary
            }));
            log.audit('filters', ss.filters)
            //ss.filters = filters;

            // ===== EJECUTAR Y DEVOLVER ARRAY =====
            var data = [];

            var pagedData = ss.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function (range) {
                var page = pagedData.fetch({ index: range.index });

                page.data.forEach(function (result) {
                    var cols = result.columns;

                    data.push({
                        logId: logId,
                        internalId: result.id,
                        periodoContable: getColValue(result, cols, 0),
                        periodo: getColValue(result, cols, 1),
                        cuentaContable: getColValue(result, cols, 2),
                        debito: toNumber(getColValue(result, cols, 3)),
                        credito: toNumber(getColValue(result, cols, 4)),
                        classId: getColValue(result, cols, 5),
                        classText: getColValue(result, cols, 6),
                        departmentId: getColValue(result, cols, 7),
                        departmentText: getColValue(result, cols, 8),
                        locationId: getColValue(result, cols, 9),
                        locationText: getColValue(result, cols, 10),
                        tranType: getColValue(result, cols, 11),
                        abbrev: getColValue(result, cols, 12),
                        sunatOperType: getColValue(result, cols, 13),
                        estado: getColValue(result, cols, 14) || '1'
                    });

                });
            });
            log.audit('cantidad de resuldatos', data.length)
            return data;
        }

        function matchAccountToken(tokens, accountNumber) {
            var acc = normalizeAccount(accountNumber);
            if (!acc) return false;

            for (var i = 0; i < (tokens || []).length; i++) {
                var t = normalizeAccount(tokens[i]);
                if (!t) continue;

                // wildcard 62X
                if (t.slice(-1).toUpperCase() === 'X') {
                    var prefix = t.slice(0, -1);
                    if (acc.indexOf(prefix) === 0) return true;
                } else {
                    if (acc === t) return true;
                    if (acc.indexOf(t) === 0) return true;
                }
            }
            return false;
        }

        /**
         * Regla de oro:
         * - cuenta SIEMPRE se compara (obligatorio)
         * - cualquier campo vacío en la regla => NO se compara (no me importa)
         * - si la regla trae lista (array), entonces matchea si el valor está dentro
         */
        function matchOptional(ruleList, lineValue) {
            if (!ruleList || ruleList.length === 0) return true; // regla no exige ese campo
            var lv = normalizeText(lineValue);
            if (!lv) return false;

            for (var i = 0; i < ruleList.length; i++) {
                if (normalizeText(ruleList[i]) === lv) return true;
            }
            return false;
        }

        function findMatchRuleForLine(line, rules) {
            var lineCuenta = normalizeAccount(line.cuentaContable);
            var lineSunat = cleanVal(line.sunatOperType);
            var lineTran = cleanVal(line.tranType);
            var lineClase = cleanVal(line.classText);
            var lineUbic = cleanVal(line.locationText);
            var lineDept = cleanVal(line.departmentText);

            for (var i = 0; i < rules.length; i++) {
                var r = rules[i];

                // 1) cuenta OBLIGATORIA
                if (!matchAccountToken(r.accountTokens, lineCuenta)) continue;

                // 2) opcionales (solo si la regla los exige)
                if (r.useOperSunat === true && !matchOptional(r.operSunatList, lineSunat)) continue;
                if (r.useTipoTran === true && !matchOptional(r.tipoTranList, lineTran)) continue;

                // estos 3 se comparan SOLO si la regla tiene valores (si viene vacío => no aplica)
                if (!matchOptional(r.claseList, lineClase)) continue;
                if (!matchOptional(r.ubicList, lineUbic)) continue;
                if (!matchOptional(r.deptList, lineDept)) continue;

                return r; // match encontrado
            }

            return null;
        }
        function cleanVal(v) {
            v = String(v || '').trim();
            if (v === '- None -') v = '';
            return v;
        }

        function normalizeText(v) {
            return cleanVal(v).toLowerCase();
        }

        function normalizeAccount(v) {
            return cleanVal(v).replace(/[\s.\-]/g, '');
        }
        function loadConfigClasificacion10_2() {
            var rules = [];

            // 🔹 BÚSQUEDA DE CONFIGURACIÓN (AJUSTA EL ID SI ES OTRO)
            var ss = search.load({
                id: 'customsearch_ns_clasification_book_10_2' // <-- tu búsqueda de reglas
            });

            var paged = ss.runPaged({ pageSize: 1000 });

            paged.pageRanges.forEach(function (range) {
                var page = paged.fetch({ index: range.index });

                page.data.forEach(function (res) {
                    var cols = res.columns;

                    // ====== VALORES CRUDOS DE LA BÚSQUEDA ======
                    var cuenta = cleanVal(res.getValue(cols[0]));          // Cuenta contable (Número)
                    var useOperSunat = cleanVal(res.getValue(cols[1])) === 'T';
                    var operSunat = cleanVal(res.getText(cols[2]));

                    var useTipoTran = cleanVal(res.getValue(cols[3])) === 'T';
                    var tipoTran = cleanVal(res.getText(cols[4]));

                    var clase = cleanVal(res.getText(cols[5]));
                    var ubic = cleanVal(res.getText(cols[6]));
                    var dept = cleanVal(res.getText(cols[7]));

                    var columna = cleanVal(res.getValue(cols[8]));
                    var tipoSumatoria = cleanVal(res.getText(cols[9]));

                    // ====== NORMALIZACIÓN A LISTAS ======
                    var rule = {
                        accountTokens: cuenta ? [cuenta] : [],

                        useOperSunat: useOperSunat,
                        operSunatList: operSunat ? [operSunat] : [],

                        useTipoTran: useTipoTran,
                        tipoTranList: tipoTran ? [tipoTran] : [],

                        claseList: clase ? [clase] : [],
                        ubicList: ubic ? [ubic] : [],
                        deptList: dept ? [dept] : [],

                        columna: columna,
                        tipoSumatoria: tipoSumatoria
                    };

                    rules.push(rule);
                });
            });

            // 🔹 LOG CLAVE PARA VALIDAR
            log.audit('CONFIG 10.2 CARGADA', {
                total: rules.length,
                sample0: rules[0]
            });

            return rules;
        }


        // =======================
        // MAP
        // =======================
        function map(context) {
            var line = JSON.parse(context.value);

            // Normalización (clave para evitar "- None -" / espacios / mayúsculas)
            line.cuentaContable = normalizeAccount(line.cuentaContable);
            line.sunatOperType = cleanVal(line.sunatOperType);
            line.tranType = cleanVal(line.tranType);
            line.classText = cleanVal(line.classText);
            line.locationText = cleanVal(line.locationText);
            line.departmentText = cleanVal(line.departmentText);

            // Cargar reglas UNA sola vez
            if (!globalRules10_2) {
                globalRules10_2 = loadConfigClasificacion10_2(); // tu función existente
                log.audit('REGLAS CARGADAS 10.2', {
                    total: globalRules10_2.length,
                    sample0: globalRules10_2[0]
                });
            }

            // Log de entrada (sample controlado)
            log.audit('MAP LINE', {
                periodo: line.periodo,
                cuenta: line.cuentaContable,
                sunat: line.sunatOperType,
                tran: line.tranType,
                clase: line.classText,
                ubic: line.locationText,
                dept: line.departmentText,
                debito: line.debito,
                credito: line.credito
            });

            // Match usando la MISMA lógica/estructura
            var rule = findMatchRuleForLine(line, globalRules10_2);

            // Si NO match => log + contador
            if (!rule) {
                _cntNoMatch++;
                log.debug('MAP NO MATCH', {
                    periodo: line.periodo,
                    cuenta: line.cuentaContable,
                    sunat: line.sunatOperType,
                    tran: line.tranType,
                    clase: line.classText,
                    ubic: line.locationText,
                    dept: line.departmentText,
                    rulesTotal: globalRules10_2.length
                });
                return;
            }

            // Si match => contador + calcular monto según tipo sumatoria
            _cntMatch++;

            var deb = Number(line.debito || 0);
            var cred = Number(line.credito || 0);

            var ts = cleanVal(rule.tipoSumatoria);
            var monto = 0;

            if (ts === 'Crédito - Débito') monto = cred - deb;
            else if (ts === 'Débito - Crédito') monto = deb - cred;
            else monto = cred - deb; // fallback



            log.audit('MAP MATCH', {
                periodo: line.periodo,
                columna: rule.columna,
                tipoSumatoria: ts,
                monto: monto,
                ruleDebug: {
                    cuentaTokens: rule.accountTokens,
                    useOperSunat: rule.useOperSunat,
                    operSunatList: rule.operSunatList,
                    useTipoTran: rule.useTipoTran,
                    tipoTranList: rule.tipoTranList,
                    claseList: rule.claseList,
                    ubicList: rule.ubicList,
                    deptList: rule.deptList
                }
            });

            var key = line.periodo + '|' + rule.columna;

            context.write({
                key: key,
                value: JSON.stringify({
                    periodo: line.periodo,
                    columna: rule.columna,
                    monto: monto
                })
            });
        }



        // =======================
        // REDUCE 
        // =======================
        function reduce(context) {
            var total = 0;
            var periodo = '';
            var columna = '';

            log.debug('REDUCE start', { key: context.key, values: context.values.length });

            for (var i = 0; i < context.values.length; i++) {
                var o = JSON.parse(context.values[i]);
                total += Number(o.monto || 0);
                if (!periodo) periodo = o.periodo;
                if (!columna) columna = o.columna;
            }

            log.debug('REDUCE total (antes ABS)', { key: context.key, total: total });

            total = Math.abs(total);

            log.debug('REDUCE total (después ABS)', { key: context.key, total: total });

            log.debug('REDUCE total', { key: context.key, periodo: periodo, columna: columna, total: total });


            context.write({
                key: context.key,
                value: JSON.stringify({
                    periodo: periodo,
                    columna: columna,
                    total: total
                })
            });


        }

        function pad2(n) { n = String(n); return n.length === 1 ? '0' + n : n; }

        function toFixed2(num) {
            num = Number(num || 0);
            // evita -0.00
            if (Math.abs(num) < 0.0000001) num = 0;
            return num.toFixed(2);
        }

        function buildDelimitedLine(arr, delimiter) {
            return arr.join(delimiter);
        }
        // =======================
        // SUMMARIZE
        // =======================

        function summarize(summary) {
            try {
                log.audit('RESUMEN MATCH', { match: _cntMatch, noMatch: _cntNoMatch });
                log.audit('SUMMARY COUNTS', {
                    mapKeys: summary.mapSummary ? summary.mapSummary.keys : 'NA',
                    mapErrors: summary.mapSummary ? summary.mapSummary.errors : 'NA',
                    reduceKeys: summary.reduceSummary ? summary.reduceSummary.keys : 'NA',
                    reduceErrors: summary.reduceSummary ? summary.reduceSummary.errors : 'NA'
                });
                if (summary.mapSummary) {
                    summary.mapSummary.errors.iterator().each(function (k, e) {
                        log.error('MAP ERROR', { key: k, error: e });
                        return true;
                    });
                }
                if (summary.reduceSummary) {
                    summary.reduceSummary.errors.iterator().each(function (k, e) {
                        log.error('REDUCE ERROR', { key: k, error: e });
                        return true;
                    });
                }

                var scriptObj = runtime.getCurrentScript();

                var outFormat = String(scriptObj.getParameter({ name: 'custscript_ns_format_10_2' }) || 'CSV').toUpperCase();
                var folderId = -15//scriptObj.getParameter({ name: 'custscript_ns_folder_10_2' }) || null;

                var rows = {};

                summary.output.iterator().each(function (key, value) {
                    var obj = JSON.parse(value); // {periodo, columna, total}

                    var periodo = String(obj.periodo || '').trim();
                    var col = String(obj.columna || '').trim(); // "1".."7" (según tus reglas)
                    var total = Number(obj.total || 0);

                    if (!rows[periodo]) {
                        rows[periodo] = {
                            periodo: periodo,
                            cols: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0, '7': 0 },
                            estado: 1,
                            libre: ''
                        };
                    }

                    if (rows[periodo].cols.hasOwnProperty(col)) {
                        rows[periodo].cols[col] += total;
                    } else {
                        log.error('summarize col fuera de rango', { periodo: periodo, columna: col, total: total });
                    }

                    return true;
                });

                var periodos = Object.keys(rows).sort();
                var delimiter = (outFormat === 'TXT') ? '|' : ',';
                var lines = [];
                if (outFormat !== 'TXT') {
                    lines.push(buildDelimitedLine([
                        "Periodo",
                        "Costo de Materiales y Suministros Directos",
                        "Costo de la Mano de Obra Directa",
                        "Otros Costos Directos",
                        "Gastos de Produccion Indirectos: Materiales y Suministros Indirectos",
                        "Gastos de Produccion Indirectos: Mano de Obra Indirecta",
                        "Otros Gastos de Produccion Indirectos",
                        "Indica el estado de la operacion",
                        "Campos de libre utilizacion"
                    ], delimiter));
                }


                for (var i = 0; i < periodos.length; i++) {
                    var p = periodos[i];
                    var r = rows[p];

                    var lineArr = [
                        r.periodo,
                        toFixed2(r.cols['1']),
                        toFixed2(r.cols['2']),
                        toFixed2(r.cols['3']),
                        toFixed2(r.cols['4']),
                        toFixed2(r.cols['5']),
                        toFixed2(r.cols['6']),
                        toFixed2(r.cols['7']),
                        String(r.estado),
                        String(r.libre || '')
                    ];

                    lines.push(buildDelimitedLine(lineArr, delimiter));
                }

                var content = lines.join('\n');

                // === FORMATO salida ===
                var outFormat = String(scriptObj.getParameter({ name: 'custscript_ns_format_10_2' }) || 'CSV').toUpperCase();
                var delimiter = (outFormat === 'TXT') ? '|' : ',';
                var fileType = (outFormat === 'TXT') ? file.Type.PLAINTEXT : file.Type.CSV;
                var ext = (outFormat === 'TXT') ? 'txt' : 'csv';

                // === parámetros para nombre SUNAT ===
                var filterPeriod = scriptObj.getParameter({ name: 'custscript_ns_period_10_2' });
                var filterSubsidiary = scriptObj.getParameter({ name: 'custscript_ns_subsidiary_10_2' });

                var fedIdNumb = GetFedIdBySubsidiary(filterSubsidiary);
                var periodoStr = retornaPeriodoString2(filterPeriod);

                // si hay data: (si rows tiene periodos)
                var tieneData = (periodos && periodos.length > 0);
                var flagContenido = tieneData ? '1' : '0';

                // traer el último log del libro (por subsidiaria)
                var logId = getLastLogIdByBook('Libro Costos 10.2', filterSubsidiary, null);
                if (!logId) {
                    log.error('summarize', 'No se encontró log para actualizar (Libro Costos 10.2).');
                    // igual generamos el archivo, pero no podremos actualizar el log
                    logId = 'NA';
                }

                var nameReportGenerated =
                    'LE' +
                    fedIdNumb +
                    periodoStr +
                    '100200' +
                    '00' +
                    '1' +
                    flagContenido +
                    '11_' +
                    logId;

                log.audit('nameReportGenerated', nameReportGenerated);

                var fileName = nameReportGenerated + '.' + ext;
                log.audit('fileName', fileName)

                // === LOG de la trama ANTES de crear archivo (para depurar) ===
                log.audit('TRAMA PREVIA (primeras 20 líneas)', content.split('\n').slice(0, 20).join('\n'));

                // === crear archivo ===
                var f = file.create({
                    name: fileName,
                    fileType: fileType,
                    contents: content
                });

                if (folderId) f.folder = folderId;

                var fileId = f.save();

                log.audit('ARCHIVO GENERADO', { fileId: fileId, name: fileName, format: outFormat, periodos: periodos.length });

                // === actualizar log ===
                updateLastLogCostos10_2(fileName, fileId, filterSubsidiary, null);



                log.audit('ARCHIVO GENERADO', { fileId: fileId, name: fileName, format: outFormat, periodos: periodos.length });

            } catch (e) {
                log.error('summarize error', e);
                throw e;
            }
        }


        function getPeriodForLog(periodEndDate) {
            log.error('periodEndDate function', periodEndDate);

            var datosSearch = search.create({
                type: "accountingperiod",
                filters: [
                    ["enddate", "on", periodEndDate]
                ],
                columns: [
                    search.createColumn({
                        name: "internalid",
                        sort: search.Sort.DESC,
                        label: "Internal ID"
                    })
                ]
            });

            datosSearch = datosSearch.run().getRange(0, 10);

            var idReturn;

            if (datosSearch != null && datosSearch != '') {
                var columns = datosSearch[0].columns;
                idReturn = datosSearch[0].getValue(columns[0]);
            }
            log.audit('idReturn', idReturn)
            return idReturn;
        }

        // ===== Log inicial (el que te dejé arriba) =====
        function GenerarLogInicial(filterPeriod, filterSubsidiary) {
            var periodLookUp = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['startdate']
            });

            var startdatePeriod_temp = periodLookUp.startdate;

            startdatePeriod_temp = format.parse({
                value: startdatePeriod_temp,
                type: format.Type.DATE
            });

            var periodYear = startdatePeriod_temp.getFullYear();

            var periodStartDate = new Date(periodYear, 0, 1);
            var periodEndDate = new Date(periodYear, 11, 31);

            periodStartDate = format.format({
                value: periodStartDate,
                type: format.Type.DATE
            });

            periodEndDate = format.format({
                value: periodEndDate,
                type: format.Type.DATE
            });

            var periodForLog = getPeriodForLog(periodEndDate);

            var recordlog = record.create({
                type: 'customrecord_ns_custrec_gen_logs'
            });

            recordlog.setValue({ fieldId: 'custrecord_ns_subsidiary_log', value: filterSubsidiary });
            //recordlog.setValue({ fieldId: 'custrecord_ns_periodo_log', value: filterPeriod });
            recordlog.setValue({ fieldId: 'custrecord_ns_periodo_log', value: periodForLog });
            recordlog.setValue({ fieldId: 'custrecord_ns_status_log', value: 'Procesando...' });
            recordlog.setValue({ fieldId: 'custrecord_ns_report_log', value: 'Procesando...' });
            recordlog.setValue({ fieldId: 'custrecord_ns_book_log', value: 'Libro Costos 10.2' });

            return recordlog.save();
        }
        function GetFedIdBySubsidiary(filterSubsidiary) {
            var subLookup = search.lookupFields({
                type: search.Type.SUBSIDIARY,
                id: filterSubsidiary,
                columns: ['taxidnum']
            });
            return (subLookup.taxidnum || '').toString().trim();
        }

        function retornaPeriodoString2(filterPeriod) {
            var periodStartDate = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['startdate']
            });

            var dt = format.parse({
                value: periodStartDate.startdate,
                type: format.Type.DATE
            });

            var year = dt.getFullYear();
            return '' + year + '00' + '00';
        }

        /**
 * Retorna el internalid del último log creado para un Book Log específico
 * (y opcionalmente subsidiaria/periodo), ordenado por created DESC.
 */
        function getLastLogIdByBook(bookName, subsidiaryId, periodId) {
            var filters = [
                ['custrecord_ns_book_log', 'is', 'Libro Costos 10.2']
            ];

            if (subsidiaryId) {
                filters.push('AND');
                filters.push(['custrecord_ns_subsidiary_log', 'anyof', subsidiaryId]);
            }

            if (periodId) {
                filters.push('AND');
                filters.push(['custrecord_ns_periodo_log', 'anyof', periodId]);
            }

            var s = search.create({
                type: 'customrecord_ns_custrec_gen_logs',
                filters: filters,
                columns: [
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    search.createColumn({ name: 'internalid' })
                ]
            });

            var rs = s.run().getRange({ start: 0, end: 1 });
            if (!rs || rs.length === 0) return null;

            return rs[0].getValue({ name: 'internalid' });
        }

        /**
         * Actualiza el último log del libro indicado con info del archivo generado.
         * - nameReportGenerated: texto para custrecord_ns_report_log
         * - fileId: internalid del archivo generado (File Cabinet)
         */
        function updateLastLogCostos10_2(nameReportGenerated, fileId, subsidiaryId, periodForLogId) {
            var bookName = 'Libro Costos 10.2';

            var logId = getLastLogIdByBook(bookName, subsidiaryId, periodForLogId);
            if (!logId) {
                log.error('updateLastLogCostos10_2', 'No se encontró log para actualizar (book=' + bookName + ')');
                return null;
            }

            log.audit('updateLastLogCostos10_2 - logId', logId);

            var recordLog = record.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: logId
            });

            recordLog.setValue({
                fieldId: 'custrecord_ns_report_log',
                value: String(nameReportGenerated || '')
            });

            if (fileId) {
                var fileTemp = file.load({ id: fileId });
                var url = fileTemp.url || '';

                recordLog.setValue({
                    fieldId: 'custrecord_ns_file_cabinet_log',
                    value: url ? (url + '&_xd=T') : ''
                });
            }

            recordLog.setValue({
                fieldId: 'custrecord_ns_status_log',
                value: 'Generated'
            });

            recordLog.save();
            return logId;
        }


        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        };
    });
