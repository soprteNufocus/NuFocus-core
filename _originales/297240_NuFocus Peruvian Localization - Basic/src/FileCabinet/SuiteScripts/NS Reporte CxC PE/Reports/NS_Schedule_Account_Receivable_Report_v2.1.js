/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
*/

define(["N/search", "N/record", "N/runtime", "N/log", "N/file", "N/task", "N/encode", "N/format", "N/config",
    "./NS_RenderTemplate_LBRY_V2.1.js"],
    function (search, record, runtime, log, file, task, encode, format, config, RenderTemplate) {

        const EECC_CUSTOMER_AUXILIARY_FILE_NAME = "EECC_Customer_Auxiliary_File";
        const FTL_TEMPLATE_NAME = "./NS_FTL_Account_Receivable.ftl";
        const MAX_FILE_SIZE = 9400000;
        const MAX_XLS_FILE_SIZE = 1000000;
        const MAX_REMAINING_USAGE = 500;
        const MAX_PAGINATION_SIZE = 1000;
        var scriptObject = runtime.getCurrentScript();

        const execute = (context) => {
            let scriptParameters = {}; 
            try {
                log.error("START", "execute");

                var environmentFeatures = getEnviromentFeatures();
                log.error("environmentFeatures", environmentFeatures);
                
                scriptParameters = getScriptParameters(environmentFeatures);
                log.error("scriptParameters", scriptParameters);
                
                var auxiliaryFieldsForReport = getAuxiliaryFields(environmentFeatures, scriptParameters);
                log.error("auxiliaryFieldsForReport", auxiliaryFieldsForReport);
                
                if (!scriptParameters.eeccAuxiliaryFileId && scriptParameters.auxiliaryInternalId != '1') {
                    getEECCCustomerData(environmentFeatures, scriptParameters);
                    executeScriptRecall(scriptParameters);
                    return;
                }
                
                var templateObjectArray = getEECCCustomerTemplateFromFileCabinet(scriptParameters, auxiliaryFieldsForReport);
                
                if (templateObjectArray.length === 0) {
                    log.audit("Sin Datos", "La búsqueda no devolvió resultados.");
                    record.submitFields({
                        type: "customrecord_ns_pe_log_history",
                        id: scriptParameters.logRecordId,
                        values: {
                            custrecord_ns_pe_lg_hist_status: 'Sin Datos',
                            custrecord_ns_pe_lg_hist_file_name: 'La búsqueda no arrojó resultados para los filtros seleccionados.'
                        }
                    });
                    return;
                }

                generateXLSFiles(templateObjectArray, scriptParameters, auxiliaryFieldsForReport, environmentFeatures);
                
            } catch (error) {
                log.error("Error en execute", error);
                
                if (scriptParameters && scriptParameters.logRecordId) {
                    let errorMessage = error.message || error.toString();
                    errorMessage = errorMessage.substring(0, 250); 

                    record.submitFields({
                        type: "customrecord_ns_pe_log_history",
                        id: scriptParameters.logRecordId,
                        values: {
                            custrecord_ns_pe_lg_hist_status: 'Error',
                            custrecord_ns_pe_lg_hist_file_name: `Ocurrió un error: ${errorMessage}`
                        }
                    });
                }
            }
        }

        const getEnviromentFeatures = () => {
            let features = {};
            features.hasSubsidiaries = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            return features;
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};

            scriptParameters.subsidiaryId = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_subsidiary");
            scriptParameters.customer = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_customer");
            scriptParameters.finalCustomer = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_final_cust");
            scriptParameters.statementDate = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_state_date");
            scriptParameters.startDate = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_start_date");
            scriptParameters.folderId = scriptObject.getParameter("custscript_ns_filecabinet_id");
            scriptParameters.logRecordId = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_log_id");
            scriptParameters.showOpenTrades = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_open_trades");
            scriptParameters.reportId = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_reportid");
            scriptParameters.eeccAuxiliaryFileId = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_aux_file_id");
            scriptParameters.auxiliaryFileNumber = Number(scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_aux_file_nu"));
            scriptParameters.eeccOnlyOpenSearchId = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_eecc_oo_si");
            scriptParameters.eeccAllSearchId = scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_eecc_all_si");
            scriptParameters.debitPositionOnlyOpen = Number(scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_debit_oo"));
            scriptParameters.creditPositionOnlyOpen = Number(scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_credit_oo"));
            scriptParameters.debitPositionAll = Number(scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_debit_all"));
            scriptParameters.creditPositionAll = Number(scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_credit_all"));
            scriptParameters.auxiliaryInternalId = Number(scriptObject.getParameter("custscript_ns_pe_rpt_acc_rec_aux_int_fid"));
            if (!scriptParameters.logRecordId) {
                scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries);
            }
            return scriptParameters;
        }

        const getAuxiliaryFields = (environmentFeatures, scriptParameters) => {
            let auxiliaryFields = {};

            auxiliaryFields.subsidiary = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, scriptParameters.subsidiaryId);
            auxiliaryFields.customer = getCustomerRecord(scriptParameters.customer);
            auxiliaryFields.finalCustomer = getCustomerRecord(scriptParameters.finalCustomer);
            auxiliaryFields.currencies = getCurrencies();
            auxiliaryFields.period = getPeriodRecord(scriptParameters.startDate, scriptParameters.statementDate);

            return auxiliaryFields;
        }

        const getSubsidiaryRecord = (hasSubsidiariesFeature, subsidiaryId) => {
            let subsidiaryRecord = { taxidnum: "", name: "", legalname: "" };
            try {
                if (hasSubsidiariesFeature) {
                    if (!subsidiaryId) return subsidiaryRecord;
                    let subsidiarySearch = search.lookupFields({
                        type: search.Type.SUBSIDIARY,
                        id: subsidiaryId,
                        columns: ["taxidnum", "name", "legalname"]
                    });
                    subsidiaryRecord.taxidnum = subsidiarySearch.taxidnum;
                    subsidiaryRecord.name = subsidiarySearch.name;
                    subsidiaryRecord.legalname = subsidiarySearch.legalname;
                } else {
                    let company = config.load({ type: config.Type.COMPANY_INFORMATION });
                    subsidiaryRecord.taxidnum = company.getValue("employerid");
                    subsidiaryRecord.name = "";
                    subsidiaryRecord.legalname = "";
                }
            } catch (error) {
                log.error("An error was found in [getSubsidiaryRecord]", error);
            }
            return subsidiaryRecord;
        }

        const getCustomerRecord = (customerId) => {
            let customerRecord = { name: "", entityId: "" };
            try {
                if (!customerId) return customerRecord;
                let customerSearch = search.create({
                    type: search.Type.CUSTOMER,
                    filters: [["internalid", "anyof", customerId]],
                    columns: [
                        search.createColumn({
                            name: "formulatext",
                            formula: "CASE WHEN {isperson} = 'T' THEN CONCAT(CONCAT({firstname},' '), {lastname}) ELSE {companyname} END"
                        }),
                        "entityid"]
                }).run().getRange(0, 10);
                customerRecord.name = customerSearch[0].getValue(customerSearch[0].columns[0]);
                customerRecord.entityId = customerSearch[0].getValue(customerSearch[0].columns[1]);
            } catch (error) {
                log.error("An error was found in [getCustomerRecord]", error);
            }
            return customerRecord;
        }

        const getCurrencies = () => {
            let currenciesJson = {};
            let currencySearch = search.create({
                type: "currency",
                filters: [],
                columns: ["name", "symbol"]
            });

            let resultSearch = currencySearch.run().getRange(0, MAX_PAGINATION_SIZE);
            for (let i = 0; i < resultSearch.length; i++) {
                let symbol = resultSearch[i].getValue("symbol");
                let name = resultSearch[i].getValue("name");
                currenciesJson[symbol] = name;
            }
            return currenciesJson;
        }

        const getPeriodRecord = (startDate, statementDate) => {
            let periodRecord = {
                startDate: "",
                statementDate: ""
            };
            // AJUSTE: Si no hay fecha de inicio, asignamos "Histórico" para el reporte.
            periodRecord.startDate = startDate ? getDateFormat(startDate) : "Histórico";
            periodRecord.statementDate = getDateFormat(statementDate);
            return periodRecord;
        }

        const createLogRecord = (scriptParameters, hasSubsidiariesFeature) => {
            let logRecord = record.create({
                type: "customrecord_ns_pe_log_history"
            });

            if (hasSubsidiariesFeature) {
                logRecord.setValue("custrecord_ns_pe_lg_hist_subsidiary", scriptParameters.subsidiaryId);
            }
            
            // AJUSTE: Manejamos el texto para el log si no hay fecha de inicio.
            let startDateLog = scriptParameters.startDate ? scriptParameters.startDate : "Histórico";
            logRecord.setValue("custrecord_ns_pe_lg_hist_period", `Fecha de Inicio: ${startDateLog} - Fecha de Estado de Cuenta: ${scriptParameters.statementDate}`);
            
            logRecord.setValue("custrecord_ns_pe_lg_hist_accounting_rpt", scriptParameters.reportId);
            logRecord.setValue("custrecord_ns_pe_lg_hist_status", "Procesando");
            logRecord.setValue("custrecord_ns_pe_lg_hist_file_name", "El reporte se está generando...");

            return logRecord.save();
        }

        const getVariablesToUseInSearch = (scriptParameters) => {
            let savedSearchId, debitPosition, creditPosition;
            if (scriptParameters.showOpenTrades == "T") {
                savedSearchId = scriptParameters.eeccOnlyOpenSearchId;
                debitPosition = scriptParameters.debitPositionOnlyOpen + 1;
                creditPosition = scriptParameters.creditPositionOnlyOpen + 1;
            } else {
                savedSearchId = scriptParameters.eeccAllSearchId;
                debitPosition = scriptParameters.debitPositionAll + 1;
                creditPosition = scriptParameters.creditPositionAll + 1;
            }
            return { savedSearchId, debitPosition, creditPosition };
        }

        const getEECCCustomerData = (environmentFeatures, scriptParameters) => {
            log.error("getEECCCustomerData", "getEECCCustomerData");
            const { savedSearchId, debitPosition, creditPosition } = getVariablesToUseInSearch(scriptParameters);
            let savedSearch = search.load({ id: savedSearchId });

            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }
            
            // AJUSTE: El filtro de fecha inicial ahora es opcional.
            if (scriptParameters.startDate) {
                let startDateFilter = search.createFilter({
                    name: "trandate",
                    operator: search.Operator.ONORAFTER,
                    values: [scriptParameters.startDate]
                });
                savedSearch.filters.push(startDateFilter);
            }

            // El filtro de fecha final siempre se aplica.
            let statementDateFilter = search.createFilter({
                name: "trandate",
                operator: search.Operator.ONORBEFORE,
                values: [scriptParameters.statementDate]
            });
            savedSearch.filters.push(statementDateFilter);

            if (scriptParameters.finalCustomer) {
                log.error("FILTRO DE IF", scriptParameters.customer);
                let customerFilter = search.createFilter({
                    name: "name",
                    operator: search.Operator.ANYOF,
                    values: [scriptParameters.customer]
                });
                savedSearch.filters.push(customerFilter);

                let finalCustomerFilter = search.createFilter({
                    name: "custbody_ns_end_user_1",
                    operator: search.Operator.ANYOF,
                    values: [scriptParameters.finalCustomer]
                });
                savedSearch.filters.push(finalCustomerFilter);
            } else {
                log.error("FILTRO DE ELSE");
                let customerFilter = search.createFilter({
                    name: "formulatext",
                    operator: search.Operator.IS,
                    formula: `CASE WHEN {custbody_ns_end_user_1.internalid} = ${scriptParameters.customer} OR {name.id} = ${scriptParameters.customer} THEN 1 ELSE 0 END`,
                    values: "1"
                });
                savedSearch.filters.push(customerFilter);
            }

            if (scriptParameters.auxiliaryInternalId) {
                let internalIdFilter = search.createFilter({
                    name: "internalidnumber",
                    operator: search.Operator.GREATERTHAN,
                    values: scriptParameters.auxiliaryInternalId
                });
                savedSearch.filters.push(internalIdFilter);
            }

            let currencyColumn = search.createColumn({
                name: "symbol",
                join: "currency"
            });
            savedSearch.columns.unshift(currencyColumn);

            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let eeccCustomerDataString = "";
            let auxiliaryFileContentSize = 0;
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let previousTransactionId = "";
            let canRecall = false;
            let headerString = getColumnsName(savedSearch.columns);

            for (let i = 0; i < pagedData.pageRanges.length; i++) {
                let page = pagedData.fetch({
                    index: pagedData.pageRanges[i].index
                });

                for (let j = 0; j < page.data.length; j++) {
                    let result = page.data[j];

                    if (previousTransactionId != "" && previousTransactionId != result.id) {
                        canRecall = true;
                        scriptParameters.auxiliaryInternalId = previousTransactionId;
                    } else {
                        canRecall = false;
                        previousTransactionId = result.id;
                    }

                    let rowInString = getRowInString(result, debitPosition, creditPosition);

                    if (canRecall && scriptObject.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                        let auxiliaryFileId = saveAuxiliaryFile(`${EECC_CUSTOMER_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}.txt`, `${headerString}${eeccCustomerDataString}`, scriptParameters.folderId);
                        scriptParameters.eeccAuxiliaryFileId = auxiliaryFileNumber == 0 ? auxiliaryFileId : `${scriptParameters.eeccAuxiliaryFileId}|${auxiliaryFileId}`;
                        auxiliaryFileNumber++;
                        scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                        return;
                    } else {
                        let stringSize = lengthInUtf8Bytes(rowInString);
                        auxiliaryFileContentSize += stringSize;
                        if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
                            log.error("getEECCCustomerData MAX_FILE_SIZE", auxiliaryFileContentSize);

                            let auxiliaryFileId = saveAuxiliaryFile(`${EECC_CUSTOMER_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}.txt`, `${headerString}${eeccCustomerDataString}`, scriptParameters.folderId);
                            scriptParameters.eeccAuxiliaryFileId = auxiliaryFileNumber == 0 ? auxiliaryFileId : `${scriptParameters.eeccAuxiliaryFileId}|${auxiliaryFileId}`;
                            auxiliaryFileNumber++;
                            auxiliaryFileContentSize = stringSize;
                            eeccCustomerDataString = "";
                            scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                        }
                        previousTransactionId = result.id;
                    }
                    eeccCustomerDataString += rowInString;
                }
            }
            scriptParameters.auxiliaryInternalId = '1';
            if (auxiliaryFileContentSize == 0) return;
            let auxiliaryFileId = saveAuxiliaryFile(`${EECC_CUSTOMER_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}.txt`, `${headerString}${eeccCustomerDataString}`, scriptParameters.folderId);
            scriptParameters.eeccAuxiliaryFileId = auxiliaryFileNumber == 0 ? auxiliaryFileId : `${scriptParameters.eeccAuxiliaryFileId}|${auxiliaryFileId}`;
        }

        const getEECCCustomerTemplateFromFileCabinet = (scriptParameters, auxiliaryFieldsForReport) => {
            if (!scriptParameters.eeccAuxiliaryFileId) {
                return []; 
            }
            let fileIdArray = String(scriptParameters.eeccAuxiliaryFileId).split("|");
            let fileContentArray = getFileIdArray(fileIdArray);
            let templateObjectArray = buildTemplateObjectArray(fileContentArray, scriptParameters, auxiliaryFieldsForReport);
            return templateObjectArray;
        }

        const buildTemplateObjectArray = (fileContentArray, scriptParameters, auxiliaryFieldsForReport) => {
            let templateObjectArray = [];
            let header = buildTemplateHeader(scriptParameters, auxiliaryFieldsForReport);
            let auxiliarPenCurrencyData = [];
            let auxiliarUsdCurrencyData = [];
            let columns = [];
            for (let i = 0; i < fileContentArray.length; i++) {
                let fileRowContent = fileContentArray[i].split("\n");
                let columnNameArray = fileRowContent[0].split("|");
                columns = columnNameArray.slice(1, columnNameArray.length);

                for (let j = 1; j < fileRowContent.length; j++) {
                    if (fileRowContent[j].length == 0) continue;
                    let row = fileRowContent[j].split("|");
                    let currencySymbol = row[0];

                    let rowWithoutCurrencySymbol = row.slice(1, row.length);
                    if (currencySymbol == "PEN") {
                        auxiliarPenCurrencyData.push(rowWithoutCurrencySymbol);
                    } else if (currencySymbol == "USD") {
                        auxiliarUsdCurrencyData.push(rowWithoutCurrencySymbol);
                    }
                }
            }

            let penCurrencyDataLength = auxiliarPenCurrencyData.length;
            let usdCurrencyDataLength = auxiliarUsdCurrencyData.length;
            
            let penStartIndex = 0;
            let usdStartIndex = 0;

            while (penStartIndex < penCurrencyDataLength || usdStartIndex < usdCurrencyDataLength) {
                let body = {
                    columns,
                    penCurrencyData: [],
                    usdCurrencyData: []
                };
                let totalFileSize = 0;
                for (let i = penStartIndex; i < penCurrencyDataLength; i++) {
                    body.penCurrencyData.push(auxiliarPenCurrencyData[i]);
                    totalFileSize += lengthInUtf8Bytes(auxiliarPenCurrencyData[i].join(""));
                    penStartIndex = i + 1;
                    if (totalFileSize > MAX_XLS_FILE_SIZE) break;
                }
                if (totalFileSize < MAX_XLS_FILE_SIZE) {
                    for (let i = usdStartIndex; i < usdCurrencyDataLength; i++) {
                        body.usdCurrencyData.push(auxiliarUsdCurrencyData[i]);
                        totalFileSize += lengthInUtf8Bytes(auxiliarUsdCurrencyData[i].join(""));
                        usdStartIndex = i + 1;
                        if (totalFileSize > MAX_XLS_FILE_SIZE) break;
                    }
                }
                templateObjectArray.push(buildTemplateObject(header, body));
            }

            return templateObjectArray;
        }

        const buildTemplateObject = (header, body) => {
            return { header, body };
        }

        const buildTemplateHeader = (scriptParameters, auxiliaryFieldsForReport) => {
            return {
                title: "NuFocus Estado de Cuenta",
                customer: auxiliaryFieldsForReport.customer.name,
                finalCustomer: auxiliaryFieldsForReport.finalCustomer.name,
                subsidiary: auxiliaryFieldsForReport.subsidiary.name,
                showOpenTrades: scriptParameters.showOpenTrades == "T" ? "Si" : "No",
                startDate: auxiliaryFieldsForReport.period.startDate,
                statementDate: auxiliaryFieldsForReport.period.statementDate
            }
        }

        const generateXLSFiles = (templateObjectArray, scriptParameters, auxiliaryFieldsForReport, environmentFeatures) => {
            let isFirstFile = true;
            for (let i = 0; i < templateObjectArray.length; i++) {
                let render_outpuFile = RenderTemplate.createFileRender(templateObjectArray[i], FTL_TEMPLATE_NAME);
                saveFile(render_outpuFile, scriptParameters, auxiliaryFieldsForReport, isFirstFile, environmentFeatures.hasSubsidiaries, i);
                isFirstFile = false;
            }
        }

        const getFileIdArray = (fileIdArray) => {
            let fileContentArray = [];
            for (let i = 0; i < fileIdArray.length; i++) {
                if (!fileIdArray[i]) continue;
                let loadedFile = file.load({
                    id: fileIdArray[i]
                });
                fileContentArray.push(loadedFile.getContents());
            }
            return fileContentArray;
        }

        const saveAuxiliaryFile = (name, contents, folderId) => {
            let auxiliaryFile = file.create({
                name: name,
                fileType: file.Type.PLAINTEXT,
                contents: contents,
                encoding: file.Encoding.UTF8,
                folder: folderId,
                isOnline: true
            });
            return auxiliaryFile.save();
        }

        const executeScriptRecall = (scriptParameters) => {
            log.error("executeScriptRecall", "executeScriptRecall");
            let params = {}

            params["custscript_ns_pe_rpt_acc_rec_subsidiary"] = scriptParameters.subsidiaryId;
            params["custscript_ns_pe_rpt_acc_rec_customer"] = scriptParameters.customer;
            if (scriptParameters.finalCustomer) params["custscript_ns_pe_rpt_acc_rec_final_cust"] = scriptParameters.finalCustomer;
            params["custscript_ns_pe_rpt_acc_rec_state_date"] = scriptParameters.statementDate;
            
            // Mantener la propagación en caso de que esté vacío
            if (scriptParameters.startDate) {
                params["custscript_ns_pe_rpt_acc_rec_start_date"] = scriptParameters.startDate;
            }
            
            params["custscript_ns_pe_rpt_acc_rec_log_id"] = scriptParameters.logRecordId;
            params["custscript_ns_pe_rpt_acc_rec_open_trades"] = scriptParameters.showOpenTrades;
            params["custscript_ns_pe_rpt_acc_rec_reportid"] = scriptParameters.reportId;
            if (scriptParameters.eeccAuxiliaryFileId) {
                params["custscript_ns_pe_rpt_acc_rec_aux_file_id"] = scriptParameters.eeccAuxiliaryFileId;
            }
            params["custscript_ns_pe_rpt_acc_rec_aux_file_nu"] = scriptParameters.auxiliaryFileNumber;
            if (scriptParameters.auxiliaryInternalId) {
                params["custscript_ns_pe_rpt_acc_rec_aux_int_fid"] = scriptParameters.auxiliaryInternalId;
            }

            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_pe_reporte_cxc_21',
                deploymentId: 'customdeploy_ns_pe_reporte_cxc_21',
                params: params
            });
            scheduledTask.submit();
        }

        const getColumnsName = (searchColumnsArray) => {
            let header = "";
            for (let i = 0; i < searchColumnsArray.length; i++) {
                let columnName = searchColumnsArray[i].label || searchColumnsArray[i].name;
                header += `${columnName}|`;
            }
            header += "Total\n";
            return header;
        }

        const getRowInString = (searchResult, debitPosition, creditPosition) => {
            let columns = searchResult.columns;
            let rowString = "";
            for (let i = 0; i < columns.length; i++) {
                let value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                rowString += `${value}|`;
            }
            let totalColumn = Number(searchResult.getValue(columns[debitPosition])) - Number(searchResult.getValue(columns[creditPosition]));
            rowString += `${totalColumn}\n`;
            return rowString;
        }

        const saveFile = (fileContent, scriptParameters, auxiliaryFieldsForReport, isFirstFile, hasSubsidiariesFeature, auxiliaryFileNumber) => {
            let fileName = getFileName(auxiliaryFieldsForReport, auxiliaryFileNumber);

            let contentExcelReport = encodeString(fileContent);
            let excelCreated = file.create({
                name: fileName,
                fileType: file.Type.EXCEL,
                contents: contentExcelReport,
                folder: scriptParameters.folderId
            });
            let fileId = excelCreated.save();
            let loadedFile = file.load({ id: fileId });
            let logRecordId = isFirstFile ? scriptParameters.logRecordId : createLogRecord(scriptParameters, hasSubsidiariesFeature);

            record.submitFields({
                type: "customrecord_ns_pe_log_history",
                id: logRecordId,
                values: {
                    custrecord_ns_pe_lg_hist_file_url: `${loadedFile.url}`,
                    custrecord_ns_pe_lg_hist_status: 'Generado',
                    custrecord_ns_pe_lg_hist_file_name: fileName,
                }
            });
        }

        const getFileName = (auxiliaryFieldsForReport, fileNumber) => {
            let index = fileNumber == 0 ? "" : `_${fileNumber}`;
            return `EECC${auxiliaryFieldsForReport.customer.name}${auxiliaryFieldsForReport.finalCustomer.name}${auxiliaryFieldsForReport.period.startDate}${auxiliaryFieldsForReport.period.statementDate}${index}.xls`;
        }

        const encodeString = (stringInput) => {
            try {
                let hexEncodedString = encode.convert({
                    string: stringInput,
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                });
                return hexEncodedString;
            } catch (error) {
                log.error("encodeString", error.valueOf().toString());
            }
        }

        const getDateFormat = (dateInString) => {
            // AJUSTE: Prevenimos excepciones de N/format devolviendo vacío si no hay fecha.
            if (!dateInString) return ""; 
            try {
                let dateObject = format.parse({
                    type: format.Type.DATE,
                    value: dateInString
                });
                let year = dateObject.getFullYear();
                let month = ('0' + (dateObject.getMonth() + 1)).slice(-2);
                let date = ('0' + (dateObject.getDate())).slice(-2);
                return `${date}/${month}/${year}`;
            } catch (error) {
                log.error("An error was found in [getDateFormat]", error);
            }
        }

        const lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }

        return { execute };
    }
);