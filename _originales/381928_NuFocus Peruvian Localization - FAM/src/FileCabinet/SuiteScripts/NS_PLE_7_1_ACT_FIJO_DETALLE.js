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
        const activosNuevos = [];

        const execute = (context) => {
            try {
                ////log.debug('test');
                let environmentFeatures = getEnviromentFeatures();
                ////log.debug('Ingreo a Scheduled', environmentFeatures);
                let scriptParameters = getScriptParameters(environmentFeatures);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);

                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);

                let accountactivoFijo = getTransactionInitialData(auxiliaryRecords, scriptParameters, environmentFeatures);
                //log.error('accountactivoFijo 111', accountactivoFijo);
                getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords, accountactivoFijo);


            } catch (error) {
                log.error("error", error);
            }
        }

        function extractYear(dateInput) {
            if (!dateInput && dateInput !== 0) return null;
            try {
                // Si ya es objeto Date
                if (dateInput instanceof Date) return dateInput.getFullYear();

                const s = (dateInput + '').trim();

                // busca 4 dígitos al final (robusto para "31/12/2024", "31-12-2024 00:00", etc.)
                const m = s.match(/(\d{4})\s*$/);
                if (m) return Number(m[1]);

                // fallback dd/mm/yyyy o dd-mm-yyyy
                if (s.includes('/')) {
                    const parts = s.split('/');
                    return parts.length >= 3 ? Number(parts[2]) : null;
                }
                if (s.includes('-')) {
                    const parts2 = s.split('-');
                    return parts2.length >= 3 ? Number(parts2[2]) : null;
                }

                return null;
            } catch (e) {
                log.error('extractYear_error', e);
                return null;
            }
        }

        if (typeof buildCampo03 !== 'function') {
            function buildCampo03(input, options) {
                // options: { enforceExactly10: false } -> si true, hace pad-left con ceros para que core tenga 9 chars
                options = options || {};
                const prefix = 'M';
                const TOTAL_LENGTH = 10;
                const coreMaxLen = TOTAL_LENGTH - prefix.length; // 9

                // normalizar input
                let raw = String(input || '');

                // si ya viene con 'M' al inicio, la quitamos para trabajar el core
                if (raw.charAt(0).toUpperCase() === 'M') {
                    raw = raw.substring(1);
                }

                // quitar todo lo que NO sea letra o dígito, y pasar a mayúsculas
                let core = raw.replace(/[^0-9A-Za-z]/g, '').toUpperCase();

                // si es más largo que lo permitido, tomar los últimos coreMaxLen caracteres (preservar la cola)
                if (core.length > coreMaxLen) {
                    core = core.slice(-coreMaxLen);
                } else if (options.enforceExactly10) {
                    // si se pide forzar exactamente 10 caracteres, pad-left con ceros hasta coreMaxLen
                    if (core.length < coreMaxLen) {
                        core = core.padStart(coreMaxLen, '0');
                    }
                }
                // si no se fuerza, dejamos el core tal cual (no pad) para preservar 'M13601336' por ejemplo

                return prefix + core;
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter('custscript_ns_ple_71_subsidiary_schdl');
            scriptParameters.periodId = currentScript.getParameter('custscript_ns_ple_71_period_schdl');
            scriptParameters.format = currentScript.getParameter('custscript_ns_ple_71_format_schdl');
            scriptParameters.page = Number(currentScript.getParameter("custscript_ns_ple_71_page_schdl"));
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_71_auxfilenumb_schdl"));
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_71_logid_schdl");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            ////log.debug("scriptParameters", scriptParameters);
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
            logRecord.setValue("custrecord_ns_book_log", "Libro de Reg. Activos Fijos - Detalle de los Activos Fijos Revaluados y No Revaluados");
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
            //log.error("periodIDA", auxiliaryFields.period);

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
                //log.debug("periodoSearch", periodSearch);
                let startDate = format.parse({
                    value: periodSearch.startdate,
                    type: format.Type.DATE
                });
                var periodYear = startDate.getFullYear();
                var periodMonth = startDate.getMonth() + 1;
                var periodDate = startDate.getDate();

                var periodEndDate = new Date(periodYear, 11, 31);
                let periodStartDate = new Date(periodYear, 0, 1);

                periodRecord.periodYear = periodYear;
                periodRecord.periodMonth = periodMonth;
                periodRecord.periodDate = periodDate;

                periodRecord.endDate = format.format({
                    value: periodEndDate,
                    type: format.Type.DATE
                });
                periodRecord.startDate = format.format({
                    value: periodStartDate,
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
            return "Preiodo, CUO, Numero Asiento, Cod Catalogo, Cod Activo, Cod Catalogo, Cod Existencia, Codigo del tipo de Activo Fijo, Cod Cuenta Contable, Estado del Activo Fijo, Descripcion del Activo Fijo, Marca, Modelo, Serie, Saldo inicial, Importe de Adquisiones, Importe de Mejoras, Importe de Retiros o Bajas, Importe de Otros Ajustes, Valor Revaluacion Voluntaria, Valor Revaluacion x Reorganizacion, Valor Otras Revaluaciones, Importe Ajuste por inflacion, Fecha Adquisicion, Fecha de Inicio de uso, Cod Metodo Depreciacion, Numero de documento de autorizacion, Porcentaje de la depreciacion, Depreciacion acumulada al cierre del ejercicio anterior, Valor de la depreciacion del ejercicio sin considerar la revaluacion, Valor de la depreciacion del ejercicio relacionada con los retiros y/o bajas del Activo Fijo, Valor de la depreciacion relacionada con otros ajustes, Valor de la depreciacion de la revaluacion voluntaria efectuada, Valor de la depreciacion de la revaluacion efectuada por reorganizacion de sociedades, Valor de la depreciacion de otras revaluaciones efectuadas, Valor del ajuste por inflacion de la depreciacion, Indica el estado de la operacion, Campos de libre utilizacion\n"
            //return "Id interno, CUO, Num Asiento, Cod Catalogo, Cod Existencia, Cod Activo,Cod Cuenta Contable, Estado, Descripcion, Marca, Modelo, Serie, Saldo inicial, Adquisiones, Mejoras, Retiros o Bajas, Otros Ajustes, Revaluacion Voluntaria, Revaluacion x Reorganizacion, Otras Revaluaciones, Ajuste por inflacion, Fecha Adquisicion, Fecha de Inicio de uso, Cod Met Dep\n";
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

        function getIdUnico() {
            var today = new Date();
            return today.getTime().toString().slice(8, 13);
        }

        const getFileName = (auxiliaryRecords, fileNumber, auxiliaryFileContentSize) => {
            var idUnico = getIdUnico();
            let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}0000070100001${withData}11_` + idUnico;
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_71_subsidiary_schdl"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_71_period_schdl"] = scriptParameters.periodId;
            params["custscript_ns_ple_71_format_schdl"] = scriptParameters.format;
            params["custscript_ns_ple_71_page_schdl"] = scriptParameters.page;
            params["custscript_ns_ple_71_auxfilenumb_schdl"] = scriptParameters.auxiliaryFileNumber;

            //log.error("executeScriptRecall Params", params);
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_ple_7_1_act_fijo_detalle',
                deploymentId: 'customdeploy_ns_ple_7_1_act_fijo_detalle',
                params: params
            });
            scheduledTask.submit();
        }

        const getPeriodForLog = (periodEndDate) => {
            //log.debug("periodEndDate", periodEndDate);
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
            //log.debug("periodId", periodId);
            return periodId;
        }


        const getTransactionInitialData = (auxiliaryRecords, scriptParameters, environmentFeatures) => {
            let accountactivoFijo = {};
            let savedSearch = search.load({ id: "customsearch_ns_pe_ac_fijos_7_1" });
            //log.error("environmentFeatures.hasSubsidiaries ", [environmentFeatures.hasSubsidiaries, scriptParameters.subsidiaryId]);

            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                savedSearch.filters.push(search.createFilter({
                    name: 'custrecord_assetsubsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }
            //log.error('auxiliaryRecords.period', auxiliaryRecords.period);
            let endDateFilter = search.createFilter({
                name: 'custrecord_assetdeprstartdate', //custrecord_assetdeprstartdate
                //join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });

            //log.error("endDateFilter - customsearch_ns_pe_ac_fijos_7_1 ", endDateFilter);

            //custrecord_assetdeprenddate
            //custrecord_assetdisposaldate
            //custrecord_assetpurchasedate
            //custrecord_assettargetdeprdate
            savedSearch.filters.push(endDateFilter);

            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            pagedData.pageRanges.forEach(function (pageRange) {
                page = pagedData.fetch({
                    index: pageRange.index
                });
                page.data.forEach(function (result) {
                    let columns = result.columns;
                    let campo01 = auxiliaryRecords.period.periodYear; // Año
                    let campo02 = result.getValue(columns[33]) ? result.getValue(columns[33]) + '-' + result.getValue(columns[0]) : result.getValue(columns[1]) + '-' + result.getValue(columns[0]); //CUO
                    let campo03 = result.getValue(columns[2]);//Correlativo
                    let campo04 = '';//Codigo de Catálogo
                    let campo05 = result.getValue(columns[4]);//Codigo Propio
                   
                        //log.error('Encontrado FAM042777 en activo fijo linea 342', campo02);
                    
                    let campo06 = '';//Codigo Catalogo
                    let campo07 = result.getValue(columns[5]);//Codigo de existencia
                    let campo08 = result.getValue(columns[6]);//Codigo de tipo de activo fijo
                    let campo09 = result.getValue(columns[7]);//Codigo de la cuenta contable
                    let campo10 = result.getValue(columns[8]);//Estado de Activo fijo
                    let campo11 = __validateSpecialCharacters(result.getValue(columns[9]));//Descripcion de activo fijo
                    let campo12 = '';//Marca de activo fijo
                    let campo13 = '';//Modelo de activo fijo
                    let campo14 = '';//Numero de serie
                    let campo15 = formatearNumero(result.getValue(columns[14]));//Importe del saldo
                    //log.error('campo15Value 288', campo15);
                    let campo16 = '';//Importe adq. adicionales
                    let campo17 = '';//Importe mejoras
                    let campo18 = '';//Importe de los retiros
                    let campo19 = '';//Importe por otros ajustes
                    let campo20 = '';//Valor de revaluación voluntaria
                    let campo21 = '';//Valor de revaluacion reorg. sociedades
                    let campo22 = '';//Valor otras revaluaciones
                    let campo23 = formatearNumero(result.getValue(columns[21]));//Importe del valor del ajuste inflación
                    let campo24 = result.getValue(columns[22]);//Fecha adquisicion
                    let campo25 = result.getValue(columns[23]);//Fecha inicial de uso
                    

                    let campo26 = result.getValue(columns[24]);//Codigo método aplicado
                    let campo27 = result.getValue(columns[25]);//Numero de documetno de autorización
                    let campo28 = result.getValue(columns[26]);//Porcentaje depreciación
                    let campo29 = formatearNumero(result.getValue(columns[27]));//Depreciación acumulada

                    let campo30 = formatearNumero(result.getValue(columns[28]));//Valor de la depreciación sin revaluación
                    let campo31 = ''//result.getValue(columns[29]);//Valor de la depreciación 
                    let campo32 = ''//result.getValue(columns[30]);//Valor de la depreciación otros ajustes
                    let campo33 = ''//result.getValue(columns[31]);//Valor de la depreciación voluntaria
                    let campo34 = ''//result.getValue(columns[32]);//Valor de la depreciación reorg. sociadades
                    let campo35 = ''//result.getValue(columns[33]);//Valor de la depreciación otras revaluaciones
                    let campo36 = ''//result.getValue(columns[34]);//Valor ajusrte por inflacin
                    let campo37 = ''//result.getValue(columns[35]);//Estado operacion
                    let campo38 = '';
                    //let campo39 = result.getValue(columns[29]);
                    //let campo40 = result.getValue(columns[30]);
                    if (result.getValue(columns[29]) == 'Nuevo' || result.getValue(columns[29]) == 'New') {
                        campo04 = result.getValue(columns[3]);//Codigo de Catálogo
                        let PerifechaAdqui = result.getValue(columns[15]).substring(6, 10);
                        //log.error('PerifechaAdqui', result.getValue(columns[15]));
                        campo12 = (result.getValue(columns[10]) != null && result.getValue(columns[10]) !== "-" ? result.getValue(columns[10]) : "-")
                        campo13 = (result.getValue(columns[11]) != null && result.getValue(columns[11]) !== "-" ? result.getValue(columns[11]) : "-")
                        campo14 = (result.getValue(columns[12]) != null && result.getValue(columns[12]) !== "-" ? result.getValue(columns[12]) : "-")
                        let ValueCampo15 = result.getValue(columns[13]);//Cambios
                        campo15 = (ValueCampo15 != null && ValueCampo15 !== ".00" ? formatearNumero(ValueCampo15) : "0.00");
                        campo16 = formatearNumero(result.getValue(columns[14]));//cambios
                        let campo01 = PerifechaAdqui; // Año
                        if (Number(campo01) < 2010) {
                                    campo01 = '2010' + '00' + '00';
                                } else {
                                    campo01 = campo01 + '00' + '00';
                                }
                                if (campo01 == '201500000000'){
                                    log.debug(  'Encontrado 201500000000 en activo fijo linea 398', campo01);
                                }
                        if (PerifechaAdqui == auxiliaryRecords.period.periodYear) {
                            campo15 = 0;
                            campo16 = (ValueCampo15 != null && ValueCampo15 !== ".00" ? formatearNumero(ValueCampo15) : "0.00");
                        } else {
                            campo16 = '0.00';
                        }
                        campo17 = "0.00";
                        campo18 = "0.00";
                        campo19 = "0.00";
                        campo20 = "0.00";
                        campo21 = "0.00";
                        campo22 = "0.00";
                        campo23 = "0.00";
                        campo24 = result.getValue(columns[15]);//Fecha adquisicion
                        campo25 = result.getValue(columns[16]);//Fecha inicial de uso
                        campo26 = result.getValue(columns[17]);//Codigo método aplicado
                        campo27 = (result.getValue(columns[18]) != null && result.getValue(columns[18]) !== "-" ? "0" : "-");//Numero de documetno de autorización
                        campo28 = parseFloat(result.getValue(columns[19])).toFixed(2);//Porcentaje depreciación
                        campo29 = "0.00";
                        campo30 = "0.00";// Valor de la depreciación sin revaluación
                        campo31 = "0.00";
                        campo32 = "0.00";
                        campo33 = "0.00";
                        campo34 = "0.00";
                        campo35 = "0.00";
                        campo36 = "0.00";
                        if (PerifechaAdqui == auxiliaryRecords.period.periodYear) {
                        campo37 = '1';
                        } else {
                        campo37 = '9';
                        }



                        activosNuevos.push({
                            campo01,
                            campo02,
                            campo03,
                            campo04,
                            campo05,
                            campo06,
                            campo07,
                            campo08,
                            campo09,
                            campo10,
                            campo11,
                            campo12,
                            campo13,
                            campo14,
                            campo15,
                            campo16,
                            campo17,
                            campo18,
                            campo19,
                            campo20,
                            campo21,
                            campo22,
                            campo23,
                            campo24,
                            campo25,
                            campo26,
                            campo27,
                            campo28,
                            campo29,
                            campo30,
                            campo31,
                            campo32,
                            campo33,
                            campo34,
                            campo35,
                            campo36,
                            campo37,
                            campo38
                            /*,
                            campo39,
                            campo40*/
                        })
                    }
                    accountactivoFijo[campo05] = {
                        campo01,
                        campo02,
                        campo03,
                        campo04,
                        campo05,
                        campo06,
                        campo07,
                        campo08,
                        campo09,
                        campo10,
                        campo11,
                        campo12,
                        campo13,
                        campo14,
                        campo15,
                        campo16,
                        campo17,
                        campo18,
                        campo19,
                        campo20,
                        campo21,
                        campo22,
                        campo23,
                        campo24,
                        campo25,
                        campo26,
                        campo27,
                        campo28,
                        campo29,
                        campo30,
                        campo31,
                        campo32,
                        campo33,
                        campo34,
                        campo35,
                        campo36,
                        campo37,
                        campo38
                        /*,
                        campo39,
                        campo40*/
                    };
                    // log.error('primer search results', accountactivoFijo);
                });
            });
            //log.error('activosNuevos', activosNuevos.length);
            log.error('Tiene clave AFC_003267?', !!accountactivoFijo['AFC_003267']);
            return accountactivoFijo;
        }


        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords, accountactivoFijo) => {

            //log.error("accountactivoFijo getTransactionData -> ", accountactivoFijo);


            var anioAux = auxiliaryRecords.period.periodYear - 1;
            //log.error('anioAux', anioAux);

            let startDateFilter = search.createFilter({
                name: "custrecord_deprhistdate",
                operator: search.Operator.ONORAFTER,
                values: auxiliaryRecords.period.startDate,
            });

            let startDateFilterAux = search.createFilter({
                name: "custrecord_deprhistdate",
                operator: search.Operator.ONORAFTER,
                values: '01/01/1900',
            });

            let endDateFilter = search.createFilter({
                name: 'custrecord_deprhistdate',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });

            let endDateFilterAux = search.createFilter({
                name: 'custrecord_deprhistdate',
                operator: search.Operator.ONORBEFORE,
                values: '31/12/' + anioAux
            });



            /* OBTENIENDO EL VALOR COLUMNA 29 SEARCH AUXILIAR - MONTO TOTAL */
            let savedSearchAux = search.load({ id: "customsearch_ns_pe_ac_fijos_7_1_2" });
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                savedSearchAux.filters.push(search.createFilter({
                    name: 'custrecord_deprhistsubsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }
            savedSearchAux.filters.push(endDateFilterAux);
            //log.error("endDateFilterAux - customsearch_ns_pe_ac_fijos_7_1_2 savedSearchAux  ", endDateFilterAux);
            //log.error("startDateFilterAux - customsearch_ns_pe_ac_fijos_7_1_2 savedSearchAux  ", startDateFilterAux);
            savedSearchAux.filters.push(startDateFilterAux);
            let pagedDataAux = savedSearchAux.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //log.error("pagedDataAux", pagedDataAux);

            var resultAux = [];

            pagedDataAux.pageRanges.forEach(function (pageRange) {
                page = pagedDataAux.fetch({
                    index: pageRange.index
                });

                var i = 0;

                page.data.forEach(function (result) {

                    let columnsAux = result.columns;

                    var resultObj = {
                        index: i,
                        value: result.getValue(columnsAux[27]),
                        cuo: result.getValue(columnsAux[0]),
                        activo: result.getValue(columnsAux[3])
                    }

                    resultAux.push(resultObj);

                    i++;

                });
            });

            //log.error("resultAux", resultAux);

            //----------------------------------------------------

            /* OBTENIENDO EL VALOR COLUMNA 30 SEARCH AUXILIAR MONTO DEL AÑO CONSULTADO */
            let savedSearchAux2 = search.load({ id: "customsearch_ns_pe_ac_fijos_7_1_2" });
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                savedSearchAux2.filters.push(search.createFilter({
                    name: 'custrecord_deprhistsubsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }
            savedSearchAux2.filters.push(endDateFilter);
            log.error("endDateFilter - customsearch_ns_pe_ac_fijos_7_1_2 savedSearchAux2", endDateFilter);
            log.error("startDateFilter - customsearch_ns_pe_ac_fijos_7_1_2 savedSearchAux2", startDateFilter);
            savedSearchAux2.filters.push(startDateFilter);
            let pagedDataAux2 = savedSearchAux2.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //log.error("pagedDataAux2", pagedDataAux2);

            var resultAux2 = [];

            pagedDataAux2.pageRanges.forEach(function (pageRange) {
                page = pagedDataAux2.fetch({
                    index: pageRange.index
                });

                var i = 0;

                page.data.forEach(function (result) {

                    let columnsAux2 = result.columns;

                    var resultObj2 = {
                        index: i,
                        value: result.getValue(columnsAux2[28]),
                        cuo: result.getValue(columnsAux2[0]),
                        activo: result.getValue(columnsAux2[3])
                    }

                    resultAux2.push(resultObj2);

                    i++;

                });
            });

            //log.error("resultAux2", resultAux2);

            //----------------------------------------------------


            // OBTENIENDO PRIMER ARRAY PARA LOS CAMPOS CAMPO02 Y CAMPO03 

            let savedSearchAux3 = search.load({ id: "customsearch_ns_pe_ac_fijos_7_1_2_3" });
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                savedSearchAux3.filters.push(search.createFilter({
                    name: 'custrecord_deprhistsubsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }

            let pagedDataAux3 = savedSearchAux3.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let resultPrimerList = [];


            pagedDataAux3.pageRanges.forEach(function (pageRange) {
                page = pagedDataAux3.fetch({
                    index: pageRange.index
                });

                page.data.forEach(function (result) {
                    let columns = result.columns;

                    if (result.getValue(columns[4]) == 'Enajenado') {
                        var objPrimerList = {};
                        objPrimerList = {
                            cuo: result.getValue(columns[1]),
                            nameAsiento: result.getValue(columns[3]),
                            activo: result.getText(columns[0]),
                            fechaAsiento: result.getValue(columns[6]),
                            tranType: result.getValue(columns[5]),
                            idInternoAsiento: result.getValue(columns[8])
                        }

                        resultPrimerList.push(objPrimerList);

                    } else {
                        if (result.getValue(columns[3]).includes('|')) {
                            let objPrimerList = {};
                            objPrimerList = {
                                cuo: result.getValue(columns[1]),
                                activo: result.getText(columns[0]),
                                nameAsiento: result.getValue(columns[3]),
                                fechaAsiento: result.getValue(columns[6]),
                                idInternoAsiento: ''
                            }

                            resultPrimerList.push(objPrimerList);

                        }

                    }

                });

            });

            //log.error('resultPrimerList 1ERO', resultPrimerList); */
            log.error('resultPrimerList 1ERO', resultPrimerList.length);

            //----------------------------------------------------


            /* OBTENIENDO SEGUNDO ARRAY PARA LOS CAMPOS CAMPO02 Y CAMPO03 */

            let savedSearchAux4 = search.load({ id: "customsearch_ns_pe_ac_fijos_7_1_4" });
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                savedSearchAux4.filters.push(search.createFilter({
                    name: 'custrecord_summary_subsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }

            let pagedDataAux4 = savedSearchAux4.runPaged({ pageSize: MAX_PAGINATION_SIZE });

            let resultSegundoList = [];
            let objSegundoList = {};

            pagedDataAux4.pageRanges.forEach(function (pageRange) {
                page = pagedDataAux4.fetch({
                    index: pageRange.index
                });

                page.data.forEach(function (result) {
                    let columns = result.columns;

                    objSegundoList = {
                        nameAsiento: result.getValue(columns[0]),
                        fechaAsiento: result.getValue(columns[1]),
                        idInternoAsiento: result.getValue(columns[2])
                    }

                    resultSegundoList.push(objSegundoList);

                });

            });

            //log.error('resultSegundoList 2DO', resultSegundoList);
            log.error('resultSegundoList 2DO', resultSegundoList.length);

            //----------------------------------------------------

            /* VALORES PARA EL REPORTE */

            let savedSearch = search.load({ id: "customsearch_ns_pe_ac_fijos_7_1_2" });
            if (environmentFeatures.hasSubsidiaries && scriptParameters.subsidiaryId) {
                savedSearch.filters.push(search.createFilter({
                    name: 'custrecord_deprhistsubsidiary',
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                }));
            }
            log.error('endDateFilter', endDateFilter);
            log.error('startDateFilterAux', startDateFilterAux);
            savedSearch.filters.push(endDateFilter); //  endDateFilter
            savedSearch.filters.push(startDateFilterAux); // startDateFilter

            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //log.error("pagedData",pagedData);


            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            let separator = scriptParameters.format == "CSV" ? "," : "|";
            let headerString = getHeader(scriptParameters.format);
            let auxiliaryFileContentSize = 0;
            let fileContent = '';
            // try{
            //     var year = auxiliaryRecords.period.startDate.split('/')[2]
            //     log.error('year', year)
            // } catch(err){
            //     log.error('year_error',err)
            // }
            //log.error('auxiliaryRecords.period.periodYear', auxiliaryRecords.period.periodYear)
            let campo05Procesados = {};

            pagedData.pageRanges.forEach(function (pageRange) {
                page = pagedData.fetch({
                    index: pageRange.index
                });

                var i = 0;
                page.data.forEach(function (result) {
                    //log.error('accountactivoFijoS3',accountactivoFijo);

                    let columns = result.columns;

                    //log.error('columns', columns);
                    let campo05 = result.getValue(columns[3]); // Codigo Propio

// 🔑 NORMALIZAR ANTES DE VALIDAR
if (campo05) {
    campo05 = campo05.replace(/_/g, '').trim();
}

// -------------------------------
// VALIDACIÓN DE DUPLICADOS
// -------------------------------
if (campo05Procesados[campo05]) {
    log.error('DUPLICADO ELIMINADO (campo05)', campo05);
    return; // ❌ se elimina TODA la fila
}

// Se marca como procesado
campo05Procesados[campo05] = true;

                    if (campo05 == 'FAM042777') {
                        log.error('Encontrado AFC_003267 en activo fijo linea 796', campo05);
                    }
                    let PerifechaAdqui = result.getValue(columns[23]).substring(6, 10);
                    //log.error('Valor campo05', campo05);
                    if (PerifechaAdqui == auxiliaryRecords.period.periodYear) {
                        campo37 = '1';
                    } else {
                        campo37 = '9';
                    }
                    //log.error('Valor campo05', campo05);

                    //log.error('Fecha de Adquision', result.getValue(columns[22]));
                    //log.error('Estado', result.getValue(columns[37]));
                    //log.error('Fecha Ultima Depre', result.getValue(columns[38]));
                    //log.error('Fecha Enajenacion', result.getValue(columns[39]));

                    
                    //log.error('PerifechaAdqui', PerifechaAdqui);
                    if (result.getValue(columns[37]) == 'Enajenado' || result.getValue(columns[37]) == 'Disposed') {

                        // SE COMPARA CON EL AÑO DE FECHA DE ENAJEANCION 
                        if (auxiliaryRecords.period.periodYear <= result.getValue(columns[39]).substring(6, 10)) {

                            if (accountactivoFijo[campo05] != undefined) {

                                //log.error('Paso If accountactivoFijo[campo05] != undefined', accountactivoFijo[campo05]);

                                let dataFromFirstFunction = accountactivoFijo[campo05];
                                //log.error('dataFromFirstFunction',dataFromFirstFunction);


                                let campo01 = PerifechaAdqui; // Año
                                let month = '00';
                                let day = '00';
                                if (Number(campo01) < 2010) {
                                    campo01 = '2010' + '00' + '00';
                                } else {
                                    campo01 = campo01 + '00' + '00';
                                }
                                if (campo01 == '201500000000'){
                                    log.debug(  'Encontrado 201500000000 en activo fijo linea 841', campo01);
                                }
                                let campo02;
                                let campo03;
                                let cuoPadre = result.getValue(columns[0]);
                                if (result.getValue(columns[37]) == 'Disposed') {
                                    campo02 = result.getValue(columns[41]) ? result.getValue(columns[41]) + '-' + result.getValue(columns[42]) : result.getValue(columns[0]) + '-' + result.getValue(columns[42]); //CUO
                                    
                                            //log.debug('campo296 modificado 833', campo02);
                                        
                                } else {
                                    let objPrimero = resultPrimerList.filter(x => x.activo === result.getValue(columns[3]) && x.fechaAsiento === result.getValue(columns[39]) && (x.tranType == 7 || x.tranType == 6));
                                    if (objPrimero[0] != undefined && objPrimero[0] != null && objPrimero[0] != '') {
                                        campo02 = result.getValue(columns[41]) ? result.getValue(columns[41]) + '-' + result.getValue(columns[42]) : objPrimero[0].idInternoAsiento + '-' + result.getValue(columns[42]); //CUO
                                        campo03 = buildCampo03(result.getValue(columns[41]) ? 'M' + result.getValue(columns[41]) : 'M' + objPrimero[0].idInternoAsiento);
                                        
                                            //log.debug('campo296 modificado 837', [campo02,resultPrimerList,result.getValue(columns[3])]);
                                        
                                    } else {
                                        campo02 = result.getValue(columns[41]) ? result.getValue(columns[41]) + '-' + result.getValue(columns[42]) : result.getValue(columns[0]) + '-' + result.getValue(columns[42]); //CUO
                                        campo03 = buildCampo03(result.getValue(columns[41]) ? 'M' + result.getValue(columns[41]) : 'M' + result.getValue(columns[0]));
                                        
                                            //log.debug('campo296 modificado 844', campo02);
                                        
                                    }

                                }
                                //! ME0361
                                if (campo02) {
                                    if (typeof campo02 == "string") {
                                        if (campo02.length > 40) {
                                            campo02 = campo02.substring(0, 40);
                                        }
                                    }
                                }
                                //let campo03 = result.getValue(columns[1]);//Correlativo
                                //if (campo03) {
                                //let value = campo03.toString();
                                //if (value.length < 10) {
                                //while (value.length < 10) {
                                //value = value + "0";
                                //}
                                //} else if (value.length > 10) {
                                //value = value.substring(0, 10);
                                ///}
                                //campo03 = value;
                                //}

                                //campo03 = campo03.replace('_', '');


                                // log.error('cuoPadre', cuoPadre);
                                // ! ME0361

                                // EVALUANDO PARA SETEAR LOS CAMPOS: CAMPO02 Y CAMPO03

                                //let objPrimero = [];
                                //objPrimero = resultPrimerList.find(({ x }) => x.cuo == cuoPadre && x.fechaAsiento == result.getValue(columns[39]));
                                // //log.debug('resultPrimerList', resultPrimerList);
                                // si no existe, definimos parseDateFlexible (pequeña y segura)
                                if (typeof parseDateFlexible !== 'function') {
                                    function parseDateFlexible(v) {
                                        if (!v && v !== 0) return null;
                                        if (v instanceof Date && !isNaN(v)) return v;
                                        const s = String(v).trim();
                                        const dIso = new Date(s);
                                        if (!isNaN(dIso)) return dIso;
                                        const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
                                        if (m) {
                                            const day = Number(m[1]), month = Number(m[2]) - 1, year = Number(m[3]);
                                            const d = new Date(year, month, day);
                                            return isNaN(d) ? null : d;
                                        }
                                        return null;
                                    }
                                }

                                function normalizeString(str) {
                                    if (!str && str !== 0) return '';
                                    return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                                }

                                // ----- inicio bloque estrictamente condicionado por auxiliaryRecords.period.endDate -----
                                const endDateObj = parseDateFlexible(auxiliaryRecords.period.endDate); // <-- regla innegociable

                                let objPrimero = resultPrimerList.filter(x => x.activo === result.getValue(columns[3]) && (x.fechaAsiento === result.getValue(columns[39]) && x.tranType == 7));

                                if (objPrimero[0] != undefined && objPrimero[0] != null && objPrimero[0] != '') {
                                    // asignación original
                                    campo02 = result.getValue(columns[41])
                                        ? result.getValue(columns[41]) + '-' + result.getValue(columns[42])
                                        : objPrimero[0].idInternoAsiento + '-' + result.getValue(columns[42]);

                                    
                                        //log.debug('campo296 modificado 928', campo02);
                                    

                                    campo03 = 'M' + objPrimero[0].idInternoAsiento;

                                    // ahora: si la fecha del objPrimero está por encima del corte, buscamos en resultSegundoList
                                    try {
                                        const fechaObjPrimero = parseDateFlexible(objPrimero[0].fechaAsiento || objPrimero[0].fecha);
                                        // si no podemos parsear endDate o la fecha del primero, no hacemos replace (se mantiene comportamiento original)
                                        if (!endDateObj) {
                                            log.error('endDate no parseable, se mantiene comportamiento original', { endDate: auxiliaryRecords.period.endDate });
                                        } else if (fechaObjPrimero && fechaObjPrimero.getTime() > endDateObj.getTime()) {
                                            // buscamos en resultSegundoList pero **siempre** con fecha <= endDateObj
                                            // 1) intento match por CUO contenido en nameAsiento (solo si su fecha <= endDateObj)
                                            const cuoNormalized = normalizeString(cuoPadre);
                                            let matchSegundo = resultSegundoList
                                                .map(s => Object.assign({}, s, { __fechaObj: parseDateFlexible(s.fechaAsiento) }))
                                                .find(s => s.__fechaObj && s.__fechaObj.getTime() <= endDateObj.getTime() && normalizeString(s.nameAsiento).includes(cuoNormalized));

                                            // 2) si no hay match por CUO, intento match por nameAsiento normalizado (siempre validando fecha <= endDateObj)
                                            if (!matchSegundo && objPrimero[0].nameAsiento) {
                                                const namePrimeroNorm = normalizeString(objPrimero[0].nameAsiento);
                                                matchSegundo = resultSegundoList
                                                    .map(s => Object.assign({}, s, { __fechaObj: parseDateFlexible(s.fechaAsiento) }))
                                                    .find(s => s.__fechaObj && s.__fechaObj.getTime() <= endDateObj.getTime() && (
                                                        (namePrimeroNorm !== '' && normalizeString(s.nameAsiento).includes(namePrimeroNorm)) ||
                                                        (namePrimeroNorm !== '' && namePrimeroNorm.includes(normalizeString(s.nameAsiento)))
                                                    ));
                                            }

                                            // 3) si sigue sin match, tomar el asiento con fecha <= endDateObj que sea la **más cercana** (máxima fecha <= endDateObj)
                                            if (!matchSegundo) {
                                                let candidatosFecha = resultSegundoList
                                                    .map(s => Object.assign({}, s, { __fechaObj: parseDateFlexible(s.fechaAsiento) }))
                                                    .filter(s => s.__fechaObj && s.__fechaObj.getTime() <= endDateObj.getTime());

                                                if (candidatosFecha.length > 0) {
                                                    candidatosFecha.sort((a, b) => b.__fechaObj - a.__fechaObj); // descendente
                                                    matchSegundo = candidatosFecha[0];
                                                }
                                            }

                                            if (matchSegundo && matchSegundo.idInternoAsiento) {
                                                // reasignamos usando idInternoAsiento del segundo archivo
                                                campo02 = result.getValue(columns[41])
                                                    ? result.getValue(columns[41]) + '-' + result.getValue(columns[42])
                                                    : matchSegundo.idInternoAsiento + '-' + result.getValue(columns[42]);

                                                
                                                        //log.debug('campo296 modificado 964', campo02);


                                                campo03 = 'M' + matchSegundo.idInternoAsiento;

                                                //log.error('campo02 reemplazado via resultSegundoList (cumple fecha <= endDate)', { nuevoCampo02: campo02, matchSegundo });
                                            } else {
                                               // log.error('No se encontró idInternoAsiento en resultSegundoList con fecha <= endDate para CUO', { cuoPadre, endDate: auxiliaryRecords.period.endDate });
                                            }
                                        }
                                    } catch (e) {
                                        log.error('Error comparando fechas / buscando en resultSegundoList', e);
                                    }

                                }
                                // ----- fin bloque -----


                                // ----------------------------------------------------

                                let campo04 = result.getValue(columns[2]);//Codigo de Catálogo
                                //let campo05=result.getValue(columns[4]);//Codigo Propio
                                let campo06 = '';//Codigo Catalogo
                                let campo07 = dataFromFirstFunction.campo07;//Codigo de existencia
                                let campo08 = dataFromFirstFunction.campo08;//Codigo de tipo de activo fijo
                                let campo09 = dataFromFirstFunction.campo09;//Codigo de la cuenta contable
                                let campo10 = result.getValue(columns[8]);//Estado del activo fijo
                                let campo11 = result.getValue(columns[9]);//Descripcion del activo fijo

                                if (campo11) {
                                    campo11 = __validateSpecialCharacters(campo11);
                                    if (typeof campo11 == "string") {
                                        if (campo11.length > 40) {
                                            campo11 = campo11.substring(0, 40);
                                        }
                                    }
                                }

                                let campo12 = result.getValue(columns[10]); // Marca

                                if (campo12 != "-") {
                                    //log.error("ANTES", campo12)
                                    campo12 = __validateSpecialCharacters(campo12);
                                    //log.error("despues", campo12 + " - " + typeof campo12);
                                }

                                if (!campo12 || campo12 == "-") {
                                    campo12 = "-";
                                } else {
                                    if (typeof campo12 == "string") {
                                        if (campo12.length > 20) {
                                            campo12 = campo12.substring(0, 20);
                                        }
                                    }
                                }
                                //let campo12 = (campo12Value !== null  && campo12Value !== " ") ? campo12Value : "-";
                                let campo13 = result.getValue(columns[11]);//Modelo de activo fijo

                                if (campo13 != "-") {
                                    campo13 = __validateSpecialCharacters(campo13);
                                }

                                if (!campo13 || campo13 == "-") {
                                    campo13 = "-";
                                } else {
                                    if (typeof campo13 == "string") {
                                        if (campo13.length > 20) {
                                            campo13 = campo13.substring(0, 20);
                                        }
                                    }
                                }
                                let campo14 = result.getValue(columns[12]);//Numero de serie

                                if (campo14 != "-") {
                                    campo14 = __validateSpecialCharacters(campo14);
                                }

                                /*if (i < 2) {
                                    log.error("aux", campo14)
                                    log.error("aux", campo14.length)
                                    log.error("aux", typeof campo14)
                                    if(typeof campo14 == 'string'){
                                        log.error("aux", typeof campo14)
                                    }
                                }*/
                                if (!campo14 || campo14 == "-") {
                                    campo14 = "-";
                                } else {
                                    campo14 = __validateSpecialCharacters(campo14);
                                    if (typeof campo14 == "string") {
                                        if (campo14.length > 30) {
                                            campo14 = campo14.substring(0, 30);
                                        }
                                    }
                                }

                                // [MB] [I] PARA ACTIVOS ADQUIRIDOS Y DEPRECIADOS  

                                let campo15Value = result.getValue(columns[13]);//Importe del saldo
                                //log.error('campo15Value 876', campo15Value);
                                let campo15 = (campo15Value != null && campo15Value !== ".00" ? formatearNumero(campo15Value) : "0.00");
                                let campo16 = formatearNumero(result.getValue(columns[14]));//Importe adq. adicionales
                                // log.audit('PerifechaAdqui', PerifechaAdqui)
                                // log.audit('auxiliaryRecords.period.periodYear', auxiliaryRecords.period.periodYear)
                                if (PerifechaAdqui == auxiliaryRecords.period.periodYear) {
                                    campo15 = 0;
                                } else {
                                    campo16 = '0.00';
                                    if (Number(PerifechaAdqui) < 2010) {
                                        campo01 = '2010' + '00' + '00';
                                    } else {
                                        campo01 = PerifechaAdqui + '00' + '00';
                                    }
                                    if (campo01 == '201500000000'){
                                    log.debug(  'Encontrado 201500000000 en activo fijo linea 1098', campo01);
                                }
                                    campo37 = '9';
                                    /* campo16 = '0.00';
                                     campo01 = PerifechaAdqui + month + day;
                                     campo37 = '9';*/
                                }
                                // log.audit('campo01',campo01)

                                // [MB] [F] PARA ACTIVOS ADQUIRIDOS Y DEPRECIADOS    

                                //let campo17='';//Importe mejoras
                                let campo17Value = result.getValue(columns[15]);
                                let campo17 = (campo17Value !== null && campo17Value !== ".00") ? formatearNumero(campo17Value) : "0.00";
                                const fechaenajenacion = result.getValue(columns[39]);
                                let yearenajenacion = null;
                                if (fechaenajenacion) {
                                    yearenajenacion = extractYear(fechaenajenacion);
                                }

                                let yearPeriodEnd = null;
                                if (auxiliaryRecords && auxiliaryRecords.period && auxiliaryRecords.period.endDate) {
                                    yearPeriodEnd = extractYear(auxiliaryRecords.period.endDate);
                                }

                                let campo18Value = result.getValue(columns[13]); // Importe de los retiros

                                // inicializamos campo18 en scope externo
                                let campo18 = "0.00";

                                // condición segura:
                                // - queremos incluir casos sin fecha de enajenación (yearenajenacion == null)
                                // - y los casos con fecha cuyo año <= yearPeriodEnd (si yearPeriodEnd existe)
                                const debeIncluir = yearenajenacion == null || (yearPeriodEnd !== null && yearenajenacion <= yearPeriodEnd);

                                if (debeIncluir) {
                                    campo18 = (campo18Value !== null && campo18Value !== ".00") ? formatearNumero(campo18Value) : "0.00";
                                } else {
                                    campo18 = "0.00";
                                }
                                if (campo02 == '13601336') {
                                    //log.error('Entro fecha enajenacion', result.getValue(columns[39]));
                                    if (yearenajenacion <= yearPeriodEnd) {
                                        //log.error('year 910', [yearenajenacion, yearPeriodEnd]);
                                        //log.error('campo18Value 912', campo18Value);
                                        //log.error('campo18 913', campo18);
                                    }
                                }
                                let campo19Value = result.getValue(columns[17]); //Importe por otros ajustes
                                let campo19 = (campo19Value !== null && campo19Value !== ".00") ? formatearNumero(campo19Value) : "0.00";
                                let campo20Value = result.getValue(columns[18]);//Valor de revaluación voluntaria
                                let campo20 = (campo20Value !== null && campo20Value !== ".00") ? formatearNumero(campo20Value) : "0.00";
                                let campo21Value = result.getValue(columns[19]);//Valor de revaluacion reorg. sociedades
                                let campo21 = (campo21Value !== null && campo21Value !== ".00") ? formatearNumero(campo21Value) : "0.00";
                                let campo22Value = result.getValue(columns[20]);//Valor otras revaluaciones
                                let campo22 = (campo22Value !== null && campo22Value !== ".00") ? formatearNumero(campo22Value) : "0.00";
                                let campo23Value = result.getValue(columns[21]);//Importe del valor del ajuste inflación
                                let campo23 = (campo23Value != null && campo23Value !== ".00" ? formatearNumero(campo23Value) : "0.00");
                                //let campo24Value = result.getValue(columns[22]);//Fecha adquisicion
                                let campo24 = result.getValue(columns[22]);
                                let campo25 = result.getValue(columns[23]);//Fecha inicial de uso

                                if (campo24) {
                                    try {
                                        let yearCampo24 = (campo24).split('/')[2]
                                        //log.error('yearCampo24', yearCampo24)
                                        if (yearCampo24 == auxiliaryRecords.period.periodYear) {
                                            campo15 = "0.00"
                                        }
                                    } catch (error) {
                                        log.error("yearCampo24error", error)
                                    }
                                }
                                // log.error('campo25', campo25)
                                //log.error("resultAux length", resultAux.length);
                                //log.error("resultAux2 length", resultAux2.length);
                                //log.error("resultAux SETEO i", i);
                                //log.error("resultAux SETEO i", resultAux[i].value);

                                let campo26 = result.getValue(columns[24]);//Codigo método aplicado
                                let campo27 = result.getValue(columns[25]);//Numero de documetno de autorización - fe
                                let campo28 = parseFloat(result.getValue(columns[26])).toFixed(2);//Porcentaje depreciación

                                // [MB] INI Cambio en logica de valores 

                                //log.error("CUO campo02", campo02);
                                let objBusqueda = [];
                                let objBusqueda2 = [];
                                objBusqueda = resultAux.find(({ activo }) => activo == result.getValue(columns[3]));
                                objBusqueda2 = resultAux2.find(({ activo }) => activo == result.getValue(columns[3]));



                                //log.error("objBusqueda 937 " + cuoPadre, objBusqueda);


                                //log.error("objBusqueda2 940 " + cuoPadre, objBusqueda2);



                                //let campo29Value=(resultAux != undefined && resultAux.length > 0 && resultAux[i] != undefined ? resultAux[i].value : "0.00"); //result.getValue(columns[27]); //Valor de la depreciación sin revaluación
                                let campo29Value = (objBusqueda != null && objBusqueda != [] ? objBusqueda.value : "0.00");
                                let campo29 = (campo29Value != null && campo29Value !== ".00" ? formatearNumero(campo29Value) : "0.00");//Depreciación acumulada
                                if (result.getValue(columns[3]) == 'FAM042777') {
                                    ////log.debug('campo296 modificado 1180', campo29);
                                }

                                //let campo30Value=(resultAux2 != undefined && resultAux2.length > 0  && resultAux2[i] != undefined ? resultAux2[i].value : "0.00");  // result.getValue(columns[28]); //Valor de la depreciación sin revaluación
                                let campo30Value = (objBusqueda2 != null && objBusqueda2 != [] ? objBusqueda2.value : "0.00");

                                //log.error("campo30Value 946", campo30Value);

                                let campo30 = (campo30Value != null && campo30Value !== ".00" ? formatearNumero(campo30Value) : "0.00");

                                // [MB] FIN
                                let campo31 = '0.00';
                                let campo31Value = Number(campo29) + Number(campo30); //result.getValue(columns[29]);//result.getValue(columns[29]);//Valor de la depreciación 
                                if (debeIncluir) {
                                    campo31 = (campo31Value != null && campo31Value !== ".00" ? parseFloat(campo31Value).toFixed(2) : "0.00");
                                } else {
                                    campo31 = "0.00";
                                }
                                //if (campo02 == '13601336') {
                                //log.error('campo31Value 1036', campo31Value);
                                //log.error('campo31 1037', campo31);
                                //}
                                let campo32Value = result.getValue(columns[30]);//result.getValue(columns[30]);//Valor de la depreciación otros ajustes
                                let campo32 = (campo32Value != null && campo32Value !== ".00" ? formatearNumero(campo32Value) : "0.00");
                                let campo33Value = result.getValue(columns[31]);//result.getValue(columns[31]);//Valor de la depreciación voluntaria
                                let campo33 = (campo33Value != null && campo33Value !== ".00" ? formatearNumero(campo33Value) : "0.00");
                                let campo34Value = result.getValue(columns[32]);//result.getValue(columns[32]);//Valor de la depreciación reorg. sociadades
                                let campo34 = (campo34Value != null && campo34Value !== ".00" ? formatearNumero(campo34Value) : "0.00");
                                let campo35Value = result.getValue(columns[33]);//result.getValue(columns[33]);//Valor de la depreciación otras revaluaciones
                                let campo35 = (campo35Value != null && campo35Value !== ".00" ? formatearNumero(campo35Value) : "0.00");
                                let campo36Value = result.getValue(columns[34]);//result.getValue(columns[34]);//Valor ajusrte por inflacin
                                let campo36 = (campo36Value != null && campo36Value !== ".00" ? formatearNumero(campo36Value) : "0.00");
                                //let campo37 = result.getValue(columns[35]);//result.getValue(columns[35]);//Estado operacion
                                let campo38 = '';
                                campo05 = campo05.replace('_', '');
                                if (campo05 == 'FAM042777') {
                        log.error('Encontrado AFC_003267 en activo fijo linea 1209', [campo05, campo29,campo29Value, campo28 , campo02,objBusqueda,cuoPadre,result.getValue(columns[3])]);
                    }
                    
                    
                                //log.error('Valor campo05 983', campo05);

                                //fileContent += `${campo01}|${campo02}|${campo03}|${campo04}|${campo05}|${campo06}|${campo07}|${campo08}|${campo09}|${campo10}|${campo11}|${campo12}|${campo13}|${campo14}|${campo15}|${campo16}|${campo17}|${campo18}|${campo19}|${campo20}|${campo21}|${campo22}|${campo23}|${campo24}|${campo25}|${campo26}|${campo27}|${campo28}|${campo29}|${campo30}|${campo31}|${campo32}|${campo33}|${campo34}|${campo35}|${campo36}|${campo37}|${campo38}\n`;
                                if (scriptParameters.format == "CSV") {
                                    fileContent += `${campo01},${campo02},${campo03},${campo04},${campo05},${campo06},${campo07},${campo08},${campo09},${campo10},${campo11},${campo12},${campo13},${campo14},${campo15},${campo16},${campo17},${campo18},${campo19},${campo20},${campo21},${campo22},${campo23},${campo24},${campo25},${campo26},${campo27},${campo28},${campo29},${campo30},${campo31},${campo32},${campo33},${campo34},${campo35},${campo36},${campo37},${campo38}\n`;

                                } else {
                                    fileContent += `${campo01}|${campo02}|${campo03}|${campo04}|${campo05}|${campo06}|${campo07}|${campo08}|${campo09}|${campo10}|${campo11}|${campo12}|${campo13}|${campo14}|${campo15}|${campo16}|${campo17}|${campo18}|${campo19}|${campo20}|${campo21}|${campo22}|${campo23}|${campo24}|${campo25}|${campo26}|${campo27}|${campo28}|${campo29}|${campo30}|${campo31}|${campo32}|${campo33}|${campo34}|${campo35}|${campo36}|${campo37}|${campo38}\n`;

                                }

                            }

                        }


                    }
                    else {
                        if (accountactivoFijo[campo05] != undefined) {

                            // log.error('Paso If accountactivoFijo[campo05] != undefined', accountactivoFijo[campo05]);

                            let dataFromFirstFunction = accountactivoFijo[campo05];
                            //log.error('dataFromFirstFunction',dataFromFirstFunction);

                            // ! 9

                            let campo01 = auxiliaryRecords.period.periodYear; // Año
                            let month = '00';
                            let day = '00';

                            if (Number(campo01) < 2010) {
                                    campo01 = '2010' + '00' + '00';
                                } else {
                                    campo01 = campo01 + '00' + '00';
                                }
                                if (campo01 == '201500000000'){
                                    log.debug(  'Encontrado 201500000000 en activo fijo linea 1277', campo01);
                                }


                            let campo02 = result.getValue(columns[41]) ? result.getValue(columns[41]) + '-' + result.getValue(columns[42]) : result.getValue(columns[0]) + '-' + result.getValue(columns[42]);; //CUO
                            
                                ////log.debug('campo296 modificado 1293', campo02);
                            
                            // ? ME0361
                            if (campo02) {
                                if (typeof campo02 == "string") {
                                    if (campo02.length > 40) {
                                        campo02 = campo02.substring(0, 40);
                                    }
                                }
                            }
                            let campo03;
                            campo03 = buildCampo03(result.getValue(columns[41]) ? 'M' + result.getValue(columns[41]) : 'M' + result.getValue(columns[0]).replace('_', ''));




                            if (campo03 == 'MAFC000005' || campo03 == 'M000005') {
                                log.error('campo03 antes de buildCampo03', [campo03, result.getValue(columns[41]), result.getValue(columns[0])]);
                            }

                            let cuoPadre = result.getValue(columns[0]);

                            // ANALIZANDO PARA LOS CAMPOS: CAMPO02 Y CAMPO03
                            if (result.getValue(columns[37]) == 'Completamente depreciado' || result.getValue(columns[37]) == 'Fully Depreciated') {
                                // helper para parsear fechas comunes (DD/MM/YYYY o ISO)
                                function parseDateFlexible(v) {
                                    if (!v && v !== 0) return null;
                                    if (v instanceof Date && !isNaN(v)) return v;
                                    const s = String(v).trim();
                                    // intento ISO/US natural
                                    const dIso = new Date(s);
                                    if (!isNaN(dIso)) return dIso;
                                    // intento DD/MM/YYYY o D/M/YYYY
                                    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
                                    if (m) {
                                        const day = Number(m[1]), month = Number(m[2]) - 1, year = Number(m[3]);
                                        const d = new Date(year, month, day);
                                        return isNaN(d) ? null : d;
                                    }
                                    return null;
                                }

                                const endDate = parseDateFlexible(auxiliaryRecords.period.endDate);
                                // filtrar candidatos por CUO y fecha <= endDate
                                const candidatos = resultPrimerList
                                    .filter(x => String(x.cuo) === String(cuoPadre))
                                    .map(x => {
                                        return Object.assign({}, x, { __fechaObj: parseDateFlexible(x.fechaAsiento) });
                                    })
                                    .filter(x => x.__fechaObj && endDate && x.__fechaObj <= endDate);

                                if (candidatos.length) {
                                    // ordenar por fecha descendente y tomar el más reciente
                                    candidatos.sort((a, b) => b.__fechaObj - a.__fechaObj);
                                    const objPrimero = candidatos[0];

                                    // buscar en segundo listado por nameAsiento
                                    const objFiltradoSeteo = resultSegundoList.find(({ nameAsiento }) => nameAsiento === objPrimero.nameAsiento);

                                    if (objFiltradoSeteo) {
                                        campo02 = result.getValue(columns[41])
                                            ? result.getValue(columns[41]) + '-' + result.getValue(columns[42])
                                            : objFiltradoSeteo.idInternoAsiento + '-' + result.getValue(columns[42]);

                                        campo03 = 'M' + objFiltradoSeteo.idInternoAsiento;

                                       
                                            ////log.debug('campo296 modificado 1300', campo02);
                                        
                                    } else {
                                        // fallback: no se encontró en resultSegundoList
                                        //////log.debug('objFiltradoSeteo no encontrado para nameAsiento', objPrimero.nameAsiento);
                                    }
                                } else {
                                    // no hay candidatos hasta la fecha de corte
                                    //////log.debug('No hay asientos candidatos <= endDate para CUO', { cuoPadre, endDate: String(endDate) });
                                }
                            }

                            else if (result.getValue(columns[37]) == 'Depreciándose' || result.getValue(columns[37]) == 'Depreciating') {

                                if (result.getValue(columns[38]).substring(6, 10) > auxiliaryRecords.period.periodYear) {
                                    // * Si la fecha de la ultima depreciacion es mayor al año consultado coloca el id interno del 
                                    // * asiento de la depreciacion del año consultado

                                    let objPrimero = resultPrimerList.filter(x => x.cuo === cuoPadre && x.fechaAsiento === '31/12/' + auxiliaryRecords.period.periodYear);

                                    if (objPrimero[0] != undefined && objPrimero[0] != null && objPrimero[0] != '') {

                                        // log.error('ENTRO objPrimero != null CUO: ' + cuoPadre, objPrimero);

                                        //let objFiltradoSeteo = [];
                                        let objFiltradoSeteo = resultSegundoList.find(({ nameAsiento }) => nameAsiento === objPrimero[0].nameAsiento);
                                        // log.error('objFiltradoSeteo', objFiltradoSeteo);

                                        if (objFiltradoSeteo != null) {

                                            //log.error('ENTRO objFiltradoSeteo != null CUO: ' + cuoPadre, objFiltradoSeteo);

                                            campo02 = result.getValue(columns[41]) ? result.getValue(columns[41]) + '-' + result.getValue(columns[42]) : objFiltradoSeteo.idInternoAsiento + '-' + result.getValue(columns[42])

                                                ////log.debug('campo296 modificado 1335', campo02);
                                            
                                            campo03 = 'M' + objFiltradoSeteo.idInternoAsiento;
                                        }

                                    }

                                } else {

                                    let objPrimero = resultPrimerList.filter(x => x.cuo === cuoPadre && x.fechaAsiento === result.getValue(columns[38]));

                                    if (objPrimero[0] != undefined && objPrimero[0] != null && objPrimero[0] != '') {

                                        // log.error('ENTRO objPrimero != null CUO: ' + cuoPadre, objPrimero);

                                        //let objFiltradoSeteo = [];
                                        let objFiltradoSeteo = resultSegundoList.find(({ nameAsiento }) => nameAsiento === objPrimero[0].nameAsiento);

                                        if (objFiltradoSeteo != null) {

                                            //log.error('ENTRO objFiltradoSeteo != null CUO: ' + cuoPadre, objFiltradoSeteo);

                                            campo02 = result.getValue(columns[41]) ? result.getValue(columns[41]) + '-' + result.getValue(columns[42]) : objFiltradoSeteo.idInternoAsiento + '-' + result.getValue(columns[42])

                                           
                                            ////log.debug('campo296 modificado 1360', campo02);

                                            campo03 = 'M' + objFiltradoSeteo.idInternoAsiento;
                                        }

                                    }

                                }

                            }

                            // ----------------------------------------------------

                            let campo04 = result.getValue(columns[2]);//Codigo de Catálogo
                            //let campo05=result.getValue(columns[4]);//Codigo Propio
                            let campo06 = '';//Codigo Catalogo
                            let campo07 = dataFromFirstFunction.campo07;//Codigo de existencia
                            let campo08 = dataFromFirstFunction.campo08;//Codigo de tipo de activo fijo
                            let campo09 = dataFromFirstFunction.campo09;//Codigo de la cuenta contable
                            let campo10 = result.getValue(columns[8]);//Estado del activo fijo
                            let campo11 = result.getValue(columns[9]);//Descripcion del activo fijo

                            if (campo11) {
                                campo11 = __validateSpecialCharacters(campo11);
                                if (typeof campo11 == "string") {
                                    if (campo11.length > 40) {
                                        campo11 = campo11.substring(0, 40);
                                    }
                                }
                            }

                            let campo12 = result.getValue(columns[10]); // Marca

                            if (campo12 != "-") {
                                //log.error("ANTES", campo12)
                                campo12 = __validateSpecialCharacters(campo12);
                                //log.error("despues", campo12 + " - " + typeof campo12);
                            }

                            if (!campo12 || campo12 == "-") {
                                campo12 = "-";
                            } else {
                                if (typeof campo12 == "string") {
                                    if (campo12.length > 20) {
                                        campo12 = campo12.substring(0, 20);
                                    }
                                }
                            }
                            //let campo12 = (campo12Value !== null  && campo12Value !== " ") ? campo12Value : "-";
                            let campo13 = result.getValue(columns[11]);//Modelo de activo fijo

                            if (campo13 != "-") {
                                campo13 = __validateSpecialCharacters(campo13);
                            }

                            if (!campo13 || campo13 == "-") {
                                campo13 = "-";
                            } else {
                                if (typeof campo13 == "string") {
                                    if (campo13.length > 20) {
                                        campo13 = campo13.substring(0, 20);
                                    }
                                }
                            }
                            let campo14 = result.getValue(columns[12]);//Numero de serie

                            if (campo14 != "-") {
                                campo14 = __validateSpecialCharacters(campo14);
                            }

                            /*if (i < 2) {
                                log.error("aux", campo14)
                                log.error("aux", campo14.length)
                                log.error("aux", typeof campo14)
                                if(typeof campo14 == 'string'){
                                    log.error("aux", typeof campo14)
                                }
                            }*/
                            if (!campo14 || campo14 == "-") {
                                campo14 = "-";
                            } else {
                                campo14 = __validateSpecialCharacters(campo14);
                                if (typeof campo14 == "string") {
                                    if (campo14.length > 30) {
                                        campo14 = campo14.substring(0, 30);
                                    }
                                }
                            }

                            // [MB] [I] PARA ACTIVOS ADQUIRIDOS Y DEPRECIADOS

                            // log.error('Importe saldo --> ' + cuoPadre, result.getValue(columns[13]));
                            // log.error('Importe adq. adicionales --> ' + cuoPadre, result.getValue(columns[14]));

                            let campo15Value = result.getValue(columns[13]);//Importe del saldo
                            //log.error('campo15Value 1203', campo15Value);
                            let campo15 = (campo15Value != null && campo15Value !== ".00" ? formatearNumero(campo15Value) : "0.00");
                            //log.error('campo15 1205', [campo15, typeof campo15, formatearNumero(campo15Value)]);
                            let campo16 = formatearNumero(result.getValue(columns[14]));//Importe adq. adicionales

                            // log.error('campo15 --> 1 ' + cuoPadre, campo15);
                            // log.error('campo16 --> 1 ' + cuoPadre, campo16);

                            if (PerifechaAdqui == auxiliaryRecords.period.periodYear) {
                                campo15 = 0;
                            } else {
                                campo16 = '0.00';
                                if (Number(PerifechaAdqui) < 2010) {
                                    campo01 = '2010' + '00' + day;
                                } else {
                                    campo01 = PerifechaAdqui + '00' + day;
                                }
                                if (campo01 == '201500000000'){
                                    log.debug(  'Encontrado 201500000000 en activo fijo linea 1522', campo01);
                                }
                                campo37 = '9';
                            }

                            /*if (PerifechaAdqui == auxiliaryRecords.period.periodYear) {
                                campo15 = 0;
                            } else {
                                campo16 = '0.00';
                                campo01 = PerifechaAdqui + month + day;
                                campo37 = '9';
                            }*/

                            // log.error('campo15 --> 2 ' + cuoPadre, campo15);
                            // log.error('campo16 --> 2 ' + cuoPadre, campo16);

                            // [MB] [F] PARA ACTIVOS ADQUIRIDOS Y DEPRECIADOS

                            //let campo17='';//Importe mejoras
                            let campo17Value = result.getValue(columns[15]);
                            let campo17 = (campo17Value !== null && campo17Value !== ".00") ? formatearNumero(campo17Value) : "0.00";
                            let campo18Value = result.getValue(columns[16]);//Importe de los retiros
                            let campo18 = (campo18Value !== null && campo18Value !== ".00") ? formatearNumero(campo18Value) : "0.00";
                            campo18 = campo18 == ".01" ? "0.00" : campo18;
                            if (campo02 == '13601336') {
                                //log.error('campo18Value 1251', campo18Value);
                                //log.error('campo18 1252', campo18);
                            }
                            let campo19Value = result.getValue(columns[17]); //Importe por otros ajustes
                            let campo19 = (campo19Value !== null && campo19Value !== ".00") ? formatearNumero(campo19Value) : "0.00";
                            let campo20Value = result.getValue(columns[18]);//Valor de revaluación voluntaria
                            let campo20 = (campo20Value !== null && campo20Value !== ".00") ? formatearNumero(campo20Value) : "0.00";
                            let campo21Value = result.getValue(columns[19]);//Valor de revaluacion reorg. sociedades
                            let campo21 = (campo21Value !== null && campo21Value !== ".00") ? formatearNumero(campo21Value) : "0.00";
                            let campo22Value = result.getValue(columns[20]);//Valor otras revaluaciones
                            let campo22 = (campo22Value !== null && campo22Value !== ".00") ? formatearNumero(campo22Value) : "0.00";
                            let campo23Value = result.getValue(columns[21]);//Importe del valor del ajuste inflación
                            let campo23 = (campo23Value != null && campo23Value !== ".00" ? formatearNumero(campo23Value) : "0.00");
                            //let campo24Value = result.getValue(columns[22]);//Fecha adquisicion
                            let campo24 = result.getValue(columns[22]);
                            let campo25 = result.getValue(columns[23]);//Fecha inicial de uso

                            if (campo24) {
                                try {
                                    let yearCampo24 = (campo24).split('/')[2]
                                    //log.error('yearCampo25', yearCampo25)
                                    if (yearCampo24 == auxiliaryRecords.period.periodYear) {
                                        campo15 = "0.00"
                                    }
                                } catch (error) {
                                    //log.error("yearCampo25error", error)
                                }
                            }
                            // log.error('campo25', campo25)
                            //log.error("resultAux length", resultAux.length);
                            //log.error("resultAux2 length", resultAux2.length);
                            //log.error("resultAux SETEO i", i);
                            //log.error("resultAux SETEO i", resultAux[i].value);

                            let campo26 = result.getValue(columns[24]);//Codigo método aplicado
                            let campo27 = result.getValue(columns[25]);//Numero de documetno de autorización - fe
                            let campo28 = parseFloat(result.getValue(columns[26])).toFixed(2);//Porcentaje depreciación

                            // [MB] INI Cambio en logica de valores 

                            //log.error("CUO campo02", campo02);
                            let objBusqueda = [];
                            let objBusqueda2 = [];
                            objBusqueda = resultAux.find(({ activo }) => activo === result.getValue(columns[3]));
                            objBusqueda2 = resultAux2.find(({ activo }) => activo === result.getValue(columns[3]));
                            // log.error("resultAux", resultAux);
                            //log.error("resultAux2", resultAux2);

                            //log.error("CUO Padre ", cuoPadre);
                            //log.error("CUO ", resultAux.cuo);
                            //log.error("CUO 2 ", resultAux2.cuo);
                            //log.error("objBusqueda 1263 " + campo02  , objBusqueda);


                            //log.error("objBusqueda2 1264 " + campo02 , objBusqueda2);


                            //let campo29Value=(resultAux != undefined && resultAux.length > 0 && resultAux[i] != undefined ? resultAux[i].value : "0.00"); //result.getValue(columns[27]); //Valor de la depreciación sin revaluación
                            let campo29Value = (objBusqueda != null && objBusqueda != [] ? objBusqueda.value : "0.00");
                            let campo29 = (campo29Value != null && campo29Value !== ".00" ? formatearNumero(campo29Value) : "0.00");  //Depreciación acumulada

                            //let campo30Value=(resultAux2 != undefined && resultAux2.length > 0  && resultAux2[i] != undefined ? resultAux2[i].value : "0.00");  // result.getValue(columns[28]); //Valor de la depreciación sin revaluación
                            let campo30Value = (objBusqueda2 != null && objBusqueda2 != [] ? objBusqueda2.value : "0.00");

                            //log.error("campo30Value 1272", campo30Value);

                            let campo30 = (campo30Value != null && campo30Value !== ".00" ? formatearNumero(campo30Value) : "0.00");

                            // [MB] FIN

                            let campo31Value = parseFloat(result.getValue(columns[29])).toFixed(2);//result.getValue(columns[29]);//Valor de la depreciación 
                            let campo31 = (campo31Value != null && campo31Value !== ".00" ? formatearNumero(campo31Value) : "0.00");
                            let campo32Value = result.getValue(columns[30]);//result.getValue(columns[30]);//Valor de la depreciación otros ajustes
                            let campo32 = (campo32Value != null && campo32Value !== ".00" ? formatearNumero(campo32Value) : "0.00");
                            let campo33Value = result.getValue(columns[31]);//result.getValue(columns[31]);//Valor de la depreciación voluntaria
                            let campo33 = (campo33Value != null && campo33Value !== ".00" ? formatearNumero(campo33Value) : "0.00");
                            let campo34Value = result.getValue(columns[32]);//result.getValue(columns[32]);//Valor de la depreciación reorg. sociadades
                            let campo34 = (campo34Value != null && campo34Value !== ".00" ? formatearNumero(campo34Value) : "0.00");
                            let campo35Value = result.getValue(columns[33]);//result.getValue(columns[33]);//Valor de la depreciación otras revaluaciones
                            let campo35 = (campo35Value != null && campo35Value !== ".00" ? formatearNumero(campo35Value) : "0.00");
                            let campo36Value = result.getValue(columns[34]);//result.getValue(columns[34]);//Valor ajusrte por inflacin
                            let campo36 = (campo36Value != null && campo36Value !== ".00" ? formatearNumero(campo36Value) : "0.00");
                            //let campo37 = result.getValue(columns[35]);//result.getValue(columns[35]);//Estado operacion
                            let campo38 = '';
                            campo05 = campo05.replace('_', '');
                            if (campo05 == 'FAM042777') {
                                log.error('Encontrado AFC_003267 en activo fijo linea 1591', campo05);
                            }

                            //fileContent += `${campo01},${campo02},${campo03},${campo04},${campo05},${campo06},${campo07},${campo08},${campo09},${campo10},${campo11},${campo12},${campo13},${campo14},${campo15},${campo16},${campo17},${campo18},${campo19},${campo20},${campo21},${campo22},${campo23},${campo24},${campo25},${campo26},${campo27},${campo28},${campo29},${campo30},${campo31},${campo32},${campo33},${campo34},${campo35},${campo36},${campo37},${campo38}\n`;
                            if (scriptParameters.format == "CSV") {
                                fileContent += `${campo01},${campo02},${campo03},${campo04},${campo05},${campo06},${campo07},${campo08},${campo09},${campo10},${campo11},${campo12},${campo13},${campo14},${campo15},${campo16},${campo17},${campo18},${campo19},${campo20},${campo21},${campo22},${campo23},${campo24},${campo25},${campo26},${campo27},${campo28},${campo29},${campo30},${campo31},${campo32},${campo33},${campo34},${campo35},${campo36},${campo37},${campo38}\n`;

                            } else {
                                fileContent += `${campo01}|${campo02}|${campo03}|${campo04}|${campo05}|${campo06}|${campo07}|${campo08}|${campo09}|${campo10}|${campo11}|${campo12}|${campo13}|${campo14}|${campo15}|${campo16}|${campo17}|${campo18}|${campo19}|${campo20}|${campo21}|${campo22}|${campo23}|${campo24}|${campo25}|${campo26}|${campo27}|${campo28}|${campo29}|${campo30}|${campo31}|${campo32}|${campo33}|${campo34}|${campo35}|${campo36}|${campo37}|${campo38}\n`;

                            }
                        }
                    }

                    i++;
                });
            });
            for (let i = 0; i < activosNuevos.length; i++) {
                if (scriptParameters.format == "CSV") {
                    fileContent += `${activosNuevos[i].campo01},${activosNuevos[i].campo02},${activosNuevos[i].campo03},${activosNuevos[i].campo04},${activosNuevos[i].campo05},${activosNuevos[i].campo06},${activosNuevos[i].campo07},${activosNuevos[i].campo08},${activosNuevos[i].campo09},${activosNuevos[i].campo10},${activosNuevos[i].campo11},${activosNuevos[i].campo12},${activosNuevos[i].campo13},${activosNuevos[i].campo14},${activosNuevos[i].campo15},${activosNuevos[i].campo16},${activosNuevos[i].campo17},${activosNuevos[i].campo18},${activosNuevos[i].campo19},${activosNuevos[i].campo20},${activosNuevos[i].campo21},${activosNuevos[i].campo22},${activosNuevos[i].campo23},${activosNuevos[i].campo24},${activosNuevos[i].campo25},${activosNuevos[i].campo26},${activosNuevos[i].campo27},${activosNuevos[i].campo28},${activosNuevos[i].campo29},${activosNuevos[i].campo30},${activosNuevos[i].campo31},${activosNuevos[i].campo32},${activosNuevos[i].campo33},${activosNuevos[i].campo34},${activosNuevos[i].campo35},${activosNuevos[i].campo36},${activosNuevos[i].campo37},${activosNuevos[i].campo38}\n`;
                } else {
                    fileContent += `${activosNuevos[i].campo01}|${activosNuevos[i].campo02}|${activosNuevos[i].campo03}|${activosNuevos[i].campo04}|${activosNuevos[i].campo05}|${activosNuevos[i].campo06}|${activosNuevos[i].campo07}|${activosNuevos[i].campo08}|${activosNuevos[i].campo09}|${activosNuevos[i].campo10}|${activosNuevos[i].campo11}|${activosNuevos[i].campo12}|${activosNuevos[i].campo13}|${activosNuevos[i].campo14}|${activosNuevos[i].campo15}|${activosNuevos[i].campo16}|${activosNuevos[i].campo17}|${activosNuevos[i].campo18}|${activosNuevos[i].campo19}|${activosNuevos[i].campo20}|${activosNuevos[i].campo21}|${activosNuevos[i].campo22}|${activosNuevos[i].campo23}|${activosNuevos[i].campo24}|${activosNuevos[i].campo25}|${activosNuevos[i].campo26}|${activosNuevos[i].campo27}|${activosNuevos[i].campo28}|${activosNuevos[i].campo29}|${activosNuevos[i].campo30}|${activosNuevos[i].campo31}|${activosNuevos[i].campo32}|${activosNuevos[i].campo33}|${activosNuevos[i].campo34}|${activosNuevos[i].campo35}|${activosNuevos[i].campo36}|${activosNuevos[i].campo37}|${activosNuevos[i].campo38}\n`;
                }
            }

            saveFile(`${headerString}${fileContent}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const formatearNumero = (numeroStr) => {
            // Verifica si la cadena comienza con un punto
            if (numeroStr.startsWith('.')) {
                // Añade un 0 al principio
                return '0' + numeroStr;
            }
            return numeroStr; // Si no, devuelve la cadena original
        }

        const saveFile = (fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize) => {
            if (fileContent) {
                auxiliaryFileContentSize = 1;
            }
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
            // valores a escribir
            let values = {};
            if (environmentFeatures.hasSubsidiaries) {
                values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId;
            }
            values.custrecord_ns_report_log = fileName;
            values.custrecord_ns_status_log = 'Generated';
            values.custrecord_ns_book_log = 'Libro de Reg. Activos Fijos - Detalle de los Activos Fijos Revaluados y No Revaluados';
            values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;

            // Intento 1: submitFields (rápido, recomendado)
            try {
                ////log.debug('updateLogRecord', { method: 'submitFields', logRecordId, values });
                const res = record.submitFields({
                    type: "customrecord_ns_custrec_gen_logs",
                    id: logRecordId,
                    values: values
                });
                ////log.debug('updateLogRecord_success_submitFields', { logRecordId, res });
                return res || logRecordId;
            } catch (errSubmit) {
                // Falló submitFields: lo logueamos y realizamos fallback a record.load + setValue + save
                log.error('updateLogRecord_submitFields_failed', { err: errSubmit, logRecordId });
            }

            // Intento 2: load -> setValue(s) -> save (más seguro, aunque más costoso)
            try {
                ////log.debug('updateLogRecord', { method: 'load_then_save', logRecordId });
                const rec = record.load({
                    type: "customrecord_ns_custrec_gen_logs",
                    id: logRecordId,
                    isDynamic: false
                });

                // setear todos los campos desde el objeto values
                Object.keys(values).forEach(function (fld) {
                    try {
                        rec.setValue({ fieldId: fld, value: values[fld] });
                    } catch (eSet) {
                        // Si un campo falla, lo registramos pero continuamos con los demás
                        log.error('updateLogRecord_setValue_failed', { field: fld, error: eSet });
                    }
                });

                const savedId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ////log.debug('updateLogRecord_success_load_save', { savedId, logRecordId });
                return savedId;
            } catch (errLoadSave) {
                // Si también falla el load/save, lo logueamos y devolvemos null
                log.error('updateLogRecord_load_save_failed', { err: errLoadSave, logRecordId });
                return null;
            }
        };


        /**
     * @description Return the size of a string
     * @param {String} s 
     * @returns {Number}
     */
        /*
        function __validateSpecialCharacters(s) {
            var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—-ªº·&/\,";
            var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo   ao.y   ";
      
            s = s.toString();
      
            for (var c = 0; c < s.length; c++) {
              for (var special = 0; special < AccChars.length; special++) {
                if (s.charAt(c) == AccChars.charAt(special)) {
                  s = s.substring(0, c) + RegChars.charAt(special) + s.substring(c + 1, s.length);
                }
              }
            }
      
            return s;
          }
          */
        function __validateSpecialCharacters(s) {
            var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—-ªº·&/\,";
            var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo   ao.y   ";

            // Convertir la cadena a string y dividirla por saltos de línea
            var lines = s.toString().split(/\r?\n/);
            var result = "";

            for (var i = 0; i < lines.length; i++) {
                var line = lines[i].trim(); // Eliminar espacios en blanco al inicio y al final de la línea

                if (line !== "") {
                    // Procesar cada línea para reemplazar caracteres especiales
                    var processedLine = "";
                    var lastCharWasSpace = false;

                    for (var c = 0; c < line.length; c++) {
                        var found = false;

                        // Verificar si el carácter actual es un carácter especial a reemplazar
                        for (var special = 0; special < AccChars.length; special++) {
                            if (line.charAt(c) == AccChars.charAt(special)) {
                                processedLine += RegChars.charAt(special);
                                found = true;
                                lastCharWasSpace = false; // Reiniciar la bandera al agregar un carácter especial
                                break; // Salir del bucle interno una vez que se ha encontrado la coincidencia
                            }
                        }

                        if (!found) {
                            // Mantener el carácter original si no es un carácter especial~~**
                            if (line.charAt(c) !== ' ') {
                                processedLine += line.charAt(c); // Agregar el carácter original
                                lastCharWasSpace = false; // Reiniciar la bandera si no es un espacio
                            } else {
                                // Solo agregar un espacio si el último caracter añadido no fue un espacio
                                if (!lastCharWasSpace) {
                                    processedLine += line.charAt(c);
                                    lastCharWasSpace = true; // Establecer la bandera ya que el último caracter añadido es un espacio
                                }
                            }
                        }
                    }

                    result += processedLine.trim() + "\n"; // Agregar la línea procesada al resultado y agregar un salto de línea
                }
            }

            return cleanString(result.trim()); // Devolver el resultado final sin espacios en blanco adicionales
        }

        function cleanString(input) {
            // Definir los caracteres especiales a eliminar
            var specialChars = /[^\w\s]/g; // Expresión regular para encontrar caracteres no alfanuméricos o no espacios

            // Eliminar caracteres especiales y convertir múltiples espacios en uno solo
            var cleaned = input.replace(specialChars, '').replace(/\s{2,}/g, ' ');

            // Eliminar saltos de línea simples y dobles
            cleaned = cleaned.replace(/\r?\n/g, ' ');

            // Eliminar espacios al inicio y al final de la cadena
            cleaned = cleaned.trim();

            return cleaned;
        }



        return {
            execute
        }
    }
)