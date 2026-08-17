/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format", 'N/encode'],
    function (search, record, email, runtime, log, file, task, config, format, encode) {

        var folderID = runtime.getCurrentScript().getParameter({
            name: 'custscript_ns_folder_id_auditoria'
        }); //137733

        function execute(context) {
            try {
                var scriptObj = runtime.getCurrentScript();
                var subsidiary = scriptObj.getParameter({
                    name: 'custscript_ns_subsidiaria_auditoria'
                }); //2;
                var period = JSON.parse(scriptObj.getParameter({
                    name: 'custscript_ns_periodo_auditoria'
                }));//Feb 2024
                var idLogFaltantes = createLogRecord(subsidiary, period.name);
                var idLogDetalle = createLogRecord(subsidiary, period.name);
                var values = getValues(subsidiary, period.id);
                var ordenado = ordenadoPorSerie(values);
                var faltantes = auditar(ordenado);
                generateReportFaltantes(subsidiary, period.name, faltantes, idLogFaltantes);
                var detalle = getDetalle(subsidiary, period.id)
                generateReportDetalle(subsidiary, period.name, detalle, idLogDetalle)
            } catch (error) {
                log.error('ERROR EN SCRIPT', error)
            }

        }

        function getDate(periodo) {
            var periodoSpli = periodo.split(':')
            var mountYear = periodoSpli[2].split(' ')
            var fecha = "01-" + mountYear[1] + "-" + mountYear[2]
            var date = new Date(fecha)
            const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
            var valor
            if (date.getMonth == 0) {
                valor = months[11] + ' ' + (date.getFullYear() - 1)
            } else {
                var posicion = (date.getMonth() - 1)
                valor = months[posicion] + ' ' + date.getFullYear()
            }
            //log.debug('valor getDate',valor)
            return valor
        }

        function getValues(subsidiary, period) {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_aud_correlativos_1'
            });
            var filters = searchLoad.filters; //reference Search.filters object to a new variable
            var filterOne = search.createFilter({ //create new filter
                name: 'subsidiary',
                operator: search.Operator.IS,
                values: subsidiary
            });
            filters.push(filterOne); //add the filter using .push() method
            //var formulaText = '{accountingperiod.periodname}'
            var formulaText = '{accountingperiod.internalid}'
            var filterTwo = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText,
                values: period
            });
            filters.push(filterTwo); //add the filter using .push() method
            var searchresult = searchLoad.run();
            var arrayResult = []
            searchresult.each(function (result) {
                var obj = {
                    documento: result.getValue(searchresult.columns[4]),
                    serie: result.getValue(searchresult.columns[5]),
                    numero: eliminarCeros(result.getValue(searchresult.columns[6]))
                }
                arrayResult.push(obj)
                return true
            });
            var arrayTest = sortJSON(arrayResult, 'serie', 'asc')
            //log.debug('arrayTest', arrayTest)
            return arrayResult
        }

        function eliminarCeros(num) {
            var numString = num + '';
            var numSplit = numString.split('-');
            var numAux = '';
            var bln = false;

            for (var j = 0; j < numSplit.length; j++) {
                if (bln && j > 0) {
                    numAux = numAux + '-';
                }
                bln = false;
                var numSplitAux = numSplit[j] + '';
                for (var k = 0; k < numSplitAux.length; k++) {
                    if (numSplitAux[k] != '0' && numSplitAux[k] != ' ') {
                        bln = true;
                        numAux = numAux + numSplitAux.substr(k, numSplitAux.length);
                        break;
                    }
                    if (k == (numSplitAux.length - 1)) {
                        numAux = numAux + '0';
                    }
                }
            }


            if (numAux == '') {
                numAux = '0';
            }

            return numAux;
        }

        function agregarCeros(num) {
            var cantidad = num.length
            var numero
            var ceros = ''
            for (var i = cantidad; i < 7; i++) {
                ceros = +'0'
            }
            return ceros + num
        }

        function sortJSON(data, key, orden) {
            return data.sort(function (a, b) {
                var x = a[key],
                    y = b[key];

                if (orden === 'asc') {
                    return ((x < y) ? -1 : ((x > y) ? 1 : 0));
                }

                if (orden === 'desc') {
                    return ((x > y) ? -1 : ((x < y) ? 1 : 0));
                }
            });
        }

        function ordenadoPorSerie(array) {
            var arrayMaxMin = [];
            var primerValor = true
            for (var i = 0; i < array.length; i++) {
                var serie = array[i].serie
                var documento = array[i].documento
                var nums = []
                for (var j = 0; j < array.length; j++) {
                    if (serie == array[j].serie) {
                        if (primerValor) {
                            nums.push(array[j].numero)
                        } else {
                            if (array[j].serie != arrayMaxMin[arrayMaxMin.length - 1].serie) {
                                nums.push(array[j].numero)
                            }
                        }
                    }
                }
                if (nums != '') {
                    var obj = {
                        documento: documento,
                        serie: serie,
                        nums: nums
                    }
                    arrayMaxMin.push(obj)
                }
                primerValor = false
            }
            //log.debug('arrayMaxMin', arrayMaxMin)
            return arrayMaxMin
        }

        function auditar(array) {
            var arrayAux = []
            var faltantes = []
            for (var i = 0; i < array.length; i++) {
                var numeroMayor = getMaxOfArray(array[i].nums)
                var numeroMenor = getMinOfArray(array[i].nums)
                var obj = {
                    documento: array[i].documento,
                    serie: array[i].serie,
                    max: numeroMayor,
                    min: numeroMenor
                }
                arrayAux.push(obj)
            }
            for (var j = 0; j < array.length; j++) {
                var numsFaltantes = []
                var minAux = arrayAux[j].min
                var auxArrayNums = array[j].nums
                auxArrayNums.sort(compareNumbers)
                auxArrayNums = auxArrayNums.filter(function (n, index) {
                    return auxArrayNums.indexOf(n) === index
                });
                //log.debug('auxArrayNums', auxArrayNums)
                if ((arrayAux[j].max - arrayAux[j].min) != 0) {
                    for (var h = 0; h < (arrayAux[j].max - arrayAux[j].min); h++) {
                        if (!auxArrayNums.includes(minAux.toString())) {
                            numsFaltantes.push(minAux)
                        }
                        minAux++
                    }
                }
                var obj = {
                    documento: getDocumentName(arrayAux[j].documento),
                    serie: arrayAux[j].serie,
                    faltantes: numsFaltantes
                }
                faltantes.push(obj)
            }
            //log.debug('faltantes', faltantes)
            return faltantes
        }

        function getMaxOfArray(numArray) {
            return Math.max.apply(null, numArray);
        }

        function getMinOfArray(numArray) {
            return Math.min.apply(null, numArray);
        }

        function compareNumbers(a, b) {
            return a - b;
        }

        function getDetalle(subsidiary, period) {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_aud_correlativos_2'
            });
            var filters = searchLoad.filters; //reference Search.filters object to a new variable
            var filterOne = search.createFilter({ //create new filter
                name: 'subsidiary',
                operator: search.Operator.IS,
                values: subsidiary
            });
            filters.push(filterOne); //add the filter using .push() method
            var formulaText = '{accountingperiod.internalid}'
            var filterTwo = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText,
                values: period
            });
            filters.push(filterTwo); //add the filter using .push() method
            var searchresult = searchLoad.run();
            var arrayResult = []
            searchresult.each(function (result) {
                var obj = {
                    documento: result.getValue(searchresult.columns[0]),

                    serie: result.getValue(searchresult.columns[1]),

                    primerComprobante: eliminarCeros(result.getValue(searchresult.columns[2])),

                    fechaEmisionPrimer: getFechaEmision(result.getValue(searchresult.columns[1]),
                        result.getValue(searchresult.columns[2]),
                        result.getValue(searchresult.columns[0])),
                    ultimoComprobante: eliminarCeros(result.getValue(searchresult.columns[3])),

                    fechaEmisionUltimo: getFechaEmision(result.getValue(searchresult.columns[1]),
                        result.getValue(searchresult.columns[3]),
                        result.getValue(searchresult.columns[0])),

                    totalMes: result.getValue(searchresult.columns[4])
                }
                arrayResult.push(obj)
                return true
            });
            //log.debug('getDetalle',arrayResult)
            return arrayResult
        }

        function getUltimoComprobante(subsidiary, period, serie) {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_aud_correlativos_2'
            });
            var filters = searchLoad.filters; //reference Search.filters object to a new variable
            var filterOne = search.createFilter({ //create new filter
                name: 'subsidiary',
                operator: search.Operator.IS,
                values: subsidiary
            });
            filters.push(filterOne); //add the filter using .push() method
            var formulaText = '{accountingperiod.periodname}'
            //var formulaText = '{trandate}'
            var filterTwo = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText,
                values: period
            });
            filters.push(filterTwo); //add the filter using .push() method
            var formulaText2 = '{custbody_ns_series_cxc}'
            var filterThree = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText2,
                values: serie
            });
            filters.push(filterThree); //add the filter using .push() method
            var searchresult = searchLoad.run();
            var arrayResult = []
            searchresult.each(function (result) {
                var obj = {
                    documento: result.getValue(searchresult.columns[0]),

                    serie: result.getValue(searchresult.columns[1]),

                    ultimoComprobante: eliminarCeros(result.getValue(searchresult.columns[3])),

                    fechaEmisionUltimo: getFechaEmision(result.getValue(searchresult.columns[1]),
                        result.getValue(searchresult.columns[3]),
                        result.getValue(searchresult.columns[0])),

                }
                arrayResult.push(obj)
                return true
            });
            //log.debug('getUltimoComprobante',arrayResult)
            return arrayResult
        }

        function getFechaEmision(serie, numero, documento) {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_aud_correlativos_1'
            });
            var filters = searchLoad.filters; //reference Search.filters object to a new variable
            var formulaText3 = '{custbody_ns_series_cxc.name}'
            var filterOne = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText3,
                values: serie
            });
            filters.push(filterOne); //add the filter using .push() method
            var formulaText = '{custbody_ns_num_correlativo}'
            var filterTwo = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText,
                values: agregarCeros(numero)
            });
            filters.push(filterTwo); //add the filter using .push() method
            var formulaText2 = '{custbody_ns_document_type.custrecord_ns_cod_tipo_documento}'
            var filterThree = search.createFilter({ //create new filter
                name: 'formulatext',
                operator: search.Operator.IS,
                formula: formulaText2,
                values: documento
            });
            filters.push(filterThree); //add the filter using .push() method
            var searchresult = searchLoad.run();
            var valor
            searchresult.each(function (result) {
                valor = result.getValue(searchresult.columns[3])
                //log.debug('restulFecha', valor)
            })
            return valor
        }

        function getDocumentName(params) {
            var documentSearch = search.create({
                type: 'customrecord_ns_tipo_documento',
                columns: ['name'],
                filters: ["custrecord_ns_cod_tipo_documento", "IS", params]
            });
            var results = documentSearch.run().getRange(0, 1);
            return results[0].getValue('name')
        }

        function generateReportFaltantes(subsidiaria, periodo, faltantes, idLog) {
            var date = new Date();
            var name = 'Reporte Correlativos Faltantes_' + date.getTime().toString().slice(8, 13)
            var xmlStr = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
            xmlStr += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
            xmlStr += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
            xmlStr += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
            xmlStr += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
            xmlStr += 'xmlns:html="http://www.w3.org/TR/REC-html40">';

            xmlStr += '<Styles>'
                + '<Style ss:ID="s63">' +
                +'<Font x:CharSet="204" ss:Size="12" ss:Color="#000000" ss:Bold="1" ss:Underline="Single"/>'
                + '</Style>'
                + '<Style ss:ID="s26">' +
                +'<Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000" ss:Bold="1"/>'
                + '<interior/>'
                + '</Style>' + '</Styles>';

            xmlStr += '<Worksheet ss:Name="Sheet1">';
            xmlStr += '<Table>'
                + '<Row>'
                + '<Cell ss:StyleID="s26"><Data ss:Type="String">Reporte de Saltos de Correlativo</Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ><Data ss:Type="String"> </Data></Cell>'
                + '</Row>'

            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s26"><Data ss:Type="String">Subsidiaria: </Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String">' + subsidiaria + '</Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s26"><Data ss:Type="String">Periodo: </Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String">' + periodo + '</Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"> </Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ><Data ss:Type="String"> </Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"> Tipo de Documento </Data></Cell>'
                + '<Cell><Data ss:Type="String">Serie</Data></Cell>'
                + '<Cell><Data ss:Type="String">Correlativo Faltante</Data></Cell>'
                + '</Row>';
            for (var i = 0; i < faltantes.length; i++) {
                var faltanAux = faltantes[i].faltantes
                if (faltanAux != '' || faltanAux != null || faltanAux != 'null') {
                    for (var j = 0; j < faltanAux.length; j++) {
                        xmlStr += '<Row>'
                            + '<Cell><Data ss:Type="String">' + faltantes[i].documento + '</Data></Cell>' //Tipo de Documento
                            + '<Cell><Data ss:Type="String">' + faltantes[i].serie + '</Data></Cell>' //Serie
                            + '<Cell><Data ss:Type="String">' + faltanAux[j] + '</Data></Cell>' //Correlativo
                            + '</Row>';
                    }
                }

            }
            xmlStr += '</Table></Worksheet></Workbook>';
            createDocument(xmlStr, name, idLog)

        }

        function generateReportDetalle(subsidiaria, periodo, detalle, idLog) {
            var date = new Date();
            var name = 'Reporte Correlativos Detalle_' + date.getTime().toString().slice(8, 13)
            var xmlStr = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
            xmlStr += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
            xmlStr += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
            xmlStr += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
            xmlStr += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
            xmlStr += 'xmlns:html="http://www.w3.org/TR/REC-html40">';

            xmlStr += '<Styles>'
                + '<Style ss:ID="s63">' +
                +'<Font x:CharSet="204" ss:Size="12" ss:Color="#000000" ss:Bold="1" ss:Underline="Single"/>'
                + '</Style>'
                + '<Style ss:ID="s26">' +
                +'<Font ss:FontName="Arial" x:Family="Swiss" ss:Size="11" ss:Color="#000000" ss:Bold="1"/>'
                + '<interior/>'
                + '</Style>' + '</Styles>';

            xmlStr += '<Worksheet ss:Name="Sheet1">';
            xmlStr += '<Table>'
                + '<Row>'
                + '<Cell ss:StyleID="s26"><Data ss:Type="String">Reporte de Saltos de Correlativo</Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ><Data ss:Type="String"> </Data></Cell>'
                + '</Row>'

            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s26"><Data ss:Type="String">Subsidiaria: </Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String">' + subsidiaria + '</Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s26"><Data ss:Type="String">Periodo: </Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String">' + periodo + '</Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"></Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"> </Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ><Data ss:Type="String"> </Data></Cell>'
                + '</Row>'
            xmlStr += '<Row>'
                + '<Cell ss:StyleID="s63"><Data ss:Type="String"> Tipo de Documento </Data></Cell>'
                + '<Cell><Data ss:Type="String">Nro Serie</Data></Cell>'
                + '<Cell><Data ss:Type="String">Ultimo Comprobante Emitido Anteriormente</Data></Cell>'
                + '<Cell><Data ss:Type="String">Fecha Emision</Data></Cell>'
                + '<Cell><Data ss:Type="String">1° Comprobante Emitido en el Mes de Consulta</Data></Cell>'
                + '<Cell><Data ss:Type="String">Fecha Emision</Data></Cell>'
                + '<Cell><Data ss:Type="String">Ultimo Comprobante Emitido en el Mes de Consulta</Data></Cell>'
                + '<Cell><Data ss:Type="String">Fecha Emision</Data></Cell>'
                + '<Cell><Data ss:Type="String">Cantidad de Documentos Emitidos en el Mes</Data></Cell>'
                + '</Row>';
            for (var i = 0; i < detalle.length; i++) {
                var periodoUltimoReporte = getDate(periodo)
                var ultimoReporte = getUltimoComprobante(subsidiaria, periodoUltimoReporte, detalle[i].serie)
                xmlStr += '<Row>'
                    + '<Cell><Data ss:Type="String">' + getDocumentName(detalle[i].documento) + '</Data></Cell>' //Tipo de Documento
                    + '<Cell><Data ss:Type="String">' + detalle[i].serie + '</Data></Cell>' //Serie
                    + '<Cell><Data ss:Type="String">' + ultimoReporte[0].ultimoComprobante + '</Data></Cell>' //Ultimo Comprobante Emitido Anteriormente
                    + '<Cell><Data ss:Type="String">' + ultimoReporte[0].fechaEmisionUltimo + '</Data></Cell>' //Fecha Emision
                    + '<Cell><Data ss:Type="String">' + detalle[i].primerComprobante + '</Data></Cell>' //1° Comprobante Emitido en el Mes de Consulta
                    + '<Cell><Data ss:Type="String">' + detalle[i].fechaEmisionPrimer + '</Data></Cell>' //Fecha Emision
                    + '<Cell><Data ss:Type="String">' + detalle[i].ultimoComprobante + '</Data></Cell>' //Ultimo Comprobante Emitido en el Mes de Consulta
                    + '<Cell><Data ss:Type="String">' + detalle[i].fechaEmisionUltimo + '</Data></Cell>' //Fecha Emision
                    + '<Cell><Data ss:Type="String">' + detalle[i].totalMes + '</Data></Cell>' //Cantidad de Documentos Emitidos en el Mes
                    + '</Row>';

            }

            xmlStr += '</Table></Worksheet></Workbook>';
            createDocument(xmlStr, name, idLog)

        }

        function createDocument(xmlStr, fileName, idLog) {

            try {
                var strXmlEncoded = encode.convert({
                    string: xmlStr,
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                });
                var fileObj = file.create({
                    name: fileName,
                    fileType: file.Type.EXCEL,
                    contents: strXmlEncoded,
                    isOnline: true
                });
                fileObj.folder = folderID
                // Save the file
                var id = fileObj.save();
                fileObj = file.load({
                    id: id
                });
                log.debug('DOCUMENTO CREADO', fileObj.url);
                record.submitFields({
                    type: "customrecord_ns_pe_log_history",
                    id: idLog,
                    values: {
                        custrecord_ns_pe_lg_hist_file_url: fileObj.url,
                        custrecord_ns_pe_lg_hist_status: 'Generado',
                        custrecord_ns_pe_lg_hist_file_name: fileName
                    }
                });
            } catch (error) {
                log.error('ERROR AL CREAR EL DOCUMENTO', error)
            }
        }

        function createLogRecord(subsidiaria, periodo) {
            var logRecord = record.create({
                type: "customrecord_ns_pe_log_history"
            });
            logRecord.setValue("custrecord_ns_pe_lg_hist_subsidiary", subsidiaria);
            logRecord.setValue("custrecord_ns_pe_lg_hist_period", periodo);
            logRecord.setValue("custrecord_ns_pe_lg_hist_accounting_rpt", 2);
            logRecord.setValue("custrecord_ns_pe_lg_hist_status", "Procesando");
            logRecord.setValue("custrecord_ns_pe_lg_hist_file_name", "El reporte se está generando...");

            return logRecord.save();
        }

        return {
            execute: execute
        };
    });