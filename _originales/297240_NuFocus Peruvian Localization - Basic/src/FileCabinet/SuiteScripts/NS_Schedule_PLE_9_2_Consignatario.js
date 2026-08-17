/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */
define(["N/record", "N/runtime", "N/file", "N/email", "N/encode", "N/search",
    "N/format", "N/log", "N/config", "N/task"
],

    function (record, runtime, fileModulo, email, encode, search, format, log,
        config, task) {

        var objContext = runtime.getCurrentScript();

        var paramPeriod;
        var paramSubsi;
        var paramFormato;

        var featureSubsi;

        var recordIdAux;

        var tieneinfo = 0;

        function execute(context) {
            try {
                ObtenerParametrosYFeatures();

                GenerarLog();

                var ArrTransacciones = ObtenerTransacciones();

                log.debug('ArrTransacciones', ArrTransacciones);

                var strReport = GenerarArchivo(ArrTransacciones);

                log.debug('strReport', strReport);

                GuardarArchivo(strReport);
            } catch (err) {
                log.error('err', err);
            }
        }

        function GenerarLog() {
            var customRecordAux = record.create({
                type: 'customrecord_ns_custrec_gen_logs',
                isDynamic: true
            });

            if (featureSubsi || featureSubsi == 'T') {
                var nameDataAux = {
                    custrecord_ns_subsidiary_log: paramSubsi,
                    custrecord_ns_periodo_log: paramPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "Registro del Consignatario 9.2"
                };
            } else {
                var nameDataAux = {
                    custrecord_ns_periodo_log: paramPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "Registro del Consignatario 9.2"
                };
            }

            log.debug('nameDataAux', JSON.stringify(nameDataAux));

            for (var key in nameDataAux) {
                if (nameDataAux.hasOwnProperty(key)) {
                    customRecordAux.setValue({
                        fieldId: key,
                        value: nameDataAux[key]
                    });
                }
            }

            recordIdAux = customRecordAux.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });

            log.debug('recordIdAux', recordIdAux);
        }

        function ObtenerParametrosYFeatures() {
            paramPeriod = objContext.getParameter({
                name: 'custscript_ns_period_ple_9_2'
            });

            paramSubsi = objContext.getParameter({
                name: 'custscript_ns_subsidiary_ple_9_2'
            });

            paramFormato = objContext.getParameter({
                name: 'custscript_ns_format_ple_9_2'
            });

            featureSubsi = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
        }

        function ObtenerTransacciones() {
            var intMin = 0;
            var intMax = 1000;
            var stop = false;
            var ArrReturn = [];
            tieneinfo = 0;

            var savedsearch = search.load({
                id: 'customsearch_ns_pe_reg_consig_9_2'
            });

            if (featureSubsi) {
                var subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [paramSubsi]
                });

                savedsearch.filters.push(subsidiaryFilter);
            }

            var periodFilter = search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: [paramPeriod]
            });

            savedsearch.filters.push(periodFilter);

            var searchresult = savedsearch.run();

            while (!stop) {
                var objResult = searchresult.getRange(intMin, intMax);

                if (objResult != null ) {
                    //tieneinfo = 1;

                    var intLength = objResult.length;

                    if (intLength != 1000) {
                        stop = true;
                    }

                    for (var i = 0; i < intLength; i++) {
                        var columns = objResult[i].columns;

                        var ArrTemp = [];

                        for (var col = 0; col < columns.length; col++) {
                            ArrTemp.push(objResult[i].getValue(columns[col]));
                        }

                        ArrReturn.push(ArrTemp);
                    }

                    if (!stop) {
                        intMin = intMax;
                        intMax += 1000;
                    }
                }
            }

            return ArrReturn;
        }

        function GenerarArchivo(ArrTransacciones) {
            var strFinal = '';
            var separador;

            if (paramFormato == 'CSV') {
                separador = ',';
            } else {
                separador = '|';
            }

            for (var i = 0; i < ArrTransacciones.length; i++) {
                // 0.  Periodo
                //strFinal += ArrTransacciones[i][0];
                //strFinal += separador;

                // 1.  Codigo de Catalogo Utilizado
                strFinal += ArrTransacciones[i][1];
                strFinal += separador;

                // 2.  Tipo de Existencia
                strFinal += ArrTransacciones[i][2];
                strFinal += separador;

                // 3.  Codigo de la Existencia
                strFinal += ArrTransacciones[i][3];
                strFinal += separador;

                // 4.  CUO
                strFinal += ArrTransacciones[i][4];
                strFinal += separador;

                // 5.  Nombre de la Existencia
                strFinal += ArrTransacciones[i][5];
                strFinal += separador;

                // 6.  Codigo de la unidad de medida
                strFinal += ArrTransacciones[i][6];
                strFinal += separador;

                // 7.  Fecha de emision de la guia de remision
                strFinal += ArrTransacciones[i][7];
                strFinal += separador;

                // 8.  Serie de la guia de remision
                if (ArrTransacciones[i][8] != '- None -') {
                    strFinal += ArrTransacciones[i][8];
                }
                strFinal += separador;

                // 9.  Numero de la guia de remision
                if (ArrTransacciones[i][9] != '- None -') {
                    strFinal += ArrTransacciones[i][9];
                }
                strFinal += separador;

                // 10. Tipo de comprobante de pago
                if (ArrTransacciones[i][10] != '- None -') {
                    strFinal += ArrTransacciones[i][10];
                }
                strFinal += separador;

                // 11. Fecha de emision de comprobante de pago
                if (ArrTransacciones[i][11] != '- None -') {
                    strFinal += ArrTransacciones[i][11];
                }
                strFinal += separador;

                // 12. Serie de emision de comprobante de pago
                if (ArrTransacciones[i][12] != '- None -') {
                    strFinal += ArrTransacciones[i][12];
                }
                strFinal += separador;

                // 13. Numero de emision de comprobante de pago
                if (ArrTransacciones[i][13] != '- None -') {
                    strFinal += ArrTransacciones[i][13];
                }
                strFinal += separador;

                // 14. Fecha de entrega o devolucion
                if (ArrTransacciones[i][14] != '- None -') {
                    strFinal += ArrTransacciones[i][14];
                }
                strFinal += separador;

                // 15. Tipo de documento de identidad del consignatario
                strFinal += ArrTransacciones[i][15];
                strFinal += separador;

                // 16. Numero de RUC consignatario
                if (ArrTransacciones[i][16] != '- None -') {
                    strFinal += ArrTransacciones[i][16];
                }
                strFinal += separador;

                // 17. Razon social consignatario
                if (ArrTransacciones[i][17] != '- None -') {
                    strFinal += ArrTransacciones[i][17];
                }
                strFinal += separador;

                // 18. Cantidad bienes entregados
                strFinal += ArrTransacciones[i][18];
                strFinal += separador;

                // 19. Cantidad bienes devueltos
                strFinal += ArrTransacciones[i][19];
                strFinal += separador;

                // 20. Cantidad bienes vendidos
                strFinal += ArrTransacciones[i][20];
                strFinal += separador;

                // 21. Estado de la operacion
                strFinal += ArrTransacciones[i][21];
                strFinal += '\r\n';
            }

            return strFinal;
        }

        function GuardarArchivo(strFinal) {
            var fileCabinetId = objContext.getParameter({
                name: 'custscript_ns_filecabinet_id'
            });

            if (paramFormato == 'CSV') {
                var tipoFormato = fileModulo.Type.CSV;
                var extension = '.csv';
            } else {
                var tipoFormato = fileModulo.Type.PLAINTEXT;
                var extension = '.txt';
            }

            // LERRRRRRRRRRRAAAAMM0009010000OIM1.TXT

            var ruc = ObtenerRuc();

            var periodoString = ObtenerPeriodString();

            var fileName = 'LE' + ruc + periodoString + '090200001' + tieneinfo + '11' + extension;

            var fileObj = fileModulo.create({
                name: fileName,
                fileType: tipoFormato,
                contents: strFinal,
                encoding: fileModulo.Encoding.UTF8,
                folder: fileCabinetId,
                isOnline: true
            });

            var fileID = fileObj.save();

            var customRecord = record.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: recordIdAux
            });

            var fileAux = fileModulo.load({
                id: fileID
            });

            if (featureSubsi || featureSubsi == 'T') {
                var nameData = {
                    custrecord_ns_subsidiary_log: paramSubsi,
                    custrecord_ns_periodo_log: paramPeriod,
                    custrecord_ns_report_log: fileName,
                    custrecord_ns_status_log: 'Generated',
                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                    custrecord_ns_book_log: "Registro del Consignatario 9.2"
                };
            } else {
                var nameData = {
                    custrecord_ns_periodo_log: paramPeriod,
                    custrecord_ns_report_log: fileName,
                    custrecord_ns_status_log: 'Generated',
                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                    custrecord_ns_book_log: "Registro del Consignatario 9.2"
                };
            }

            for (var key in nameData) {
                if (nameData.hasOwnProperty(key)) {
                    customRecord.setValue({
                        fieldId: key,
                        value: nameData[key]
                    });
                }
            }

            var recordId = customRecord.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });
        }

        function ObtenerPeriodString() {
            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: paramPeriod,
                columns: ['periodname', 'startdate']
            });

            var periodStartDate = perLookup.startdate;

            periodStartDate = format.parse({
                value: periodStartDate,
                type: format.Type.DATE
            });

            var month = periodStartDate.getMonth() + 1;

            if ((month + '').length == 1) {
                month = '0' + month;
            }

            var year = periodStartDate.getFullYear();

            return year + month + '00';
        }

        function ObtenerRuc() {
            if (featureSubsi || featureSubsi == 'T') {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: paramSubsi,
                    columns: ['taxidnum']
                });
                return subLookup.taxidnum;
            } else {
                return configpage.getValue('employerid');
            }
        }

        return {
            execute: execute
        };

    });