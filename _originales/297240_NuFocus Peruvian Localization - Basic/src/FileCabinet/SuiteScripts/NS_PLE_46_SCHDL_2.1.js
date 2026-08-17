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
              log.debug("Entra", "Entra");
                let environmentFeatures = getEnviromentFeatures();
                log.debug("environmentFeatures", environmentFeatures);
                let scriptParameters = getScriptParameters(environmentFeatures);
                log.debug("scriptParameters", scriptParameters);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                // log.debug("getAuxiliaryRecords", auxiliaryRecords);
                var accounts = ['47', '46'];
                //var accountIds = findAccountsByTwoDigitAccount('46','47');
                //var accountIds = findAccountsByTwoDigitAccount(accounts);
                var accountIds = findAccountsByMultipleAccounts(accounts, scriptParameters.subsidiaryId, scriptParameters.context);
                log.debug('accountIds',accountIds);
                var employeeArray = getEmployeeArray();
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
                let auxiliaryInternalId = getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords, accountIds,employeeArray);

                log.debug('Fin Ejecucion Scheduled 1', scriptParameters);
                log.debug('scriptParameters.auxiliaryInternalId', auxiliaryInternalId);

                //LLAMAR A SCRIPT PARA AGREGAR REGISTROS AP
                //ENVIAR EL ID DE ULTIMO ARCHIVO GENERADO
                //ENVIAR EL ID DEL LOG 
                var scriptTask = task.create({
                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                    scriptId: 'customscript_ns_ple_46_47_schdl_ap',
                    deploymentId: 'customdeploy_ns_ple_46_47_schdl_ap',
                    params: {
                        custscript_ns_ple_46_ap_subsidia: scriptParameters.subsidiaryId,
                        custscript_ns_ple_46_ap_period_sc: scriptParameters.periodId,
                        custscript_ns_ple_46_ap_format_sc: scriptParameters.format,
                        custscript_ns_ple_46_ap_auxfilenu: scriptParameters.auxiliaryFileNumber,
                        custscript_ns_ple_46_ap_auxintid: auxiliaryInternalId,//scriptParameters.auxiliaryInternalId,
                        custscript_ns_ple_46_logid_ap_sch: scriptParameters.logRecordId,
                        custscript_ns_ple_46_acc_ap_book: scriptParameters.accbook,
                        custscript_ns_filecabinet_id:scriptParameters.folderId
                    }
                });

                var scriptTaskId = scriptTask.submit();

                log.debug('Fin Ejecucion Scheduled 1 - END', scriptTaskId);

            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_46_subsidiary_schdl");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_46_period_schdl");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_46_format_schdl");
            scriptParameters.accbook = currentScript.getParameter("custscript_ns_ple_46_acc_book_schdl");
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_46_auxfilenumb_schdl"));
            scriptParameters.auxiliaryInternalId = currentScript.getParameter("custscript_ns_ple_46_auxintid_schdl");
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_46_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            //scriptParameters.context=currentScript.getParameter("custscript_ns_ple_46_contexto_schd");
            scriptParameters.context=currentScript.getParameter("custscript_ns_ple_14_context");
            log.debug("scriptParameters", scriptParameters);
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

            if (scriptParameters.accbook != '' && scriptParameters.accbook != null){
              auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
            } else {
              auxiliaryFields.multibookname = '';
            }
            // log.debug('Periodo',auxiliaryFields.period);
            return auxiliaryFields;
        }

        const getMultibookName = (InternalId) =>{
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

        const getEmployeeArray = () => {
            var employeeArray = []; // Inicializar el arreglo
            var employeeSearchObj = search.create({
                type: "employee",
                filters: [
                    search.createFilter({
                        name: 'isinactive',
                        operator: search.Operator.IS,
                        values: ['F']
                    })
                ],
                columns: [
                    search.createColumn({ name: "internalid", label: "Internal ID" }),
                    search.createColumn({ name: "lastname", label: "Last Name" }),
                    search.createColumn({ name: "firstname", label: "First Name" }),
                    search.createColumn({ name: "custentity_ns_cod_doc_type_iden", label: "NS Code Document Type" }),
                    search.createColumn({ name: "custentity_ns_document_number", label: "NS Document Number" }),
                    search.createColumn({ name: "socialsecuritynumber", label: "Social Security #" }) // Agregar más columnas si es necesario
                ]
            });
            var searchResultCount = employeeSearchObj.runPaged().count;
            log.debug("employeeSearchObj result count", searchResultCount);
            employeeSearchObj.run().each(function (result) {
                var employeeData = {
                    internalid: result.getValue('internalid'),
                    firstname: result.getValue('firstname'),
                    lastname: result.getValue('lastname'),
                    custentity_ns_cod_doc_type_iden: result.getValue('custentity_ns_cod_doc_type_iden'),
                    custentity_ns_document_number: result.getValue('custentity_ns_document_number'),
                    socialsecuritynumber: result.getValue('socialsecuritynumber') // Si se agrega como columna en la búsqueda
                    // Agregar más campos según las columnas que hayas especificado en la búsqueda
                };
                // .run().each tiene un límite de 4,000 resultados
                employeeArray.push(employeeData);
                return true; // Devuelve true para continuar procesando más resultados
            });
            return employeeArray; // Devuelve el arreglo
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

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords, accountIds,employeeArray) => {
            log.error('employeeArray',employeeArray);
            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_46" });    // PREGUNTAR:   Id es correcto? Es el mismo del Suitelet?
             log.debug('environmentFeatures Get Data',environmentFeatures);
             log.debug('auxiliaryRecords Get Data',auxiliaryRecords);
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId!=null) {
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
/*
            //EVALUAR SI INSTANCIA MANEJA CONTEXTO
            if (scriptParameters.context!=null)
            {
                log.debug('ContextFilter',scriptParameters.conext);
                //AGREGAR EL FILTRO DE CONTEXTO
                var conext=scriptParameters.conext;
                var contextFilter = search.createFilter({
                    name: 'accountingcontext',
                    join: 'accountingtransaction',
                    operator: search.Operator.IS,
                    values: [scriptParameters.conext]
                });
                savedSearch.filters.push(contextFilter);

            }
            */

            //FILTRAR POR LIBRO CONTABLE (SI ES MULTIBOOKING)
            //VALIDAR SI ES NECESARIO YA QUE LUEGO SE FILTRARÁ POR ID DE CUENTA CONTABLE

            /* if (environmentFeatures.isMultibookingEnabled){
                var multibookFilter = search.createFilter({
                    name: 'accountingbook',
                    join: 'accountingtransaction',
                    operator: search.Operator.IS,
                    values: [scriptParameters.accbook]
                });
                savedSearch.filters.push(multibookFilter);
            }
       

            //FILTRAR POR CUENTA CONTABLE DEPENDIENDO SI ES ENTORNO MULTIBOOKING
            if (environmentFeatures.isMultibookingEnabled){
                var formulaText = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
                //CREAR COLUMNAS PARA OBTENER MONTOS
                var reemplaza09Column = search.createColumn({
                    name: 'formulacurrency',
                    summary: 'SUM',
                    formula: "NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)"
                });
                //savedSearch.columns.push(reemplaza09Column);
                savedSearch.columns[8]=reemplaza09Column;
                log.debug('reemplaza columna', true);
                //NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)
            }
            else{
                var formulaText = "CASE WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
            }

            // Crea una expresión de filtro basada en la fórmula
            var formulaFilter = search.createFilter({
                name: 'formulatext',
                operator: search.Operator.IS,
                values: '1', 
                formula: formulaText
            });

            log.debug('formulaText', formulaText);

            // Agrega la expresión de filtro al search
            savedSearch.filters.push(formulaFilter); */
            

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
                            //log.debug("json",json[currentInternalId]);
                            let rowInString = getRowInString(result, separator, json[currentInternalId],employeeArray, scriptParameters);
                            transactionDataString += rowInString;
                        } else {
                            // log.debug("else",'else');
                            var auxiliaryInternalId=saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
                            auxiliaryFileNumber++;
                            auxiliaryFileContentSize = 0;
                            transactionDataString = "";
                            if (scriptParameters.auxiliaryInternalId)
                                scriptParameters.auxiliaryInternalId+="|";
                            scriptParameters.auxiliaryInternalId=auxiliaryInternalId;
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
                        if(result.getValue(result.columns[8]) != 0 && result.getValue(result.columns[8]) != '' && result.getValue(result.columns[8]) && '.00'){
                            // log.debug("Valor result else",result);
                            let currentInternalId = result.getValue(result.columns[1]);

                            let pyear = result.getValue(result.columns[0]).substr(0,4);
                            let pmonth = result.getValue(result.columns[0]).substr(4,2);
                            let pday = result.getValue(result.columns[0]).substr(6,2);
                            let p = pday+'/' + pmonth + '/' + pyear

                            if (json[currentInternalId] === undefined) {
                                json[currentInternalId] = {};
                                json[currentInternalId].periodo = result.getValue(result.columns[0]);
                                json[currentInternalId].cuo = result.getValue(result.columns[1]);
                                json[currentInternalId].numcorr = result.getValue(result.columns[2]);
                                json[currentInternalId].documentType = result.getValue(result.columns[3]);
                                //json[currentInternalId].documentType = result.getValue(result.columns[3]) == '- None -' ? '' : result.getValue(result.columns[3]);
                                json[currentInternalId].documentNumber = result.getValue(result.columns[4]);
                                //json[currentInternalId].documentNumber =  environmentFeatures.hasSuiteTax ? (result.getValue(result.columns[10]) == '- None -' ? '' : result.getValue(result.columns[10])) : (result.getValue(result.columns[4]) == '- None -' ? '' : result.getValue(result.columns[4]));
                                json[currentInternalId].fecha = result.getValue(result.columns[5]);
                                json[currentInternalId].razonsoc = scriptParameters.format == 'CSV' ? result.getValue(result.columns[6]).replace(',', ''): result.getValue(result.columns[6]);
                                //json[currentInternalId].razonsoc = result.getValue(result.columns[6]) == '- None -' ? '' : result.getValue(result.columns[6]);
                                json[currentInternalId].cuenta =  result.getValue(result.columns[7]);
                                json[currentInternalId].monto = result.getValue(result.columns[8]);
                                json[currentInternalId].state = auxiliaryRecords.period.endDate == p ? 1 : 9;//result.getValue(result.columns[9]);// 
                                json[currentInternalId].tipoentidad = result.getValue(result.columns[11]);
                                json[currentInternalId].idempleado = result.getValue(result.columns[12]);
                            }
                            let rowInString = getRowInString(result, separator, json[currentInternalId],employeeArray, scriptParameters);
                            transactionDataString += rowInString;
                            let stringSize = lengthInUtf8Bytes(rowInString);
                            auxiliaryFileContentSize += stringSize;

                            if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
                                //log.error("getTransactionData MAX_FILE_SIZE", auxiliaryFileContentSize);
                                var auxiliaryInternalId = saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
                                auxiliaryFileNumber++;
                                auxiliaryFileContentSize = 0;
                                transactionDataString = "";
                                if (scriptParameters.auxiliaryInternalId)
                                    scriptParameters.auxiliaryInternalId+="|";
                                scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
                            }

                            lastInternalId = currentInternalId;
                        }
                    }
                }
            }
            var auxiliaryInternalId = saveFile(`${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);

            if (scriptParameters.auxiliaryInternalId)
                                    scriptParameters.auxiliaryInternalId+="|";
            scriptParameters.auxiliaryInternalId = auxiliaryInternalId;
            scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;

            log.debug('END OF getTransactionData', auxiliaryInternalId + ' ' + scriptParameters.auxiliaryInternalId)

            return auxiliaryInternalId;
        }

        const getRowInString = (searchResult, separator, json,employeeArray, scriptParameters) => {
            let columns = searchResult.columns;
            //log.debug("json",json);
            // log.debug('Columnas',columns);
            let rowString = "";

            let { periodo, cuo, numcorr, documentType, documentNumber, fecha, razonsoc, cuenta, monto, state, tipoentidad, idempleado } = json;
            let value = "";
            let empleado;
            if(tipoentidad === 'Empleado'){
                empleado = employeeArray.find(e => e.internalid === idempleado);
                log.error('empleado', empleado);
                if(empleado){
                    documentType = empleado.custentity_ns_cod_doc_type_iden;
                    documentNumber = empleado.custentity_ns_document_number;
                    razonsoc = empleado.lastname + ', ' + empleado.firstname;
                }
                razonsoc = scriptParameters.format == 'CSV' ? razonsoc.replace(',', ''): razonsoc;
            }else
                empleado = null;
            for (let i = 0; i < 10; i++) {
                value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
                if (i == 0) value = periodo;
                if (i == 1) value = cuo;
                if (i == 2) value = numcorr;
                if(!empleado){
                    if (i == 3) value = documentType == '- None -' ? '' : documentType;
                    if (i == 4) value = documentNumber == '- None -' ? '' : documentNumber;
                    if (i == 5) value = fecha;
                    if (i == 6) value = scriptParameters.format == 'CSV' ? razonsoc.replace(',', ''): razonsoc;
                }else {
                    if (i == 3) value = documentType == '- None -' ? '' : empleado.custentity_ns_cod_doc_type_iden;
                    if (i == 4) value = documentNumber == '- None -' ? '' : empleado.custentity_ns_document_number;
                    if (i == 5) value = fecha;
                    if (i == 6){
                        value = razonsoc == '- None -' ? '' : empleado.lastname + ', ' + empleado.firstname;
                        value = scriptParameters.format == 'CSV' ? value.replace(',', ''): value;
                    } 
                }
                if (i == 7) value = cuenta;
                if ([8].indexOf(i) >= 0) 
                {
                    value = value == '.00' ? '0.00' : value;
                    //value= Math.abs(value);
                    value= parseFloat(value).toFixed(2);
                   
                }
                if (i == 9) value = state;
                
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

            params["custscript_ns_ple_46_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_46_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_46_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_46_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;
            params["custscript_ns_ple_46_auxintid_schdl"] = scriptParameters.auxiliaryInternalId;
            params["custscript_ns_ple_46_logid_schdl"] = scriptParameters.logRecordId;
            params["custscript_ns_filecabinet_id"] = scriptParameters.folderId;
            
            //log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_ple_46_schdl_21',
                deploymentId: 'customdeploy_ns_ple_46_schdl_21',
                params: params
            });
            scheduledTask.submit();
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Period, CUO, Nro. Correlativo, Tipo de Documento identidad, Numero de Documento, Fecha Emision Comprobante, Razon Social, Cuenta, Monto,Estado\n";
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
            //updateLogRecord(logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords);

            return fileId;
        }

        const getFileName = (auxiliaryRecords, fileNumber, auxiliaryFileContentSize) => {
            let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231031300011${withData}11_${fileNumber}`;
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
            values.custrecord_ns_book_log = 'Libro de Inv. y Bal - Detalle 46/47';
            if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
                if (auxiliaryRecords.multibookname != '' && auxiliaryRecords.multibookname != null) {
                  values.custrecord_ns_book_log += ' - ' + auxiliaryRecords.multibookname
                // log.debug('name', nametemp)
                }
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
            //logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Detalle Saldo Cuenta 46");
            var reportName = 'Libro de Inv. y Bal - Detalle 46/47';
            if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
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
/*
        function findAccountsByTwoDigitAccount(accountNumbers) {
            var accountIds = [];
        
            if (accountNumbers && accountNumbers.length > 0) {
                var accountSearch = search.create({
                    type: search.Type.ACCOUNT,
                    filters: [
                        search.createFilter({
                            name: 'number',
                            operator: search.Operator.ANYOF,
                            values: accountNumbers
                        })
                    ]
                });
        
                accountSearch.run().each(function (result) {
                    if (result) {
                        var accountId = result.id;
                        accountIds.push(accountId);
                    }
                    return true;
                });
                
            }
        
            return accountIds;
        }
        */
        
/*
        function findAccountsByTwoDigitAccount(twoDigitAccount) {
            //var accountsString =twoDigitAccount.map(String).join(',')
            var accountsString='';
            for (var i = 0; i < twoDigitAccount.length; i++) {
                accountsString += "'" + twoDigitAccount[i] + "'";
                
                if (i < twoDigitAccount.length - 1) {
                    accountsString += ',';
                }
            }

            log.debug('accountsString',accountsString );
            //var formulaText = "CASE WHEN {account} IN (" + accountsString + ") THEN 1 ELSE 0 END";
            var formulaText = "CASE WHEN SUBSTR({account}, 1, 2) IN (" + accountsString + ") THEN 1 ELSE 0 END";
            var formulaText = "CASE WHEN LEFT({account}, 2) IN ('46', '47') THEN 1 ELSE 0 END";
            var formulaText = "CASE WHEN CONTAINS('46,47', LEFT({account}, 2)) THEN 1 ELSE 0 END";




            log.debug('formulaText', formulaText);

            var accountIds = [];
            
            var formulaFilter = search.createFilter({
                name: 'formulatext',
                operator: search.Operator.IS,
                values: [1], 
                formula: formulaText
            });

            var accountSearch = search.create({
                type: search.Type.ACCOUNT, // Reemplaza con el tipo de registro adecuado.
                //filters: [formulaFilter],
                columns: [search.createColumn({ name: 'internalid' })] // Reemplaza con las columnas que necesites.
            });

            accountSearch.filters.push(formulaFilter);
        
            accountSearch.run().each(function(result) {
                var accountId = result.getValue('internalid');
                accountIds.push(accountId);
                return true; // Continúa procesando los resultados.
            });
            
            return accountIds;
        }
        
*/
        function findAccountsByTwoDigitAccount(twoDigitAccount) {
            var accountIds = [];
            
            // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los dos primeros dígitos.
            //var formulaText='CASE WHEN SUBSTRING({number},1,2) IN (’46’,’47’) THEN 1 ELSE 0 END';

            var accountSearch = search.create({
                type: search.Type.ACCOUNT,
                filters: [
                    search.createFilter({
                        name: 'number',
                        operator: search.Operator.STARTSWITH,
                        values: twoDigitAccount
                    })
                ],
                columns: ['internalid']
            });

            accountSearch.run().each(function(result) {
                var accountId = result.getValue('internalid');
                accountIds.push(accountId);
                return true; // Continúa procesando los resultados.
            });
            
            return accountIds;
        }

        function findAccountsByMultipleAccounts(Accounts, subsidiary, context) {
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
/*
                var accountSearch = search.create({
                    type: search.Type.ACCOUNT,
                    filters: [
                        search.createFilter({
                            name: 'number',
                            operator: search.Operator.STARTSWITH,
                            values: Accounts[i]
                        }),
                       search.createFilter({
                            name: 'custrecord_ns_localbook',
                            operator: search.Operator.IS,
                            values: true
                        })
                    ],
                    columns: ['internalid']
                });
                */
                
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
        }
/*
        function findAccountsByTwoDigitAccount(twoDigitAccount) {
            var accountFilter = createAccountFilter(accountIds);

            var searchObj = search.create({
                type: 'account', // Reemplaza con el tipo de registro adecuado.
                filters: [accountFilter],
                columns: [search.createColumn({ name: 'internalid', label: 'Internal ID' })]
            });
            
            var searchResults = searchObj.run().getRange({ start: 0, end: 1000 });




            }
 
*/
        /*function createAccountFilter(accountIds) {
            // Construir una fórmula que filtre por las cuentas contenidas en accountIds.
            var formula = "CASE WHEN {account.id} IN (";

            for (var i = 0; i < accountIds.length; i++) {
                formula += "'" + accountIds[i] + "'";
                if (i < accountIds.length - 1) {
                    formula += ",";
                }
            }

            formula += ") THEN 1 ELSE 0 END";

            // Crear un filtro de fórmula.
            var formulaFilter = search.createFilter({
                name: 'formulatext',
                operator: 'is',
                values: [formula]
            });

            return formulaFilter;
        }*/


        return {
            execute
        }
    }
);