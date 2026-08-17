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
                log.debug('test');
                let environmentFeatures = getEnviromentFeatures();
                log.debug('Ingreso a Scheduled', environmentFeatures);
                let scriptParameters = getScriptParameters(environmentFeatures);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);

                if (!scriptParameters.logRecordId) {
                    scriptParameters.logRecordId = createLogRecord(
                        scriptParameters,
                        environmentFeatures.hasSubsidiaries,
                        auxiliaryRecords
                    );
                }

                // ✅ Corrección: Activar lectura real de datos desde la búsqueda
                processTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);

                // ❌ Esto es lo que generaba el archivo vacío, lo dejamos comentado
                // getTransactionDataEmpty(scriptParameters, environmentFeatures, auxiliaryRecords);

            } catch (error) {
                log.error("error", error);
            }
        }


        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter('custscript_ns_ple_7_3_subsidiary_schdl');
            scriptParameters.periodId = currentScript.getParameter('custscript_ns_ple_7_3_period_schdl');
            scriptParameters.format = currentScript.getParameter('custscript_ns_ple_7_3_format_schdl');
            scriptParameters.page = Number(currentScript.getParameter("custscript_ns_ple_7_3_page_schdl"));
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_7_3_auxfilenumb_schdl"));
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_7_3_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            log.debug("scriptParameters", scriptParameters);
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
            logRecord.setValue("custrecord_ns_book_log", "Libro de Reg. Activos Fijos - Detalle de la diferencia de cambio");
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
            log.error("periodIDA", auxiliaryFields.period);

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
                startDate: "",
                periodYear: "",
                periodIdForLog: ""
            };
            try {
                var periodSearch = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: periodId,
                    columns: ['startdate']
                });
                log.debug("periodoSearch", periodSearch);
                let startDate = format.parse({
                    value: periodSearch.startdate,
                    type: format.Type.DATE
                });
                var periodYear = startDate.getFullYear();
                var periodMonth = startDate.getMonth();
                var periodEndDate = new Date(periodYear, 11, 31);
                let periodStartDate = new Date(periodYear, 0, 1);
                periodRecord.periodYear = periodYear;
                periodRecord.endDate = format.format({
                    value: periodEndDate,
                    type: format.Type.DATE
                });
                periodRecord.startDate = format.format({
                    value: periodStartDate,
                    type: format.Type.DATE
                });
                periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
                // = getYearAndMonthPeriod(periodRecord.endDate);
            } catch (error) {
                log.error("An error was found in [getPeriodRecord]", error);
            }
            return periodRecord;
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Periodo, CUO, Num Asiento, Cod Catalogo, Cod Propio, Fecha Adquisicion, Valor Adquisicion, Tipo de Cambio en Fecha Adquisicion, Valor Adquisicion Moneda Nacional, Tipo de Cambio 31.12 Periodo, Ajuste, Depreciacion, Depreciacion relacionada, Depreciacion relacionada con otros, Estado, Libre\n";
            //return "Period, Codigo de catalogo, Tipo de existencia, Codigo propio de existencia, Codigo de catalogo (Optativo), Codigo de Existencia CUBSO (optativo), Descripcion de la existencia, Codigo de unidad de medida, Codigo de metodo de valuacion, Cantidad de unidades físicas, Costo unitario del bien, Costo total del bien, Estado de la operación, ID Interno Item\n";
        }

        const lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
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
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}0000070300000${withData}11`;
        }


        const getPeriodForLog = (periodEndDate) => {
            log.debug("periodEndDate", periodEndDate);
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
            log.debug("periodId", periodId);
            return periodId;
        }

        const processTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let savedSearch = search.load({ id: "customsearch_ns_pe_ac_fijos_7_3_1" });
            let filters = savedSearch.filters.slice();
            let endDateFilter = search.createFilter({
                name: 'custrecord_assetpurchasedate',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            filters.push(endDateFilter);
            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "custrecord_assetsubsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                filters.push(subsidiaryFilter);
            }
            savedSearch.filters = filters;
            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            let separator = scriptParameters.format == "CSV" ? "," : "|";
            let headerString = getHeader(scriptParameters.format);
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let fileContent = '';
            let auxiliaryFileContentSize = 0;
            let accountactivoFijo = {};
            pagedData.pageRanges.forEach(function (pageRange) {
                let page = pagedData.fetch({ index: pageRange.index });
                page.data.forEach(function (result) {
                    let columns = result.columns;

                    const extractCUO = (value) => {
                        const match = value.match(/^[A-Z](\d+)-/);
                        return match ? match[1] : "";
                    };
                    
                    let campo02 = extractCUO(result.getValue(columns[1]) || "");
                    let campo02cuo = "";
                    let rawCUO = result.getValue(columns[1]) || "";
                    campo02cuo = rawCUO.includes("-") ? rawCUO.split("-")[0] : rawCUO;

                    let campo03 = result.getValue(columns[2]);
                    let campo04 = (result.getValue(columns[3]) || "").replace(/[^a-zA-Z0-9]/g, "");
                    let campo05 = result.getValue(columns[4]);
                    let campo06 = result.getValue(columns[5]);

let numberValue = Number(campo06);

if (isNaN(numberValue)) {
    numberValue = 0;
}

campo06 = numberValue.toFixed(2);

                    let campo01 = "";
                    let dateValue = result.getValue(columns[4]);
                    if (dateValue) {
                        if (typeof dateValue === "string") {
                            let parts = dateValue.split("/");
                            if (parts.length === 3) {
                                campo01 = (parseInt(parts[2]) < 2010 ? "2010" : parts[2]) + '0000';
                            }
                        } else if (Object.prototype.toString.call(dateValue) === "[object Date]") {
                            let year = dateValue.getFullYear().toString();
                            campo01 = (parseInt(year) < 2010 ? "2010" : year) + '0000';
                        }
                    }

                    let campo07 = result.getValue(columns[6]);
                    let numberValue7 = Number(campo07);
if (isNaN(numberValue7)) {
    numberValue7 = 0;
}
campo07 = numberValue7.toFixed(3);
                    
                    let campo08 = result.getValue(columns[7]);
                    
                    let tipoCambio = 1;
                    let currencyName = result.getValue(columns[16]);
                    
                    let fechaCierre = auxiliaryRecords.period.endDate;

                    let transactionCurrencyId = getCurrencyIdByName(currencyName);
                    let baseCurrencyId = getCurrencyIdByName("Soles");

                    if (transactionCurrencyId && baseCurrencyId && fechaCierre) {
                        try {
                            // Primero busca tipo de cambio EXACTO en fechaCierre
                            let srExact = search.create({
                                type: 'currencyrate',
                                filters: [
                                    ['basecurrency', 'anyof', baseCurrencyId],
                                    'AND',
                                    ['transactioncurrency', 'anyof', transactionCurrencyId],
                                    'AND',
                                    ['effectivedate', 'on', fechaCierre]
                                ],
                                columns: [
                                    search.createColumn({ name: 'exchangerate' }),
                                    search.createColumn({ name: 'effectivedate' })
                                ]
                            });

                            let exactRes = srExact.run().getRange({ start: 0, end: 10 });

                            if (exactRes && exactRes.length > 0) {
                                // Elegir el valor más alto del mismo día
                                let maxRate = 0;
                                exactRes.forEach(r => {
                                    const rate = parseFloat(r.getValue('exchangerate'));
                                    if (rate > maxRate) maxRate = rate;
                                });
                                tipoCambio = maxRate;
                            } else {
                                // Si no hay valor exacto, busca la última disponible antes de la fecha
                                let srBefore = search.create({
                                    type: 'currencyrate',
                                    filters: [
                                        ['basecurrency', 'anyof', baseCurrencyId],
                                        'AND',
                                        ['transactioncurrency', 'anyof', transactionCurrencyId],
                                        'AND',
                                        ['effectivedate', 'onorbefore', fechaCierre]
                                    ],
                                    columns: [
                                        search.createColumn({ name: 'effectivedate', sort: search.Sort.DESC }),
                                        search.createColumn({ name: 'exchangerate' })
                                    ]
                                });

                                let beforeRes = srBefore.run().getRange({ start: 0, end: 1 });
                                if (beforeRes.length > 0) {
                                    tipoCambio = parseFloat(beforeRes[0].getValue('exchangerate'));
                                }
                            }

                        } catch (e) {
                            log.error('Error al obtener tipo de cambio de cierre', e);
                            tipoCambio = 1;
                        }
                    }

                    let campo09 = tipoCambio.toFixed(3); // tipo de cambio aplicado
                    let numerCampo09 = Number(campo09);
                    if (isNaN(numerCampo09)) {
                        numerCampo09 = 0;
                    }
                    campo09 = numerCampo09.toFixed(3);

                    let campo10 = (campo09 * campo06 - campo08).toFixed(2); // valor en moneda nacional
                    let campo11 = "0.00";
                    let campo12 = "0.00";
                    let campo13 = "0.00";
                    let campo14 = "1";
                    let fechaDeapreciacion = result.getValue(columns[14]);
                    let fechaEmisionFactura = result.getValue(columns[17]);
                    if ( campo02 == "27508811") {
                        log.debug("Validación específica para CUO 27508811", {campo01, campo02, campo03, campo04, campo05, campo06, campo07, campo08, campo09, campo10, campo11, campo12, campo13, campo14, fechaDeapreciacion, fechaEmisionFactura});
                    }


                    accountactivoFijo[campo02] = {
                        campo01, campo02, campo02cuo, campo03, campo04, campo05, campo06,
                        campo07, campo08, campo09, campo10, campo11, campo12, campo13, campo14
                    };

                    let row = [
                        campo01,
                        campo02,
                        campo02cuo,
                        campo03,
                        campo04,
                        campo05,
                        campo06,
                        campo07,
                        campo08,
                        campo09,
                        campo10,
                        campo11, campo12,
                        campo13,
                        campo14,
                        ""
                    ].join(separator) + "\n";

                    /////////////////
                    // --- Validación: incluir o no la línea ---
let incluirLinea = false;

// Extraer ID factura desde campo02 (sin último dígito)
let idFactura = campo02.slice(0, -1);

// Buscar pagos aplicados a la factura
let vendorBillSearch = search.create({
    type: "vendorbill",
    settings: [{ name: "consolidationtype", value: "ACCTTYPE" }],
    filters: [
        ["type", "anyof", "VendBill"],
        "AND",
        ["mainline", "is", "T"],
        "AND",
        ["internalid", "anyof", idFactura]
    ],
    columns: [
        search.createColumn({ name: "trandate", join: "applyingTransaction" }),
        search.createColumn({ name: "type", join: "applyingTransaction" })
    ]
});

let pagos = vendorBillSearch.run().getRange({ start: 0, end: 10 });
let fechaUltimoPago = null;

pagos.forEach(p => {
    let tipo = p.getText({ name: "type", join: "applyingTransaction" });
    if (tipo === "Pago de factura") {
        let fechaPago = p.getValue({ name: "trandate", join: "applyingTransaction" });
        if (!fechaUltimoPago || new Date(fechaPago) > new Date(fechaUltimoPago)) {
            fechaUltimoPago = fechaPago;
        }
    }
});

// Función para convertir dd/mm/yyyy a Date real
function parseDateFromDDMMYYYY(fechaStr) {
    if (!fechaStr || typeof fechaStr !== "string") return null;
    const [dd, mm, yyyy] = fechaStr.split("/");
    return new Date(`${yyyy}-${mm}-${dd}`);
}

// Parseo seguro de fechas
let emision = parseDateFromDDMMYYYY(fechaEmisionFactura);
let cierre = parseDateFromDDMMYYYY(fechaCierre);
let depre = parseDateFromDDMMYYYY(fechaDeapreciacion);
let pago = fechaUltimoPago ? parseDateFromDDMMYYYY(fechaUltimoPago) : null;

log.debug("Validación de inclusión", {
    FAM: campo04,
    fechaEmisionFactura,
    fechaCierre,
    fechaUltimoPago,
    fechaDeapreciacion,
    emision,
    cierre,
    depre,
    pago
});

// Validar condiciones de inclusión
if (emision && cierre && depre && emision <= cierre && depre > cierre) {
    if (!pago || pago > cierre) {
        incluirLinea = true;
    }
}


///////////
                    if (incluirLinea) {
    fileContent += row;
}
                    auxiliaryFileContentSize += lengthInUtf8Bytes(row);
                });
            });

            saveFile(fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize, headerString);
        };





        const getCurrencyIdByName = (currencyName) => {
            if (!currencyName) return null;

            let currencySearch = search.create({
                type: search.Type.CURRENCY,
                filters: [
                    ["name", "is", currencyName]
                ],
                columns: ["internalid"]
            });

            let result = currencySearch.run().getRange({ start: 0, end: 1 });

            if (result && result.length > 0) {
                return result[0].getValue("internalid");
            }

            return null;
        };

        function getLatestCurrencyRate(baseCurrencyId, transactionCurrencyId, cutoffDateStr) {
            try {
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
                        search.createColumn({ name: 'effectivedate', sort: search.Sort.DESC }),
                        search.createColumn({ name: 'exchangerate' })
                    ]
                });

                const res = sr.run().getRange({ start: 0, end: 1 });
                if (res && res.length) {
                    const rate = res[0].getValue('exchangerate');
                    return rate ? parseFloat(rate) : 1;
                }

                return 1;
            } catch (e) {
                log.error('Error getLatestCurrencyRate', e);
                return 1;
            }
        }



        const saveFile = (fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize,headerString) => {
            log.debug("Contenido del archivo a guardar", fileContent);
if (scriptParameters.format === "CSV") {
    fileContent = headerString + (fileContent || "");
} else {
    // TXT: si no hay data, queda vacío (o lo que tu regla indique)
    fileContent = fileContent || "";
}


            log.debug("saveFile", { fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize });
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

        const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures) => {

    let values = {
        custrecord_ns_report_log: fileName,
        custrecord_ns_status_log: 'Generated',
        custrecord_ns_book_log: 'Libro de Reg. Activos Fijos - Detalle de la diferencia de cambio',
        custrecord_ns_file_cabinet_log: `${loadedFile.url}&_xd=T`
    };

    if (environmentFeatures?.hasSubsidiaries && scriptParameters?.subsidiaryId) {
        values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId;
    }

    try {
        // 🔹 Intento rápido
        return record.submitFields({
            type: "customrecord_ns_custrec_gen_logs",
            id: logRecordId,
            values: values,
            options: {
                ignoreMandatoryFields: true
            }
        });

    } catch (e) {

        log.error('submitFields falló, usando record.load', e);

        // 🔹 Fallback seguro
        var rec = record.load({
            type: "customrecord_ns_custrec_gen_logs",
            id: logRecordId,
            isDynamic: false
        });

        Object.keys(values).forEach(function (fieldId) {
            rec.setValue({
                fieldId: fieldId,
                value: values[fieldId]
            });
        });

        return rec.save({
            ignoreMandatoryFields: true
        });
    }
};



        return {
            execute
        }
    }
)