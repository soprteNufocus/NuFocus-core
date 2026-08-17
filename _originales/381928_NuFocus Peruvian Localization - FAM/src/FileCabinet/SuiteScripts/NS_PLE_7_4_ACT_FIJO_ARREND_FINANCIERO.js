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
                log.debug('Ingreo a Scheduled', environmentFeatures);
                let scriptParameters = getScriptParameters(environmentFeatures);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters,environmentFeatures.hasSubsidiaries,auxiliaryRecords);
                
                var accountactivoFijo = {};
                //let accountactivoFijo = getTransactionInitialData(auxiliaryRecords);
                //log.error('accountactivoFijo', accountactivoFijo);
                getTransactionData(scriptParameters, environmentFeatures,auxiliaryRecords,accountactivoFijo);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter('custscript_ns_ple_74_subsidiary_schdl');
            scriptParameters.periodId = currentScript.getParameter('custscript_ns_ple_74_period_schdl');
            scriptParameters.format = currentScript.getParameter('custscript_ns_ple_74_format_schdl');
            scriptParameters.page = Number(currentScript.getParameter("custscript_ns_ple_74_page_schdl"));
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_74_auxfilenumb_schdl"));
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_74_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            log.debug("scriptParameters", scriptParameters);
            return scriptParameters;
        }

        const createLogRecord = (scriptParameters, hasSubsidiariesFeature,auxiliaryRecords) => {
            let logRecord = record.create({
                type: "customrecord_ns_custrec_gen_logs"
            });

            if (hasSubsidiariesFeature) {
                logRecord.setValue("custrecord_ns_subsidiary_log", scriptParameters.subsidiaryId);
            }

            logRecord.setValue("custrecord_ns_report_log", "Procesando...");
            logRecord.setValue("custrecord_ns_status_log", "Procesando...");
            logRecord.setValue("custrecord_ns_file_cabinet_log", "");
            logRecord.setValue("custrecord_ns_book_log", "Libro de Reg. Activos Fijos - Detalle de los Activos Fijos Bajo la Modalidad de Arrendamiento Financiero");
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
                log.debug("periodoSearch",periodSearch);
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

       /*  const getPeriodRecord = (periodId) => {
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

        const getYearAndMonthPeriod = (periodEndDate) => {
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
        } */

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            //
            return "Periodo, CUO, Correlativo, Cod Catalogo, Num Contrato, Fecha Contrato, Cod Propio Activo, Fecha Inicio, Num Cuotas, Monto Total, Estado\n";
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
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}0000070400001${withData}11`;
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_71_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_71_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_71_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_71_page_schdl"] = scriptParameters.page;
            params["custscript_ns_ple_71_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;

            log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_ple_7_1_act_fijo_detalle',
                deploymentId: 'customdeploy_ns_ple_7_1_act_fijo_detalle',
                params: params
            });
            scheduledTask.submit();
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

        

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords,accountactivoFijo) => {
            let savedSearch = search.load({ id: "customsearch_ns_pe_ac_fijos_7_4" });
            accountactivoFijo = {}; 

             /*let endDateFilter = search.createFilter({
                 name: 'enddate',
                 join: 'accountingperiod',
                 operator: search.Operator.BEFORE,
                 values: auxiliaryRecords.period.startDate
             });*/

             
             let endDateFilter = search.createFilter({
                name: 'custbody_fam_lp_startdate',
                operator: search.Operator.BEFORE,
                values: auxiliaryRecords.period.endDate
            });
             
             savedSearch.filters.push(endDateFilter);
             log.debug("enddate",endDateFilter);


            /* let startDateFilter = search.createFilter({
                name: 'startdate',
                operator: search.Operator.AFTER,
                values: auxiliaryRecords.period.startDate
            });
             
             savedSearch.filters.push(startDateFilter);
             log.debug("startdate",startDateFilter);
            */
            // let period = search.createFilter({
            //     name: 'postingperiod',
            //     operator: search.Operator.ANYOF,
            //     values: scriptParameters.periodId
            // });
            // savedSearch.filters.push(period);
            // log.debug("Period",period);



            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //log.debug("pagedData",pagedData);

            
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let separator = scriptParameters.format == "CSV" ? "," : "|";
            let auxiliaryFileContentSize = 0;
            let fileContent = '';

            pagedData.pageRanges.forEach(function (pageRange) {
                page = pagedData.fetch({
                    index: pageRange.index
                });
                page.data.forEach(function (result) {
                    let columns = result.columns;
                    log.debug("año", auxiliaryRecords.period.periodYear);
                    let campo01=auxiliaryRecords.period.periodYear;//Periodo
                    campo01 += '0000';
                    let campo02=result.getValue(columns[1]); //CUO
                    let campo03=result.getValue(columns[2]);//Correlativo
                    let campo04=result.getValue(columns[3]);//Codigo de Catálogo
                    let campo05=result.getValue(columns[4]);//Numero del contrato de arrendamiento
                    let campo06=result.getValue(columns[5]);//Fecha del contrato de arrendamiento
                    let campo07=result.getValue(columns[6]);//Codigo propio del activo fijo 
                    let campo08=result.getValue(columns[7]);//Fecha de inicio del arrendamiento
                    let campo09=result.getValue(columns[8]);//Numero de cuotas pactadas
                    let campo10=result.getValue(columns[9]);//Monto  total del contrato
                    let campo11=result.getValue(columns[10]);//Estado
                    let campo12=' ';//Libre
                    let campo13=' ';//Libre
                    let campo14=' ';//Libre
                    let campo15=' ';//Libre
                    let campo16=' ';//Libre
                    let campo17=' ';//Libre
                    let campo18=' ';//Libre
                    let campo19=' ';//Libre
                    let campo20=' ';//Libre
                    let campo21=' ';//Libre
                    let campo22=' ';//Libre
                    let campo23=' ';//Libre
                    let campo24=' ';//Libre
                            
                           
                    let rowInString = getRowInString(result, separator, auxiliaryRecords.period.periodYear);
                    log.error('rows', rowInString);
                    fileContent += rowInString;
        
                    let stringSize = lengthInUtf8Bytes(rowInString);
                    auxiliaryFileContentSize += stringSize;
                });
            });
            saveFile(fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const saveFile = (fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize) => {
            let headerString = getHeader(scriptParameters.format);
            let fileName = getFileName(auxiliaryRecords, auxiliaryFileNumber, auxiliaryFileContentSize);
            fileName = scriptParameters.format == "CSV" ? `${fileName}.csv` : `${fileName}.txt`;
            let fileType = scriptParameters.format == "CSV" ? file.Type.CSV : file.Type.PLAINTEXT;
            let createdFile = createFile(fileName, fileType, `${headerString}` + fileContent, file.Encoding.UTF8, scriptParameters.folderId)
            let fileId = createdFile.save();
            let loadedFile = file.load({ id: fileId });
            let logRecordId = auxiliaryFileNumber == 0 ? scriptParameters.logRecordId : createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
            log.error("saveFile", fileName);
            updateLogRecord(logRecordId,loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords);
        }

const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures) => {
    let values = {};

    if (environmentFeatures.hasSubsidiaries) {
        values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId;
    }

    values.custrecord_ns_report_log = fileName;
    values.custrecord_ns_status_log = 'Generated';
    values.custrecord_ns_book_log = 'Libro de Reg. Activos Fijos - Detalle de los Activos Fijos Bajo la Modalidad de Arrendamiento Financiero';
    values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;

    try {
        // Intento directo con submitFields
        return record.submitFields({
            type: "customrecord_ns_custrec_gen_logs",
            id: logRecordId,
            values,
            options: { enableSourcing: false, ignoreMandatoryFields: true }
        });
    } catch (e) {
        // Fallback en caso de error
        if (e && (e.name === 'INVALID_KEY_OR_REF' || e.name === 'RCRD_HAS_BEEN_CHANGED' || e.name === 'USER_ERROR')) {
            const rec = record.load({ type: 'customrecord_ns_custrec_gen_logs', id: logRecordId });
            Object.keys(values).forEach(fld => {
                rec.setValue({ fieldId: fld, value: values[fld] });
            });
            return rec.save({ ignoreMandatoryFields: true });
        }
        throw e; // Re-lanza si no es uno de los errores manejados
    }
};


        const getRowInString = (searchResult, separator, periodYear) => {
            let columns = searchResult.columns;
            let rowString = "";
            let processedValues = {}; 
            
            for (let i = 0; i < columns.length; i++) {
                let value = searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
        
                if(i == 0){
                    if(value < 20100000){
                        value = "Periodo invalido"
                    }
                }

                //11,12,13
                if ([14,15,16,17,18,19,20,21,22,28,29,30,31,32,33,34,35].indexOf(i) >= 0) {
                    value = value == '.00' ? '0.00' : value;
                }
                if (i == 14) {
                    value = Number.parseFloat(value).toFixed(2);
                }
        
                if (i == 10) {
                    value = value.replace('|', '').replace(/\r/g, ' ').replace(/\n/g, ' ')
                }
        
                if (i == 14) {
                    var saldoInicial = searchResult.getValue(columns[14]);
                    var resultado = saldoInicial;
                    if (!isNaN(resultado)) {
                        var cantValores = resultado.toString().split('.')
                        if (cantValores.length == 2) {
                            value = Number.parseFloat(resultado).toFixed(8);
                        } else {
                            value = Number(resultado);
                        }
                    } else {
                        value = 0.00;
                    }
                }
                if (i == 27) {
                    if (!value) {
                        value = '-';
                    }else if (value.length > 20){
                        value = value.substring(0, 20);
                    }
                } 
        
                if (!processedValues.hasOwnProperty(i) || processedValues[i] !== value) {
                    rowString += `${value}${separator}`;
                }
            }
            
            return `${rowString.replace(/- None -/g, "")}\n`;
        }
        

        return {
            execute
        }
    }
)