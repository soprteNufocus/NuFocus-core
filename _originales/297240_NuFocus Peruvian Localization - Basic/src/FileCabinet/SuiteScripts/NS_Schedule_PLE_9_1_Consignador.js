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
                var ArrGuias = ObtenerGuiasPorReferencia();

                var strReport = GenerarArchivo(ArrTransacciones, ArrGuias);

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
                    custrecord_ns_book_log: "Registro del Consignador 9.1"
                };
            } else {
                var nameDataAux = {
                    custrecord_ns_periodo_log: paramPeriod,
                    custrecord_ns_report_log: "Procesando...",
                    custrecord_ns_status_log: "Procesando...",
                    custrecord_ns_file_cabinet_log: "",
                    custrecord_ns_book_log: "Registro del Consignador 9.1"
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
                name: 'custscript_ns_period_ple_9_1'
            });

            paramSubsi = objContext.getParameter({
                name: 'custscript_ns_subsidiary_ple_9_1'
            });

            paramFormato = objContext.getParameter({
                name: 'custscript_ns_format_ple_9_1'
            });

            featureSubsi = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
        }
        
        function ObtenerGuiasPorReferencia() {
            var result = {};

            // 1️⃣ Cargar saved search original
            var searchGuiasBase = search.load({
                id: 'customsearch4096'
            });

            // 2️⃣ Copiar filtros originales
            var filters = searchGuiasBase.filters
                ? searchGuiasBase.filters.slice()
                : [];

            // 3️⃣ Agregar filtro de subsidiary (igual que en Transacciones)
            if (featureSubsi) {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [paramSubsi]
                }));
            }

            filters.push(search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: [paramPeriod]
            }));

            // 4️⃣ Crear búsqueda nueva (estable)
            var searchGuias = search.create({
                type: searchGuiasBase.searchType,
                filters: filters,
                columns: searchGuiasBase.columns
            });

            var run = searchGuias.run();
            var start = 0, end = 1000, stop = false;

            while (!stop) {
                var rows = run.getRange({ start: start, end: end });

                if (!rows || rows.length === 0) break;

                for (var i = 0; i < rows.length; i++) {
                    var cols = rows[i].columns;

                    var clave = rows[i].getValue(cols[3]);
                    var fecha = rows[i].getValue(cols[9]);
                    var nota = rows[i].getText(cols[15]);
                    var serie = rows[i].getText(cols[12]);
                    var serieLoc = rows[i].getText(cols[13]);
                    var serieAc = rows[i].getValue(cols[10]);
                    var numeroEOA = rows[i].getValue(cols[14]);
                    var numeroGuia = rows[i].getValue(cols[11]);


                    if (!clave || !nota) continue;

                    clave = String(clave).trim();
                    nota = String(nota).trim();

                    if (!result[clave]) result[clave] = {};


                    result[clave][nota] = {
                        fecha: fecha || '',
                        serie: serie || '',
                        serieLocalizacion: serieLoc || '',
                        serieac: serieAc || '',
                        numeroEOA: numeroEOA || '',
                        numeroGuia: numeroGuia || ''
                    };
                }

                if (rows.length < 1000) stop = true;
                start = end;
                end += 1000;
            }


            return result;
        }





