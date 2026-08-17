/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */

define(["N/search", "N/record", "N/runtime", "N/log", "N/file", "N/task", "N/encode", "N/format", "N/config"],
    function (search, record, runtime, log, file, task, encode, format, config) {

        const MAX_FILE_SIZE = 9400000;
        //const MAX_FILE_SIZE = 20000;

        const INITIAL_BALANCE_AUXILIARY_FILE_NAME = "Initial_Balance_Auxiliary_File";
        const MOVEMENT_AUXILIARY_FILE_NAME = "Movement_Auxiliary_File";

        let execute = (context) => {

            log.error("START: execute", "");
            try {

                var environmentFeatures = getEnviromentFeatures();
                log.error("environmentFeatures", environmentFeatures);
                var scriptParameters = getScriptParameters(environmentFeatures);
                log.error("scriptParameters", scriptParameters);
                var auxiliaryFieldsForReport = getAuxiliaryFields(environmentFeatures, scriptParameters);
                log.error("auxiliaryFieldsForReport", auxiliaryFieldsForReport);

                if (!scriptParameters.initialBalanceAuxiliaryFileId) {
                    log.error("initialBalanceAuxiliaryFileId", scriptParameters.initialBalanceAuxiliaryFileId);
                    getTransactionInitialBalance(auxiliaryFieldsForReport, environmentFeatures, scriptParameters);
                    executeScriptRecall(scriptParameters);
                    return;
                }
                if (!scriptParameters.movementsAuxiliaryFileId || scriptParameters.auxiliaryInternalId != "0") {
                    log.error("movementsAuxiliaryFileId", scriptParameters.movementsAuxiliaryFileId);
                    getTransactionMovements(auxiliaryFieldsForReport, environmentFeatures, scriptParameters);
                    executeScriptRecall(scriptParameters);
                    return;
                }

                var initialBalance = getInititalBalanceFromFileCabinet(scriptParameters.initialBalanceAuxiliaryFileId);
                var movements = getMovementFromFileCabinet(scriptParameters.movementsAuxiliaryFileId);
                var concatenatedArray = getConcatenatedArray(initialBalance, movements);

                if (concatenatedArray.length == 0) {
                    log.error("updateLogRecordToNoData");
                    updateLogRecordToNoData();
                } else {
                    log.error("generateFile");
                    generateFile(scriptParameters, concatenatedArray, auxiliaryFieldsForReport, environmentFeatures.hasSubsidiaries);
                }
            } catch (error) {
                log.error("An error was found in: ", error);
            }
            log.error("END: execute", "");
        }

        let getEnviromentFeatures = () => {
            let features = {};
            features.hasSubsidiaries = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            return features;
        }

        let getScriptParameters = (environmentFeatures) => {
            let scriptObject = runtime.getCurrentScript();
            let scriptParameters = {};
            scriptParameters.subsidiaryId = scriptObject.getParameter("custscript_ns_subsidiary_kardex_rpt_inv");
            scriptParameters.periodId = scriptObject.getParameter("custscript_ns_period_kardex_rpt_inv");
            scriptParameters.format = scriptObject.getParameter("custscript_ns_format_kardex_rpt_inv");
            scriptParameters.folderId = scriptObject.getParameter("custscript_ns_filecabinet_id");
            //scriptParameters.kardexType = scriptObject.getParameter("custscript_ns_is_13_1");
            scriptParameters.kardexType = scriptObject.getParameter("custscript_ns_kardex_type");
            scriptParameters.initialBalanceAuxiliaryFileId = scriptObject.getParameter("custscript_ns_ini_bal_aux_file");
            scriptParameters.movementsAuxiliaryFileId = scriptObject.getParameter("custscript_ns_mov_aux_file");
            scriptParameters.logRecordId = scriptObject.getParameter("custscript_ns_log_kardex_rpt_inv");
            scriptParameters.auxiliaryInternalId = scriptObject.getParameter("custscript_ns_aux_internal_id");
            scriptParameters.auxiliaryFileNumber = Number(scriptObject.getParameter("custscript_ns_aux_mov_file_numb"));
            scriptParameters.auxiliaryFileNumber
            // kardexType: 13.1 Kardex Valorizado y 12.1 Kardex de Unidades
            if (!scriptParameters.logRecordId) {
                scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries);
            }
            return scriptParameters;
        }

        let createLogRecord = (scriptParameters, hasSubsidiariesFeature) => {
            let logRecord = record.create({
                type: "customrecord_ns_custrec_gen_logs"
            });

            if (hasSubsidiariesFeature) {
                logRecord.setValue('custrecord_ns_subsidiary_log', scriptParameters.subsidiaryId);
            }
            logRecord.setValue('custrecord_ns_periodo_log', scriptParameters.periodId);
            logRecord.setValue('custrecord_ns_status_log', "Processing...");
            logRecord.setValue('custrecord_ns_report_log', "Processing...");
            logRecord.setValue('custrecord_ns_book_log', "Kardex de Inventario Electronico");

            //TODO: Identificar a que corresponde este campo
            /*if (es_13_1) {
                logRecord.setValue('custrecord_ns_book_log', "Kardex de Inventario Electronico");
            } else {
                logRecord.setValue('custrecord_ns_book_log', "Kardex de Inventario Permanente Unidades Físicas");
            }*/
            return logRecord.save();
            //return 208901;
        }

        let getAuxiliaryFields = (environmentFeatures, scriptParameters) => {
            //log.error("START: getAuxiliaryFields", "");

            let auxiliaryFields = {};

            auxiliaryFields.subsidiaryRecord = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, scriptParameters.subsidiaryId);

            auxiliaryFields.periodRecord = getPeriodRecord(scriptParameters.periodId);

            //log.error("END: getAuxiliaryFields", "");
            return auxiliaryFields;
        }

        let getSubsidiaryRecord = (hasSubsidiariesFeature, subsidiaryId) => {
            //log.error("START: getSubsidiaryRuc", "");

            let subsidiaryRecord = {
                ruc: ""
            };
            try {
                if (hasSubsidiariesFeature) {
                    if (!subsidiaryId) return subsidiaryRecord;
                    let subsidiarySearch = search.lookupFields({
                        type: search.Type.SUBSIDIARY,
                        id: subsidiaryId,
                        columns: ["taxidnum"]
                    });
                    subsidiaryRecord.ruc = subsidiarySearch.taxidnum;
                } else {
                    let company = config.load({
                        type: config.Type.COMPANY_INFORMATION
                    });
                    subsidiaryRecord.ruc = company.getValue("employerid");
                }
            } catch (error) {
                log.error("An error was found in [getSubsidiaryRecord]", error);
            }
            //log.error("END: getSubsidiaryRuc", "");
            return subsidiaryRecord;
        }

        let getPeriodRecord = (periodId) => {
            //log.error("START: getPeriodRecord", "");

            let periodRecord = {
                periodname: "",
                startdate: "",
                enddate: ""
            };
            if (!periodId) return periodRecord;

            periodRecord = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: periodId,
                columns: ['periodname', 'startdate', 'enddate']
            });
            ({ year: periodRecord.year, month: periodRecord.month } = getYearAndMonthPeriod(periodRecord.enddate));
            //log.error("END: getPeriodRecord", "");
            return periodRecord;
        }

        let getYearAndMonthPeriod = (periodEndDate) => {
            //log.error("START: getYearAndMonthPeriod", "");
            try {
                let periodValues = {};
                let periodEndDateObject = format.parse({
                    value: periodEndDate,
                    type: format.Type.DATE
                });
                periodValues.year = periodEndDateObject.getFullYear();
                periodValues.month = ('0' + (periodEndDateObject.getMonth() + 1)).slice(-2);
                return periodValues;
            } catch (error) {
                log.error("An error was found in [getYearAndMonthPeriod]", error);
            }
            //log.error("END: getYearAndMonthPeriod", "");
        }

        let getTransactionInitialBalance = (auxiliaryFieldsForReport, environmentFeatures, scriptParameters) => {
            log.error("START", "getTransactionInitialBalance");
            let savedSearch = search.load({
                id: "customsearch_ns_si_inventory_qty_2_2"
            });

            // Agregar columna y configurar el ordenamiento
            /*
            savedSearch.columns.push(search.createColumn({
                name: "formulatext",
                summary: "GROUP",
                formula: "CASE WHEN NVL({location.custrecord_ns_pe_cod_establ_annex},'0') = '0' THEN '9999' ELSE {location.custrecord_ns_pe_cod_establ_annex} END",
                sort: search.Sort.ASC, // Orden ascendente
                label: "02 Codigo de establecimiento anexo"
            }));*/
            //CONCAT(SUBSTR(CONCAT ('00000000',TO_CHAR({item.internalid}) ),LENGTH( CONCAT ('00000000',TO_CHAR({item.internalid}) ) )-8), CASE WHEN NVL({location.custrecord_ns_pe_cod_establ_annex},'0') = '0' THEN '9999' ELSE SUBSTR(CONCAT('0000000000',{location.custrecord_ns_pe_cod_establ_annex}),LENGTH (CONCAT('0000000000',{location.custrecord_ns_pe_cod_establ_annex}))-10) END)

/*
            savedSearch.columns.push(search.createColumn({
                name: "formulatext",
                summary: "GROUP",
                formula: "{item.custitem_ns_pe_cod_cubso}",
                sort: search.Sort.ASC, // Orden ascendente
                label: "06 Codigo de Existencia CUBSO"
            }));*/

            let startDateFilter = search.createFilter({
                name: 'startdate',
                join: 'accountingperiod',
                operator: search.Operator.BEFORE,
                values: auxiliaryFieldsForReport.periodRecord.startdate
            });
            savedSearch.filters.push(startDateFilter);

            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

             

           

            let pagedData = savedSearch.runPaged({
                pageSize: 1000
            });

            let initialBalanceString = [];
            let auxiliaryFileContentSize = 0;
            let auxiliaryFileNumber = 0;
            pagedData.pageRanges.forEach(pageRange => {
                page = pagedData.fetch({
                    index: pageRange.index
                });
                page.data.forEach(result => {
                    columns = result.columns;
                    let columnArray = [];

                    columnArray[0] = result.getValue(columns[0]);
                    columnArray[1] = result.getValue(columns[1]);
                    columnArray[2] = result.getValue(columns[2]);
                    columnArray[3] = replaceCharacters(result.getValue(columns[3]));
                    columnArray[4] = result.getValue(columns[4]);
                    columnArray[5] = result.getValue(columns[5]);
                    columnArray[6] = replaceCharacters(result.getValue(columns[6]));
                    columnArray[7] = replaceCharacters(result.getValue(columns[7]));
                    columnArray[8] = result.getValue(columns[8]);
                    columnArray[9] = result.getValue(columns[9]);
                    if (parseFloat(result.getValue(columns[10])) >= 0) {
                        columnArray[10] = result.getValue(columns[10]);
                        columnArray[11] = result.getValue(columns[11]);
                        columnArray[12] = result.getValue(columns[12]);
                        columnArray[13] = "0.00";
                        columnArray[14] = "0.00";
                        columnArray[15] = "0.00";
                    } else {
                        columnArray[10] = "0.00";
                        columnArray[11] = "0.00";
                        columnArray[12] = "0.00";
                        columnArray[13] = result.getValue(columns[10]);
                        columnArray[14] = result.getValue(columns[11]);
                        columnArray[15] = result.getValue(columns[12]);
                    }
                    columnArray[16] = result.getValue(columns[13]);

                    rowInString = `${columnArray.join("|")}\r\n`;
                    initialBalanceString += rowInString;
                    auxiliaryFileContentSize += lengthInUtf8Bytes(rowInString);
                    if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
                        log.error("Initial Balance FileSize", auxiliaryFileContentSize);
                        if (auxiliaryFileNumber == 0) {
                            scriptParameters.initialBalanceAuxiliaryFileId = saveAuxiliaryFile(`${INITIAL_BALANCE_AUXILIARY_FILE_NAME}.txt`, initialBalanceString, scriptParameters.folderId);
                        } else {
                            scriptParameters.initialBalanceAuxiliaryFileId += "|" + saveAuxiliaryFile(`${INITIAL_BALANCE_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}.txt`, initialBalanceString, scriptParameters.folderId);
                        }
                        auxiliaryFileNumber++;
                        auxiliaryFileContentSize = 0;
                        initialBalanceString = "";
                    }
                });
            });
            log.error("Initial Balance FileSize", auxiliaryFileContentSize);
          log.error("Initial Balance auxiliaryFileNumber", auxiliaryFileNumber);
            if (auxiliaryFileNumber == 0) {
                scriptParameters.initialBalanceAuxiliaryFileId = saveAuxiliaryFile(INITIAL_BALANCE_AUXILIARY_FILE_NAME, initialBalanceString, scriptParameters.folderId);
            } else {
                scriptParameters.initialBalanceAuxiliaryFileId += "|" + saveAuxiliaryFile(`${INITIAL_BALANCE_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}`, initialBalanceString, scriptParameters.folderId);
            }
            log.error("END", "getTransactionInitialBalance");
            //return initialBalance;
        }

        let getTransactionMovements = (auxiliaryFieldsForReport, environmentFeatures, scriptParameters) => {
            log.error("START", "getTransactionMovements");
            let savedSearch = search.load({
                id: 'customsearch_ns_pe_inventory_movem_2_2_2'
            });

            let periodFilter = search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: scriptParameters.periodId
            });
            savedSearch.filters.push(periodFilter);

            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

            if (scriptParameters.auxiliaryInternalId) {
                let internalIdFilter = search.createFilter({
                    name: 'internalidnumber',
                    operator: search.Operator.GREATERTHAN,
                    values: scriptParameters.auxiliaryInternalId
                });
                savedSearch.filters.push(internalIdFilter);
            }

            let pagedData = savedSearch.runPaged({
                pageSize: 1000
            });

            let movementsString = "";
            let auxiliaryFileContentSize = 0;
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let previousItemID = "";
            let canRecall = false;
            let maximumFilesNumber = auxiliaryFileNumber + 1;

            for (let i = 0; i < pagedData.pageRanges.length; i++) {
                let pageRange = pagedData.pageRanges[i];
                let page = pagedData.fetch({
                    index: pageRange.index
                });

                for (let j = 0; j < page.data.length; j++) {
                    let result = page.data[j];
                    let columns = result.columns;
                    let columnArray = [];

                    //00 Order by
                    columnArray[0] = result.getValue(columns[0]).substr(0, 20);

                    //03 Periodo
                    columnArray[1] = result.getValue(columns[1]);

                    //04 Codigo Unico de Operacion
                    columnArray[2] = result.getValue(columns[2]);

                    //05 Codigo de establecimiento anexo
                    columnArray[3] = result.getValue(columns[3]);

                    //06 Codigo de catalogo
                    columnArray[4] = result.getValue(columns[4]);

                    //07 Tipo de existencia
                    columnArray[5] = result.getValue(columns[5]);

                    //08 Codigo propio de existencia
                    columnArray[6] = result.getValue(columns[6]);

                    //09 Codigo de Existencia CUBSO
                    columnArray[7] = result.getValue(columns[7]);
                    columnArray[8] = result.getValue(columns[8]);
                    columnArray[9] = result.getValue(columns[9]);
                    columnArray[10] = result.getValue(columns[10]);
                    columnArray[11] = result.getValue(columns[11]).substr(0, 20);
                    columnArray[12] = result.getValue(columns[12]);
                    columnArray[13] = replaceCharacters(result.getValue(columns[13]));

                    columnArray[14] = result.getValue(columns[14]);
                    columnArray[15] = result.getValue(columns[15]);
                    columnArray[16] = result.getValue(columns[16]);
                    columnArray[17] = result.getValue(columns[17]);
                    columnArray[18] = result.getValue(columns[18]);
                    columnArray[19] = result.getValue(columns[19]);
                    columnArray[20] = result.getValue(columns[20]);
                    columnArray[21] = result.getValue(columns[21]);
                    columnArray[22] = result.getValue(columns[22]);
                    columnArray[23] = result.getValue(columns[23]);
                    columnArray[24] = result.getValue(columns[24]);
                    columnArray[25] = result.getValue(columns[25]);
                    columnArray[26] = result.getValue(columns[26]);
                    columnArray[27] = result.getValue(columns[2])+result.getValue(columns[5]); //COD ESTABL + COD ARTICULO

                    let rowInString = `${columnArray.join("|")}\r\n`;
                    auxiliaryFileContentSize += lengthInUtf8Bytes(rowInString);
                    if (previousItemID != "" && previousItemID != result.getValue(columns[25])) {
                        canRecall = true;
                        scriptParameters.auxiliaryInternalId = previousItemID;
                    } else {
                        canRecall = false;
                        previousItemID = result.getValue(columns[25]);
                    }

                    if (canRecall && auxiliaryFileContentSize > MAX_FILE_SIZE) {
                        log.error("Movement File Size", auxiliaryFileContentSize);
                        if (auxiliaryFileNumber == 0) {
                            scriptParameters.movementsAuxiliaryFileId = saveAuxiliaryFile(`${MOVEMENT_AUXILIARY_FILE_NAME}.txt`, movementsString, scriptParameters.folderId);
                        } else {
                            scriptParameters.movementsAuxiliaryFileId += "|" + saveAuxiliaryFile(`${MOVEMENT_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}.txt`, movementsString, scriptParameters.folderId);
                        }
                        auxiliaryFileNumber++;
                        auxiliaryFileContentSize = 0;
                        movementsString = "";
                        log.error("Movement File Number", auxiliaryFileNumber);
                        if (auxiliaryFileNumber > maximumFilesNumber) {
                            scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                            return;
                        }
                    } else {
                        previousItemID = result.getValue(columns[25]);
                    }
                    movementsString += rowInString;
                }
            }

            log.error("Movement File Size", auxiliaryFileContentSize);
            if (auxiliaryFileNumber == 0) {
                scriptParameters.movementsAuxiliaryFileId = saveAuxiliaryFile(`${MOVEMENT_AUXILIARY_FILE_NAME}.txt`, movementsString, scriptParameters.folderId);
            } else {
                scriptParameters.movementsAuxiliaryFileId += "|" + saveAuxiliaryFile(`${MOVEMENT_AUXILIARY_FILE_NAME}_${auxiliaryFileNumber}.txt`, movementsString, scriptParameters.folderId);
            }

            log.error("END", "getTransactionMovements");
            scriptParameters.auxiliaryInternalId = "0";
        }

        let convertToDate = (stringDate) => {
            const [day, month, year] = stringDate.split("/");
            return new Date(year, month - 1, day);
        }

        let getConcatenatedArray = (initialBalanceArray, movementsJson) => {

            let arrayConcatenation = [];
            let initialBalanceWithoutMovements = [];
            for (let i = 0; i < initialBalanceArray.length; i++) {
                let itemId =  initialBalanceArray[i][2] + initialBalanceArray[i][6];
                let doesItemIdExistInMovements = movementsJson[itemId] !== undefined;
                if (doesItemIdExistInMovements) {
                    arrayConcatenation.push(initialBalanceArray[i]);
                    movementsJson[itemId].sort((x, y) => {
                        if (convertToDate(x[8]) > convertToDate(y[8])) return 1;
                        if (convertToDate(x[8]) < convertToDate(y[8])) return -1;
                        return 0;
                    });
                    arrayConcatenation = arrayConcatenation.concat(movementsJson[itemId]);
                    delete movementsJson[itemId];
                } else {
                    initialBalanceWithoutMovements.push(initialBalanceArray[i]);
                }
            }

            for (itemId in movementsJson) {
                let newInitialbalanceForMovement = getInitialBalanceForMovement(movementsJson[itemId][0]);
                //let newInitialbalanceForMovement = getInitialBalanceForMovement(movementsJson[itemId][27]);
                arrayConcatenation.push(newInitialbalanceForMovement);
                movementsJson[itemId].sort((x, y) => {
                    if (convertToDate(x[8]) > convertToDate(y[8])) return 1;
                    if (convertToDate(x[8]) < convertToDate(y[8])) return -1;
                    return 0;
                });
                arrayConcatenation = arrayConcatenation.concat(movementsJson[itemId]);
            }

            arrayConcatenation = arrayConcatenation.concat(initialBalanceWithoutMovements);
            return arrayConcatenation;
        }

        let getInitialBalanceForMovement = (movementArray) => {
            let newInitialbalanceForMovement = [];
            
                newInitialbalanceForMovement[0] = movementArray[0];
                newInitialbalanceForMovement[1] = movementArray[6];
                newInitialbalanceForMovement[2] = movementArray[3];
                newInitialbalanceForMovement[3] = movementArray[4];
                newInitialbalanceForMovement[4] = movementArray[5];
                newInitialbalanceForMovement[5] = movementArray[6];
                newInitialbalanceForMovement[6] = movementArray[7];
                newInitialbalanceForMovement[7] = movementArray[13];
                newInitialbalanceForMovement[8] = movementArray[14];
                newInitialbalanceForMovement[9] = movementArray[15];
                newInitialbalanceForMovement[10] = "0.00";
                if (movementArray[16] != 0) {
                    newInitialbalanceForMovement[11] = movementArray[16];
                } else {
                    newInitialbalanceForMovement[11] = movementArray[19];
                }
                if (Number(newInitialbalanceForMovement[11]) < 0) {
                    newInitialbalanceForMovement[11] = 0
                }

                newInitialbalanceForMovement[12] = "0.00";
                newInitialbalanceForMovement[13] = "0.00";
                newInitialbalanceForMovement[14] = "0.00";
                newInitialbalanceForMovement[15] = "0.00";
                newInitialbalanceForMovement[16] = movementArray[24];

            return newInitialbalanceForMovement;
        }

        let executeScriptRecall = (scriptParameters) => {
            log.error("executeScriptRecall", "executeScriptRecall");
            let params = {}
            params["custscript_ns_subsidiary_kardex_rpt_inv"] = scriptParameters.subsidiaryId;
            params["custscript_ns_period_kardex_rpt_inv"] = scriptParameters.periodId;
            params["custscript_ns_format_kardex_rpt_inv"] = scriptParameters.format;
            params["custscript_ns_log_kardex_rpt_inv"] = scriptParameters.logRecordId;
            if (scriptParameters.initialBalanceAuxiliaryFileId)
                params["custscript_ns_ini_bal_aux_file"] = scriptParameters.initialBalanceAuxiliaryFileId;
            if (scriptParameters.movementsAuxiliaryFileId)
                params["custscript_ns_mov_aux_file"] = scriptParameters.movementsAuxiliaryFileId;
            params["custscript_ns_aux_internal_id"] = scriptParameters.auxiliaryInternalId || "";
            params["custscript_ns_aux_mov_file_numb"] = scriptParameters.auxiliaryFileNumber || "";
            log.error("scriptParameters.kardexType",scriptParameters.kardexType);
            params["custscript_ns_kardex_type"] = scriptParameters.kardexType;

            log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_schedule_kardex_repo_21',
                deploymentId: 'customdeploy_ns_schedule_kardex_repo_21',
                params: params
            });
            scheduledTask.submit();
        }

        let saveAuxiliaryFile = (name, contents, folderId) => {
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

        let getFileName = (auxiliaryFieldsForReport) => {
            let GMTtime = calcTime('-6');
            let now = `${GMTtime.getHours().toString()}${GMTtime.getMinutes().toString()}${GMTtime.getSeconds().toString()}`;
            let fileName = `LE${auxiliaryFieldsForReport.subsidiaryRecord.ruc}${auxiliaryFieldsForReport.periodRecord.year}${auxiliaryFieldsForReport.periodRecord.month}00130100001111_${now}`;
            return fileName;
        }

        function calcTime(offset) {
            d = new Date();
            utc = d.getTime() + (d.getTimezoneOffset() * 60000);
            nd = new Date(utc + (3600000 * offset));
            return nd;
        }

        let saveFile = (fileContent, scriptParameters, auxiliaryFieldsForReport, isFirstFile, hasSubsidiariesFeature, auxiliaryFileNumber) => {
            log.error("START", "saveFile " + auxiliaryFileNumber);
            let extensionFile = ".txt";
            if (scriptParameters.format == "CSV") {
                extensionFile = ".csv";
            }
            let fileName = `${getFileName(auxiliaryFieldsForReport)}${auxiliaryFileNumber}${extensionFile}`;

            let finalFile = file.create({
                name: fileName,
                fileType: file.Type.PLAINTEXT,
                contents: fileContent,
                encoding: file.Encoding.UTF8,
                folder: scriptParameters.folderId,
                isOnline: true
            });

            let fileId = finalFile.save();
            let loadedFile = file.load({
                id: fileId
            });
            if (isFirstFile) {
                record.submitFields({
                    type: "customrecord_ns_custrec_gen_logs",
                    id: scriptParameters.logRecordId,
                    values: {
                        custrecord_ns_file_cabinet_log: `${loadedFile.url}&_xd=T`,
                        custrecord_ns_status_log: 'Generated',
                        custrecord_ns_report_log: fileName
                    }
                });
            } else {
                let newLogRecordId = createLogRecord(scriptParameters, hasSubsidiariesFeature);
                log.error("newLogRecordId", newLogRecordId)
                record.submitFields({
                    type: "customrecord_ns_custrec_gen_logs",
                    id: newLogRecordId,
                    values: {
                        custrecord_ns_file_cabinet_log: `${loadedFile.url}&_xd=T`,
                        custrecord_ns_status_log: 'Generated',
                        custrecord_ns_report_log: fileName
                    }
                });
            }
        }

        let getMovementFromFileCabinet = (stringFilesId) => {
            log.error("START", "getMovementFromFileCabinet");
            let fileIdArray = stringFilesId.split("|");
            let fileContentArray = getFileIdArray(fileIdArray);

            let resultJson = {};
            for (let i = 0; i < fileContentArray.length; i++) {
                let fileRowContent = fileContentArray[i].split("\r\n");
                for (let j = 0; j < fileRowContent.length; j++) {
                    if (fileRowContent[j].length == 0) continue;
                    let rowArray = fileRowContent[j].split("|");
                    let itemId = rowArray[6];
                    //let itemId = rowArray[27];
                    if (resultJson[itemId] === undefined) {
                        resultJson[itemId] = [];
                    }
                    resultJson[itemId].push(rowArray);
                }
            }
            log.error("END", "getMovementFromFileCabinet");
            return resultJson;
        }

        let getInititalBalanceFromFileCabinet = (stringFilesId) => {
            log.error("START", "getInititalBalanceFromFileCabinet");
            let fileIdArray = stringFilesId.split("|");
            let fileContentArray = getFileIdArray(fileIdArray);

            let resultArray = [];
            for (let i = 0; i < fileContentArray.length; i++) {
                let fileRowContent = fileContentArray[i].split("\r\n");
                for (let j = 0; j < fileRowContent.length; j++) {
                    if (fileRowContent[j].length == 0) continue;
                    resultArray.push(fileRowContent[j].split("|"));
                }
            }
            log.error("END", "getInititalBalanceFromFileCabinet");
            return resultArray;
        }

        let getFileIdArray = (fileIdArray) => {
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

        let updateLogRecordToNoData = (logRecordId) => {
            record.submitFields({
                type: "customrecord_ns_custrec_gen_logs",
                id: logRecordId,
                values: {
                    custrecord_ns_report_log: 'No hay datos para estos filtros.'
                }
            });
        }

        let getHeaderForCsvFile = (kardexType) => {
            let strTituloReporte = "";
            if (kardexType == "T") {
                strTituloReporte += "Periodo,Codigo Unico de la Operacion,Numero correlativo,Codigo de establecimiento,Codigo del catalogo,";
                strTituloReporte += "Tipo de existencia,Codigo propio de la existencia,Codigo de catalogo utilizado,Codigo de la existencia,Fecha de emision del documento de traslado,";
                strTituloReporte += "Tipo del documento de traslado,Numero de serie del documento de traslado, Numero del documento de traslado,";
                strTituloReporte += "Tipo de operacion efectuada, Descripcion de la existencia,Codigo de la unidad de medida,Codigo del Metodo de valuacion de existencias aplicado,";
                strTituloReporte += "Cantidad de unidades fisicas del bien ingresado,Costo unitario del bien ingresado,Costo total del bien ingresado,";
                strTituloReporte += "Cantidad de unidades fisicas del bien retirado,Costo unitario del bien retirado,Costo total del bien retirado,";
                strTituloReporte += "Cantidad de unidades fisicas del saldo final,Costo unitario del saldo final,Costo total del saldo final,";
                strTituloReporte += "Indica el estado de la operacion,Campos de libre utilizacion\r\n";
            } else {
                strTituloReporte += "Periodo,Codigo Unico de la Operacion,Numero correlativo,Codigo de establecimiento,Codigo del catalogo,";
                strTituloReporte += "Tipo de existencia,Codigo propio de la existencia,Codigo de catalogo utilizado,Codigo de la existencia,Fecha de emision del documento de traslado,";
                strTituloReporte += "Tipo del documento de traslado,Numero de serie del documento de traslado, Numero del documento de traslado,";
                strTituloReporte += "Tipo de operacion efectuada, Descripcion de la existencia,Codigo de la unidad de medida,Codigo del Metodo de valuacion de existencias aplicado,";
                strTituloReporte += "Cantidad de unidades fisicas del bien ingresado,";
                strTituloReporte += "Cantidad de unidades fisicas del bien retirado,";
                strTituloReporte += "Cantidad de unidades fisicas del saldo final,";
                strTituloReporte += "Indica el estado de la operacion,Campos de libre utilizacion\r\n";
            }
            return strTituloReporte;
        }

        let generateFile = (scriptParameters, concatenatedArray, auxiliaryFieldsForReport, hasSubsidiariesFeature) => {

            let separator = "|";
            let finalString = "";
            let header = "";
            if (scriptParameters.format == "CSV") {
                separator = ","
                header = getHeaderForCsvFile(scriptParameters.kardexType);
            }
            finalString += header;

            let periodLine = `${auxiliaryFieldsForReport.periodRecord.year}${auxiliaryFieldsForReport.periodRecord.month}00`;
            let endingBalance = 0;
            let finalCost = 0;
            let auxiliaryFileContentSize = 0;
            let isFirstFile = true;
            let auxiliaryFileNumber = 0;
            for (let i = 0; i < concatenatedArray.length; i++) {
                let col1, col2, col3, col4, col5, col6, col7,
                    col8, col9, col10, col11, col12, col13, col14,
                    col15, col16, col17, col18, col19, col20, col21,
                    col22, col23, col24, col25, col26, col27, col28;
                // Saldo Inicial
                if (concatenatedArray[i][26] === undefined) {
                    endingBalance = 0;
                    finalCost = 0;

                    col1 = periodLine;

                    col2 = `SI${parseFloat(concatenatedArray[i][1])}${periodLine}`;

                    col3 = (`M${parseFloat(concatenatedArray[i][1])}${auxiliaryFieldsForReport.periodRecord.year}${auxiliaryFieldsForReport.periodRecord.month}`).substring(0, 10);

                    if (validateStringValue(concatenatedArray[i][2])) {
                        col4 = '9999';
                    } else {
                        col4 = concatenatedArray[i][2];
                    }

                    if (validateStringValue(concatenatedArray[i][3])) {
                        col5 = '9';
                    } else {
                        col5 = concatenatedArray[i][3];
                    }

                    if (validateStringValue(concatenatedArray[i][4])) {
                        col6 = '01';
                    } else {
                        col6 = concatenatedArray[i][4];
                    }

                    col7 = concatenatedArray[i][5].substring(0, 24);

                    col8 = concatenatedArray[i][16].trim();

                    if (validateStringValue(concatenatedArray[i][6])) {
                        col9 = '';
                    } else {
                        col9 = concatenatedArray[i][6];
                    }

                    col10 = `01/${auxiliaryFieldsForReport.periodRecord.month}/${auxiliaryFieldsForReport.periodRecord.year}`;

                    col11 = '00';

                    col12 = '000';

                    col13 = '0';

                    col14 = '99';

                    col15 = validateAccents(concatenatedArray[i][7]).substring(0, 80);

                    col16 = concatenatedArray[i][8];

                    col17 = Number(concatenatedArray[i][9]);

                    if (validateNumericValue(concatenatedArray[i][10])) {
                        col18 = '0.00';
                    } else {
                        col18 = Number(concatenatedArray[i][10]);
                    }

                    if (validateNumericValue(concatenatedArray[i][11])) {
                        col19 = '0.00';
                    } else {
                        col19 = Number(concatenatedArray[i][11]);
                    }

                    if (validateNumericValue(concatenatedArray[i][12])) {
                        col20 = '0.00';
                    } else {
                        col20 = Number(concatenatedArray[i][12]);
                    }

                    if (validateNumericValue(concatenatedArray[i][13])) {
                        col21 = '0.00';
                    } else {
                        col21 = Number(concatenatedArray[i][13]);
                    }

                    if (validateNumericValue(concatenatedArray[i][14])) {
                        col22 = '0.00';
                    } else {
                        col22 = Number(concatenatedArray[i][14]);
                    }

                    if (validateNumericValue(concatenatedArray[i][15])) {
                        col23 = '0.00';
                    } else {
                        col23 = Number(concatenatedArray[i][15]);
                    }
                    col24 = col18 - col21;
                    endingBalance = col24;

                    if (col24 == 0) {
                        col24 = "0.00";
                    }

                    col25 = '0.00';

                    col26 = col20 - col23;
                    finalCost = col26;
                    if (col26 == 0) {
                        col26 = "0.00";
                    }

                    col27 = "1";

                    if (col18 != 0) {
                        col19 = (parseFloat(col20) / parseFloat(col18)).toFixed(2);
                        if (validateNumericValue(col19)) {
                            col19 = '0.00';
                        }
                    }

                    if (col21 != 0) {
                        col22 = (parseFloat(col23) / parseFloat(col21)).toFixed(2);
                        if (validateNumericValue(col22)) {
                            col22 = '0.00';
                        }
                    }

                    if (col24 != 0) {
                        col25 = (parseFloat(col26) / parseFloat(col24)).toFixed(2);
                        if (validateNumericValue(col25)) {
                            col25 = '0.00';
                        }
                    }

                } else {
                    col1 = periodLine;

                    col2 = `${concatenatedArray[i][2]}${concatenatedArray[i][1]}`;

                    col3 = (`M${concatenatedArray[i][2]}${concatenatedArray[i][1]}`).substring(0, 10);

                    col4 = concatenatedArray[i][3];

                    col5 = concatenatedArray[i][4];

                    if (col5 == '' || col5 == null || col5 == 'NaN') {
                        col5 = '9';
                    }

                    col6 = concatenatedArray[i][5];
                    if (col6 == '' || col6 == null || col6 == 'NaN') {
                        col6 = '01';
                    }

                    col7 = concatenatedArray[i][6];
                    if (col7 != '' && col7 != null && col7 != 'NaN') {
                        col7 = col7.substring(0, 24);
                    }

                    col8 = concatenatedArray[i][24].trim();

                    col9 = concatenatedArray[i][7];

                    col10 = concatenatedArray[i][8];

                    if (["01", "02", "03", "04", "05", "06"].indexOf(concatenatedArray[i][12]) >= 0) {
                        col11 = concatenatedArray[i][9];
                    } else {
                        col11 = '00';
                    }

                    col12 = fillTextWithZero(concatenatedArray[i][10], 4);
                    if ((col12 == '' || col12 == null || col12 == 'NaN') && concatenatedArray[i][13] == '99') {
                        col12 = '0000';
                    }

                    col13 = concatenatedArray[i][11]; // Número del documento
                    if (col13 == '' || col13 == null) {
                        col13 = '0';
                    }

                    col14 = concatenatedArray[i][12]; // Tipo de operación 
                    if (col14 == '' || col14 == null) {
                        col14 = '0';
                    }

                    col15 = validateAccents(concatenatedArray[i][13]); //  Codigo de la unidad de medida 
                    if (col15 != '' && col15 != null && col15 != 'NaN' || col15 == 0) {
                        col15 = col15.substr(0, 80);
                    }

                    col16 = concatenatedArray[i][14];

                    col17 = concatenatedArray[i][15];

                    // Kardex - Ingresos
                    col18 = parseFloat(concatenatedArray[i][16]).toFixed(2); // Cantidad de unidades fisicas del bien ingresado 
                    if (col18 == '' || col18 == null || col18 == 'NaN' || col18 == '0') {
                        col18 = '0.00';
                    }

                    col19 = parseFloat(concatenatedArray[i][17]).toFixed(2); // Costo unitario del bien ingresado 
                    if (col19 == '' || col19 == null || col19 == 'NaN' || col19 == '0') {
                        col19 = '0.00';
                    }
                    col20 = parseFloat(concatenatedArray[i][18]).toFixed(2); // Costo total del bien ingresado 
                    if (col20 == '' || col20 == null || col20 == 'NaN' || col20 == '0') {
                        col20 = '0.00';
                    }

                    // Kardex - Salidas
                    col21 = Math.abs(concatenatedArray[i][19]); // Cantidad de unidades fisicas del bien retirado 
                    if (col21 == '' || col21 == null || col21 == 'NaN' || col21 == '0') {
                        col21 = '0.00';
                    }
                    col21 = parseFloat(col21).toFixed(2);

                    col22 = Math.abs(concatenatedArray[i][20]); // Costo unitario del bien retirado 
                    if (col22 == '' || col22 == null || col22 == 'NaN' || col22 == '0') {
                        col22 = '0.00';
                    }
                    col22 = parseFloat(col22).toFixed(2);

                    col23 = Math.abs(concatenatedArray[i][21]); // Costo total del bien retirado 	
                    if (col23 == '' || col23 == null || col23 == 'NaN') {
                        col23 = '0.00';
                    }
                    col23 = parseFloat(col23).toFixed(2);

                    // Kardex - Saldo Final
                    endingBalance = parseFloat(endingBalance) + (parseFloat(col18) - parseFloat(col21)); // Cantidad de unidades fisicas del saldo final

                    col24 = (parseFloat(endingBalance)).toFixed(2);
                    if (col24 == '' || col24 == null || col24 == 'NaN') {
                        col24 = '0.00';
                    }

                    col25 = (parseFloat(concatenatedArray[i][17]) + parseFloat(concatenatedArray[i][20]) / 2).toFixed(2); // Costo unitario del saldo final 
                    if (col25 == '' || col25 == null || col25 == 'NaN') {
                        col25 = '0.00';
                    }

                    finalCost = parseFloat(finalCost) + (parseFloat(col20) - parseFloat(col23)); // Costo total del saldo final

                    col26 = parseFloat(finalCost).toFixed(2);
                    if (col26 == '' || col26 == null || col26 == 'NaN') {
                        col26 = '0.00';
                    }

                    col27 = concatenatedArray[i][22]; // Indica el estado de la operacion  

                    // Calculo del Costo Unitario
                    if (parseFloat(col18) != 0) {
                        col19 = (parseFloat(col20) / parseFloat(col18)).toFixed(2);
                        if (col19 == '' || col19 == null || col19 == 'NaN') {
                            col19 = '0.00';
                        }
                    }
                    if (parseFloat(col21) != 0) {
                        col22 = (parseFloat(col23) / parseFloat(col21)).toFixed(2);
                        if (col22 == '' || col22 == null || col22 == 'NaN') {
                            col22 = '0.00';
                        }
                    }
                    if (parseFloat(col24) != 0) {
                        col25 = (parseFloat(col26) / parseFloat(col24)).toFixed(2);
                        if (col25 == '' || col25 == null || col25 == 'NaN' || col25 < 0) {
                            col25 = '0.00';
                        }
                    }
                    if (parseFloat(col24) == 0 || parseFloat(col26) == 0) {
                        col25 = '0.00';
                    }
                }
                let rowInString = "";

                if (scriptParameters.kardexType == "T") {
                    rowInString += col1 + separator;
                    rowInString += col2 + separator;
                    rowInString += col3 + separator;
                    rowInString += col4 + separator;
                    rowInString += col5 + separator;
                    rowInString += col6 + separator;
                    rowInString += col7 + separator;
                    rowInString += col8 + separator;
                    rowInString += col9 + separator;
                    rowInString += col10 + separator;
                    rowInString += col11 + separator;
                    rowInString += col12 + separator;
                    rowInString += col13 + separator;
                    rowInString += col14 + separator;
                    rowInString += col15 + separator;
                    rowInString += col16 + separator;
                    rowInString += col17 + separator;
                    rowInString += Number(col18) + separator;
                    rowInString += Number(col19).toFixed(2) + separator;
                    rowInString += Number(col20).toFixed(2) + separator;
                    rowInString += Number(col21).toFixed(2) + separator;
                    rowInString += Number(col22).toFixed(2) + separator;
                    rowInString += Number(col23).toFixed(2) + separator;
                    rowInString += Number(col24).toFixed(2) + separator;
                    rowInString += Number(col25).toFixed(2) + separator;
                    rowInString += Number(col26).toFixed(2) + separator;
                    rowInString += col27 + separator;
                    rowInString += '\r\n';
                } else {
                    rowInString += col1 + separator;
                    rowInString += col2 + separator;
                    rowInString += col3 + separator;
                    rowInString += col4 + separator;
                    rowInString += col5 + separator;
                    rowInString += col6 + separator;
                    rowInString += col7 + separator;
                    rowInString += col8 + separator;
                    rowInString += col9 + separator;
                    rowInString += col10 + separator;
                    rowInString += col11 + separator;
                    rowInString += col12 + separator;
                    rowInString += col13 + separator;
                    rowInString += col14 + separator;
                    rowInString += col15 + separator;
                    rowInString += col16 + separator;
                    rowInString += col17 + separator;
                    rowInString += Number(col18).toFixed(2) + separator;
                    rowInString += Number(col21).toFixed(2) + separator;
                    rowInString += Number(col24).toFixed(2) + separator;
                    rowInString += col27 + separator;
                    rowInString += '\r\n';
                }

                finalString += rowInString;
                auxiliaryFileContentSize += lengthInUtf8Bytes(rowInString);
                if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
                    log.error("Final File Size", auxiliaryFileContentSize);
                    saveFile(finalString, scriptParameters, auxiliaryFieldsForReport, isFirstFile, hasSubsidiariesFeature, auxiliaryFileNumber);
                    auxiliaryFileContentSize = 0;
                    finalString = header;
                    isFirstFile = false;
                    auxiliaryFileNumber++;
                }

            }

            saveFile(finalString, scriptParameters, auxiliaryFieldsForReport, isFirstFile, hasSubsidiariesFeature, auxiliaryFileNumber);
        }

        let validateStringValue = (value) => {
            return value == '' || value == null || value == 'NaN' || value == '- None -';
        }

        let validateNumericValue = (value) => {
            return value == '' || value == null || value == 'NaN' || value == '.00' || value == 0;
        }

        let lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }

        let replaceCharacters = (value) => {
            let newValue = value.replace(/&/g, 'y').replace(/º/g, ' ').replace(/%/g, '').replace(/'/g, ' ');
            newValue = newValue.replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u');
            newValue = newValue.replace(/Á/g, 'A').replace(/É/g, 'E').replace(/Í/g, 'I').replace(/Ó/g, 'O').replace(/Ú/g, 'U');
            newValue = newValue.replace(/[(]/g, ' ').replace(/[)]/g, ' ').replace(/[*]/g, '').replace(/[+]/g, '');
            newValue = newValue.replace(/ª/gi, ' ').replace(/,/gi, ' ').replace(/:/gi, ' ').replace(/¨/gi, ' ');
            newValue = newValue.replace(/Ñ/g, 'N').replace(/ñ/g, 'n').replace(/N°/g, 'N');
            newValue = newValue.replace('- None -', '').replace(/\r\n/g, ' ').replace(/ï¿½/g, '').replace(/¨ª/g, ' ');
            newValue = newValue.replace(/\r\n/gi, ' ');
            newValue = newValue.replace('|', ' ');
            newValue = newValue.replace('°', ' ');
            newValue = newValue.replace(/[/]/g, '');
            newValue = newValue.replace(/-/g, ' ').replace('.', ' ')
            return newValue;
        }

        let validateAccents = (value) => {
            let AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—ªº·";
            let RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo--ao.";

            value = value.toString();
            for (let c = 0; c < value.length; c++) {
                for (let special = 0; special < AccChars.length; special++) {
                    if (value.charAt(c) == AccChars.charAt(special)) {
                        value = value.substring(0, c) + RegChars.charAt(special) + value.substring(c + 1, value.length);
                    }
                }
            }
            return value;
        }

        let fillTextWithZero = (value, numberSize) => {
            let repetitionsNumber = numberSize - value.toString().length;
            let zero = "0";
            if (repetitionsNumber < 0) {
                return value;
            }
            return `${zero.repeat(repetitionsNumber)}${value}`;
        }

        return {
            execute
        }
    }
)