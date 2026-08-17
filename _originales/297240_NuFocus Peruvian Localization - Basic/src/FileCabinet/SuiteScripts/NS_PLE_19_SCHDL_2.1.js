/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */

define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],
    function (search, record, runtime, log, file, config, format, task) {
        let currentScript = runtime.getCurrentScript();
        const MAX_FILE_SIZE = 9400000;
        const MAX_REMAINING_USAGE = 200;
        const MAX_PAGINATION_SIZE = 1000;

        const execute = (context) => {
            try {
                let environmentFeatures = getEnviromentFeatures();
                let scriptParameters = getScriptParameters(environmentFeatures);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
                getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = () => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_19_subsidiary_schdl");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_19_period_schdl");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_19_format_schdl");
            scriptParameters.page = Number(currentScript.getParameter("custscript_ns_ple_19_page_schdl"));
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_19_auxfilenumb_schdl"));
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_19_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            log.error("scriptParameters", scriptParameters);
            return scriptParameters;
        }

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
            logRecord.setValue("custrecord_ns_subsidiary_log", scriptParameters.subsidiaryId);
            logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Detalle Saldo Cuenta 19");
            logRecord.setValue("custrecord_ns_periodo_log", auxiliaryRecords.period.periodIdForLog);
            return logRecord.save();
        }

        const getEnviromentFeatures = () => {
            let features = {};
            features.hasSubsidiaries = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            features.hasSuiteTax = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            return features;
        }

        const getAuxiliaryRecords = (environmentFeatures, scriptParameters) => {
            let auxiliaryFields = {};

            auxiliaryFields.subsidiary = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, environmentFeatures.hasSuiteTax, scriptParameters.subsidiaryId);

            auxiliaryFields.period = getPeriodRecord(scriptParameters.periodId);

            return auxiliaryFields;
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

        // const getPeriodDate = (scriptParameters) => {
        //     let datePeriod = "";
        //     let periodId= scriptParameters.periodId;
        //     let searchPeriod = search.lookupFields({
        //         type: search.Type.ACCOUNTING_PERIOD,
        //         id: periodId,
        //         columns: ['']
        //     });
        //     return datePeriod
        // }

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_19" });
            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

            let endDateFilter = search.createFilter({
                name: 'startdate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            savedSearch.filters.push(endDateFilter);

            if (environmentFeatures.hasSuiteTax) {
                let suiteTaxDocumentNumberColumn = search.createColumn({
                    name: "formulatext",
                    summary: "GROUP",
                    formula: "NVL({customermain.defaulttaxreg},{customer.defaulttaxreg})"
                });
                savedSearch.columns[4] = suiteTaxDocumentNumberColumn;
            }

            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let pageToExecute = scriptParameters.page;
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let separator = scriptParameters.format == "CSV" ? "," : "|";
            let headerString = getHeader(scriptParameters.format);
            let transactionDataString = "";
            let auxiliaryFileContentSize = 0;
            for (let i = pageToExecute; i < pagedData.pageRanges.length; i++) {
                if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
                    auxiliaryFileNumber++;
                    auxiliaryFileContentSize = 0;
                    transactionDataString = "";
                    scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                    scriptParameters.page = i;
                    executeScriptRecall();
                    return;
                }

                let page = pagedData.fetch({
                    index: pagedData.pageRanges[i].index
                });
                log.error("page.data.length", page.data.length);
                let pageRows = [];
for (let j = 0; j < page.data.length; j++) {
  const result = page.data[j];
  const obj = buildRowObject(result, separator, auxiliaryRecords.period.endDate);
  if (obj) pageRows.push(obj);
}
const sumMap = {};
pageRows.forEach(o => { sumMap[o.key] = (sumMap[o.key]||0) + Number(o.amount||0); });
const EPS = 0.005;
const rowsToWrite = pageRows.filter(o => Math.abs(sumMap[o.key]) > EPS);
rowsToWrite.forEach(o => {
  transactionDataString += o.row;
  auxiliaryFileContentSize += lengthInUtf8Bytes(o.row);
});

            }
            //if (auxiliaryFileContentSize == 0 && auxiliaryFileNumber != 0) return
            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

const buildRowObject = (searchResult, separator, endDate) => {
  const cols = searchResult.columns;
  const usdRateCached = getUsdRateOnce(endDate);
  const toNumber = v => { if (v==null) return NaN; const s=String(v).replace(/,/g,'').trim(); const n=parseFloat(s); return isNaN(n)?NaN:n; };
  const yearFrom = v => { if (v==null) return NaN; const s=String(v); const m=s.match(/(\d{4})/); return m?parseInt(m[1],10):NaN; };
  const yearFromEndDate = yearFrom(endDate);
  const currentRunYear = (new Date()).getFullYear();
  const tipoDocTexto = (searchResult.getValue(cols[12])||'').trim();
  const baseMontoRaw = searchResult.getValue(cols[19]);
  let baseMonto = toNumber(baseMontoRaw);
  const currencyId = searchResult.getValue(cols[18]);
  const currencyText = searchResult.getText(cols[18])||searchResult.getValue(cols[18])||'';
  const isUsdCurrency = (String(currencyId)==='2')||/USD|US\s*DOLLAR|D[óo]LAR|DOLAR/i.test(String(currencyText));
  let rateToUse = usdRateCached;
  if (yearFromEndDate === currentRunYear) {
    const perRowRate = toNumber(searchResult.getValue(cols[20]));
    if (!isNaN(perRowRate) && perRowRate !== 0) rateToUse = perRowRate;
  }
  if (isUsdCurrency && !isNaN(rateToUse) && rateToUse>0) baseMonto = isNaN(baseMonto)?baseMonto:baseMonto*rateToUse;
  if (tipoDocTexto==='Asiento' && (isNaN(baseMonto)||baseMonto===0)) return null;
  let columna11Final = isNaN(baseMonto)?0:baseMonto;
  let anioAplic = '';
  if (tipoDocTexto==='Nota de crédito') {
    anioAplic = yearFrom(searchResult.getValue(cols[16]));
    let montoAplic = toNumber(searchResult.getValue(cols[15]));
    if (isUsdCurrency && !isNaN(rateToUse) && rateToUse>0) montoAplic = isNaN(montoAplic)?montoAplic:montoAplic*rateToUse;
    if (!isNaN(anioAplic) && !isNaN(yearFromEndDate)) {
      columna11Final = anioAplic<=yearFromEndDate ? (isNaN(baseMonto)?0:baseMonto)+(isNaN(montoAplic)?0:montoAplic) : (isNaN(baseMonto)?0:baseMonto);
    } else columna11Final = isNaN(baseMonto)?0:baseMonto;
    if (columna11Final===0) return null;
  }
  columna11Final = Number(columna11Final.toFixed(2));
  baseMonto = Number(baseMonto.toFixed(2));
  const c01 = searchResult.getValue(cols[0]);
  const c02 = searchResult.getValue(cols[1]);
  const c03 = searchResult.getValue(cols[2]);
  const c04 = searchResult.getValue(cols[3]);
  const c05 = searchResult.getValue(cols[4]);
  const c06 = searchResult.getValue(cols[5]);
  const c07 = searchResult.getValue(cols[6]);
  const c08 = searchResult.getValue(cols[7]);
  const c09 = searchResult.getValue(cols[8]);
  const c10 = searchResult.getValue(cols[9]);
  const areYearsEqual = compareYears(endDate, convertDateFormat(endDate,c01));
  const c12 = areYearsEqual?1:9;
  const c13 = cols[12] ? [ (searchResult.getText(cols[12])||searchResult.getValue(cols[12])||'').trim().replace(/^- None -$/,''), [searchResult.getValue(cols[17])].filter(Boolean).join('-') ].filter(Boolean).join(' ') : '';
  const raw14 = cols[13] ? (searchResult.getText(cols[13])||searchResult.getValue(cols[13])||'') : '';
  const clean14 = String(raw14).replace(/^- *None *-$/i,'').replace(/\s+/g,' ').trim();
  const c14 = clean14 ? clean14.slice(0,200) : '';
  const col11 = (tipoDocTexto==='Nota de crédito'?columna11Final:baseMonto).toFixed(2);
  const rowArr = [c01??'', c02??'', c03??'', c04??'', c05??'', c06??'', c07??'', c08??'', c09??'', c10??'', col11, c12, c13??'', c14??''];
  const row = rowArr.join(separator)+'|\n';
  const key = String(c08||'') + '|' + String(c09||'') + '|' + String(searchResult.getValue(cols[14])||'');
  return { key, amount: Number(col11), row, cuo: c02 };
};




        /**
         * Search Column
         * 01 Period
         * 02 CUO
         * 03 Nro. Correlativo
         * 04 Tipo de Documento identidad
         * 05 Numero de Documento
         * 06 Razon Social
         * 07 Tipo documento
         * 08 Nro. Serie
         * 09 Numero
         * 10 Fecha Emision
         * 11 Monto del deudor
         * 12 Indica el estado de la operación
         * 
         */

        // --- Helper: obtener último tipo de cambio hasta cutoff (con cache) ---
        const _currencyRateCache = {}; // cache: baseId|txId|cutoff -> { rate, date }

        // --- Opción 1: Obtener último tipo de cambio (orden por fecha DESC, luego internalid DESC) ---
        const getLatestCurrencyRate = (baseCurrencyId, transactionCurrencyId, cutoffDateStr) => {
            try {
                const cacheKey = `${baseCurrencyId}|${transactionCurrencyId}|${cutoffDateStr}`;
                if (_currencyRateCache[cacheKey]) {
                    return _currencyRateCache[cacheKey];
                }

                const sr = search.create({
                    type: 'currencyrate',
                    filters: [
                        ['basecurrency', 'anyof', baseCurrencyId],
                        'AND',
                        ['transactioncurrency', 'anyof', transactionCurrencyId],
                        'AND',
                        ['effectivedate', 'onorbefore', cutoffDateStr]
                    ],
                    columns: [
                        // orden principal por effectivedate DESC, desempate por internalid DESC
                        search.createColumn({ name: 'effectivedate', sort: search.Sort.DESC }),
                        search.createColumn({ name: 'internalid', sort: search.Sort.DESC }),
                        search.createColumn({ name: 'exchangerate' })
                    ]
                });

                // traemos solo el primero (el más reciente / con mayor internalid)
                const res = sr.run().getRange({ start: 0, end: 1 });
                if (res && res.length > 0) {
                    const row = res[0];
                    const exchangerate = row.getValue({ name: 'exchangerate' });
                    const effectivedate = row.getValue({ name: 'effectivedate' });
                    const internalid = row.getValue({ name: 'internalid' });
                    const out = {
                        rate: exchangerate ? parseFloat(String(exchangerate).replace(/,/g, '')) : NaN,
                        date: effectivedate || '',
                        internalid: internalid || ''
                    };
                    _currencyRateCache[cacheKey] = out;
                    return out;
                }

                _currencyRateCache[cacheKey] = null;
                return null;
            } catch (e) {
                log.error('getLatestCurrencyRate error', e);
                return null;
            }
        };

        // --- Cache a nivel de ejecución para USD (se usa solo una vez) ---
        let USD_RATE_FOR_CUTOFF = null;   // null = no calculado aún, NaN = calculado pero no encontrado
        let USD_RATE_INFO = null;         // guarda objeto completo { rate, date, internalid }

        const getUsdRateOnce = (cutoffDateStr) => {
            // si ya lo calculamos, devolvemos el valor cached
            if (USD_RATE_FOR_CUTOFF !== null) {
                return USD_RATE_FOR_CUTOFF;
            }

            try {
                const obj = getLatestCurrencyRate(BASE_SOLES_ID, USD_CURRENCY_ID, cutoffDateStr);
                if (obj && !isNaN(parseFloat(obj.rate))) {
                    USD_RATE_FOR_CUTOFF = parseFloat(String(obj.rate).replace(/,/g, ''));
                    USD_RATE_INFO = obj;
                    log.debug('USD rate (cached) up to ' + cutoffDateStr, USD_RATE_INFO);
                } else {
                    // marcamos como NaN para indicar que ya preguntamos y no hay resultado
                    USD_RATE_FOR_CUTOFF = NaN;
                    USD_RATE_INFO = obj || null;
                    log.debug('USD rate (cached) up to ' + cutoffDateStr, 'No se encontró tipo de cambio');
                }
            } catch (e) {
                USD_RATE_FOR_CUTOFF = NaN;
                USD_RATE_INFO = null;
                log.error('Error al obtener USD rate (cached)', e);
            }

            return USD_RATE_FOR_CUTOFF;
        };



        // Ajusta este ID si en tu cuenta USD tiene otro internalid
        const USD_CURRENCY_ID = '2'; // según tus capturas parece ser 2
        const BASE_SOLES_ID = '1';   // igual: la moneda base (Soles) parece 1









        // funcion que le da formato a la fecha de los resultados comparandola con la fecha del filtro de periodo
        const convertDateFormat = (referenceDate, targetDate) => {
            // Function to detect the date format
            const detectDateFormat = (date) => {
                const parts = date.split(/[\/-]/); // Split the date by "/" or "-"
                if (parts.length === 3) {
                    // If it has 3 parts, determine the format
                    if (parts[0].length === 4) {
                        return "yyyy/mm/dd"; // Format year/month/day
                    } else if (parts[2].length === 4) {
                        if (parts[0].length === 2 && parts[1].length === 2) {
                            return "dd/mm/yyyy"; // Format day/month/year
                        } else if (parts[0].length === 2 && parts[1].length === 2) {
                            return "mm/dd/yyyy"; // Format month/day/year
                        }
                    }
                }
                throw new Error("Unrecognized date format");
            }

            // Function to convert a date to a specific format
            const convertDate = (date, format) => {
                let day, month, year;

                // Extract year, month, and day from targetDate (format yyyymmdd)
                year = date.substring(0, 4);
                month = date.substring(4, 6);
                day = date.substring(6, 8);

                // Return the date in the desired format
                if (format === "dd/mm/yyyy") {
                    return `${day}/${month}/${year}`;
                } else if (format === "mm/dd/yyyy") {
                    return `${month}/${day}/${year}`;
                } else if (format === "yyyy/mm/dd") {
                    return `${year}/${month}/${day}`;
                } else if (format === "yyyy/dd/mm") {
                    return `${year}/${day}/${month}`;
                } else {
                    throw new Error("Invalid conversion format");
                }
            }

            // Detect the format of "referenceDate"
            const referenceFormat = detectDateFormat(referenceDate);

            // Convert "targetDate" to the same format as "referenceDate"
            const convertedDate = convertDate(targetDate, referenceFormat);

            return convertedDate;
        }

        const compareYears = (periodoParametros, periodoResultados) => {
            // Función para extraer el año de un string de fecha
            const extractYear = (dateString) => {
                // Busca el año en el formato dd/mm/yyyy o yyyy/mm/dd
                const yearMatch = dateString.match(/(\d{4})/);
                if (yearMatch && yearMatch[1]) {
                    return parseInt(yearMatch[1], 10); // Convierte el año a número
                }
                throw new Error("Formato de fecha no válido");
            }

            // Extraer el año de "Periodo parametros"
            const yearParametros = extractYear(periodoParametros);

            // Extraer el año de "Periodo resultados"
            const yearResultados = extractYear(periodoResultados);

            // Comparar los años
            return yearParametros === yearResultados;
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Periodo,CUO,Nro. Correlativo,Tipo de Documento identidad,Numero de Documento,Razon Social,Tipo de Comprobante,Num. serie,Num. Comprobante,Fecha de emision,Monto por pagar,Estado de la Operacion,Nro. Documento,Nro. Cuenta Contable\n";

        }

        const lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }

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

        // Resuelve el ID del periodo de cierre (dic del mismo año) según un periodId dado.
        // Si ya tienes auxiliaryRecords.period.periodIdForLog, lo usa directo.
        const resolveYearEndPeriodId = (scriptParameters, auxiliaryRecords, format, search) => {
            // 1) Si ya viene calculado en auxiliaryRecords, úsalo
            if (auxiliaryRecords?.period?.periodIdForLog) {
                return String(auxiliaryRecords.period.periodIdForLog);
            }

            // 2) Si tenemos periodId del script, buscamos su enddate (y opcionalmente su calendario fiscal)
            if (scriptParameters?.periodId) {
                const p = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: scriptParameters.periodId,
                    columns: ['startdate', 'enddate'] // agrega 'fiscalcalendar' si tu cuenta lo requiere
                });

                // Año desde el enddate del periodo elegido
                const endObj = format.parse({ value: p.enddate, type: format.Type.DATE });
                const year = endObj.getFullYear();

                // Construir 31/12/<año> y buscar el período que cierra ese año
                const yearEnd = new Date(year, 11, 31); // 11 = diciembre
                const yearEndStr = format.format({ value: yearEnd, type: format.Type.DATE });

                const res = search.create({
                    type: 'accountingperiod',
                    filters: [['enddate', 'on', yearEndStr]],
                    columns: [search.createColumn({ name: 'internalid', sort: search.Sort.DESC })]
                }).run().getRange({ start: 0, end: 1 });

                if (res && res.length) {
                    return String(res[0].getValue(res[0].columns[0]));
                }
            }

            // 3) Sin datos suficientes
            return '';
        };


        const updateLogRecord = (
            logRecordId,
            loadedFile,
            fileName,
            scriptParameters,
            environmentFeatures,
            auxiliaryRecords
        ) => {
            let values = {};

            if (environmentFeatures?.hasSubsidiaries && scriptParameters?.subsidiaryId) {
                values.custrecord_ns_subsidiary_log = String(scriptParameters.subsidiaryId);
            }

            // 🔹 Periodo: mapear SIEMPRE al cierre de año (dic AAAA)
            const periodIdForLog = resolveYearEndPeriodId(scriptParameters, auxiliaryRecords, format, search);
            if (periodIdForLog) {
                values.custrecord_ns_periodo_log = periodIdForLog; // <-- ID interno del periodo "dic AAAA"
            }

            values.custrecord_ns_report_log = String(fileName || '');
            values.custrecord_ns_status_log = 'Generated';

            let bookName = 'Libro de Inv. y Bal - Detalle Saldo Cuenta 19';
            if (auxiliaryRecords?.multibookname) {
                bookName += ` - ${auxiliaryRecords.multibookname}`;
            }
            values.custrecord_ns_book_log = bookName;

            values.custrecord_ns_file_cabinet_log = loadedFile?.url ? `${loadedFile.url}&_xd=T` : '';

            try {
                // Primer intento con submitFields
                return record.submitFields({
                    type: 'customrecord_ns_custrec_gen_logs',
                    id: logRecordId,
                    values,
                    options: { enableSourcing: false, ignoreMandatoryFields: true }
                });
            } catch (e) {
                // Fallback para INVALID_KEY_OR_REF, RCRD_HAS_BEEN_CHANGED, etc.
                if (e && (e.name === 'INVALID_KEY_OR_REF' || e.name === 'RCRD_HAS_BEEN_CHANGED' || e.name === 'USER_ERROR')) {
                    const rec = record.load({ type: 'customrecord_ns_custrec_gen_logs', id: logRecordId });
                    Object.keys(values).forEach(fld => {
                        rec.setValue({ fieldId: fld, value: values[fld] });
                    });
                    return rec.save({ ignoreMandatoryFields: true });
                }
                throw e;
            }
        };



        const noData = (scriptParameters) => {
            let values = {}
            values.custrecord_ns_report_log = "No Data";
            values.custrecord_ns_status_log = "No Data";
            values.custrecord_ns_book_log = 'Libro de Inv. y Bal - Detalle Saldo Cuenta 19';
            return record.submitFields({
                type: "customrecord_ns_custrec_gen_logs",
                id: scriptParameters.logRecordId,
                values
            });
        }

        const createFile = (name, fileType, contents, encoding, folder) => {
            return file.create({
                name,
                fileType,
                contents,
                encoding,
                folder
            });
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
            const ts = `${y}${m}${d}${hh}${mm}${ss}`;

            // Nombre base + fileNumber + timestamp
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}` +
                `1231030600011${withData}11_${fileNumber}_${ts}`;
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_19_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_19_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_19_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_19_page_schdl"] = scriptParameters.page;
            params["custscript_ns_ple_19_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;

            log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_schdl_ple_19',
                deploymentId: 'customdeploy_ns_schdl_ple_19',
                params: params
            });
            scheduledTask.submit();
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
            log.error("periodId", periodId);
            return periodId;
        }

        return {
            execute
        }
    }) 