function ObtenerTransacciones() {

    var intMin = 0;
    var intMax = 1000;
    var stop = false;
    var ArrReturn = [];

    var savedsearch = search.load({
        id: 'customsearch_ns_pe_reg_consig_9_1'
    });

    var filters = savedsearch.filters ? savedsearch.filters.slice() : [];

    if (featureSubsi && paramSubsi !== null && paramSubsi !== undefined && !isNaN(paramSubsi)) {
        filters.push(search.createFilter({
            name: 'subsidiary',
            operator: search.Operator.ANYOF,
            values: [paramSubsi]
        }));
    }

    if (paramPeriod !== null && paramPeriod !== undefined && !isNaN(paramPeriod)) {
        filters.push(search.createFilter({
            name: 'postingperiod',
            operator: search.Operator.ANYOF,
            values: [paramPeriod]
        }));
    }

    var finalSearch = search.create({
        type: savedsearch.searchType,
        filters: filters,
        columns: savedsearch.columns
    });

    finalSearch.run().getRange({ start: 0, end: 1 });

    var searchresult = finalSearch.run();

    while (!stop) {

        var objResult = searchresult.getRange({
            start: intMin,
            end: intMax
        });

        if (!objResult || objResult.length === 0) {
            break;
        }

        tieneinfo = 1;

        var intLength = objResult.length;

        for (var i = 0; i < intLength; i++) {

            var columns = objResult[i].columns;
            var ArrTemp = [];

            for (var col = 0; col < columns.length; col++) {

                if (col === 23) {

                    var txt = objResult[i].getText(columns[col]) || '';
                    var val = objResult[i].getValue(columns[col]) || '';
                    var finalText = txt;

                    var pos = txt.indexOf('#');
                    if (pos !== -1) {
                        finalText = txt.substring(pos + 1).trim();
                    }

                    ArrTemp.push(finalText || val || '');

                } else {
                    ArrTemp.push(objResult[i].getValue(columns[col]));
                }
            }

            ArrReturn.push(ArrTemp);
        }

        if (intLength < 1000) {
            stop = true;
        } else {
            intMin = intMax;
            intMax += 1000;
        }
    }

    return ArrReturn;
}



        function GenerarArchivo(ArrTransacciones, ArrGuias) {
            var separador;
            var buffer = '';
            var strFinal = '';
            var chunkSize = 500;

            if (paramFormato == 'CSV') {
                separador = ',';
            } else {
                separador = '|';
            }

            for (var i = 0; i < ArrTransacciones.length; i++) {

                // 1. Periodo
                buffer += ArrTransacciones[i][1] + separador;

                // 2. Codigo de Catalogo Utilizado
                buffer += ArrTransacciones[i][2] + separador;

                // 3. Tipo de Existencia
                buffer += ArrTransacciones[i][3] + separador;

                // 4. Codigo de la Existencia
                buffer += ArrTransacciones[i][4] + separador;

                // 5. CUO
                buffer += ArrTransacciones[i][5] + separador;

                // 6. Nombre de la Existencia
                buffer += ArrTransacciones[i][6] + separador;

                // 7. Codigo de la unidad de medida
                buffer += ArrTransacciones[i][7] + separador;

                // 8. Fecha emisión guía remisión
                if (ArrTransacciones[i][8] == '- None -') {

                    var clave = ArrTransacciones[i][23];
                    var nota = ArrTransacciones[i][4];
                    var fechaGuia = '';

                    if (ArrGuias[clave] && ArrGuias[clave][nota]) {
                        fechaGuia = ArrGuias[clave][nota].fecha || '';

                        if (fechaGuia) {
                            var partes = fechaGuia.split('/');

                            if (partes.length === 3) {
                                var dia = partes[0].length === 1 ? '0' + partes[0] : partes[0];
                                var mes = partes[1].length === 1 ? '0' + partes[1] : partes[1];
                                var anio = partes[2];

                                fechaGuia = dia + '/' + mes + '/' + anio;
                            }
                        }
                    }

                    if (fechaGuia) {
                        buffer += fechaGuia;
                    }

                } else {
                    buffer += ArrTransacciones[i][8];
                }


                buffer += separador;

                // 9. Serie guía remisión
                if (ArrTransacciones[i][9] == '- None -') {

                    var clave = ArrTransacciones[i][23];
                    var nota = ArrTransacciones[i][4];
                    var tipo = ArrTransacciones[i][11];
                    var serieguia = '';

                    if (tipo == '01') {
                        if (ArrGuias[clave] && ArrGuias[clave][nota]) {
                            if (ArrGuias[clave][nota].serieLocalizacion) {
                                serieguia = ArrGuias[clave][nota].serieLocalizacion;
                                buffer += serieguia;
                            } else {
                                serieguia = ArrGuias[clave][nota].serie;
                                buffer += serieguia;
                            }

                        }
                    } else if (tipo == '07') {
                        if (ArrGuias[clave] && ArrGuias[clave][nota]) {
                            serieguia = ArrGuias[clave][nota].serieac;
                            buffer += serieguia;
                        }
                    }

                } else {

                    buffer += (ArrTransacciones[i][9] != '- None -') ? ArrTransacciones[i][9] : '';
                }
                buffer += separador;

                // 10. Número guía remisión
                if (ArrTransacciones[i][10] == '- None -') {

                    var clave = ArrTransacciones[i][23];
                    var nota = ArrTransacciones[i][4];
                    var tipo = ArrTransacciones[i][11];
                    var numero = '';

                    if (tipo == '01') {
                        if (ArrGuias[clave] && ArrGuias[clave][nota]) {
                            //log.debug('numeroEOA',[ ArrGuias[clave][nota],clave,nota]);

                            numero = ArrGuias[clave][nota].numeroEOA;
                           // log.debug('numeroEOA', numero);
                            buffer += numero;
                        }
                    } else if (tipo == '07') {
                        if (ArrGuias[clave] && ArrGuias[clave][nota]) {
                            numero = ArrGuias[clave][nota].numeroGuia;
                           //log.debug('numeroGUIA', numero);
                            buffer += numero;
                        }
                    }

                } else {

                    buffer += (ArrTransacciones[i][10] != '- None -') ? ArrTransacciones[i][10] : '';
                }
                
                buffer += separador;

                // 11. Tipo comprobante pago
                buffer += (ArrTransacciones[i][11] != '- None -') ? ArrTransacciones[i][11] : '';
                buffer += separador;

                // 12. Fecha comprobante pago
                buffer += (ArrTransacciones[i][12] != '- None -') ? ArrTransacciones[i][12] : '';
                buffer += separador;

                // 13. Serie comprobante pago
                buffer += (ArrTransacciones[i][13] != '- None -') ? ArrTransacciones[i][13] : '';
                buffer += separador;

                // 14. Número comprobante pago
                buffer += (ArrTransacciones[i][14] != '- None -') ? ArrTransacciones[i][14] : '';
                buffer += separador;

                // 15. Fecha entrega/devolución

                if (ArrTransacciones[i][15] == '- None -') {

                    var clave = ArrTransacciones[i][23];   // AV_00004641
                    var nota = ArrTransacciones[i][4];    // Nota que coincide
                    var fechaGuia = '';

                    if (ArrGuias[clave] && ArrGuias[clave][nota]) {
                        fechaGuia = ArrGuias[clave][nota].fecha || '';

                        if (fechaGuia) {
                            var partes = fechaGuia.split('/'); // [D, M, YYYY]

                            if (partes.length === 3) {
                                var dia = partes[0].length === 1 ? '0' + partes[0] : partes[0];
                                var mes = partes[1].length === 1 ? '0' + partes[1] : partes[1];
                                var anio = partes[2];

                                fechaGuia = dia + '/' + mes + '/' + anio;
                            }
                        }
                    }

                    if (fechaGuia) {
                        buffer += fechaGuia;
                    }

                } else {
                    buffer += ArrTransacciones[i][15];
                }
                buffer += separador;

                // 16. Tipo doc identidad consignatario
                buffer += (ArrTransacciones[i][16] != '- None -') ? ArrTransacciones[i][16] : '';
                buffer += separador;

                // 17. RUC consignatario
                buffer += ArrTransacciones[i][17] + separador;

                // 18. Razón social consignatario
                buffer += (ArrTransacciones[i][18] != '- None -') ? ArrTransacciones[i][18] : '0.00';
                buffer += separador;

                // 19. Cantidad bienes entregados
                buffer += (ArrTransacciones[i][19] != '0')
                    ? (parseFloat(String(ArrTransacciones[i][19]).trim().replace(",", ".")) || 0).toFixed(2)
                    : '0.00';
                buffer += separador;

                // 20. Cantidad bienes devueltos
                buffer += (parseFloat(String(ArrTransacciones[i][20]).trim().replace(",", ".")) || 0).toFixed(2);
                buffer += separador;

                // 21. Cantidad bienes vendidos
                buffer += (parseFloat(String(ArrTransacciones[i][21]).trim().replace(",", ".")) || 0).toFixed(2);
                buffer += separador;

                // 22. Estado operación
                buffer += ArrTransacciones[i][20] != '0' ? ArrTransacciones[i][22] : '1';

                buffer += '|\r\n';

                if (i % chunkSize === 0 && i !== 0) {
                    strFinal += buffer;
                    buffer = '';
                }
            }

            if (buffer !== '') {
                strFinal += buffer;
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

            // LERRRRRRRRRRRAAAAMM0009020000OIM1.TXT

            var ruc = ObtenerRuc();

            var now = new Date();
            var hour = ("0" + now.getHours()).slice(-2);
            var minute = ("0" + now.getMinutes()).slice(-2);
            var second = ("0" + now.getSeconds()).slice(-2);

            var horaActual = hour + minute + second;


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


            var month1 = periodStartDate.getMonth() + 1;

            if ((month1 + '').length == 1) {
                month1 = '0' + month1;
            }

            var year1 = periodStartDate.getFullYear();


            var fileName = 'LE' + ruc + year1 + month1 + '00' + '090100001' + tieneinfo + '11' + '_' + horaActual + extension;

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
                    custrecord_ns_book_log: "Registro del Consignatario 9.1"
                };
            } else {
                var nameData = {
                    custrecord_ns_periodo_log: paramPeriod,
                    custrecord_ns_report_log: fileName,
                    custrecord_ns_status_log: 'Generated',
                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                    custrecord_ns_book_log: "Registro del Consignatario 9.1"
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