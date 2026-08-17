/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */

define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],
    function (search, record, runtime, log, file, config, format, task) {
        let currentScript = runtime.getCurrentScript();
        const MAX_FILE_SIZE = 9400000;
        const MAX_REMAINING_USAGE = 300;
        const MAX_PAGINATION_SIZE = 1000;

        const execute = (context) => {
            try {
                let environmentFeatures = getEnviromentFeatures();
                let scriptParameters = getScriptParameters(environmentFeatures);
                log.error("scriptParameters", scriptParameters);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                log.error("getAuxiliaryRecords", auxiliaryRecords);
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
                getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_30_subsidiary_schdl");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_30_period_schdl");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_30_format_schdl");
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_30_auxfilenumb_schdl"));
            scriptParameters.auxiliaryInternalId = currentScript.getParameter("custscript_ns_ple_30_auxintid_schdl");
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_30_logid_schdl");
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

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_30" });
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

            if (scriptParameters.auxiliaryInternalId) {
                let itemIdFilter = search.createFilter({
                    name: "formulatext",
                    formula: "{item.internalid}",
                    operator: search.Operator.GREATERTHAN,
                    values: scriptParameters.auxiliaryInternalId
                });
                savedSearch.filters.push(itemIdFilter);
            }

            if (environmentFeatures.hasSuiteTax) {
                let suiteTaxDocumentNumberColumn = search.createColumn({
                    name: "formulatext",
                    summary: "GROUP",
                    formula: "NVL({vendor.defaulttaxreg},'')"
                });
                savedSearch.columns[4] = suiteTaxDocumentNumberColumn;
            }
            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let headerString = getHeader(scriptParameters.format);

            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let separator = scriptParameters.format == "CSV" ? "," : "|";
            let transactionDataString = "";
            let auxiliaryFileContentSize = 0;

            let lastInternalId = "";
            let json = {};
            for (let i = 0; i < pagedData.pageRanges.length; i++) {

                if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    let page = pagedData.fetch({
                        index: pagedData.pageRanges[i].index
                    });

                    for (let j = 0; j < page.data.length; j++) {
                        let result = page.data[j];
                        let currentInternalId = result.getValue(result.columns[12]);
                        if (lastInternalId == currentInternalId) {
                            let rowInString = getRowInString(result, separator, json[currentInternalId]);
                            transactionDataString += rowInString;
                        } else {
                            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
                            auxiliaryFileNumber++;
                            auxiliaryFileContentSize = 0;
                            transactionDataString = "";
                            scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                            scriptParameters.lastInternalId = lastInternalId;
                            executeScriptRecall(scriptParameters);
                            return;
                        }
                    }
                } else {
                    let page = pagedData.fetch({
                        index: pagedData.pageRanges[i].index
                    });

                    for (let j = 0; j < page.data.length; j++) {
                        let result = page.data[j];
                        let currentInternalId = result.getValue(result.columns[12]);

                        if (json[currentInternalId] === undefined) {
                            json[currentInternalId] = {};
                            json[currentInternalId].documentType = result.getValue(result.columns[3]);
                            json[currentInternalId].documentNumber = result.getValue(result.columns[4]);
                            json[currentInternalId].ruc = result.getValue(result.columns[5]);
                        }

                        let rowInString = getRowInString(result, separator, json[currentInternalId]);
                        transactionDataString += rowInString;
                        let stringSize = lengthInUtf8Bytes(rowInString);
                        auxiliaryFileContentSize += stringSize;

                        if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
                            log.error("getTransactionData MAX_FILE_SIZE", auxiliaryFileContentSize);
                            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
                            auxiliaryFileNumber++;
                            auxiliaryFileContentSize = 0;
                            transactionDataString = "";
                            scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                        }

                        lastInternalId = currentInternalId;
                    }
                }
            }
            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const getRowInString = (searchResult, separator, json) => {
            let columns = searchResult.columns;
            let rowString = "";
            let { documentType, documentNumber, ruc } = json;
            let value = "";
            for (let i = 0; i < 12; i++) {
                value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                if (i == 3) value = documentType;
                if (i == 4) value = documentNumber;
                if (i == 5) value = ruc;
                if ([7, 8, 9].indexOf(i) >= 0) value = value == '.00' ? '0.00' : value;
                if (i === 10) {
                    if (value === '.00') {
                        value = '0.00';
                    } else if (value.startsWith('-.')) {
                        value = '-0' + value.substring(1);
                    } else if (value.startsWith('.')) {
                        value = '0' + value;
                    }
                }
                rowString += `${value}${separator}`;
            }
            return `${rowString}\n`;
        }

        const lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_30_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_30_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_30_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_30_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;
            params["custscript_ns_ple_30_auxintid_schdl"] = scriptParameters.auxiliaryInternalId;


            log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_schdl_ple_30',
                deploymentId: 'customdeploy_ns_schdl_ple_30',
                params: params
            });
            scheduledTask.submit();
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Period, CUO, Nro. Correlativo, Tipo de Documento identidad, Numero de Documento, Razon Social, Tipo Titulo, Valor Unitario, Cantidad Titulo, Costo Total Titulo, Provision Titulo, Estado de la Operacion\n";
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

        const getFileName = (auxiliaryRecords, fileNumber, auxiliaryFileContentSize) => {
            let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231030800011${withData}11_${fileNumber}`;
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

        const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures) => {
            let values = {}
            if (environmentFeatures.hasSubsidiaries) {
                values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId
            }
            values.custrecord_ns_report_log = fileName;
            values.custrecord_ns_status_log = 'Generated';
            values.custrecord_ns_book_log = 'Libro de Inv. y Bal - Detalle Saldo Cuenta 30';
            values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;
            return record.submitFields({
                type: "customrecord_ns_custrec_gen_logs",
                id: logRecordId,
                values
            });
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
            logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Detalle Saldo Cuenta 30");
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
            log.error("periodId", periodId);
            return periodId;
        }

        return {
            execute
        }
    }
);