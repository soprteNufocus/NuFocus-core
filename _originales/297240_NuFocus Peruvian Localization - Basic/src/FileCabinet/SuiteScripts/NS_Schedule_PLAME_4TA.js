/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function (search, record, email, runtime, log, file, task, config, format) {

        function execute(context) {

            var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            var isSuiteTax = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            var tipoTax = isSuiteTax ? 'SUITETAX' : 'LEGACY TAX';

            log.audit({
                title: 'TIPO DE IMPUESTOS DE LA CUENTA',
                details: tipoTax
            });


            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });

            var searchId = 'customsearch_ns_pe_4ta_cat_plame_pdt_601';
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_plame_4ta'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_plame_4ta'
            }); //2;
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_plame_4ta'
            });
            log.debug({
                title: 'PARAMETROS OBTENIDOS',
                details: filterPostingPeriod + ' - ' + filterSubsidiary + ' - ' + filterFormat
            });
            var filterPage = 0;
            var customRecordAux = record.create({
                type: 'customrecord_ns_custrec_gen_logs',
                isDynamic: true
            });
            if (featureSubsidiary || featureSubsidiary == 'T') {
                var nameDataAux01 = {
                    custrecord_ns_subsidiary_log: filterSubsidiary,
                    custrecord_ns_periodo_log: filterPostingPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "PLAME 4ta - Lista de proveedores"
                };
            } else {
                var nameDataAux01 = {
                    custrecord_ns_periodo_log: filterPostingPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "PLAME 4ta - Lista de proveedores"
                };
            }
            for (var key in nameDataAux01) {
                if (nameDataAux01.hasOwnProperty(key)) {
                    customRecordAux.setValue({
                        fieldId: key,
                        value: nameDataAux01[key]
                    });
                }
            }
            recordIdAux1 = customRecordAux.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });

            var customRecordAux02 = record.create({
                type: 'customrecord_ns_custrec_gen_logs',
                isDynamic: true
            });
            if (featureSubsidiary || featureSubsidiary == 'T') {
                nameDataAux02 = {
                    custrecord_ns_subsidiary_log: filterSubsidiary,
                    custrecord_ns_periodo_log: filterPostingPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "PLAME 4ta - Recibos por honorarios"
                };
            } else {
                nameDataAux02 = {
                    custrecord_ns_periodo_log: filterPostingPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "PLAME 4ta - Recibos por honorarios"
                };
            }
            for (var key in nameDataAux02) {
                if (nameDataAux02.hasOwnProperty(key)) {
                    customRecordAux02.setValue({
                        fieldId: key,
                        value: nameDataAux02[key]
                    });
                }
            }
            recordIdAux2 = customRecordAux02.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });

            var tipoFormato = file.Type.PLAINTEXT;
            var terminacionFile = '.txt'
            var cambiaCSV = false;
            if (filterFormat == 'CSV') {
                tipoFormato = file.Type.CSV;
                terminacionFile = '.csv';
                cambiaCSV = true;
            }
            var corteRegistros = 25;
            if (featureSubsidiary || featureSubsidiary == 'T') {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum']
                });
                var fedIdNumb = subLookup.taxidnum;
            } else {
                var fedIdNumb = configpage.getValue('employerid');
            }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname', 'startdate']
            });

            var periodStartDate = perLookup.startdate;

            perLookup = perLookup.periodname;

            periodStartDate = format.parse({
                value: periodStartDate,
                type: format.Type.DATE
            });

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223
            var tieneInfo = 0;
            try {
                log.debug({
                    title: 'myObj',
                    details: 'INICIANDO PLAME 4TA' + fedIdNumb
                });
                //var cuentaRegistro = 0 ;
                var searchLoad = search.load({
                    id: searchId
                });
                var filters = searchLoad.filters; //reference Search.filters object to a new variable

                var periodMonth = periodStartDate.getMonth() + 1;

                if (('' + periodMonth).length == 1) {
                    periodMonth = '0' + periodMonth;
                }

                var periodYear = periodStartDate.getFullYear();

                var filterOne = search.createFilter({ //create new filter
                    name: 'formulatext',
                    formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'MM/YYYY') ELSE TO_CHAR({closedate},'MM/YYYY') END",
                    operator: search.Operator.CONTAINS,
                    values: periodMonth + '/' + periodYear
                });

                filters.push(["formulatext: CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'MM/YYYY') ELSE TO_CHAR({closedate},'MM/YYYY') END", "contains", "07/2025"]); //add the filter using .push() method

                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var filterTwo = search.createFilter({ //create new filter
                        name: 'subsidiary',
                        operator: search.Operator.ANYOF,
                        values: filterSubsidiary
                    });
                    //filters.push(filterOne); //add the filter using .push() method
                    filters.push(filterTwo); //add the filter using .push() method
                }
                var priodData = periodMonth + '/' + periodYear
                if (isSuiteTax) {
                    log.audit('reporteSearch - SUITETAX: ')
                    var reporteSearch = crearBusquedaCuartaCategoria2(priodData, filterSubsidiary, filterPostingPeriod);

                } else {
                    log.audit('reporteSearch - LEGACY TAX: ')
                    var reporteSearch = crearBusquedaCuartaCategoria(priodData, filterSubsidiary, filterPostingPeriod);

                }
                var conteoResultados = reporteSearch.runPaged().count;
                log.audit("Cantidad total de resultados encontrados", conteoResultados);
                log.audit('reporteSearch: ', reporteSearch)
                var stringContentReport = '';
                var stringContentReport01 = '';
                var stringContentReport02 = '';
                var periodString = '';
                var folderReportGenerated = fileCabinetId;

                var DbolStop = false;

                while (!DbolStop) {
                    var result = reporteSearch.run().getRange({ start: filterPage * 1000, end: filterPage * 1000 + 1000 }); //.each(function(result) {

                    if (result != null) {
                        if (result.length != 1000) {
                            DbolStop = true;
                        }

                        for (var i = 0; i < result.length; i++) {
                            tieneInfo = '1';
                            log.audit('resutlados busqueda', result[i])

                            var campoRegistro00 = result[i].getValue(reporteSearch.columns[0]);
                            log.audit('campoRegistro00', campoRegistro00)
                            var campoRegistro01 = result[i].getValue(reporteSearch.columns[1]);
                            var campoRegistro02 = result[i].getValue(reporteSearch.columns[2]);
                            var apellidoTexto = result[i].getValue(reporteSearch.columns[3]) || '';
                            var apellidoDividido = dividirApellidoCompuesto(apellidoTexto);
                            //log.audit('apellidoDividido', apellidoDividido);

                            var campoRegistro03 = apellidoDividido[0]
                            var campoRegistro04 = apellidoDividido[1]
                            //var campoRegistro03 = obtenerPrimeraParteDeString(result[i].getValue(reporteSearch.columns[3]));
                            //var campoRegistro04 = obtenerSegundaParteDeString(result[i].getValue(reporteSearch.columns[4]));
                            //var campoRegistro05 = obtenerPrimeraParteDeString(result[i].getValue(reporteSearch.columns[5]));
                            var campoRegistro06 = obtenerSegundaParteDeString(result[i].getValue(reporteSearch.columns[5]));
                            var campoRegistro05 = result[i].getValue(reporteSearch.columns[5]);
                            if (campoRegistro05 == '00000158') {
                                log.debug('')
                            }
                            var campoRegistro07 = result[i].getValue(reporteSearch.columns[6]);
                            var campoRegistro08 = result[i].getValue(reporteSearch.columns[7]);
                            var campoRegistro09 = result[i].getValue(reporteSearch.columns[8]);
                            //log.audit('campoRegistro09', campoRegistro09)
                            if (campoRegistro09 == 'D') {
                                var campoRegistro10 = ''
                            } else {
                                var campoRegistro10 = result[i].getValue(reporteSearch.columns[9]);
                            }
                            //log.audit('campoRegistro10', campoRegistro10)
                            if (campoRegistro09 == 'D') {
                                var campoRegistro11 = ''
                            } else {
                                var campoRegistro11 = result[i].getValue(reporteSearch.columns[10]);
                            }
                            var campoRegistro12 = result[i].getValue(reporteSearch.columns[11]);
                            if (campoRegistro09 == 'D') {
                                var campoRegistro13 = ''
                            } else {
                                var campoRegistro13 = result[i].getValue(reporteSearch.columns[12]);
                                //log.audit('campoRegistro13', campoRegistro13)
                            }
                            var campoRegistro14 = result[i].getValue(reporteSearch.columns[13]);
                            //log.audit('campoRegistro14', campoRegistro14)

                            var campoRegistro15 = result[i].getValue(reporteSearch.columns[14]);
                            if (campoRegistro15 == '0' && campoRegistro09 == 'D') {
                                campoRegistro15 = '1'
                            }
                            //log.audit('campoRegistro15', campoRegistro15)
                            var campoRegistro16 = result[i].getValue(reporteSearch.columns[15]);
                            if (campoRegistro14 == '- None -') {
                                campoRegistro14 = 'aqui esta ', result[i];
                            }
                            if (campoRegistro09 == 'D') {
                                var fechaEmisionStr = '';
                            } else {
                                var fechaEmisionStr = result[i].getValue(reporteSearch.columns[12]);          // columna DATE
                            }
                            var idInterno = result[i].getValue(reporteSearch.columns[0]);
                            var dataFecha = getFechaPagoPlameByTransactionId(idInterno);
                            var fechaPagoStr = dataFecha.fechaPago //result[i].getValue(reporteSearch.columns[16]);// FECHA DE PAGO
                            log.audit({
                                title: 'datos de compraracion fechas',
                                details: {
                                    fechaEmisionStr: fechaEmisionStr,
                                    fechaPagoStr: fechaPagoStr
                                }
                            })
                            if (campoRegistro02 == '- None -' && campoRegistro11 == '00000161' && campoRegistro10 == 'E001') {
                                log.debug("mirar informes de gasto fecha inicio", [campoRegistro01, fechaEmisionStr, fechaPagoStr, campoRegistro10, campoRegistro11])
                            }
                            var fechaEmision = parseDDMMYYYY(fechaEmisionStr);
                            var fechaPago = parseDDMMYYYY(fechaPagoStr);

                            // Por defecto usamos la fecha de pago real
                            var fechaPagoFinal = fechaPago;
                            if (campoRegistro02 == '- None -' && campoRegistro11 == '00000161' && campoRegistro10 == 'E001') {
                                log.debug("mirar informes de gasto fecha mitad", [campoRegistro01, fechaEmisionStr, fechaPagoFinal, campoRegistro10, campoRegistro11])
                            }

                            // Regla: si la fecha de pago es menor a la de emisión, usar la de emisión
                            if (fechaPago && fechaEmision && fechaPago < fechaEmision) {
                                fechaPagoFinal = fechaEmision;
                            }

                            // Si el PLAME necesita texto:
                            var fechaPagoFinalStr = formatDDMMYYYY(fechaPagoFinal, isSuiteTax);
                            var currentPeriod = retornaPeriodoString(periodStartDate);
                            currentPeriod = currentPeriod.substr(4, 2) + '/' + currentPeriod.substr(0, 4)
                            //PROVEEDORES agrupa por proveedor
                            var nuevaLinea = campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro07 + '|' + campoRegistro08 + '|';

                            if (i != result.length - 1) {
                                nuevaLinea += '\r\n';
                            }

                            if (stringContentReport01.indexOf(nuevaLinea) == -1 && currentPeriod == campoRegistro14.substr(3, 7)) {
                                stringContentReport01 = stringContentReport01 + nuevaLinea;
                            }
                            //DETALLE 213
                            /* log.audit({
                                 title: 'datos de compraracion',
                                 details: {
                                     currentPeriod: currentPeriod,
                                     datos2: campoRegistro14.substr(3, 7)
                                 }
                             })
                             log.audit({
                                 title: 'datos de compraracion 2',
                                 details: {
                                     campoRegistro16: campoRegistro16,
                                     filterPostingPeriod: filterPostingPeriod
                                 }
                             })*/
                            if (campoRegistro02 == '- None -' && campoRegistro11 == '00000161' && campoRegistro10 == 'E001') {
                                log.debug("mirar informes de gasto fecha final", [campoRegistro01, fechaEmisionStr, fechaPagoFinalStr, campoRegistro10, campoRegistro11])
                            }
                            if (currentPeriod == campoRegistro14.substr(3, 7) || campoRegistro16 == filterPostingPeriod) {
                                stringContentReport02 =
                                    stringContentReport02 + campoRegistro01 + '|' + campoRegistro02 + '|' +
                                    campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' + campoRegistro12 + '|' +
                                    fechaEmisionStr + '|' + fechaPagoFinalStr + '|' + campoRegistro15 + '|||';
                                if (i != result.length - 1) {
                                    stringContentReport02 += '\r\n';
                                }
                            }
                        }

                        if (!DbolStop) {
                            filterPage += 1;
                        }
                    } else {
                        DbolStop = true;
                    }
                }

                log.audit({
                    title: 'datos de reporte',
                    details: {
                        stringContentReport01: stringContentReport01,
                        stringContentReport02: stringContentReport02
                    }
                })
                const d = new Date();
                var horaCustom = ('00' + d.getHours()).slice(-2) + ('00' + d.getMinutes()).slice(-2);
                var nameReportGenerated01 = '0601' + retornaPeriodoString(periodStartDate) + fedIdNumb + '_' + horaCustom;
                var terminacionFile01 = '.ps4';
                var terminacionFile02 = '.4ta';
                if (cambiaCSV) {
                    if (stringContentReport != undefined) {
                        stringContentReport = stringContentReport.replace(/\|/g, ',');
                        stringContentReport01 = stringContentReport01.replace(/\|/g, ',');
                        stringContentReport02 = stringContentReport02.replace(/\|/g, ',');
                    } else {
                        stringContentReport = '';
                    }
                    terminacionFile01 = '.csv';
                    terminacionFile02 = '.csv';
                }
                /*log.audit({
                    title: 'contenido reporte ',
                    details: {
                        stringContentReport01: stringContentReport01,
                        stringContentReport02: stringContentReport02
                    }

                })*/
                var fileObj01 = file.create({
                    name: nameReportGenerated01 + terminacionFile01,
                    fileType: tipoFormato,
                    contents: stringContentReport01,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                var fileObj02 = file.create({
                    name: nameReportGenerated01 + '(2)' + terminacionFile02,
                    fileType: tipoFormato,
                    contents: stringContentReport02,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                var fileId01 = fileObj01.save();
                var fileId02 = fileObj02.save();
                log.debug({
                    title: 'myObj',
                    details: 'FINALIZANDO SCHEDULED VENTAS, FILE GENERADO ' + fileId01 + ' ' + fileId02
                });
                var cadenaFileGen = '';
                filterArchivosGen01 = fileId01;
                filterArchivosGen02 = fileId02;

                var cabeceraCSV = 'Periodo,' +
                    'Numero correlativo del mes o Codigo unico de la Operacion (CUO),' +
                    'Numero correlativo del asiento contable,' +
                    'Fecha de emision del Comprobante de Pago,' +
                    'Fecha de Vencimiento o Fecha de Pago,' +
                    'Tipo de Comprobante de Pago o Documento,' +
                    'Numero serie del comprobante de pago,' +
                    'Numero del comprobante de pago o documento,' +
                    'Para efectos del registro de tickets o cintas emitidos por maquinas registradoras ,' +
                    'Tipo de Documento de Identidad del cliente,' +
                    'Numero de Documento de Identidad del cliente,' +
                    'Apellidos y nombres denominacion o razon social  del cliente,' +
                    'Valor facturado de la exportacion,' +
                    'Base imponible de la operacion gravada,' +
                    'Descuento de la Base Imponible,' +
                    'Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                    'Descuento del Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                    'Importe total de la operacion exonerada,' +
                    'Importe total de la operacion inafecta ,' +
                    'Impuesto Selectivo al Consumo,' +
                    'Base imponible de la operacion gravada con el Impuesto a las Ventas del Arroz Pilado,' +
                    'Impuesto a las Ventas del Arroz Pilado ,' +
                    'Otros conceptos tributos y cargos que no forman parte de la base imponible,' +
                    'Importe total del comprobante de pago,' +
                    'Codigo  de la Moneda,' +
                    'Tipo de cambio,' +
                    'Fecha de emision del comprobante de pago,' +
                    'Tipo del comprobante de pago que se modifica,' +
                    'Numero de serie del comprobante de pago que se modifica,' +
                    'Numero del comprobante de pago que se modifica,' +
                    'Identificacion del Contrato o del proyecto ,' +
                    'Error tipo 1: inconsistencia en el tipo de cambio,' +
                    'Indicador de Comprobantes de pago cancelados con medios de pago,' +
                    'Estado,\n';
                //if(filterArchivosGen==fileId){
                if (true) {
                    //Se generĂ³ un solo archivo menor a 1000 registros
                    log.debug({
                        title: 'myObj',
                        details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen01
                    });
                    var fileLoad01 = file.load({
                        id: filterArchivosGen01
                    });
                    var fileLoad02 = file.load({
                        id: filterArchivosGen02
                    });
                    var contentFile01 = '';
                    if (fileLoad01.size < 10485760) {
                        contentFile01 = fileLoad01.getContents();
                    }
                    var contentFile02 = '';
                    if (fileLoad02.size < 10485760) {
                        contentFile02 = fileLoad02.getContents();
                    }
                    var nameReportGenerated_N01 = nameReportGenerated01 + terminacionFile01;
                    var nameReportGenerated_N02 = nameReportGenerated01 + terminacionFile02;
                    if (filterFormat == 'CSV') {
                        nameReportGenerated_N02 = nameReportGenerated01 + '(2)' + terminacionFile02;
                    }
                    /*if(filterFormat=='CSV'){
                        if(contentFile!=undefined){
                            contentFile = contentFile.replace(/\|/g, ',');
                        }else{
                            contentFile = '';
                        }                            
                        contentFile = cabeceraCSV + contentFile;
                    }*/

                    var fileFinal01 = file.create({
                        name: nameReportGenerated_N01,
                        fileType: tipoFormato,
                        contents: contentFile01,
                        encoding: file.Encoding.UTF8,
                        folder: folderReportGenerated,
                        isOnline: true
                    });
                    var fileId01 = fileFinal01.save();

                    var fileFinal02 = file.create({
                        name: nameReportGenerated_N02,
                        fileType: tipoFormato,
                        contents: contentFile02,
                        encoding: file.Encoding.UTF8,
                        folder: folderReportGenerated,
                        isOnline: true
                    });
                    var fileId02 = fileFinal02.save();

                    var fileAux01 = file.load({
                        id: fileId01
                    });

                    var fileAux02 = file.load({
                        id: fileId02
                    });

                    var customRecord01 = record.load({
                        type: 'customrecord_ns_custrec_gen_logs',
                        id: recordIdAux1
                    });
                    if (featureSubsidiary || featureSubsidiary == 'T') {
                        var nameData01 = {
                            custrecord_ns_subsidiary_log: filterSubsidiary,
                            custrecord_ns_periodo_log: filterPostingPeriod,
                            custrecord_ns_report_log: nameReportGenerated_N01,
                            custrecord_ns_status_log: 'Generated',
                            custrecord_ns_file_cabinet_log: fileAux01.url + '&_xd=T',
                            custrecord_ns_book_log: 'PLAME 4ta - Lista de proveedores'
                        };
                    } else {
                        var nameData01 = {
                            custrecord_ns_periodo_log: filterPostingPeriod,
                            custrecord_ns_report_log: nameReportGenerated_N01,
                            custrecord_ns_status_log: 'Generated',
                            custrecord_ns_file_cabinet_log: fileAux01.url + '&_xd=T',
                            custrecord_ns_book_log: 'PLAME 4ta - Lista de proveedores'
                        };
                    }
                    for (var key in nameData01) {
                        if (nameData01.hasOwnProperty(key)) {
                            customRecord01.setValue({
                                fieldId: key,
                                value: nameData01[key]
                            });
                        }
                    }
                    var recordId01 = customRecord01.save({
                        enableSourcing: false,
                        ignoreMandatoryFields: false
                    });

                    var customRecord02 = record.load({
                        type: 'customrecord_ns_custrec_gen_logs',
                        id: recordIdAux2
                    });
                    if (featureSubsidiary || featureSubsidiary == 'T') {
                        var nameData02 = {
                            custrecord_ns_subsidiary_log: filterSubsidiary,
                            custrecord_ns_periodo_log: filterPostingPeriod,
                            custrecord_ns_report_log: nameReportGenerated_N02,
                            custrecord_ns_status_log: 'Generated',
                            custrecord_ns_file_cabinet_log: fileAux02.url + '&_xd=T',
                            custrecord_ns_book_log: 'PLAME 4ta - Recibos por honorarios'
                        };
                    } else {
                        var nameData02 = {
                            custrecord_ns_periodo_log: filterPostingPeriod,
                            custrecord_ns_report_log: nameReportGenerated_N02,
                            custrecord_ns_status_log: 'Generated',
                            custrecord_ns_file_cabinet_log: fileAux02.url + '&_xd=T',
                            custrecord_ns_book_log: 'PLAME 4ta - Recibos por honorarios'
                        };
                    }
                    for (var key in nameData02) {
                        if (nameData02.hasOwnProperty(key)) {
                            customRecord02.setValue({
                                fieldId: key,
                                value: nameData02[key]
                            });
                        }
                    }
                    var recordId02 = customRecord02.save({
                        enableSourcing: false,
                        ignoreMandatoryFields: false
                    });

                    /*var featureRecord = record.delete({
                     type: 'customrecord_ns_custrec_gen_logs',
                     id: recordIdAux,
                    });*/

                } else {
                    //Se generaron mas de un archivo de 1000 registros
                    log.debug({
                        title: 'myObj',
                        details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
                    });
                    var filesCreados = filterArchivosGen.split(';');
                    var correlativoFile = '';
                    if (filesCreados.length <= corteRegistros) {
                        var contentFile = '';
                        for (var i = 0; i < filesCreados.length; i++) {
                            var fileLoad = file.load({
                                id: filesCreados[i]
                            });
                            if (fileLoad.size < 10485760) {
                                contentFile = contentFile + fileLoad.getContents();
                            }
                            if (i == 0) {
                                correlativoFile = filesCreados[i]
                            }
                        }

                        var nameReportGenerated_N = '0601' + retornaPeriodoString(periodStartDate) + fedIdNumb + '_' + horaCustom;
                        if (filterFormat == 'CSV') {
                            if (contentFile != undefined) {
                                contentFile = contentFile.replace(/\|/g, ',');
                            } else {
                                contentFile = '';
                            }
                            contentFile = cabeceraCSV + contentFile;
                        }
                        var fileFinal = file.create({
                            name: nameReportGenerated_N + terminacionFile,
                            fileType: tipoFormato,
                            contents: contentFile,
                            encoding: file.Encoding.UTF8,
                            folder: folderReportGenerated,
                            isOnline: true
                        });
                        var fileId = fileFinal.save();
                        var fileAux = file.load({
                            id: fileId
                        });
                        log.debug({
                            title: 'myObj',
                            details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url + '&_xd=T'
                        });
                        /*var customRecord = record.create({
                            type: 'customrecord_ns_custrec_gen_logs',
                            isDynamic: true
                        });*/
                        var customRecord = record.load({
                            type: 'customrecord_ns_custrec_gen_logs',
                            id: recordIdAux
                        });
                        if (featureSubsidiary || featureSubsidiary == 'T') {
                            var nameData = {
                                custrecord_ns_subsidiary_log: filterSubsidiary,
                                custrecord_ns_periodo_log: filterPostingPeriod,
                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                custrecord_ns_status_log: 'Generated',
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                custrecord_ns_book_log: 'Registro de Ventas 14.1'
                            };
                        } else {
                            var nameData = {
                                custrecord_ns_periodo_log: filterPostingPeriod,
                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                custrecord_ns_status_log: 'Generated',
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                custrecord_ns_book_log: 'Registro de Ventas 14.1'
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
                        /*var featureRecord = record.delete({
                   type: 'customrecord_ns_custrec_gen_logs',
                   id: recordIdAux,
                  });*/
                    } else {
                        var cuentaRegistroCreado = 1;
                        var contentFile = '';

                        for (var i = 0; i < filesCreados.length; i++) {
                            var fileLoad = file.load({
                                id: filesCreados[i]
                            });
                            if (i == 0) {
                                correlativoFile = filesCreados[i]
                            }
                            if (fileLoad.size < 10485760) {
                                contentFile = contentFile + fileLoad.getContents();
                            }
                            if ((i + 1) % corteRegistros == 0 || (i + 1) == filesCreados.length) {
                                var nameReportGenerated_N = '0601' + retornaPeriodoString(periodStartDate) + fedIdNumb + '_' + horaCustom;
                                if (filterFormat == 'CSV') {
                                    if (contentFile != undefined) {
                                        contentFile = contentFile.replace(/\|/g, ',');
                                    } else {
                                        contentFile = '';
                                    }

                                    contentFile = cabeceraCSV + contentFile;
                                }
                                var fileFinal = file.create({
                                    name: nameReportGenerated_N + terminacionFile,
                                    fileType: tipoFormato,
                                    contents: contentFile,
                                    encoding: file.Encoding.UTF8,
                                    folder: folderReportGenerated,
                                    isOnline: true
                                });
                                var fileId = fileFinal.save();
                                var fileAux = file.load({
                                    id: fileId
                                });
                                log.debug({
                                    title: 'myObj',
                                    details: 'URL DESCARGA DE ARCHIVO FINAL ' + cuentaRegistroCreado + ': ' + fileAux.url
                                });
                                contentFile = '';
                                var customRecord = null;
                                if (cuentaRegistroCreado == 1) {
                                    customRecord = record.load({
                                        type: 'customrecord_ns_custrec_gen_logs',
                                        id: recordIdAux
                                    });
                                } else {
                                    customRecord = record.create({
                                        type: 'customrecord_ns_custrec_gen_logs',
                                        isDynamic: true
                                    });
                                }
                                /*var customRecord = record.create({
                                    type: 'customrecord_ns_custrec_gen_logs',
                                    isDynamic: true
                                });*/
                                if (featureSubsidiary || featureSubsidiary == 'T') {
                                    var nameData = {
                                        custrecord_ns_subsidiary_log: filterSubsidiary,
                                        custrecord_ns_periodo_log: filterPostingPeriod,
                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                        custrecord_ns_status_log: 'Generated',
                                        custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                        custrecord_ns_book_log: 'PLAME 4ta - Recibos por honorarios'
                                    };
                                } else {
                                    var nameData = {
                                        custrecord_ns_periodo_log: filterPostingPeriod,
                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                        custrecord_ns_status_log: 'Generated',
                                        custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                        custrecord_ns_book_log: 'PLAME 4ta - Recibos por honorarios'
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

                                cuentaRegistroCreado++;
                                /*var featureRecord = record.delete({
                   type: 'customrecord_ns_custrec_gen_logs',
                   id: recordIdAux,
                  });*/

                            }
                        }
                    }
                }
            } catch (e) {
                log.debug({
                    title: 'ERROR DURANTE GENERACION DE PLAME 4TA',
                    details: e
                });
            }
        }
        // Convierte "dd/mm/yyyy" a Date
        function parseDDMMYYYY(str) {
            if (!str) return null;

            var parts = str.split('/'); // ["19", "09", "2025"]
            var dia = parseInt(parts[0], 10);
            var mes = parseInt(parts[1], 10) - 1; // 0 = enero
            var anio = parseInt(parts[2], 10);

            return new Date(anio, mes, dia);
        }

        // Si quieres volver a dejarla en "dd/mm/yyyy"
        function formatDDMMYYYY(date, isSuiteTax) {
            if (!date) return '';

            // SUITETAX
            if (isSuiteTax) {
                var d = String(date.getDate()).padStart(2, '0');
                var m = String(date.getMonth() + 1).padStart(2, '0');
                var y = date.getFullYear();
                return d + '/' + m + '/' + y;
            }

            // LEGACY TAX (como lo tienes hoy)
            var d = ('00' + date.getDate()).slice(-2);
            var m = ('00' + (date.getMonth() + 1)).slice(-2);
            var y = date.getFullYear();
            return d + '/' + m + '/' + y;
        }

        function dividirApellidoCompuesto(apellidoCompleto) {
            if (!apellidoCompleto) return ["", ""];

            apellidoCompleto = apellidoCompleto.trim().toUpperCase();
            var palabras = apellidoCompleto.split(/\s+/);
            var particulas = ["DE", "DEL", "LA", "LOS", "LAS", "MC", "MAC", "VON", "VAN", "DA", "DI", "DU", "LE"];

            if (palabras.length === 1) return [palabras[0], ""];

            // Si todas son partículas, no dividir
            var todasSonParticulas = true;
            for (var i = 0; i < palabras.length; i++) {
                if (particulas.indexOf(palabras[i]) === -1) {
                    todasSonParticulas = false;
                    break;
                }
            }
            if (todasSonParticulas) return [apellidoCompleto, ""];

            // Si empieza con partículas y la palabra siguiente no lo es, agrupar las partículas con la primera palabra normal
            var primerApellido = "";
            var segundoApellido = "";
            var encontradoPrimero = false;

            for (var j = 0; j < palabras.length; j++) {
                var palabra = palabras[j];
                var esParticula = particulas.indexOf(palabra) !== -1;

                if (!encontradoPrimero) {
                    primerApellido += palabra + " ";
                    if (!esParticula) {
                        encontradoPrimero = true;
                    }
                } else {
                    if (segundoApellido.length > 0) {
                        segundoApellido += " ";
                    }
                    segundoApellido += palabra;
                }
            }

            primerApellido = primerApellido.trim();
            segundoApellido = segundoApellido.trim();

            return [primerApellido, segundoApellido];
        }



        function crearBusquedaCuartaCategoria(periodoEjemplo, subsidiary, periodId) {

            log.debug('crearBusquedaCuartaCategoria', 'subsidiary: ' + subsidiary + ', periodId: ' + periodId);
            return search.create({
                type: "transaction",
                settings: [
                    { name: "consolidationtype", value: "NONE" },
                    { name: "includeperiodendtransactions", value: "F" }
                ],
                filters: [
                    [   // Grupo 1: Vendor Bill
                        ["type", "anyof", "VendBill"],
                        "AND", ["mainline", "is", "F"],
                        "AND", ["posting", "is", "T"],
                        "AND", ["voided", "is", "F"],
                        "AND", ["taxline", "is", "F"],
                        "AND", ["formulatext: 	CASE WHEN ( {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} = '00' AND {custbody_ns_concept_detracc} = '4ta Categoria' AND ({taxitem} = 'UNDEF-PE' OR {taxitem} = 'UNDEF_PE') ) THEN '1' WHEN ( {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} = '02' AND ({custbody_ns_concept_detracc} = '4ta Categoria' OR {custbody_ns_concept_detracc} = '000 No retiene')  ) THEN '1' ELSE '0'END", "is", "1"],
                        "AND", ["customgl", "is", "F"],
                        "AND", ["formulatext: CASE WHEN (NVL({debitamount},0)-NVL({creditamount},0)) >= '0' THEN '1' ELSE '0' END", "is", "1"],
                        "AND", ["postingperiod", "anyof", periodId]
                        //"AND",["formulanumeric: CASE WHEN {custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' OR {custcol_ns_ln_impuesto_st_lb}='UNDEF_PE'      THEN 	 CASE  		  WHEN ({custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' AND {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} ='02') THEN 0 		  WHEN ({custcol_ns_ln_impuesto_st_lb}='UNDEF_PE' AND {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} ='02') THEN 0 ELSE 1 END WHEN ({custcol_ns_ln_impuesto_st_lb} = '' OR {custcol_ns_ln_impuesto_st_lb} IS NULL) AND {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} ='02'THEN 0 ELSE 1 END","equalto","1"]
                    ],// cambiar a taxitem este custcol_ns_ln_impuesto_st_lb importante tener en cuenta 
                    "OR",
                    [   // Grupo 2: Expense Report con validación de periodo
                        ["type", "anyof", "ExpRept"],
                        "AND", ["mainline", "is", "F"],
                        "AND", ["taxline", "is", "F"],
                        "AND", ["posting", "is", "T"],
                        "AND", ["voided", "is", "F"],
                        "AND", ["customgl", "is", "F"],
                        "AND", ["formulatext: CASE WHEN ({custcol_ns_document_type.custrecord_ns_cod_tipo_documento} = '02' ) THEN '1' ELSE '0' END", "is", "1"],
                        //"AND", ["formulatext: CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'MM/YYYY') ELSE TO_CHAR({closedate},'MM/YYYY') END", "contains", periodoEjemplo]
                        "AND", ["postingperiod", "anyof", periodId]
                        //"AND",["formulanumeric: CASE WHEN {custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' THEN 0 WHEN {custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' THEN 0 WHEN {custcol_ns_ln_impuesto_st_lb}='' THEN 0 WHEN {custcol_ns_ln_impuesto_st_lb} IS NULL THEN 0 ELSE 1 END","equalto","1"]
                    ],
                    "AND",
                    ["subsidiary", "anyof", subsidiary]//,
                    //"AND", ["internalid", "anyof", ["30207", "30087"]]

                    /*[[["type", "anyof", "VendBill"], "AND", ["mainline", "is", "F"], "AND", ["posting", "is", "T"], "AND", ["voided", "is", "F"], "AND", ["taxline", "is", "F"], "AND", ["formulatext: {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}", "is", "02"], "AND", ["customgl", "is", "F"], "AND", ["postingperiod", "abs", "111"], "AND", ["formulatext: CASE WHEN (NVL({debitamount},0)-NVL({creditamount},0)) >= '0' THEN '1' ELSE '0' END", "is", "1"]], "OR", [["type", "anyof", "ExpRept"], "AND", ["mainline", "is", "F"], "AND", ["taxline", "is", "F"], "AND", ["posting", "is", "T"], "AND", ["voided", "is", "F"], "AND", ["customgl", "is", "F"], "AND", ["formulatext: CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'MM/YYYY') ELSE TO_CHAR({closedate},'MM/YYYY') END", "contains", "07/2025"], "AND", ["formulatext: {custcol_ns_document_type.custrecord_ns_cod_tipo_documento}", "is", "02"]]],
                    "AND",
                    ["subsidiary", "anyof", "2"],
                    "AND",
                    ["internalid", "anyof", "30207", "30087"]*/
                ],
                columns: [
                    search.createColumn({
                        name: "internalid",
                        summary: "GROUP",
                        label: "ID interno"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "CONCAT('0',NVL({custcol_ns_vendor.custentity_ns_cod_doc_type_iden},{vendor.custentity_ns_cod_doc_type_iden}))",
                        label: "1 Tipo de Documento de Identidad"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "NVL({vendor.vatregnumber},CASE WHEN {custcol_ns_pe_doc_num_id}='99999999999' OR {custcol_ns_pe_doc_num_id} IS NULL THEN {custcol_ns_vendor.vatregnumber} ELSE {custcol_ns_pe_doc_num_id} END)",
                        label: "2 Numero del Documento "
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "NVL({vendor.lastname},{custcol_ns_vendor.lastname})",
                        label: "3 Apellido Paterno"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "NVL({vendor.lastname},{custcol_ns_vendor.lastname})",
                        label: "4 Apellido Materno"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "NVL({vendor.firstname},{custcol_ns_vendor.firstname})",
                        label: "5 Nombres Completos"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "CASE WHEN SUBSTR({vendor.custentity_ns_entity_country},1,2)='Pe' OR {vendor.custentity_ns_entity_country} IS NULL OR {custcol_ns_vendor.custentity_ns_entity_country} IS NULL OR SUBSTR({custcol_ns_vendor.custentity_ns_entity_country},1,2)='Pe' THEN '1' ELSE '0' END",
                        label: "6 Domiciliado"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "'0'",
                        label: "7 Convenios para evitar la doble Tributacion"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "CASE  WHEN {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}='02' THEN 'R'  WHEN {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}='00' THEN 'D'  WHEN {custcol_ns_document_type.custrecord_ns_cod_tipo_documento}='02' THEN 'R'  ELSE 'O' END",
                        label: "8 Tipo del Comprobante "
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "NVL({custcol_ns_serie_cxp},{custbody_ns_serie_cxp})",
                        label: "9 Serie del Comprobante"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "NVL({custbody_ns_num_correlativo},{custcol_ns_num_correlativo})",
                        label: "10 Numero del Comprobante"
                    }),
                    search.createColumn({
                        name: "formulacurrency",
                        summary: "SUM",
                        formula: "NVL({debitamount},0)-NVL({creditamount},0)",
                        label: "Fórmula (moneda)"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'DD/MM/YYYY') ELSE TO_CHAR({trandate},'DD/MM/YYYY') END ",
                        label: "12 Fecha de Emisión"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'DD/MM/YYYY') ELSE NVL(TO_CHAR({duedate},'DD/MM/YYYY') ,TO_CHAR({trandate},'DD/MM/YYYY') ) END",
                        label: "13 Fecha de pago"
                    }),
                    search.createColumn({
                        name: "formulatext",
                        summary: "GROUP",
                        formula: "CASE WHEN TO_NUMBER(TO_char({custbody_ns_perce_detrac}))>0 THEN '1' WHEN TO_NUMBER(TO_char({custcol_ns_ln_percen_detra}))>0 THEN '1' ELSE '0' END",
                        label: "14 Indicador de Retención de 4ta CAT"
                    }),
                    search.createColumn({
                        name: "postingperiod",
                        summary: "GROUP",
                        label: "Período"
                    }),
                    search.createColumn({
                        name: "trandate",
                        summary: "GROUP",
                        label: "Date"
                    })
                ]
            });
        }

        function crearBusquedaCuartaCategoria2(periodoEjemplo, subsidiary, periodId) {
            try {


                log.debug('crearBusquedaCuartaCategoria', 'subsidiary: ' + subsidiary + ', periodId: ' + periodId);
                return search.create({
                    type: "transaction",
                    settings: [
                        { name: "consolidationtype", value: "NONE" },
                        { name: "includeperiodendtransactions", value: "F" }
                    ],
                    filters: [
                        [   // Grupo 1: Vendor Bill
                            ["type", "anyof", "VendBill"],
                            "AND", ["mainline", "is", "F"],
                            "AND", ["posting", "is", "T"],
                            "AND", ["voided", "is", "F"],
                            "AND", ["taxline", "is", "F"],
                            "AND", ["formulatext: CASE    WHEN ( {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} = '00'          AND {custbody_ns_concept_detracc} = '4ta Categoria'          AND ( {custcol_ns_ln_impuesto_st_lb} = 'UNDEF-PE'                OR {custcol_ns_ln_impuesto_st_lb} = 'UNDEF_PE' )        ) THEN '1'    WHEN ( {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} = '02' ) THEN         CASE                     WHEN NVL({custcol_ns_ln_impuesto_st_lb}, '') = '' THEN '0'          ELSE '1'        END      ELSE '0' END", "is", "1"],
                            "AND", ["customgl", "is", "F"],
                            "AND", ["formulatext: CASE WHEN (NVL({debitamount},0)-NVL({creditamount},0)) >= '0' THEN '1' ELSE '0' END", "is", "1"],
                            "AND", ["postingperiod", "anyof", periodId]
                            //"AND",["formulanumeric: CASE WHEN {custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' OR {custcol_ns_ln_impuesto_st_lb}='UNDEF_PE'      THEN 	 CASE  		  WHEN ({custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' AND {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} ='02') THEN 0 		  WHEN ({custcol_ns_ln_impuesto_st_lb}='UNDEF_PE' AND {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} ='02') THEN 0 ELSE 1 END WHEN ({custcol_ns_ln_impuesto_st_lb} = '' OR {custcol_ns_ln_impuesto_st_lb} IS NULL) AND {custbody_ns_document_type.custrecord_ns_cod_tipo_documento} ='02'THEN 0 ELSE 1 END","equalto","1"]
                        ],// cambiar a taxitem este custcol_ns_ln_impuesto_st_lb importante tener en cuenta 
                        "OR",
                        [   // Grupo 2: Expense Report con validación de periodo
                            ["type", "anyof", "ExpRept"],
                            "AND", ["mainline", "is", "F"],
                            "AND", ["taxline", "is", "F"],
                            "AND", ["posting", "is", "T"],
                            "AND", ["voided", "is", "F"],
                            "AND", ["customgl", "is", "F"],
                            "AND", ["formulatext: CASE WHEN ( {custcol_ns_document_type.custrecord_ns_cod_tipo_documento} ='02'  ) THEN '1' ELSE '0' END", "is", "1"],
                            //"AND", ["formulatext: CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'MM/YYYY') ELSE TO_CHAR({closedate},'MM/YYYY') END", "contains", periodoEjemplo]
                            "AND", ["postingperiod", "anyof", periodId]
                            // "AND",["formulanumeric: CASE WHEN {custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' THEN 0 WHEN {custcol_ns_ln_impuesto_st_lb}='UNDEF-PE' THEN 0 WHEN {custcol_ns_ln_impuesto_st_lb}='' THEN 0 WHEN {custcol_ns_ln_impuesto_st_lb} IS NULL THEN 0 ELSE 1 END","equalto","1"]
                        ],
                        "AND",
                        ["subsidiary", "anyof", subsidiary]//,
                        //"AND", ["internalid", "anyof", ["30207", "30087"]]

                        /*[[["type", "anyof", "VendBill"], "AND", ["mainline", "is", "F"], "AND", ["posting", "is", "T"], "AND", ["voided", "is", "F"], "AND", ["taxline", "is", "F"], "AND", ["formulatext: {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}", "is", "02"], "AND", ["customgl", "is", "F"], "AND", ["postingperiod", "abs", "111"], "AND", ["formulatext: CASE WHEN (NVL({debitamount},0)-NVL({creditamount},0)) >= '0' THEN '1' ELSE '0' END", "is", "1"]], "OR", [["type", "anyof", "ExpRept"], "AND", ["mainline", "is", "F"], "AND", ["taxline", "is", "F"], "AND", ["posting", "is", "T"], "AND", ["voided", "is", "F"], "AND", ["customgl", "is", "F"], "AND", ["formulatext: CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'MM/YYYY') ELSE TO_CHAR({closedate},'MM/YYYY') END", "contains", "07/2025"], "AND", ["formulatext: {custcol_ns_document_type.custrecord_ns_cod_tipo_documento}", "is", "02"]]],
                        "AND",
                        ["subsidiary", "anyof", "2"],
                        "AND",
                        ["internalid", "anyof", "30207", "30087"]*/
                    ],
                    columns: [
                        search.createColumn({
                            name: "internalid",
                            summary: "GROUP",
                            label: "ID interno"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "CONCAT('0',NVL({custcol_ns_vendor.custentity_ns_cod_doc_type_iden},{vendor.custentity_ns_cod_doc_type_iden}))",
                            label: "1 Tipo de Documento de Identidad"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({vendor.defaulttaxreg},CASE WHEN {custcol_ns_pe_doc_num_id}='99999999999' OR {custcol_ns_pe_doc_num_id} IS NULL THEN {custcol_ns_vendor.defaulttaxreg} ELSE {custcol_ns_pe_doc_num_id} END)",
                            label: "2 Numero del Documento "
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({vendor.lastname},{custcol_ns_vendor.lastname})",
                            label: "3 Apellido Paterno"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({vendor.lastname},{custcol_ns_vendor.lastname})",
                            label: "4 Apellido Materno"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({vendor.firstname},{custcol_ns_vendor.firstname})",
                            label: "5 Nombres Completos"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "CASE WHEN SUBSTR({vendor.custentity_ns_entity_country},1,2)='Pe' OR {vendor.custentity_ns_entity_country} IS NULL OR {custcol_ns_vendor.custentity_ns_entity_country} IS NULL OR SUBSTR({custcol_ns_vendor.custentity_ns_entity_country},1,2)='Pe' THEN '1' ELSE '0' END",
                            label: "6 Domiciliado"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "'0'",
                            label: "7 Convenios para evitar la doble Tributacion"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "CASE  WHEN {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}='02' THEN 'R'  WHEN {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}='00' THEN 'D'  WHEN {custcol_ns_document_type.custrecord_ns_cod_tipo_documento}='02' THEN 'R'  ELSE 'O' END",
                            label: "8 Tipo del Comprobante "
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({custcol_ns_serie_cxp},{custbody_ns_serie_cxp})",
                            label: "9 Serie del Comprobante"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({custbody_ns_num_correlativo},{custcol_ns_num_correlativo})",
                            label: "10 Numero del Comprobante"
                        }),
                        search.createColumn({
                            name: "formulacurrency",
                            summary: "SUM",
                            formula: "NVL({debitamount},0)-NVL({creditamount},0)",
                            label: "Fórmula (moneda)"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'DD/MM/YYYY') ELSE TO_CHAR({trandate},'DD/MM/YYYY') END ",
                            label: "12 Fecha de Emisión"
                        }),
                        search.createColumn({
                            name: "formuladate",
                            summary: "MAX",
                            formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'DD/MM/YYYY') ELSE NVL(TO_CHAR({duedate},'DD/MM/YYYY') ,TO_CHAR({trandate},'DD/MM/YYYY') ) END",
                            label: "13 Fecha de pago"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "CASE WHEN TO_NUMBER(TO_char({custbody_ns_perce_detrac}))>0 THEN '1' WHEN TO_NUMBER(TO_char({custcol_ns_ln_percen_detra}))>0 THEN '1' ELSE '0' END",
                            label: "14 Indicador de Retención de 4ta CAT"
                        }),
                        search.createColumn({
                            name: "postingperiod",
                            summary: "GROUP",
                            label: "Período"
                        }),
                        search.createColumn({
                            name: "trandate",
                            summary: "GROUP",
                            label: "Date"
                        })
                    ]
                });
            } catch (error) {
                log.debug('crearBusquedaCuartaCategoria2 - ERROR', error);
            }
        }



        function corregirLongitud(valorCampo, formatoCampo, longitudCampo) {
            if (valorCampo != '') {
                if (!isNaN(valorCampo)) {
                    if (valorCampo.length <= longitudCampo * -1) {
                        valorCampo = (formatoCampo + valorCampo).slice(longitudCampo);
                    } else {
                        valorCampo = valorCampo.substr(valorCampo.length + longitudCampo);
                    }
                }
                if (isNaN(valorCampo)) {
                    if (valorCampo.length > longitudCampo * -1) {
                        valorCampo = valorCampo.substr(valorCampo.length + longitudCampo);
                    }
                }
            }
            return valorCampo;
        }
        function getFechaPagoPlameByTransactionId(transactionId) {
            try {
                if (!transactionId) {
                    log.error('getFechaPagoPlameByTransactionId', 'No se recibió transactionId');
                    return null;
                }

                var transactionSearchObj = search.create({
                    type: "transaction",
                    settings: [
                        { name: "consolidationtype", value: "NONE" },
                        { name: "includeperiodendtransactions", value: "F" }
                    ],
                    filters: [
                        [
                            [
                                ["type", "anyof", "VendBill"],
                                "AND",
                                ["mainline", "is", "T"],
                                "AND",
                                ["taxline", "is", "F"]
                            ],
                            "OR",
                            [
                                ["type", "anyof", "ExpRept"],
                                "AND",
                                ["taxline", "is", "F"],
                                "AND",
                                ["mainline", "is", "F"]
                            ]
                        ],
                        "AND",
                        ["internalid", "anyof", String(transactionId)]
                    ],
                    columns: [
                        search.createColumn({
                            name: "internalid",
                            summary: "GROUP",
                            label: "ID interno"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "CASE WHEN {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}='02' THEN 'R' WHEN {custbody_ns_document_type.custrecord_ns_cod_tipo_documento}='00' THEN 'D' WHEN {custcol_ns_document_type.custrecord_ns_cod_tipo_documento}='02' THEN 'R' ELSE 'O' END",
                            label: "8 Tipo del Comprobante"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({custcol_ns_serie_cxp},{custbody_ns_serie_cxp})",
                            label: "9 Serie del Comprobante"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "NVL({custbody_ns_num_correlativo},{custcol_ns_num_correlativo})",
                            label: "10 Numero del Comprobante"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "MAX",
                            formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({expensedate},'DD/MM/YYYY') ELSE TO_CHAR({trandate},'DD/MM/YYYY') END",
                            label: "Fecha Emision"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "MAX",
                            formula: "CASE WHEN {abbrev}='EXPREPT' THEN TO_CHAR({trandate},'DD/MM/YYYY') ELSE CASE WHEN {applyingtransaction.trandate} IS NULL THEN TO_CHAR({duedate},'DD/MM/YYYY') ELSE TO_CHAR({applyingtransaction.trandate},'DD/MM/YYYY') END END",
                            label: "Fecha Pago"
                        }),
                        search.createColumn({
                            name: "type",
                            summary: "GROUP",
                            label: "TIPO"
                        }),
                        search.createColumn({
                            name: "postingperiod",
                            summary: "GROUP",
                            label: "Período"
                        })
                    ]
                });

                var results = transactionSearchObj.run().getRange({
                    start: 0,
                    end: 1
                });

                if (!results || !results.length) {
                    log.audit('getFechaPagoPlameByTransactionId', 'No se encontraron resultados para transactionId: ' + transactionId);
                    return null;
                }

                var result = results[0];

                var response = {
                    internalid: result.getValue(transactionSearchObj.columns[0]) || '',
                    tipoComprobante: result.getValue(transactionSearchObj.columns[1]) || '',
                    serie: result.getValue(transactionSearchObj.columns[2]) || '',
                    numero: result.getValue(transactionSearchObj.columns[3]) || '',
                    fechaEmision: result.getValue(transactionSearchObj.columns[4]) || '',
                    fechaPago: result.getValue(transactionSearchObj.columns[5]) || '',
                    tipoTransaccion: result.getText(transactionSearchObj.columns[6]) || result.getValue(transactionSearchObj.columns[6]) || '',
                    periodo: result.getText(transactionSearchObj.columns[7]) || result.getValue(transactionSearchObj.columns[7]) || ''
                };

                log.audit('getFechaPagoPlameByTransactionId - resultado', response);

                return response;

            } catch (e) {
                log.error('getFechaPagoPlameByTransactionId - error', e);
                return null;
            }
        }

        function obtenerPrimeraParteDeString(texto) {
            var cadenaArray = texto.split(" ");
            return cadenaArray[0];
        }

        function obtenerSegundaParteDeString(texto) {
            var cadenaArray = texto.split(" ");
            if (cadenaArray.length > 1) {
                return cadenaArray.slice(1).join(" ");
            }
            return "";
        }

        function retornaPeriodoString(campoRegistro01) {
            var month = Number(campoRegistro01.getMonth()) + 1;

            if (('' + month).length == 1) {
                month = '0' + month;
            }

            var year = campoRegistro01.getFullYear();

            var strReturn = '' + year + month + '00';

            return strReturn;
        }
        return {
            execute: execute
        };
    }
);