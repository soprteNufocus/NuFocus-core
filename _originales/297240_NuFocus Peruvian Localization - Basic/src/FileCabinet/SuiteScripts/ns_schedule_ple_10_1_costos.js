/**
 *@NApiVersion 2.1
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
                var costInicial = ObtenerCostosInicial()
                var costoJournal = ObtenerCostosJournal()
                var costosAjustesVarios = ObtenerCostosAjustesVarios()
                log.debug('costInicial', costInicial);
                log.debug('costoJournal', costoJournal);
                log.debug('costosAjustesVarios', costosAjustesVarios);
                log.debug('ArrCostos antes', ArrCostos);

                if (ArrCostos.length != 0) {
                    // ArrCostos = AgruparCostos(ArrCostos, costInicial);

                    // log.debug('ArrCostos despues', ArrCostos);

                    var stringFinal = GenerarReporteStr(ArrCostos, costInicial, costoJournal, costosAjustesVarios);

                    log.debug('stringFinal', stringFinal);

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

        function AgruparCostos(ArrCostos, costInicial) {
            var ArrReturn = [];

            var columna0;
            var columna1;
            var columna2 = 0;
            var columna3 = 0;
            var columna4 = 0;
            var columna5;
            var columna6 = 0;

            for (var i = 0; i < ArrCostos.length; i++) {
                columna0 = ArrCostos[i][0];
                columna1 = ArrCostos[i][1];
                // columna2 += Number(ArrCostos[i][2]);
                // columna3 += Number(ArrCostos[i][3]);
                // columna4 += Number(ArrCostos[i][4]);
                //columna2 += Math.round(Number(ArrCostos[i][2]) * 100);
                columna3 += Math.round(Number(ArrCostos[i][3]) * 100);
                columna4 += Math.round(Number(ArrCostos[i][4]) * 100);
                columna5 = ArrCostos[i][5];
                columna6 += Math.round(Number(ArrCostos[i][6]) * 100);

            }

            columna2 /= 100;
            columna3 /= 100;
            columna4 /= 100;
            columna6 /= 100;

            var ArrTemp = [];
            ArrTemp.push(columna0);
            ArrTemp.push(columna1);
            //ArrTemp.push(columna2);
            ArrTemp.push(costInicial);
            ArrTemp.push(columna3);
            ArrTemp.push(columna4);
            ArrTemp.push(columna5);
            ArrTemp.push(columna6);

            ArrReturn.push(ArrTemp);

            return ArrReturn;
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
            recordlog.setValue('custrecord_ns_book_log', "Libro Costos 10.1");

            id_log = recordlog.save();

            return id_log;
        }

        function getPeriodForLog(periodEndDate) {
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

            var agruparCostos = ObtenerCostos();
            if (agruparCostos.length != 0) {
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString2(filterPeriod) + '100100' + '00' + '1' + '1' + '11_' + LogID;
            } else {
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString2(filterPeriod) + '100100' + '00' + '1' + '0' + '11_' + LogID;
            }
            log.error('nameReportGenerated', nameReportGenerated);

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            });

            if (filterFormat == 'CSV') {
                nameReportGenerated += '.csv';

                var cabecera = 'Ejercicio,Costo del inventario inicial de productos terminados contable,Costo de produccion de productos terminados contable,Costos del inventario final de productos terminados disponibles para la venta contable,Ajustes diversos contables,Indica el estado de la operacion\n';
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

        function GenerarReporteStr(ArrCostos, costInicial, costoJournal, costosAjustesVarios) {
            var str = '';
            var separador = '|';

            if (filterFormat == 'CSV') {
                separador = ',';
            }


            // 0. Ejercicio
            str += ArrCostos.anio + '0000';
            str += separador;

            // 1. Costo del inventario inicial de productos terminados contable
            if (costInicial == 0) {
                str += '0.00';
            } else {
                str += n(costInicial).toFixed(2);
            }

            str += separador;

            // 2. Costo de produccion de productos terminados contable
            if (ArrCostos.totales.Ingreso == 0) {
                str += '0.00';
            } else {
                str += n(ArrCostos.totales.Ingreso).toFixed(2);
            }

            str += separador;

            // 3. Costo del inventario final de productos terminados contable
            var costoFinal = (
                n(costInicial) +
                n(ArrCostos.totales.Ingreso) +
                (n(ArrCostos.totales.Egreso) - n(costoJournal.totalCuentas69Match)) +
                n(ArrCostos.totales.Ajuste) +
                n(costoJournal.totales.Ajuste)
            ) * -1;
            log.audit('costoFinal', costoFinal)

            if (costoFinal == 0) {
                str += '0.00';
            } else {
                str += costoFinal.toFixed(2);
            }
            log.audit('costoFinal', costoFinal)

            str += separador;

            // 4. Ajustes diversos contables
            if (ArrCostos.totales.Ajuste == 0) {
                str += '0.00';
            } else {
                str += (
                    Number(n(ArrCostos.totales.Ajuste).toFixed(2)) +
                    Number(n(costoJournal.totales.Ajuste).toFixed(2)) +
                    Number(n(costosAjustesVarios.totales.Ajuste))
                ).toFixed(2);
            }

            str += separador;

            // 5. Estado de la operación
            str += ArrCostos.status;
            str += separador;

            str += '\n';


            return str;
        }

        function ObtenerCostos() {
            // 1. Cargar configuración
            var configSearch = search.load({
                id: 'customsearch_ns_clasification_balance_bk'
            });
            var filters2 = configSearch.filters;
            filters2.push(search.createFilter({
                name: 'custrecord_ns_transtantions_type',
                operator: search.Operator.NONEOF,
                values: 1//['Journal'] // también puedes probar con 'JournalEntry' si no reconoce
            }));
            //log.audit('configSearch totales', configSearch)

            var configuracion = [];
            var configStart = 0;
            var configStep = 1000;
            var configResults;

            do {
                configResults = configSearch.run().getRange({
                    start: configStart,
                    end: configStart + configStep
                });

                for (var i = 0; i < configResults.length; i++) {
                    configuracion.push({
                        tipoTransaccion: configResults[i].getText({ name: 'custrecord_ns_transtantions_type' }) || '',
                        tipoOperacion: configResults[i].getText({ name: 'custrecord_ns_operation_type' }) || '',
                        tipoSaldo: configResults[i].getText({ name: 'custrecord_ns_type_balance' }) || 'SinTipoSaldo'
                    });
                }

                configStart += configStep;
            } while (configResults.length === configStep);

            //log.audit('configuracion totales', configuracion);

            // 2. Cargar búsqueda de costos
            var costoSearch = search.load({
                id: 'customsearch_ns_pe_costo_10_1'
            });

            var filters = costoSearch.filters;

            filters.push(search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: filterPeriod
            }));

            if (featureSubsidiary || featureSubsidiary === 'T') {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: filterSubsidiary
                }));
            }
            filters.push(search.createFilter({
                name: 'type',
                operator: search.Operator.NONEOF,
                values: ['Journal'] // también puedes probar con 'JournalEntry' si no reconoce
            }));

            var resultSet = costoSearch.run();
            var min = 0;
            var max = 1000;
            var resultados;
            var totales = {};
            var anio = ''; // Captura única del año (columna 1)
            var status = ''

            do {
                resultados = resultSet.getRange({ start: min, end: max });

                for (var i = 0; i < resultados.length; i++) {
                    var columnas = resultados[i].columns;
                    // Obtener año (segunda columna), solo una vez
                    if (!anio) {
                        anio = resultados[i].getValue(columnas[1]) || '';
                    }
                    if (!status) {
                        status = resultados[i].getValue(columnas[7]) || '';
                    }

                    var tipoTransaccion = resultados[i].getText(columnas[4]) || resultados[i].getValue(columnas[4]) || '';
                    var tipoOperacion = resultados[i].getText(columnas[5]) || resultados[i].getValue(columnas[5]) || '';
                    var importe = parseFloat(resultados[i].getValue(columnas[6])) || 0;

                    var match = configuracion.find(function (conf) {
                        var operacionTrans = (tipoOperacion || '').trim().toLowerCase();
                        var operacionConf = (conf.tipoOperacion || '').trim().toLowerCase();

                        if (operacionConf === '') {
                            return conf.tipoTransaccion === tipoTransaccion;
                        }

                        var operacionesConfArray = operacionConf.split(',').map(function (s) {
                            return s.trim();
                        });

                        return conf.tipoTransaccion === tipoTransaccion &&
                            operacionesConfArray.some(function (op) {
                                return operacionTrans.indexOf(op) !== -1;
                            });

                    });
                    /*if (!match) {
                        log.debug('NO MATCH', { tipoTransaccion: tipoTransaccion, tipoOperacion: tipoOperacion });
                    }*/
                    if (match) {
                        var tipoSaldo = match.tipoSaldo;

                        if (!totales[tipoSaldo]) {
                            totales[tipoSaldo] = 0;
                        }

                        totales[tipoSaldo] += importe;
                    }


                }

                min += 1000;
                max += 1000;
            } while (resultados.length === 1000);

            log.audit('Año', anio);
            log.audit('Totales', totales);

            return {
                anio: anio,
                totales: totales,
                status: status
            };
        }

        function ObtenerCostosAjustesVarios() {
            // 1. Cargar configuración
            var configSearch = search.load({
                id: 'customsearch_ns_clasification_balance_bk'
            });
            var filters = configSearch.filters;

            filters.push(search.createFilter({
                name: 'custrecord_ns_transtantions_type',
                operator: search.Operator.NONEOF,
                values: [1]  // excluye Journal (id 1)
            }));

            var columns = configSearch.columns || [];

            // Agregar la nueva columna
            columns.push(search.createColumn({
                name: "custrecord_ns_account_journal",
                label: "NS Cuenta Journal"
            }));
            //log.audit('configSearch AjustesVarios', configSearch)
            var configuracion = [];
            var configStart = 0;
            var configStep = 1000;
            var configResults;

            do {
                configResults = configSearch.run().getRange({
                    start: configStart,
                    end: configStart + configStep
                });

                for (var i = 0; i < configResults.length; i++) {
                    configuracion.push({
                        tipoTransaccion: configResults[i].getText({ name: 'custrecord_ns_transtantions_type' }) || '',
                        idCuenta: (configResults[i].getValue({ name: 'internalid', join: 'custrecord_ns_account_journal' }) || '').toString().trim(), // <-- INTERNALID
                        tipoSaldo: configResults[i].getText({ name: 'custrecord_ns_type_balance' }) || 'SinTipoSaldo',
                        tipoOperacion: configResults[i].getText({ name: 'custrecord_ns_operation_type' }) || ''
                    });
                }

                configStart += configStep;
            } while (configResults.length === configStep);
            log.audit('AV - Configuracion size', configuracion.length);

            // Muestra 5 ejemplos de config
            log.debug('AV - Config sample', configuracion);

            //log.audit('configuracion AjustesVarios', configuracion);

            // 2. Cargar búsqueda de costos
            var costoSearch = search.load({
                id: 'customsearch_ns_pe_costo_10_1_2'
            });

            var filters = costoSearch.filters;

            filters.push(search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: filterPeriod
            }));

            if (featureSubsidiary || featureSubsidiary === 'T') {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: filterSubsidiary
                }));
            }

            var resultSet = costoSearch.run();
            var min = 0;
            var max = 1000;
            var resultados;
            var totales = {};
            var anio = ''; // Captura única del año (columna 1)
            var status = ''

            do {
                resultados = resultSet.getRange({ start: min, end: max });

                for (var i = 0; i < resultados.length; i++) {
                    var columnas = resultados[i].columns;
                    //log.audit('resultados ' + i, resultados[i])

                    if (!anio) {
                        anio = resultados[i].getValue(columnas[2]) || '';   // Ejercicio (YYYY)
                    }
                    if (!status) {
                        status = resultados[i].getValue(columnas[8]) || ''; // Estado ('1')
                    }

                    var tipoTransaccion = (
                        resultados[i].getText(columnas[5]) ||
                        resultados[i].getValue(columnas[5]) ||
                        ''
                    ).toString().trim();

                    var tipoOperacion = (
                        resultados[i].getText(columnas[6]) ||
                        resultados[i].getValue(columnas[6]) ||
                        ''
                    ).toString().trim();

                    var importe = parseFloat(resultados[i].getValue(columnas[7])) || 0;
                    // Número e internalid de cuenta según columnas de tu búsqueda
                    var idCuentaNumber = (resultados[i].getValue(columnas[10]) || '').toString().trim(); // Cuenta: Número
                    var idCuentaInternal = (resultados[i].getValue(columnas[0]) || resultados[i].getValue(columnas[11]) || '').toString().trim(); // ID interno
                    //var idCuentaInternal = (resultados[i].getValue(columnas[11]) || '').toString().trim(); // ID interno
                    log.audit('valores de comparacion: ', {
                        tipoTransaccion: tipoTransaccion,
                        idCuentaNumber: idCuentaNumber,
                        tipoOperacion: tipoOperacion
                    })

                    var match = configuracion.find(function (conf) {
                        var confTipo = (conf.tipoTransaccion || '').trim();
                        var confTipoOp = (conf.tipoOperacion || '').trim();
                        var confId = (conf.idCuenta || '').toString().trim();

                        return confTipo == tipoTransaccion &&
                            (confId == idCuentaInternal) &&
                            confTipoOp == tipoOperacion;
                    });


                    if (match) {
                        var tipoSaldo = match.tipoSaldo;
                        if (!totales[tipoSaldo]) {
                            totales[tipoSaldo] = 0;
                        }
                        totales[tipoSaldo] += importe;
                    }
                }

                min += 1000;
                max += 1000;
            } while (resultados.length === 1000);




            log.audit('Año', anio);
            log.audit('Totales', totales);

            return {
                anio: anio,
                totales: totales,
                status: status
            };
        }
        function n(v) {
            v = Number(v);
            return isNaN(v) ? 0 : v;
        }
        function ObtenerCostosJournal() {
            // 1. Cargar configuración
            var configSearch = search.load({
                id: 'customsearch_ns_clasification_balance_bk'
            });
            var filters = configSearch.filters;

            filters.push(search.createFilter({
                name: 'custrecord_ns_transtantions_type',
                operator: search.Operator.ANYOF,
                values: 1//['Journal'] // también puedes probar con 'JournalEntry' si no reconoce
            }));
            var columns = configSearch.columns || [];

            // Agregar la nueva columna
            columns.push(search.createColumn({
                name: "custrecord_ns_account_journal",
                label: "NS Cuenta Journal"
            }));
            //log.audit('configSearch journal', configSearch)
            var configuracion = [];
            var configStart = 0;
            var configStep = 1000;
            var configResults;

            do {
                configResults = configSearch.run().getRange({
                    start: configStart,
                    end: configStart + configStep
                });

                for (var i = 0; i < configResults.length; i++) {
                    configuracion.push({
                        tipoTransaccion: configResults[i].getText({ name: 'custrecord_ns_transtantions_type' }) || '',
                        idCuenta: (configResults[i].getValue({ name: 'internalid', join: 'custrecord_ns_account_journal' }) || '').toString().trim(), // <-- INTERNALID
                        tipoSaldo: configResults[i].getText({ name: 'custrecord_ns_type_balance' }) || 'SinTipoSaldo'
                    });
                }

                configStart += configStep;
            } while (configResults.length === configStep);

            // log.audit('configuracion journal', configuracion);

            // 2. Cargar búsqueda de costos
            var costoSearch = search.load({
                id: 'customsearch_ns_pe_costo_10_1_2'
            });

            var filters = costoSearch.filters;

            filters.push(search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: filterPeriod
            }));

            if (featureSubsidiary || featureSubsidiary === 'T') {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: filterSubsidiary
                }));
            }

            var resultSet = costoSearch.run();
            var min = 0;
            var max = 1000;
            var resultados;
            var totales = {};
            var anio = ''; // Captura única del año (columna 1)
            var status = '';

            // 🔹 NUEVOS ACUMULADORES SOLO PARA REGISTROS QUE PASAN EL CRUCE Y CUENTAS 69
            var totalCuentas69Match = 0;
            var detalleCuentas69Match = [];

            do {
                resultados = resultSet.getRange({ start: min, end: max });

                for (var i = 0; i < resultados.length; i++) {
                    var columnas = resultados[i].columns;
                    //log.audit('resultados ' + i, resultados[i])

                    if (!anio) {
                        anio = resultados[i].getValue(columnas[2]) || '';   // Ejercicio (YYYY)
                    }
                    if (!status) {
                        status = resultados[i].getValue(columnas[8]) || ''; // Estado ('1')
                    }

                    var tipoTransaccion = (resultados[i].getValue(columnas[5]) || '').toString().trim(); // "Diario"
                    var importe = parseFloat(resultados[i].getValue(columnas[7])) || 0;

                    // Número e internalid de cuenta según columnas de tu búsqueda
                    var idCuentaNumber = (resultados[i].getValue(columnas[10]) || '').toString().trim(); // Cuenta: Número
                    var idCuentaInternal = (resultados[i].getValue(columnas[0]) || resultados[i].getValue(columnas[11]) || '').toString().trim(); // ID interno

                    var match = configuracion.find(function (conf) {
                        var confTipo = (conf.tipoTransaccion || '').trim();
                        var confId = (conf.idCuenta || '').toString().trim(); // <-- debe ser internalid en 'configuracion'
                        return confTipo === tipoTransaccion &&
                            (confId === idCuentaInternal || confId === idCuentaNumber);
                    });

                    if (match) {
                        var tipoSaldo = match.tipoSaldo;
                        if (!totales[tipoSaldo]) {
                            totales[tipoSaldo] = 0;
                        }
                        totales[tipoSaldo] += importe;

                        // ✅ NUEVA LÓGICA DE VERIFICACIÓN SOLO PARA LOS QUE YA PASARON EL CRUCE
                        if (idCuentaInternal) {
                            const recordLog = recordModulo.load({
                                type: 'account',
                                id: idCuentaInternal
                            });

                            var numeroCuenta = recordLog.getValue('acctnumber')

                            // Si el número de cuenta empieza con 69
                            if (numeroCuenta && numeroCuenta.substring(0, 2) === '69') {
                                totalCuentas69Match += importe;

                                detalleCuentas69Match.push({
                                    cuenta: numeroCuenta,
                                    importe: importe,
                                    tipoSaldo: tipoSaldo,
                                    tipoTransaccion: tipoTransaccion
                                });
                            }
                        }
                    }
                }

                min += 1000;
                max += 1000;
            } while (resultados.length === 1000);

            log.audit('Año', anio);
            log.audit('Totales', totales);

            // 🔹 Logs de verificación específicos
            log.audit('Total cuentas 69 (con cruce configuración)', totalCuentas69Match);
            // Si quieres ver detalle, puedes descomentar:
            // log.debug('Detalle cuentas 69 (con cruce)', detalleCuentas69Match);

            return {
                anio: anio,
                totales: totales,
                status: status,
                // 🔹 NUEVOS CAMPOS PARA TU VERIFICACIÓN
                totalCuentas69Match: totalCuentas69Match,
                detalleCuentas69Match: detalleCuentas69Match
            };
        }

        /* function ObtenerCostosJournal() {
             // 1. Cargar configuración
             var configSearch = search.load({
                 id: 'customsearch_ns_clasification_balance_bk'
             });
             var filters = configSearch.filters;
 
             filters.push(search.createFilter({
                 name: 'custrecord_ns_transtantions_type',
                 operator: search.Operator.ANYOF,
                 values: 1//['Journal'] // también puedes probar con 'JournalEntry' si no reconoce
             }));
             var columns = configSearch.columns || [];
 
             // Agregar la nueva columna
             columns.push(search.createColumn({
                 name: "custrecord_ns_account_journal",
                 label: "NS Cuenta Journal"
             }));
             log.audit('configSearch journal', configSearch)
             var configuracion = [];
             var configStart = 0;
             var configStep = 1000;
             var configResults;
 
             do {
                 configResults = configSearch.run().getRange({
                     start: configStart,
                     end: configStart + configStep
                 });
 
                 for (var i = 0; i < configResults.length; i++) {
                     configuracion.push({
                         tipoTransaccion: configResults[i].getText({ name: 'custrecord_ns_transtantions_type' }) || '',
                         idCuenta: (configResults[i].getValue({ name: 'internalid', join: 'custrecord_ns_account_journal' }) || '').toString().trim(), // <-- INTERNALID
                         tipoSaldo: configResults[i].getText({ name: 'custrecord_ns_type_balance' }) || 'SinTipoSaldo'
                     });
                 }
 
                 configStart += configStep;
             } while (configResults.length === configStep);
 
             log.audit('configuracion journal', configuracion);
 
             // 2. Cargar búsqueda de costos
             var costoSearch = search.load({
                 id: 'customsearch_ns_pe_costo_10_1_2'
             });
 
             var filters = costoSearch.filters;
 
             filters.push(search.createFilter({
                 name: 'postingperiod',
                 operator: search.Operator.ANYOF,
                 values: filterPeriod
             }));
 
             if (featureSubsidiary || featureSubsidiary === 'T') {
                 filters.push(search.createFilter({
                     name: 'subsidiary',
                     operator: search.Operator.ANYOF,
                     values: filterSubsidiary
                 }));
             }
 
             var resultSet = costoSearch.run();
             var min = 0;
             var max = 1000;
             var resultados;
             var totales = {};
             var anio = ''; // Captura única del año (columna 1)
             var status = ''
 
             do {
                 resultados = resultSet.getRange({ start: min, end: max });
 
                 for (var i = 0; i < resultados.length; i++) {
                     var columnas = resultados[i].columns;
                     //log.audit('resultados ' + i, resultados[i])
 
                     if (!anio) {
                         anio = resultados[i].getValue(columnas[2]) || '';   // Ejercicio (YYYY)
                     }
                     if (!status) {
                         status = resultados[i].getValue(columnas[8]) || ''; // Estado ('1')
                     }
 
                     var tipoTransaccion = (resultados[i].getValue(columnas[5]) || '').toString().trim(); // "Diario"
                     var importe = parseFloat(resultados[i].getValue(columnas[7])) || 0;
 
                     // Número e internalid de cuenta según columnas de tu búsqueda
                     var idCuentaNumber = (resultados[i].getValue(columnas[10]) || '').toString().trim(); // Cuenta: Número
                     var idCuentaInternal = (resultados[i].getValue(columnas[0]) || resultados[i].getValue(columnas[11]) || '').toString().trim(); // ID interno
 
                     var match = configuracion.find(function (conf) {
                         var confTipo = (conf.tipoTransaccion || '').trim();
                         var confId = (conf.idCuenta || '').toString().trim(); // <-- debe ser internalid en 'configuracion'
                         return confTipo === tipoTransaccion &&
                             (confId === idCuentaInternal || confId === idCuentaNumber);
                     });
 
                     if (match) {
                         var tipoSaldo = match.tipoSaldo;
                         if (!totales[tipoSaldo]) {
                             totales[tipoSaldo] = 0;
                         }
                         totales[tipoSaldo] += importe;
                     }
                 }
 
                 min += 1000;
                 max += 1000;
             } while (resultados.length === 1000);
 
 
 
 
             log.audit('Año', anio);
             log.audit('Totales', totales);
 
             return {
                 anio: anio,
                 totales: totales,
                 status: status
             };
         }*/




        /*function ObtenerCostos() {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_costo_10_1'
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
                    }
                } else {
                    dbStop = true;
                }
            }

            return ArrReturn;
        }*/
        /**
 * Obtiene la suma de todos los valores de la columna 2 de la saved search 'customsearch_ns_pe_costo_10_1',
 * aplicando un filtro dinámico sobre accountingperiod.enddate ≤ (día/mes/(año-1)) y, opcionalmente,
 * filtrando por subsidiary si featureSubsidiary está activa.
 *
 * @param {string} filterDateStr - Fecha en formato "DD/MM/YYYY". Ejemplo: "31/12/2024".
 * @returns {number} La sumatoria de todos los valores numéricos obtenidos en la columna índice 2.
 */
        function ObtenerCostosInicial(filterDateStr) {
            // 1) Parsear filterDateStr ("DD/MM/YYYY") y restar 1 al año
            var periodLookUp = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPeriod,
                columns: ['enddate']
            });

            var filterDateStr = periodLookUp.enddate;

            var parts = filterDateStr.split('/');
            if (parts.length !== 3) {
                throw new Error('Formato de fecha inválido. Debe ser "DD/MM/YYYY".');
            }
            var dia = parts[0];
            var mes = parts[1];
            var año = parseInt(parts[2], 10);
            if (isNaN(año)) {
                throw new Error('Año inválido en la fecha proporcionada.');
            }
            var añoPrev = año - 1;
            // Reletruir la fecha para el filtro: "DD/MM/(Año-1)"
            var fechaFiltro = dia + '/' + mes + '/' + añoPrev;  // ej: "31/12/2023"

            // 2) Cargar la saved search original
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_costo_10_1'
            });

            // 3) Obtener el arreglo de filtros actuales y agregar el nuevo filtro dinámico
            var filters = searchLoad.filters;

            // --- FILTRO ÚNICO: accountingperiod.enddate ON OR BEFORE fechaFiltro ---
            var filterEndDate = search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: fechaFiltro
            });
            filters.push(filterEndDate);

            // 4) Si la cuenta tiene featureSubsidiary habilitada, agregar filtro por subsidiary
            if (featureSubsidiary || featureSubsidiary === 'T') {
                var filterSubs = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: filterSubsidiary
                });
                filters.push(filterSubs);
            }

            // 5) Preparar para recorrer en paginación de 1000 en 1000
            var initMinDoc = 0;
            var initMaxDoc = 1000;
            var dbStop = false;
            var sumCol2 = 0;   // Acumulador para la columna índice 2

            // Ejecución de la búsqueda
            var resultSet = searchLoad.run();

            // 6) Bucle de paginación
            while (!dbStop) {
                var results = resultSet.getRange({
                    start: initMinDoc,
                    end: initMaxDoc
                });

                var intLength = results.length;
                if (intLength > 0) {
                    // Recorremos cada fila obtenida
                    for (var i = 0; i < intLength; i++) {
                        var columns = searchLoad.columns;
                        // Obtener el valor de la columna índice 2 y sumarlo (como número)
                        var rawValue = results[i].getValue(columns[2]);
                        var numValue = Math.round(Number(rawValue) * 100);
                        if (!isNaN(numValue)) {
                            sumCol2 += numValue;
                        }
                        // Si contuvieras valores null o vacíos, los ignoramos (no suman nada)
                    }

                    // Preparar la siguiente "página" de 1000 registros
                    initMinDoc = initMaxDoc;
                    initMaxDoc += 1000;
                    // Si se devolvieron menos de 1000, ya no hay más páginas
                    if (intLength < 1000) {
                        dbStop = true;
                    }
                } else {
                    // No hay más resultados: terminamos
                    dbStop = true;
                }
            }
            sumCol2 /= 100;
            // 7) Devolver el total acumulado de la columna índice 2
            return sumCol2;
        }


        function ObtenerParametrosYFeatures() {
            featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            filterPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_10_1'
            });

            filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_10_1'
            });

            filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_format_ple_10_1'
            });
        }

        return {
            execute: execute
        };
    });