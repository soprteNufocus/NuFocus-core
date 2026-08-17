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
                log.error('logRecordId',scriptParameters.logRecordId);
                getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter('custscript_ns_ple_2021_subsidiary_schdl');
            scriptParameters.periodId = currentScript.getParameter('custscript_ns_ple_2021_period_schdl');
            scriptParameters.format = currentScript.getParameter('custscript_ns_ple_2021_format_schdl');
            scriptParameters.page = Number(currentScript.getParameter("custscript_ns_ple_2021_page_schdl"));
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_2021_auxfilenumb_schdl"));
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_2021_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            log.error("scriptParameters", scriptParameters);
            return scriptParameters;
        }

        const createLogRecord = (scriptParameters, hasSubsidiariesFeature, auxiliaryRecords) => {
            let logRecord = record.create({
                type: "customrecord_ns_custrec_gen_logs"
            });
            log.error('logRecord', logRecord);

            if (hasSubsidiariesFeature) {
                logRecord.setValue("custrecord_ns_subsidiary_log", scriptParameters.subsidiaryId);
            }

            logRecord.setValue("custrecord_ns_report_log", "Procesando...");
            logRecord.setValue("custrecord_ns_status_log", "Procesando...");
            logRecord.setValue("custrecord_ns_file_cabinet_log", "");
            logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Detalle Saldo Cuenta 20/21");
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

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Period, Codigo de catalogo, Tipo de existencia, Codigo propio de existencia, Codigo de catalogo (Optativo), Codigo de Existencia CUBSO (optativo), Descripcion de la existencia, Codigo de unidad de medida, Codigo de metodo de valuacion, Cantidad de unidades fisicas, Costo unitario del bien, Costo total del bien, Estado de la operacion\n";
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
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231030700011${withData}11_${fileNumber}`;
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_2021_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_2021_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_2021_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_2021_page_schdl"] = scriptParameters.page;
            params["custscript_ns_ple_2021_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;

            log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_schdl_ple_20_21',
                deploymentId: 'customdeploy_ns_schdl_ple_20_21',
                params: params
            });
            scheduledTask.submit();
        }

        const getPeriodForLog = (periodEndDate) => {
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

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_20_21" });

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
                for (let j = 0; j < page.data.length; j++) {
                    let result = page.data[j];
                    //log.error("result",result);
                    let rowInString = getRowInString(result, separator, auxiliaryRecords.period.periodYear);
                    //log.error("rowInString",rowInString);
                    //log.error("rowInString.length",rowInString.length);
                    if (rowInString.length != 1){
                      transactionDataString += rowInString;
                    }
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
                }
            }
            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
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

        const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures) => {
            let values = {}
            if (environmentFeatures.hasSubsidiaries) {
                values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId
            }
            values.custrecord_ns_report_log = fileName;
            values.custrecord_ns_status_log = 'Generated';
            values.custrecord_ns_book_log = 'Libro de Inv. y Bal - Detalle Saldo Cuenta 20 y Cuenta 21';
            values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;
            return record.submitFields({
                type: "customrecord_ns_custrec_gen_logs",
                id: logRecordId,
                values
            });
        }

        const getRowInString = (searchResult, separator, periodYear) => {
            let columns = searchResult.columns;
            let rowString = "";
           //log.error("searchResult",searchResult);
            for (let i = 0; i < (columns.length-2); i++) {
                let value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                if (i == 0) value = `${periodYear}${value.substring(4, 10)}`;
                if ([10, 11].indexOf(i) >= 0) value = value == '.00' ? '0.00' : value;
                if(i == 11){
                  value = Number.parseFloat(value).toFixed(2);
                }
                if(i == 6){
                  value = value.replace('|', '').replace(/\r/g, ' ').replace(/\n/g, ' ')
                }
                if (i == 9) {
                    value = parseFloat(value);
                    value == '.00' ? '0.00' : value;

                    value = value;
                    if (Number.isInteger(value)) {
                        value = value.toFixed(2);
                    } else {
                        value = parseFloat(value.toFixed(8));
                        var valueString = value.toString();
                        var parts = valueString.split('.');
                        if (parts.length === 2 && parts[1].length > 8) {
                            value = parseFloat(parts[0] + '.' + parts[1].slice(0, 8));
                        }
                    }
                }

                if (i == 10) {
                    var costoUnit = searchResult.getValue(columns[9]);
                    if (Number(costoUnit) == 0) {
                        costoUnit = 1;
                    }
                    var costoTotal = searchResult.getValue(columns[11]);
                    var resultado = costoTotal / costoUnit;
                
                    if (!isNaN(resultado)) {
                        var cantValores = resultado.toString().split('.');
                        
                        if (cantValores.length == 2) {
                            value = parseFloat(resultado).toFixed(2).replace(/\.?0+$/, ''); 
                        } else {
                            value = parseFloat(resultado).toFixed(2); 
                        }
                    } else {
                        value = 0.00;
                    }
                }
                //if (i == 9) {let costoUnit = value;}
                //if (i == 11) {let costoTotal = value;}
                //if(i == 10) value = Number(value);
                /* if(i == 10){
                  var costoUnit = searchResult.getValue(columns[9]);
                  if(Number(costoUnit) == 0 ){
                    costoUnit= 1
                  }
                  var costoTotal = searchResult.getValue(columns[11]);
                  log.debug('COSTOS','costoUnit: '+costoUnit+' costoTotal: '+costoTotal)
                  var resultado = costoTotal/costoUnit;
                  log.debug('resultado','resultado: '+resultado)
                  if(!isNaN(resultado)){
                     var cantValores = resultado.toString().split('.')
                      log.debug('resultado.split','resultado.split: '+resultado)
                      log.debug('resultado.length','resultado.split: '+resultado.length)
                    if(cantValores.length == 2){
                      value = Number.parseFloat(resultado).toFixed(8);
                  }else{
                    value = Number(resultado);
                  }
                }else{
                  value = 0.00;
                }
  
                }  */
                //rowString += `${value}${separator}`;
                var costoTotal = searchResult.getValue(columns[11]);
                if (Number(costoTotal) != 0){
                  rowString += `${value}${separator}`;
                }
            }
            /*for (let i = 0; i < columns.length; i++) {
                let value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                if (i == 0) value = `${periodYear}${value.substring(4, 10)}`;
                if ([10, 11].indexOf(i) >= 0) value = value == '.00' ? '0.00' : value;
                //if (i == 9) {let costoUnit = value;}
                //if (i == 11) {let costoTotal = value;}
                if(i == 10) value = Number(value);
                //if(i == 10) value = Number(costoTotal/costoUnit);
                rowString += `${value}${separator}`;
            }*/
            return `${rowString.replace(/- None -/g, "")}\n`;
        }

        return {
            execute
        }
    }
)