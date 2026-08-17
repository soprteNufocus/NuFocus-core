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
        const SHOW_MULTIBOOKNAME = true;

        const execute = (context) => {
            try {
                let environmentFeatures = getEnviromentFeatures();
                log.debug('environmentFeatures', environmentFeatures)
                let scriptParameters = getScriptParameters(environmentFeatures);
				
				log.debug("scriptParameters", scriptParameters);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                // log.debug("getAuxiliaryRecords", auxiliaryRecords);
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
                getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_cc_subsidiary_schdl");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_cc_period_schdl");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_cc_format_schdl");
            scriptParameters.accbook = currentScript.getParameter("custscript_ns_ple_cc_accbook");
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_cc_auxfilenumb_schdl"));
            scriptParameters.auxiliaryInternalId = currentScript.getParameter("custscript_ns_ple_cc_auxintid_schdl");
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_cc_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            // log.debug("scriptParameters", scriptParameters);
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
            // log.debug('Periodo',auxiliaryFields.period);
            var accbook = scriptParameters.accbook;
            if (accbook != null && accbook != 'null' && accbook != '') {
              auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
            } else {
              auxiliaryFields.multibookname = ''
            }

            return auxiliaryFields;
        }

        const getMultibookName = (InternalId) =>{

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
            accountingBookSearch.run().each(function(result){
                    bookName = result.getValue('name');
                    // log.debug('bookName1', bookName)
                    return true
                });
            
            // log.debug('bookName2', bookName)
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
            // log.debug("periodSearch.startdate",periodSearch.startdate);
            // log.debug("Periodo Completo",periodRecord);
            return periodRecord;
        }

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let savedSearch = search.load({ id: "customsearch_ns_pe_costo_10_4" });    // PREGUNTAR:   Id es correcto? Es el mismo del Suitelet?
			
            // log.debug('environmentFeatures',environmentFeatures);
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
                savedSearch.columns[7] = suiteTaxDocumentNumberColumn;
            }
            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let headerString = getHeader(scriptParameters.format);

            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let separator = scriptParameters.format == "txt" ? "," : "|";
            let transactionDataString = "";
            let auxiliaryFileContentSize = 0;

            let lastInternalId = "";
            let json = {};
            log.debug('pagedData', pagedData)
            //log.debug('Valor de PagedData',pagedData);
            for (let i = 0; i < pagedData.pageRanges.length; i++) {

                if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    let page = pagedData.fetch({
                        index: pagedData.pageRanges[i].index
                    });

                    for (let j = 0; j < page.data.length; j++) {
                        
                        // log.debug("Valor result if",result);
                        let currentInternalId = result.getValue(result.columns[1]);
                        if (lastInternalId == currentInternalId) {
                            // log.debug("if",'if');
                            // log.debug("json",json[currentInternalId]);
                            let rowInString = getRowInString(result, separator, json[currentInternalId]);
                            transactionDataString += rowInString;
                        } else {
                            // log.debug("else",'else');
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
                        let rowIndex = j + (pagedData.pageRanges[i].index * MAX_PAGINATION_SIZE) + 1;
                        if(result.getValue(result.columns[0]) != ''){
							let currentInternalId = j;
							
							///Periodo del filtro                            
							let _pyearfiltro = auxiliaryRecords.period.endDate.substr(6,4);

							///Periodo de cada registro
							let pyearregistro = result.getValue(result.columns[0]).substr(0,4);
							let pperiodoregistro = pyearregistro;
							
							log.debug("Valor Filtro: " + _pyearfiltro + "Campo Registro: " + pperiodoregistro);	
							
                            if (json[currentInternalId] === undefined) {								
								///log.debug("Valor Filtro: " + _pyearfiltro + "Campo Registro: " + pperiodoregistro);	
                                json[currentInternalId] = {};
                                json[currentInternalId].periodo = result.getValue(result.columns[0]) + '0000';
								json[currentInternalId].numcorr = result.getValue(result.columns[1]);
								json[currentInternalId].codundoper = result.getValue(result.columns[2]).substr(0,23);
								json[currentInternalId].desundoper = result.getValue(result.columns[3]).substr(0,99);
								json[currentInternalId].codcentrocosto = result.getValue(result.columns[4]).substr(0,23);
								json[currentInternalId].descentrocosto = result.getValue(result.columns[5]).substr(0,99);
								json[currentInternalId].estado =  _pyearfiltro == pperiodoregistro ? 1 : 9;
                            }
							
                            let rowInString = getRowInString(result, separator, json[currentInternalId],rowIndex - 1);
                            transactionDataString += rowInString;
                            let stringSize = lengthInUtf8Bytes(rowInString);
                            auxiliaryFileContentSize += stringSize;

                            if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
                                //log.error("getTransactionData MAX_FILE_SIZE", auxiliaryFileContentSize);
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
            }
            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const getRowInString = (searchResult, separator, json,rowIndex) => {
            let columns = searchResult.columns;
            // log.debug("json",json);
            // log.debug('Columnas',columns);
            let rowString = "";
			let { periodo, numcorr, codundoper, desundoper, codcentrocosto, descentrocosto, estado } = json;
			
            let value = "";
            for (let i = 0; i < columns.length; i++) {
                value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                if (i == 0) value = periodo;
				if (i == 1) value = rowIndex + 1;
				if (i == 2) value = codundoper == '- None -' ? '' : codundoper;
				if (i == 3) value = desundoper == '- None -' ? '' : desundoper;
				if (i == 4) value = codcentrocosto == '- None -' ? '' : codcentrocosto;
				if (i == 5) value = descentrocosto == '- None -' ? '' : descentrocosto;
				//if (i == 6) value = estado;
                if (i == 6){
                    if(value.length > 1){
                        value = value.substring(0, 1);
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

            params["custscript_ns_ple_cc_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_cc_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_cc_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_cc_accbook"] = scriptParameters.accbook;


            //log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_ple_reg_costos_cc_schdl_',
                deploymentId: 'customdeploy_ns_ple_reg_costos_cc_schdl_',
                params: params
            });
            scheduledTask.submit();
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
			return "Periodo, Numero correlativo, Codigo Unidad Operacion, Descripcion Unidad Operacion, Codigo Centro Costo, Descripcion Centro Costo, Estado\n";
        }

        const saveFile = (fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize) => {
            let fileName = getFileName(auxiliaryRecords, auxiliaryFileNumber, auxiliaryFileContentSize);
            fileName = scriptParameters.format == "CSV" ? `${fileName}.csv` : `${fileName}.txt`;
            let fileType = scriptParameters.format == "CSV" ? file.Type.CSV : file.Type.PLAINTEXT;
            let createdFile = createFile(fileName, fileType, fileContent, file.Encoding.UTF8, scriptParameters.folderId)
            let fileId = createdFile.save();
            let loadedFile = file.load({ id: fileId });
            let logRecordId = auxiliaryFileNumber == 0 ? scriptParameters.logRecordId : createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
            //log.error("saveFile", fileName);
            updateLogRecord(logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords);
        }

        const getFileName = (auxiliaryRecords, fileNumber, auxiliaryFileContentSize) => {
            let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}0000100400001${withData}11_${fileNumber}`;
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

        const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let values = {}
            if (environmentFeatures.hasSubsidiaries) {
                values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId
            }
            values.custrecord_ns_report_log = fileName;
            values.custrecord_ns_status_log = 'Generated';
            values.custrecord_ns_book_log = 'Libro Costos 10.4';
            if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
                values.custrecord_ns_book_log += ' - ' + auxiliaryRecords.multibookname
            }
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
            //logRecord.setValue("custrecord_ns_book_log", "Registro de Costos - Centro de Costos 10.4");
            var reportName = 'Libro Costos 10.4';
            if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
                reportName += ' - ' + auxiliaryRecords.multibookname
                // log.debug('name', nametemp)
            }
            logRecord.setValue("custrecord_ns_book_log", reportName);
            logRecord.setValue("custrecord_ns_periodo_log", auxiliaryRecords.period.periodIdForLog);
            return logRecord.save();
        }

        function getPeriodForLog(periodEndDate) {
            //log.error("periodEndDate", periodEndDate);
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
            //log.error("periodId", periodId);
            return periodId;
        }

        return {
            execute
        }
    }
);