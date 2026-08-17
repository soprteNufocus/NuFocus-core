/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function (search, recordModulo, email, runtime, log, fileModulo, task, config, format) {
        var scriptObj = runtime.getCurrentScript();

        var filterPeriod;
        var filterSubsidiary;
        var filterFormat;

        var featureSubsidiary;

        var LogID;

        function execute(context) {
            try {
                ObtenerParametrosYFeatures();

                log.debug('filterPeriod', filterPeriod);

                LogID = GenerarLogInicial();

                var ArrCostos = ObtenerCostos();

                log.debug('ArrCostos', ArrCostos);

                if (ArrCostos.length != 0) {
                    var stringFinal = GenerarReporteStr(ArrCostos);

                    saveFile(stringFinal, LogID);
                } else {
                    var stringVacio = GenerarReporteStr([]); // Generar un reporte vacío

                    log.debug('stringVacio', stringVacio);

                    saveFile(stringVacio, LogID);
                }
            } catch (e) {
                log.error('e', e);
            }
        }

        function GenerarLogInicial() {
            var periodLookUp = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['startdate']
            });

            var startdatePeriod_temp = periodLookUp.startdate;

            startdatePeriod_temp = format.parse({
                value: startdatePeriod_temp,
                type: format.Type.DATE
            });

            var periodYear = startdatePeriod_temp.getFullYear();

            var periodStartDate = new Date(periodYear, 0, 1);

            var periodEndDate = new Date(periodYear, 11, 31);

            periodStartDate = format.format({
                value: periodStartDate,
                type: format.Type.DATE
            });

            periodEndDate = format.format({
                value: periodEndDate,
                type: format.Type.DATE
            });

            var periodForLog = getPeriodForLog(periodEndDate);

            var recordlog = recordModulo.create({
                type: 'customrecord_ns_custrec_gen_logs'
            });

            recordlog.setValue('custrecord_ns_subsidiary_log', filterSubsidiary);
            recordlog.setValue('custrecord_ns_periodo_log', periodForLog);
            recordlog.setValue('custrecord_ns_status_log', "Procesando...");
            recordlog.setValue('custrecord_ns_report_log', "Procesando...");
            recordlog.setValue('custrecord_ns_book_log', "Libro Costos 10.2");

            id_log = recordlog.save();

            return id_log;
        }

        function getPeriodForLog(periodEndDate){
            log.error('periodEndDate function', periodEndDate);

            var datosSearch = search.create({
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
            });

            datosSearch = datosSearch.run().getRange(0, 10);

            var idReturn;
            
            if (datosSearch != null && datosSearch != '') {
                var columns = datosSearch[0].columns;
                idReturn = datosSearch[0].getValue(columns[0]);
            }

            return idReturn;
        }

        function saveFile(stringFinal, LogID) {
            var fedIdNumb = GetFedId();

            var obtenerCosto = ObtenerCostos();
            if(obtenerCosto.length != 0){
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString2(filterPeriod) + '100200' + '00' + '1' + '1' + '11_' + LogID;
            }else {
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString2(filterPeriod) + '100200' + '00' + '1' + '0' + '11_' + LogID;
            }
            log.error('nameReportGenerated', nameReportGenerated);

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            });

            if (filterFormat == 'CSV') {
                nameReportGenerated += '.csv';

                var cabecera = 'Periodo,Costo de Materiales y Suministros Directos,Costo de la Mano de Obra Directa,Otros Costos Directos,Gastos de Produccion Indirectos: Materiales y Suministros Indirectos,Gastos de Produccion  Indirectos:Mano de Obra Indirecta,Otros Gastos de Produccion Indirectos,Indica el estado de la operacion\n';
                stringFinal = cabecera + stringFinal;

                var fileObj = fileModulo.create({
                    name: nameReportGenerated,
                    fileType: fileModulo.Type.CSV,
                    contents: stringFinal,
                    encoding: fileModulo.Encoding.UTF8,
                    folder: fileCabinetId,
                    isOnline: true
                });
            } else {
                nameReportGenerated += '.txt';

                var fileObj = fileModulo.create({
                    name: nameReportGenerated,
                    fileType: fileModulo.Type.PLAINTEXT,
                    contents: stringFinal,
                    encoding: fileModulo.Encoding.UTF8,
                    folder: fileCabinetId,
                    isOnline: true
                });
            }

            var fileId = fileObj.save();

            var recordLog = recordModulo.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: LogID
            });

            recordLog.setValue({
                fieldId: 'custrecord_ns_report_log',
                value: '' + nameReportGenerated
            });

            var fileTemp = fileModulo.load({
                id: fileId
            })

            var url = fileTemp.url;

            recordLog.setValue({
                fieldId: 'custrecord_ns_file_cabinet_log',
                value: url + '&_xd=T'
            });

            recordLog.setValue({
                fieldId: 'custrecord_ns_status_log',
                value: 'Generated'
            });

            recordLog.save();
        }

        function GetFedId() {
            if (featureSubsidiary) {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum']
                });

                var fedIdNumb = subLookup.taxidnum;
            } else {
                var configpage = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                var fedIdNumb = configpage.getValue('employerid');
            }

            return fedIdNumb;
        }

        function retornaPeriodoString(filterPeriod) {
            var periodStartDate = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['startdate']
            });

            periodStartDate = periodStartDate.startdate;

            periodStartDate = format.parse({
                value: periodStartDate,
                type: format.Type.DATE
            });

            var month = periodStartDate.getMonth() + 1;

            if ((month + '').length == 1) {
                month = '0' + month;
            }

            var year = periodStartDate.getFullYear();

            return '' + year + month + '00';
        }

        function retornaPeriodoString2(filterPeriod) {
            var periodStartDate = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['startdate']
            });

            periodStartDate = periodStartDate.startdate;

            periodStartDate = format.parse({
                value: periodStartDate,
                type: format.Type.DATE
            });

            var year = periodStartDate.getFullYear();

            return '' + year + '00' + '00';
        }

        function GenerarReporteStr(ArrCostos) {
            var str = '';
            var separador = '|';

            if (filterFormat == 'CSV') {
                separador = ',';
            }

            for (var i = 0; i < ArrCostos.length; i++) {
                // 0. Periodo
                str += retornaPeriodoString(ArrCostos[i][0]);
                str += separador;

                // 1. Costo de Materiales y Suministros Directos
                if (ArrCostos[i][1] == 0) {
                    ArrCostos[i][1] = '0.00';
                }
                str += ArrCostos[i][1];
                str += separador;

                // 2. Costo de la Mano de Obra Directa
                if (ArrCostos[i][2] == 0) {
                    ArrCostos[i][2] = '0.00';
                }
                str += ArrCostos[i][2];
                str += separador;

                // 3. Otros Costos Directos
                if (ArrCostos[i][3] == 0) {
                    ArrCostos[i][3] = '0.00';
                }
                str += ArrCostos[i][3];
                str += separador;

                // 4. Gastos de Producción Indirectos: Materiales y Suministros Indirectos
                if (ArrCostos[i][4] == 0) {
                    ArrCostos[i][4] = '0.00';
                }
                str += ArrCostos[i][4];
                str += separador;

                // 5. Gastos de Producción  Indirectos:Mano de Obra Indirecta
                if (ArrCostos[i][5] == 0) {
                    ArrCostos[i][5] = '0.00';
                }
                str += ArrCostos[i][5];
                str += separador;

                // 6. Otros Gastos de Producción Indirectos
                if (ArrCostos[i][6] == 0) {
                    ArrCostos[i][6] = '0.00';
                }
                str += ArrCostos[i][6];
                str += separador;

                // 7. Indica el estado de la operación
                str += ArrCostos[i][7];
                str += separador;

                str += '\n';
            }

            return str;
        }

        function ObtenerCostos() {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_costo_10_2'
            });

            var filters = searchLoad.filters;

            var filterOne = search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: filterPeriod
            });
            filters.push(filterOne);

            if (featureSubsidiary || featureSubsidiary == 'T') {
                var filterTwo = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: filterSubsidiary
                });
                filters.push(filterTwo);
            }

            var initMinDoc = 0;
            var initMaxDoc = 1000;

            var dbStop = false;

            var ArrReturn = [];

            var resultSet = searchLoad.run();

            while (!dbStop) {
                var result = resultSet.getRange({
                    start: initMinDoc,
                    end: initMaxDoc
                });

                var intLength = result.length;

                if (result != null && result != '') {
                    for (var i = 0; i < intLength; i++) {
                        var columns = searchLoad.columns;

                        var ArrTemp = [];

                        for (var col = 0; col < columns.length; col++) {
                            ArrTemp.push(result[i].getValue(columns[col]));
                        }

                        ArrReturn.push(ArrTemp);
                    }

                    initMinDoc = initMaxDoc;
                    initMaxDoc += 1000;

                    if (intLength != 1000) {
                        dbStop = true;
                        aunHayData = false;
                    }
                } else {
                    dbStop = true;
                }
            }

            return ArrReturn;
        }

        function ObtenerParametrosYFeatures() {
            featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            filterPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_10_2'
            });

            filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_10_2'
            });

            filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_format_ple_10_2'
            });
        }

        return {
            execute: execute
        };
    });