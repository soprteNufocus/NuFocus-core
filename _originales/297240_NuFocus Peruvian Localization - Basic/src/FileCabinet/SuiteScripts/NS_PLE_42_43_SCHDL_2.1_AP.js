/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */

define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],
    function (search, record, runtime, log, file, config, format, task) {
        let currentScript = runtime.getCurrentScript();
        const MAX_PAGINATION_SIZE = 1000;
        const SHOW_MULTIBOOKNAME = true;

        const execute = (context) => {
            let environmentFeatures = getEnviromentFeatures();
            let scriptParameters = getScriptParameters(environmentFeatures);
            //log.error("scriptParameters", scriptParameters);
            var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
            log.error("getAuxiliaryRecords", auxiliaryRecords);
            if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
            getTransactionDatav2(scriptParameters, environmentFeatures, auxiliaryRecords, '');
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_42_ap_subsidia");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_42_ap_period_sc");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_42_ap_format_sc");
            scriptParameters.accbook = currentScript.getParameter("	custscript_ns_ple_42_acc_ap_book");
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_42_ap_auxfilenu"));
            scriptParameters.auxiliaryInternalId = currentScript.getParameter("custscript_ns_ple_42_ap_auxintid");
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_42_logid_ap_sch");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            log.error("scriptParameters", scriptParameters);
            return scriptParameters;
        }

        const getEnviromentFeatures = () => {
            let features = {};
            features.hasSubsidiaries = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            features.hasSuiteTax = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            features.isMultibookingEnabled = runtime.isFeatureInEffect({
                feature: "MULTIBOOK"
            });
            return features;
        }

        const getAuxiliaryRecords = (environmentFeatures, scriptParameters) => {
            let auxiliaryFields = {};

            auxiliaryFields.subsidiary = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, environmentFeatures.hasSuiteTax, scriptParameters.subsidiaryId);

            auxiliaryFields.period = getPeriodRecord(scriptParameters.periodId);
            if (scriptParameters.accbook != '' && scriptParameters.accbook != null) {
                auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
            } else {
                auxiliaryFields.multibookname = '';
            }
            return auxiliaryFields;
        }

        const getMultibookName = (InternalId) => {
            var accountingBookSearch = search.create({
                type: 'accountingbook',
                columns: ['internalid', 'name'],
                filters: [
                    search.createFilter({
                        name: 'internalid',
                        operator: search.Operator.IS,
                        values: InternalId
                    })
                ],
            });
            // var accountIds = []
            var bookName = ""
            accountingBookSearch.run().each(function (result) {
                bookName = result.getValue('name');
                // log.debug('bookName1', bookName)
                return true
            });

            log.debug('bookName2', bookName)
            // log.debug('searchResults', searchResults)
            return bookName
        }

        const getSubsidiaryRecord = (hasSubsidiariesFeature, hasSuiteTax, subsidiaryId) => {
            let subsidiaryRecord = {
                taxidnum: "",
                name: "",
                legalname: ""
            };
            try {
                if (hasSubsidiariesFeature) {
                    if (!subsidiaryId) return subsidiaryRecord;
                    let taxColumn = hasSuiteTax ? "taxregistrationnumber" : "taxidnum";
                    let subsidiarySearch = search.lookupFields({
                        type: search.Type.SUBSIDIARY,
                        id: subsidiaryId,
                        columns: [taxColumn, "name", "legalname"]
                    });
                    subsidiaryRecord.taxidnum = subsidiarySearch[taxColumn];
                    subsidiaryRecord.name = subsidiarySearch.name;
                    subsidiaryRecord.legalname = subsidiarySearch.legalname;
                } else {
                    let company = config.load({
                        type: config.Type.COMPANY_INFORMATION
                    });
                    subsidiaryRecord.taxidnum = company.getValue("employerid");
                    subsidiaryRecord.name = "";
                    subsidiaryRecord.legalname = "";
                }
            } catch (error) {
                log.error("An error was found in [getSubsidiaryRecord]", error);
            }
            return subsidiaryRecord;
        }

        const getPeriodRecord = (periodId) => {
            let periodRecord = {
                endDate: "",
                periodYear: "",
                periodIdForLog: ""
            };
            try {
                var periodSearch = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: periodId,
                    columns: ['startdate']
                });
                let startDate = format.parse({
                    value: periodSearch.startdate,
                    type: format.Type.DATE
                });
                var periodYear = startDate.getFullYear();
                var periodEndDate = new Date(periodYear, 11, 31);
                periodRecord.periodYear = periodYear;
                periodRecord.endDate = format.format({
                    value: periodEndDate,
                    type: format.Type.DATE
                });
                periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
            } catch (error) {
                log.error("An error was found in [getPeriodRecord]", error);
            }
            return periodRecord;
        }
        

        let getFileIdString = (fileId) => {
            var fileContentString = '';
            let loadedFile = file.load({
                id: fileId
            });
            fileContentString = loadedFile.getContents()

            log.debug('fileContentString', fileContentString.length);
            return fileContentString;
        };

        const getTransactionDatav2 = (scriptParameters, environmentFeatures, auxiliaryRecords, accountIds) => {
            //OBTENER EL ULTIMO ARCHIVO DEL PROCESO ANTERIOR (SEARCH 1)
            var lastFileId = scriptParameters.auxiliaryInternalId;
            let fileContentString = getFileIdString(lastFileId);
            log.debug('fileContentString_len', (fileContentString || '').length);

            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_42_ap_2" });
            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

            let endDateFilter = search.createFilter({
                name: 'trandate',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            let periodFilter = search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });

            savedSearch.filters.push(periodFilter);
            //createddate
            //log.debug('auxiliaryRecords.period.endDate', auxiliaryRecords.period.endDate)
            savedSearch.filters.push(endDateFilter);

            let pagedData1 = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //log.debug('pagedData1.length', pagedData1.length);
            //log.debug('pagedData1.pageRanges.length', pagedData1.pageRanges.length);

            var listcsv = [];
            let tempIdUnico = '';
            var tempList = [];
            var totalBuscadas = 0;

            for (let i = 0; i < pagedData1.pageRanges.length; i++) {

                let page1 = pagedData1.fetch({
                    index: pagedData1.pageRanges[i].index
                });
                totalBuscadas += page1.data.length;
                //log.debug('page1.data.length', page1.data.length);

                for (let j = 0; j < page1.data.length; j++) {

                    let result = page1.data[j];

                    // Empujar TODAS las filas de la búsqueda 1
                    const periodoFila = String(result.getValue(result.columns[21]) || '').trim();
                    const cuoRawFila = String(result.getValue(result.columns[0]) || '').trim();
                    const cuoFila = cuoRawFila
                        .replace(/\uFEFF/g, '')
                        .replace(/\r/g, '')
                        .replace(/["'\t ]/g, '')
                        .replace(/[^\d]/g, ''); // normaliza CUO (opcional)
                    //log.debug('cuo', cuoFila);


                    const traind = (result.getValue(result.columns[17])).toString().trim();
                    //log.debug('traind', traind);
                    const tipoDoc = (result.getText(result.columns[16])).toString().trim();
                    //log.debug('tipoDoc', tipoDoc);
                    const SEP = ' - ';

                    const extraCol = (tipoDoc && traind ? `${tipoDoc}${SEP}${traind}` : (tipoDoc || traind)).slice(0, 200);
                    const extraCol2 = (result.getText(result.columns[26]).toString().trim()).slice(0, 200);

                    listcsv.push([
                        periodoFila,                              // [0] periodo
                        cuoFila,                                  // [1] CUO normalizado
                        result.getValue(result.columns[1]),       // [2] tipo doc
                        result.getValue(result.columns[2]),       // [3] nro doc
                        result.getValue(result.columns[4]),       // [4] fecha
                        result.getValue(result.columns[3]),       // [5] razón social
                        result.getValue(result.columns[5]),        // [6] neto calculado
                        extraCol,                                 // [7] traind
                        extraCol2                                 // [8] numero de cuenta
                    ]);

                    if (!tempIdUnico) {
                        tempIdUnico = result.getValue(result.columns[21])
                    }
                    if (tempIdUnico != result.getValue(result.columns[21])) {
                        tempList = [];
                        tempIdUnico = result.getValue(result.columns[21])
                    }

                }

            }

            // === BÚSQUEDA 2: APENDEAR SIN AFECTAR LO EXISTENTE ===
            let savedSearch2 = search.load({ id: "customsearch_ns_pe_inv_bal_det_42_ap_3" });

            // mismos filtros que la búsqueda 1
            if (environmentFeatures.hasSubsidiaries) {
                savedSearch2.filters.push(search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }
            let endDateFilter2 = search.createFilter({
                name: 'trandate',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            let periodFilter2 = search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });

            savedSearch2.filters.push(periodFilter2);
            savedSearch2.filters.push(endDateFilter2);
            //log.debug('auxiliaryRecords.period.endDate dato', auxiliaryRecords.period.endDate);

            let pagedData2 = savedSearch2.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //log.debug('pagedData2.pageRanges.length', pagedData2.pageRanges.length);

            // --- helpers/acumuladores para la búsqueda 2 ---
            function parseMonto(v) {
                if (v == null) return 0;
                let s = String(v).replace(/\s/g, '').replace(/,/g, '');
                if (!s) return 0;
                if (/^\(.*\)$/.test(s)) return -Number(s.slice(1, -1)); // (3,634.40) -> -3634.40
                const n = Number(s);
                return isNaN(n) ? 0 : n;
            }

            const accPorCuo = Object.create(null); // { [cuo]: { base:number, aplicado:number } }


            for (let i2 = 0; i2 < pagedData2.pageRanges.length; i2++) {
                let page2 = pagedData2.fetch({ index: pagedData2.pageRanges[i2].index });
                totalBuscadas += page2.data.length;
                log.debug('page2.data.length', page2.data.length);

                for (let j2 = 0; j2 < page2.data.length; j2++) {
                    let result2 = page2.data[j2];
                    function toYMDint(v) {
                        if (v == null) return null;

                        if (v instanceof Date) {
                            const y = v.getFullYear();
                            const m = String(v.getMonth() + 1).padStart(2, '0');
                            const d = String(v.getDate()).padStart(2, '0');
                            return +(y + m + d);
                        }

                        const s = String(v).trim();
                        if (!s || /- *None *-|^-Ninguno-$/i.test(s)) return null;

                        // dd/mm/yyyy o dd-mm-yyyy
                        let m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
                        if (m) return +(m[3] + m[2].padStart(2, '0') + m[1].padStart(2, '0'));

                        // yyyy-mm-dd o yyyy/mm/dd
                        m = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/.exec(s);
                        if (m) return +(m[1] + m[2].padStart(2, '0') + m[3].padStart(2, '0'));

                        return null;
                    }

                    const docIntRaw = toYMDint(result2.getValue(result2.columns[11]));
                    const fechaCorteInt = toYMDint(auxiliaryRecords.period.endDate);
                    const fechaDocInt = (docIntRaw == null ? fechaCorteInt : docIntRaw);
                    //log.debug('fechaDocInt', [  typeof(fechaDocInt), fechaDocInt ]);
                    //log.debug('fechaCorteInt', [    typeof(fechaCorteInt), fechaCorteInt ]);

                    
                    //log.debug('cuo procesado', result2.getValue(result2.columns[0]));

                    // -- MISMA ESTRUCTURA / MAPEOS que la búsqueda 1 --
                    const periodoFila2 = String(result2.getValue(result2.columns[9]) || '').trim();

                    const cuoRawFila2 = String(result2.getValue(result2.columns[0]) || '').trim();
                    const cuoFila2 = cuoRawFila2
                        .replace(/\uFEFF/g, '')
                        .replace(/\r/g, '')
                        .replace(/["'\t ]/g, '')
                        .replace(/[^\d]/g, ''); // normaliza CUO (opcional)

                    function cleanCell(v, blank /* opcional */) {
                        const out = (v == null ? '' : String(v)).trim();
                        return (out === '' || out === '- None -' || out === '-Ninguno-' || out === '- None-')
                            ? (blank != null ? String(blank) : ' ')
                            : out;
                    }
                    //log.debug('cuo', cuoFila2);
                    // Montos numéricos
                    const baseN = parseMonto(result2.getValue(result2.columns[5])); // neto base (puede venir con paréntesis)
                    const aplicadoN = parseMonto(result2.getValue(result2.columns[6])); // monto aplicado

                    // Acumular por CUO
                    if (!accPorCuo[cuoFila2]) {
  accPorCuo[cuoFila2] = { base: baseN, aplicado: 0 };
} else {
  // conserva primera base no-cero
  if (accPorCuo[cuoFila2].base === 0 && baseN !== 0) accPorCuo[cuoFila2].base = baseN;
}

// >>> Validación por fecha: si la aplicación es posterior al corte, NO acumular
const aplicaEnCorte = !(docIntRaw != null && fechaCorteInt != null && docIntRaw > fechaCorteInt);

if (aplicaEnCorte) {
  accPorCuo[cuoFila2].aplicado += aplicadoN;
} else if (aplicadoN !== 0) {
 // log.debug('Aplicado ignorado por ser posterior a la fecha corte', {
    //cuo: cuoFila2, aplicadoOriginal: aplicadoN, docIntRaw, fechaCorteInt
  //});
}

                    // Neto acumulado = base + suma de aplicados
                    const netoAcumulado = (accPorCuo[cuoFila2].base + accPorCuo[cuoFila2].aplicado).toFixed(2);


                    const traind2 = cleanCell(result2.getValue(result2.columns[8]), ' ');
                    const tipoDoc2 = (result2.getText(result2.columns[7])).toString().trim();
                    const SEP2 = ' - ';

                    const extraCol_2 = (tipoDoc2 && traind2 ? `${tipoDoc2}${SEP2}${traind2}` : (tipoDoc2 || traind2)).slice(0, 200);
                    const extraCol2_2 = (result2.getText(result2.columns[10]).toString().trim()).slice(0, 200);

                    listcsv.push([
                        periodoFila2,                              // [0] periodo
                        cuoFila2,                                  // [1] CUO normalizado
                        result2.getValue(result2.columns[1]),      // [2] tipo doc
                        result2.getValue(result2.columns[2]),      // [3] nro doc
                        result2.getValue(result2.columns[4]),      // [4] fecha
                        result2.getValue(result2.columns[3]),      // [5] razón social
                        netoAcumulado,      // [6] neto calculado
                        extraCol_2,                                // [7] traind (tipoDoc - tranid)
                        extraCol2_2                                // [8] número de cuenta
                    ]);

                    if (!tempIdUnico) {
                        tempIdUnico = result2.getValue(result2.columns[0]);
                    }
                    if (tempIdUnico != result2.getValue(result2.columns[0])) {
                        tempList = [];
                        tempIdUnico = result2.getValue(result2.columns[0]);
                    }
                }
            }

            /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
            // === SIN DEDUPE y SIN "Estado de la Operación" ===
            let transactionDataString = '';
            const SEP_TXT = '|';
            for (let i = 0; i < listcsv.length; i++) {
                const periodo = String(listcsv[i][0] || '').trim();        // p
                const cuo = String(listcsv[i][1] || '').replace(/\D/g, ''); // normaliza CUO
                const corr = 'M' + cuo;
                const tipo = String(listcsv[i][2] || '');
                const nro = String(listcsv[i][3] || '');
                const fecha = String(listcsv[i][4] || '');
                const razon = String(listcsv[i][5] || '');
                const neto = (Number(listcsv[i][6]) || 0).toFixed(2);
                const extra = String(listcsv[i][7] || '');
                const extra2 = String(listcsv[i][8] || '').trim();

                // ✅ NUEVO: estado 1/9 según si el periodo coincide con el endDate evaluado
                let fechaR = String(auxiliaryRecords.period.endDate).trim();
                // "31/12/2023" -> "20231231"
                const endNorm = (() => {
                    const m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(fechaR);
                    return m ? m[3] + m[2].padStart(2, '0') + m[1].padStart(2, '0') : fechaR.replace(/\D/g, '');
                })();




                const estado = (endNorm == periodo) ? '1' : '9';

                  // Armado de celdas: extra2 SOLO si tiene valor
  const cells = [periodo, cuo, corr, tipo, nro, fecha, razon, neto, estado, extra];
  if(cuo == '8629841') {
  log.debug('extra2', [extra2, typeof(extra2), extra2.length]);
  }
  if (extra2 !== '') cells.push(extra2); // ← aquí está la “magia”

  transactionDataString += cells.join(SEP_TXT) + '|\n';
            }

            // === Dedupe (último gana) + RESTA por CUO + eliminar ceros + guardar ===
            const isCSV = String(scriptParameters.format || '').toUpperCase() === 'CSV';
            const hadPrev = !!(fileContentString && fileContentString.trim()); // usamos previo siempre
            const header = isCSV ? getHeader('CSV').trim() : '';



            const lines = (`${fileContentString || ''}\n${transactionDataString || ''}`).split(/\r?\n/);
            const map = new Map();
            for (const ln of lines) {
                const s = (ln || '').trim();
                if (!s || /^Periodo\b/i.test(s)) continue;
                const p = s.split('|');
                if (p.length < 3) continue;
                const cuo = String(p[1]).replace(/\D/g, '');
                const corr = String(p[2]).trim();
                if (!cuo || !corr) continue;
                map.set(`${cuo}|${corr}`, s);
            }

            const restas = (typeof restaPorId !== 'undefined' && restaPorId)
                ? restaPorId
                : buildRestaApMap(scriptParameters, environmentFeatures, auxiliaryRecords);

            // eliminar líneas cuyo neto final quede 0.00
            const keysToDelete = [];

            for (const [keyPair, line] of map) {
                const parts = line.split('|');
                if (parts.length < 8) continue; // necesitamos al menos hasta el neto (idx 7)

                const cuoDoc = String(parts[1] || '').replace(/\D/g, '');
                const netIdx = 7;
                const n0 = Number(parts[netIdx] || 0);

                const tieneResta = !!(restas && Object.prototype.hasOwnProperty.call(restas, cuoDoc));
                const valorResta = tieneResta ? Number(restas[cuoDoc]) : 0;

                let nf = n0;
                if (tieneResta && Number.isFinite(valorResta) && valorResta !== 0) {
                    nf = n0 - valorResta;
                }

                if (Math.abs(nf) < 1e-9) {
                    keysToDelete.push(keyPair);   // borrar línea si queda 0
                } else {
                    parts[netIdx] = nf.toFixed(2);
                    let out = parts.join('|');
                    if (!out.endsWith('|')) out += '|';
                    map.set(keyPair, out);
                }
            }

            if (keysToDelete.length) {
                for (const k of keysToDelete) map.delete(k);
            }

            // 3) Payload final
            // 3) Payload final (TXT intacto; CSV = mismas filas, con comas y cabecera)
            const bodyPipe = Array.from(map.values()).join('\n'); // líneas con '|' (cada una termina en '|' )

            function csvCell(val) {
                const s = String(val == null ? '' : val);
                // Si contiene coma, comilla o salto de línea → la entrecomillamos y duplicamos comillas internas
                return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
            }

            let payload;
            if (isCSV) {
                const rows = bodyPipe
                    .split(/\r?\n/)
                    .filter(Boolean)
                    .map(line => {
                        const clean = line.replace(/\|$/, ''); // quita la última '|'
                        const cells = clean.split('|');
                        return cells.map(csvCell).join(',');   // mismo orden, ahora en CSV seguro
                    });

                payload = header + '\n' + rows.join('\n') + '\n';
            } else {
                // TXT tal cual (con pipes y barra final)
                payload = bodyPipe + '\n';
            }



            const auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            const auxiliaryFileContentSize = payload.length;
            saveFile(payload, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        };




        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Periodo, CUO, Nro. Correlativo, Tipo de Documento identidad, Numero de Documento, Fecha de emision, Razon Social, Monto por pagar, Estado de la Operacion, Nro Documento, Nro Cuenta Contale\n";
        }

        // =======================
        // AP – Resta (helper)
        // Mapea { CUO -> suma_a_restar } usando la búsqueda de Vendor Bill.
        // Usa el mismo criterio que compartiste (GROUP por internalid y SUM de la fórmula).
        // =======================


        /**
         * Mapea { CUO -> monto_a_restar } usando la saved search:
         *    customsearch_ns_pe_inv_bal_det_42_ap_4
         * Debe devolver el mismo CUO que imprimes en listcsv[k][1].
         */
        // === NUEVO/REEMPLAZA: Mapa { internalid -> monto_a_restar } ===
        function buildRestaApMap(scriptParameters, environmentFeatures, auxiliaryRecords) {
            const mapa = Object.create(null);
            var ss = search.load({ id: 'customsearch_ns_pe_inv_bal_det_42_ap_4' });

            // Filtro por subsidiaria (solo si aplica y hay ID)
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                ss.filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }

            // Solo fecha fin sobre la transacción que aplica (applyingtransaction.trandate <= endDate)
            ss.filters.push(search.createFilter({
                name: 'trandate',
                join: 'applyingtransaction',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            }));
            //log.debug('AP_RESTA applyingtransaction.trandate <=', auxiliaryRecords.period.endDate);

            var paged = ss.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            paged.pageRanges.forEach(function (pr) {
                var page = paged.fetch({ index: pr.index });
                page.data.forEach(function (r) {
                    // Debe coincidir con el CUO (internalid)
                    var idInterno = String(
                        r.getValue({ name: 'internalid', summary: 'GROUP' }) || ''
                    ).trim();

                    var montoSum = parseFloat(
                        r.getValue({ name: 'formulacurrency', summary: 'SUM' }) || 0
                    );

                    if (!idInterno) return;
                    if (isNaN(montoSum)) montoSum = 0;

var periTxt = r.getText({  name: 'postingperiod', join: 'applyingTransaction', summary: 'GROUP' });
const yearTxt = parseInt((String(periTxt || '').trim().match(/\d{4}$/) || [])[0], 10);
const yearCut = parseInt((String(auxiliaryRecords.period.endDate).match(/\d{4}$/) || [])[0], 10);
//log.debug('Periodo Aplic. al Doc', {cuo: idInterno, text: yearTxt ,terminar:yearCut });
const yDoc = Number.isFinite(yearTxt) ? yearTxt : yearCut;
  if (yDoc > yearCut) {
    //log.debug('Omitiendo por año aplicado > corte', { cuo: idInterno, yearDoc: yearTxt, yearCut });
    return;
  }


                    // Acumular por si el mismo id viene en varias filas
                    mapa[idInterno] = (mapa[idInterno] || 0) + montoSum;
                });
            });

            //log.debug('AP_RESTA_MAP_SIZE', Object.keys(mapa).length);
            return mapa;
        }




        // =======================



        const saveFile = (fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize) => {
            let fileName = getFileName(auxiliaryRecords, auxiliaryFileNumber, auxiliaryFileContentSize);
            fileName = scriptParameters.format == "CSV" ? `${fileName}.csv` : `${fileName}.txt`;
            let fileType = scriptParameters.format == "CSV" ? file.Type.CSV : file.Type.PLAINTEXT;
            let createdFile = createFile(fileName, fileType, fileContent, file.Encoding.UTF8, scriptParameters.folderId)
            let fileId = createdFile.save();
            let loadedFile = file.load({ id: fileId });
            let logRecordId = auxiliaryFileNumber == 0 ? scriptParameters.logRecordId : createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
            log.error("saveFile", fileName);
            updateLogRecord(logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords);
        }

        const getFileName = (auxiliaryRecords, fileNumber, auxiliaryFileContentSize) => {
            let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
            const now = new Date();
            const pad = n => String(n).padStart(2, '0');
            const y = now.getFullYear();
            const m = pad(now.getMonth() + 1);
            const d = pad(now.getDate());
            const hh = pad(now.getHours());
            const mm = pad(now.getMinutes());
            const ss = pad(now.getSeconds());
            const ts = `${y}${m}${d}_${hh}${mm}${ss}`;
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231031200011${withData}11_${fileNumber}_${ts}`;
        }

        const createFile = (name, fileType, contents, encoding, folder) => {

            //log.debug('Error Create File', name + ' ' + fileType + ' ' + encoding + ' ' +  folder);
            return file.create({
                name,
                fileType,
                contents,
                encoding,
                folder
            });
        }

        // Reemplaza la función updateLogRecord actual por esta
const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords) => {
  // Arma el payload de forma segura (sin undefined)
  const values = {};
  if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
    values.custrecord_ns_subsidiary_log = String(scriptParameters.subsidiaryId);
  }
  values.custrecord_ns_report_log = String(fileName || '');
  values.custrecord_ns_status_log = 'Generated';

  let bookName = 'Libro de Inv. y Bal - Detalle 42/43';
  if (auxiliaryRecords && auxiliaryRecords.multibookname) {
    bookName += ' - ' + auxiliaryRecords.multibookname;
  }
  values.custrecord_ns_book_log = bookName;

  // URL de File Cabinet
  values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;

  // 1) Intento con submitFields
  try {
    return record.submitFields({
      type: 'customrecord_ns_custrec_gen_logs',
      id: logRecordId,
      values,
      options: { enableSourcing: false, ignoreMandatoryFields: true }
    });
  } catch (e) {
    // 2) Fallback con load → setValue → save (mitiga “stale record” / locks)
    if (e && (e.name === 'USER_ERROR' || e.name === 'RCRD_HAS_BEEN_CHANGED')) {
      var rec = record.load({ type: 'customrecord_ns_custrec_gen_logs', id: logRecordId });
      Object.keys(values).forEach(fld => rec.setValue({ fieldId: fld, value: values[fld] }));
      return rec.save({ ignoreMandatoryFields: true });
    }
    throw e; // si es otro error, propagar
  }
};


        const createLogRecord = (scriptParameters, hasSubsidiariesFeature, auxiliaryRecords) => {
            let logRecord = record.create({
                type: "customrecord_ns_custrec_gen_logs"
            });

            if (hasSubsidiariesFeature) {
                logRecord.setValue("custrecord_ns_subsidiary_log", scriptParameters.subsidiaryId);
            }

            logRecord.setValue("custrecord_ns_report_log", "Procesando...");
            logRecord.setValue("custrecord_ns_status_log", "Procesando...");
            logRecord.setValue("custrecord_ns_file_cabinet_log", "");
            var reportName = 'Libro de Inv. y Bal - Detalle 42/43';
            if (SHOW_MULTIBOOKNAME) {
                //log.debug('auxiliaryRecords', auxiliaryRecords)
                if (auxiliaryRecords.multibookname != '' && auxiliaryRecords.multibookname != null) {
                    reportName += ' - ' + auxiliaryRecords.multibookname
                    // log.debug('name', nametemp)
                }
            }
            logRecord.setValue("custrecord_ns_book_log", reportName);
            logRecord.setValue("custrecord_ns_periodo_log", auxiliaryRecords.period.periodIdForLog);
            return logRecord.save();
        }

        function getPeriodForLog(periodEndDate) {
            log.error("periodEndDate", periodEndDate);
            var resultSearch = search.create({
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
            }).run().getRange(0, 10);
            var periodId = resultSearch[0].getValue(resultSearch[0].columns[0]);
            // log.error("periodId", periodId);
            return periodId;
        }


        return {
            execute
        }
    }
);