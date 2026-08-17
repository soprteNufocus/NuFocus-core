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
                let scriptParameters = getScriptParameters(environmentFeatures);
                //var accounts = ['50'];
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                //var accountIds = findAccountsByMultipleAccounts(accounts, scriptParameters.subsidiaryId, scriptParameters.context);
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
                getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_pa_3162_subs");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_pa_3162_period");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_pa_3162_formato");
            //scriptParameters.accbook = currentScript.getParameter("custscript_ns_ple_pa_3162_accbook");
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_3162_auxfilenumb_schdl"));
            scriptParameters.auxiliaryInternalId = currentScript.getParameter("custscript_ns_ple_3162_auxintid_schdl");
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_3162_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            //scriptParameters.context = currentScript.getParameter("custscript_ns_ple_3162_context");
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

            // features.isMultibookingEnabled = runtime.isFeatureInEffect({
            //     feature: "MULTIBOOK"
            // });
            return features;
        }

        const getAuxiliaryRecords = (environmentFeatures, scriptParameters) => {
            let auxiliaryFields = {};

            auxiliaryFields.subsidiary = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, environmentFeatures.hasSuiteTax, scriptParameters.subsidiaryId);

            auxiliaryFields.period = getPeriodRecord(scriptParameters.periodId);
            //auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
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

        /* const getMultibookName = (InternalId) =>{
            // accountSearch.run().each(function(result){
            //     var accountId = result.getValue('internalid');
            //     accountsIds.push(accountId);
            //     return true
            // });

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
            
            log.debug('bookName2', bookName)
            // log.debug('searchResults', searchResults)
            return bookName
        } */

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
                log.error("periodId", periodRecord.periodIdForLog);
            } catch (error) {
                log.error("An error was found in [getPeriodRecord]", error);
            }

            return periodRecord;
        }

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords) => {
            //let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_3162_pa" });    // PREGUNTAR:   Id es correcto? Es el mismo del Suitelet?
            /*
            var filter = search.createFilter({
                name: 'formula(text)',
                formula:'{custrecord_ns_ple_reg_acc_period.enddate}',
                operator: 'onorbefore',
                values: auxiliaryRecords.period.endDate // Reemplaza 'your_filter_date' con la fecha para filtrar
            });

            // Agregar el filtro al search
            savedSearch.filters.push(filter);*/

            //log.error('auxiliaryRecords.period.endDate',auxiliaryRecords.period.endDate);

            var savedSearch = search.create({
                type: "customrecord_ns_ple_registro_accionistas",
                filters: [
                    ['formuladate:{custrecord_ns_ple_reg_acc_period.enddate}', 'onorbefore', auxiliaryRecords.period.endDate]
                ],
                columns:
                [
                   search.createColumn({
                      name: "formuladate",
                      formula: "{custrecord_ns_ple_reg_acc_period.enddate}"//,
                      //label: "Formula (Date)"
                   }),
                   search.createColumn({
                    name: "internalid",
                    //label: "Formula (Date)"
                 }),
                   search.createColumn({
                      name: "custrecord_ns__type_doc_id",
                      join: "CUSTRECORD_NS_PLE_REG_ACC_TIPO_DOC"//,
                     // label: "Tipo Documento"
                   }),
                   search.createColumn({name: "custrecord_ns_ple_reg_acc_nro_doc", label: "Numero de Documento"}),
                   search.createColumn({
                      name: "custrecord_ns_anx16_numero",
                      join: "CUSTRECORD_NS_PLE_REG_ACC_COD_TIPO_ACC"//,
                      //label: "Numero"
                   }),
                   search.createColumn({name: "custrecord_ns_ple_reg_acc_nombr_rs", label: "Apellidos y Nombres - Razon Social"}),
                   search.createColumn({name: "custrecord_ns_ple_reg_acc_nro_acc", label: "Nro. de acciones"}),
                   search.createColumn({name: "custrecord_ns_ple_reg_acc_porc_acc", label: "Porcentaje total de acciones"}),
                   search.createColumn({name: "custrecord_ns_ple_reg_acc_accion", label: "Accionista"}),
                   search.createColumn({name: "custrecord_ns_ple_reg_acc_subs", label: "Subsidiaria"}),
                ]
             });



            /*
            let savedSearch = search.create({ 
                type: "customrecord_ns_ple_registro_accionistas" ,
                filters: [
                    ['formuladate:{custrecord_ns_ple_reg_acc_period.enddate}', 'onorbefore', auxiliaryRecords.period.endDate]
                ],
                columns: [
                    ''
                ]

            });
            */

            log.error('subsidiaryIdg', scriptParameters.subsidiaryId);

            if(environmentFeatures.hasSubsidiaries){
                 let subsidiaryFilter = search.createFilter({
                     name: "custrecord_ns_ple_reg_acc_subs",
                     operator: search.Operator.ANYOF,
                     values: scriptParameters.subsidiaryId
                 });
                 savedSearch.filters.push(subsidiaryFilter);
            }
/*
            log.error('auxiliaryRecords.period.endDate', auxiliaryRecords.period.endDate);
            let endDateFilter = search.createFilter({
                 name: 'formulatext',
                 formula: "{custrecord_ns_ple_reg_acc_period.enddate}",
                 operator: search.Operator.ONORBEFORE,
                 values: auxiliaryRecords.period.endDate
             });
            //savedSearch.filters.push(endDateFilter);
/*
            if (scriptParameters.auxiliaryInternalId) {
                let itemIdFilter = search.createFilter({
                    name: "formulatext",
                    formula: "{item.internalid}",
                    operator: search.Operator.GREATERTHAN,
                    values: scriptParameters.auxiliaryInternalId
                });
                savedSearch.filters.push(itemIdFilter);
            }
            */

            // if (environmentFeatures.isMultibookingEnabled){
            //     var multibookFilter = search.createFilter({
            //         name: 'accountingbook',
            //         join: 'accountingtransaction',
            //         operator: search.Operator.IS,
            //         values: [scriptParameters.accbook]
            //     });
            //     savedSearch.filters.push(multibookFilter);
            // }

            /*if (environmentFeatures.isMultibookingEnabled){
                var formulaText = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
                //CREAR COLUMNAS PARA OBTENER MONTOS
                var reemplaza01Column = search.createColumn({
                    name: 'formulacurrency',
                    summary: 'SUM',
                    formula: "NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)"
                });
                //savedSearch.columns.push(reemplaza09Column);
                savedSearch.columns[1]=reemplaza01Column;

                var reemplaza02Column = search.createColumn({
                    name: 'formulacurrency',
                    summary: 'SUM',
                    formula: "NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)"
                });
                //savedSearch.columns.push(reemplaza09Column);
                savedSearch.columns[2]=reemplaza02Column;
                log.debug('reemplaza columna', true);
            }
            else{
                var formulaText = "CASE WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
                

            }

            // Crea una expresión de filtro basada en la fórmula
            var formulaFilter = search.createFilter({
                name: 'formulatext',
                operator: search.Operator.IS,
                values: [1], 
                formula: formulaText
            });

            log.debug('formulaText', formulaText);

            // Agrega la expresión de filtro al search
            savedSearch.filters.push(formulaFilter);*/

            // if (environmentFeatures.hasSuiteTax) {
            //     let suiteTaxDocumentNumberColumn = search.createColumn({
            //         name: "formulatext",
            //         summary: "GROUP",
            //         formula: "NVL({vendor.defaulttaxreg},'')"
            //     });
            //     savedSearch.columns[4] = suiteTaxDocumentNumberColumn;
            // }
            
            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let headerString = getHeader(scriptParameters.format);

            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let separator = scriptParameters.format == "txt" ? "," : "|";
            let transactionDataString = "";
            let auxiliaryFileContentSize = 0;

            let lastInternalId = "";
            let json = {};
            //log.debug('Valor de PagedData',pagedData);
            for (let i = 0; i < pagedData.pageRanges.length; i++) {

                if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    let page = pagedData.fetch({
                        index: pagedData.pageRanges[i].index
                    });

                    for (let j = 0; j < page.data.length; j++) {
                        let result = page.data[j];
                        // log.debug("Valor result if",result);
                        let currentInternalId = result.getValue(result.columns[1]);
                        if (lastInternalId == currentInternalId) {
                            // log.debug("if",'if');
                            log.debug("json",json[currentInternalId]);
                            let rowInString = getRowInString(result, separator, json[currentInternalId],auxiliaryRecords.period.periodYear);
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
                        // log.debug('armar json',result);
                        
                            //log.debug("Valor result else",result);
                            let currentInternalId = result.getValue(result.columns[1]);

                            let pyear = result.getValue(result.columns[0]).substr(0,4);
                            let pmonth = result.getValue(result.columns[0]).substr(4,2);
                            let pday = result.getValue(result.columns[0]).substr(6,2);
                            let p = pday+'/' + pmonth + '/' + pyear

                            //if (json[currentInternalId] === undefined) {
                                json[currentInternalId] = {};
                                json[currentInternalId].periodo = result.getValue(result.columns[0]);
                                json[currentInternalId].tipoDoc = result.getValue(result.columns[2]);
                                json[currentInternalId].numDoc = result.getValue(result.columns[3]);
                                json[currentInternalId].numero =  result.getValue(result.columns[4]);
                                json[currentInternalId].apenombres =  result.getValue(result.columns[5]);
                                json[currentInternalId].numAcciones = result.getValue(result.columns[6]);
                                json[currentInternalId].porcentajeTotal = result.getValue(result.columns[7]);
                                json[currentInternalId].accionista = result.getValue(result.columns[8]);
                                json[currentInternalId].state = auxiliaryRecords.period.endDate === p ? 1 : 9;

                                log.error('result', result);
                                
                            //}
                            let rowInString = getRowInString(result, separator, json[currentInternalId],auxiliaryRecords.period.periodYear);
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
           
            saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const getRowInString = (searchResult, separator, json, periodYear) => {
            let columns = searchResult.columns;
            let rowString = "";
            let { periodo, accionista, tipoDoc, numDoc, apenombres, numero, numAcciones, porcentajeTotal, state } = json;
            let estado = '';
            let year;
            for (let i = 0; i < 7; i++) {
                let value = "";
                switch (i) {
                    case 0:
                        if (periodo) {
                            let dateParts = periodo.split('/');
                            if (dateParts.length === 3) {
                                year = parseInt(dateParts[2]);
                                let month = dateParts[1].padStart(2, '0'); // Ensure two digits
                                let day = dateParts[0].padStart(2, '0'); // Ensure two digits
                                value = `${year}${month}${day}`;
                            }
                            if (year === periodYear) {
                                estado = '1';
                            } else {
                                estado = '9';
                            }
                        }
                        break;
                    case 1:
                        value = tipoDoc || '';
                        break;
                    case 2:
                        value = numDoc || '';
                        break;
                    case 3:
                        value = numero || '';
                        break;
                    case 4:
                        value = apenombres || '';
                        break;
                    case 5:
                        value = numAcciones || '';
                        break;
                    case 6:
                        value = porcentajeTotal || '';
                        break;
                }
                rowString += `${value}${separator}`;
            }
        
            
        
            
            log.error('anio', periodYear);
            log.error('estado', estado);
        
            rowString += `${estado}${separator}`;
            return `${rowString.replace(/- None -/g, "")}\n`;
        }
        

        /* const getRowInString = (searchResult, separator,json, periodYear, auxiliaryRecords) => {
            let columns = searchResult.columns;

            let rowString = "";
            let {periodo, accionista,tipoDoc,numDoc,apenombres,numero,numAcciones,porcentajeTotal,state} = json;
            let value = "";
            let estado = '';
            for (let i = 0; i < 8; i++) {
                value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                
                 //if (i == 0) value = periodo;
                 if (i == 0) {
                    let month = '12';
                    let day = '31';
                    let formattedDate = `${periodYear}${month}${day}`;
                    value = `${formattedDate}${value.substring(10)}`;
                }
                 if (i == 1) value = tipoDoc;
                 if (i == 2) value = numDoc;
                 if (i == 3) value = numero;
                 if (i == 4) value = apenombres;
                 if (i == 5) value = numAcciones;
                 if (i == 6) value = porcentajeTotal;
                 if (i == 7) value = accionista;
                 
                rowString += `${value}${separator}`;
            }
            if(periodo === periodYear){
                estado = '1';
             }else {
                estado = '9';
             }
             log.error('periodoo',auxiliaryRecords.period.endDate);
             log.error('anio', periodYear);
             log.error('estado', estado);

            rowString += `${estado}${separator}`; 
            return `${rowString.replace(/- None -/g, "")}\n`;
        } */

        const lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_pa_3162_subs"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_pa_3162_period"] = scriptParameters.periodId;
            params["custscript_ns_ple_pa_3162_formato"] = scriptParameters.format;
            params["custscript_ns_ple_3162_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;
            params["custscript_ns_ple_3162_auxintid_schdl"] = scriptParameters.auxiliaryInternalId;
            params["custscript_ns_ple_3162_logid_schdl"] = scriptParameters.logRecordId;
            params["custscript_ns_filecabinet_id"] = scriptParameters.folderId;
            //params["custscript_ns_ple_pa_3162_accbook"] = scriptParameters.accbook
            //params["custscript_ns_ple_3162_context"] = scriptParameters.context
            
            
            //log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_ple_inv_bal_pa_3162',
                deploymentId: 'customdeploy_ns_ple_inv_bal_pa_3162',
                params: params
            });
            scheduledTask.submit();
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Period, Tipo de Documento de Identidad del accionista o socio, Numero de Documento de Identidad del accionista o socio, Codigo de los tipos de acciones o participaciones, Apellidos y Nombres o Razon Social, Numero de acciones o de participaciones sociales, Porcentaje Total de participacion de acciones o participaciones sociales, Estado\n";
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
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231031602011${withData}11`;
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
            values.custrecord_ns_book_log = 'Libro de Inv. y Bal - Estructura de la Participaciones 3.16.2';
            // if (SHOW_MULTIBOOKNAME) {
            //     log.debug('auxiliaryRecords', auxiliaryRecords)
            //     values.custrecord_ns_book_log += ' - ' + auxiliaryRecords.multibookname
            //     // log.debug('name', nametemp)
            // }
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
            logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Estructura de la Participaciones 3.16.2");
            // var reportName = 'Estructura de la Participación Accionaria o de Participaciones Sociales';
            // if (SHOW_MULTIBOOKNAME) {
            //     log.debug('auxiliaryRecords', auxiliaryRecords)
            //     reportName += ' - ' + auxiliaryRecords.multibookname
            //     // log.debug('name', nametemp)
            // }
            //logRecord.setValue("custrecord_ns_book_log", reportName);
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
            log.error("periodId", periodId);
            return periodId;
        }

        /* function findAccountsByMultipleAccounts(Accounts, subsidiary, context) {
            var accountIds = [];
            
            var accountSearch;
            var accountsStr = "";
            log.debug(accountsStr)

            for (var i = 0; i < Accounts.length; i++) {
                if(i < Accounts.length - 1){
                accountsStr = accountsStr + "'" + Accounts[i] + "', ";
                } 
                else{
                    accountsStr = accountsStr + "'" + Accounts[i] + "'";
                }
            }
            log.debug(accountsStr)
            // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los dos primeros dígitos.
            var formulaTextAccounts='CASE WHEN SUBSTRING({number},1,2) IN ('+ accountsStr + ') THEN 1 ELSE 0 END';

            for (var i = 0; i < Accounts.length; i++) {
                //FILTROS (ORDEN)
                //1. SUBSIDIARIA (SI EXISTE)
                //2. custrecord_ns_localbook 
                //3.1 SI TIENE CONTEXTO, CONTEXTO Y NUMERO LOCALIZADO
                //3.2 NO TIENE CONTEXTO, EL NUMERO DE LA CUENTA

                if (subsidiary!=null)
                {
                    var accountSearch = search.create({
                        type: search.Type.ACCOUNT,
                        filters: [
                            search.createFilter({
                                name: 'subsidiary',
                                operator: search.Operator.ANYOF,
                                values: subsidiary
                            }),
                        search.createFilter({
                                name: 'custrecord_ns_localbook',
                                operator: search.Operator.IS,
                                values: true
                            })
                        ],
                        columns: ['internalid']
                    });
                }
                else
                {
                    var accountSearch = search.create({
                        type: search.Type.ACCOUNT,
                        filters: [
                        search.createFilter({
                                name: 'custrecord_ns_localbook',
                                operator: search.Operator.IS,
                                values: true
                            })
                        ],
                        columns: ['internalid']
                    });
                }

                log.debug('Subsidiary', subsidiary);

                //EVALUAR SI INSTANCIA MANEJA CONTEXTO
                if (context!=null)
                {
                    log.debug('ContextFilter', context);
                    //AGREGAR EL FILTRO DE CONTEXTO
                    
                    var contextFilter = search.createFilter({
                        name: 'accountingcontext',
                        //join: 'accountingtransaction',
                        operator: search.Operator.IS,
                        values: [context]
                    });
                    accountSearch.filters.push(contextFilter);

                    //AGREGA FILTRO DE NUMERO DE CUENTA LOCALIZADO
                    var contextFilter2 = search.createFilter({
                        name: 'localizednumber',
                        operator: search.Operator.STARTSWITH,
                        values: Accounts[i]
                    });
                    accountSearch.filters.push(contextFilter2);

                }
                else
                {
                    var contextFilter2 = search.createFilter({
                        name: 'number',
                        operator: search.Operator.STARTSWITH,
                        values: Accounts[i]
                    });
                    accountSearch.filters.push(contextFilter2);
                }
                
                log.debug("Número de cuenta",Accounts[i]);

                accountSearch.run().each(function(result) {
                    var accountId = result.getValue('internalid');
                    accountIds.push(accountId);
                    return true; // Continúa procesando los resultados.
                });
                log.debug("Cuentas de este número",accountIds);
            }
            log.debug('Texto formula',formulaTextAccounts);

            return accountIds;
        } */



        return {
            execute
        }
    }
);