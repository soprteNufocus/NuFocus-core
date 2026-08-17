/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config"],
    function(search, record, email, runtime, log, file, task, config) {
        function execute(context) {
            /*if (context.type >== context.InvocationType.ON_DEMAND){
                return;
			}*/
			var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
             var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            var enviromentIdsJson = getLegacyOrSuiteTaxSearchIds();
            var searchId = enviromentIdsJson.searchId;
            //var searchId = 'customsearch_ns_reg_compras_8_2';
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_8_2'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_8_2'
            }); //2;
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_ple_8_2'
            }); //2;
            filterPage = parseInt(filterPage, 10);
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_gen_ple_8_2'
            });
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_8_2'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_id_log'
            });
            var recordIdAux = null;
            if (fileIdLog == null || fileIdLog == '') {

                var customRecordAux = record.create({
                    type: 'customrecord_ns_custrec_gen_logs',
                    isDynamic: true
                });
                if(featureSubsidiary || featureSubsidiary == 'T'){
                	var nameDataAux = {
	                    custrecord_ns_subsidiary_log: filterSubsidiary,
	                    custrecord_ns_periodo_log: filterPostingPeriod,
	                    custrecord_ns_report_log: "Procesando...",
	                    custrecord_ns_status_log: "Procesando...",
	                    custrecord_ns_file_cabinet_log: "",
	                    custrecord_ns_book_log: "Registro de Compras 8.2"
	                };
                }else{
                	var nameDataAux = {
	                    custrecord_ns_periodo_log: filterPostingPeriod,
	                    custrecord_ns_report_log: "Procesando...",
	                    custrecord_ns_status_log: "Procesando...",
	                    custrecord_ns_file_cabinet_log: "",
	                    custrecord_ns_book_log: "Registro de Compras 8.2"
	                };
                }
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

            } else {
                recordIdAux = fileIdLog;
            }
            var tipoFormato = file.Type.PLAINTEXT;
            var terminacionFile = '.txt'
            var cambiaCSV = false;
            if (filterFormat == 'CSV') {
                tipoFormato = file.Type.CSV;
                terminacionFile = '.csv';
                cambiaCSV = true;
            }
            var corteRegistros = 25;

            if(featureSubsidiary || featureSubsidiary == 'T'){
            	if(suitetaxFeature){
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxregistrationnumber']
                });

                var fedIdNumb = subLookup.taxregistrationnumber; 
              }else {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum']
                });
                var fedIdNumb = subLookup.taxidnum;
              }
            }else{
            	var fedIdNumb = configpage.getValue('employerid');
            }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname']
            });
            perLookup = perLookup.periodname;
            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223
            var tieneInfo = 0;
            try {
                log.debug({
                    title: 'myObj',
                    details: 'INICIANDO SCHEDULED COMPRAS' + fedIdNumb
                });
                //var cuentaRegistro = 0 ;
                var searchLoad = search.load({
                    id: searchId
                });
                var filters = searchLoad.filters; //reference Search.filters object to a new variable
                var filterOne = search.createFilter({ //create new filter
                    name: 'postingperiod',
                    operator: search.Operator.ANYOF,
                    values: filterPostingPeriod
                });
                filters.push(filterOne); //add the filter using .push() method

                if(featureSubsidiary || featureSubsidiary == 'T'){
                	var filterTwo = search.createFilter({ //create new filter
	                    name: 'subsidiary',
	                    operator: search.Operator.ANYOF,
	                    values: filterSubsidiary
	                });
	                filters.push(filterTwo); //add the filter using .push() method
                }

                var stringContentReport = '';
                var periodString = '';
                var folderReportGenerated = fileCabinetId;
                //searchLoad.columns[0]
                //var searchResult = mySearch.run().getRange({start: 0,end: 100});
                var result = searchLoad.run().getRange({
                    start: filterPage * 1000,
                    end: filterPage * 1000 + 1000
                }); //.each(function(result) {
                var i = 0;
                log.error('result.length', result.length);
                for (i; i < result.length; i++) {
                    tieneInfo = '1';
                    /*log.debug({
                    	title: 'myObj',
                    	details: 'Registro ' + result.getValue(searchLoad.columns[0])
                    });*/
                    //var campoRegistro00 = result[i].getValue(searchLoad.columns[0]);
                    var campoRegistro01 = result[i].getText(searchLoad.columns[0]);
                    campoRegistro01 = retornaPeriodoString(campoRegistro01);
                    periodString = campoRegistro01;
                    var campoRegistro02 = result[i].getValue(searchLoad.columns[1]);
                    var campoRegistro03 = result[i].getValue(searchLoad.columns[2]);

                    if(campoRegistro03.length > 10){
                        campoRegistro03 = campoRegistro03.substr(0,10);
                    }

                    var campoRegistro04 = result[i].getValue(searchLoad.columns[3]);
                    var campoRegistro05 = result[i].getValue(searchLoad.columns[4]);
                    var campoRegistro06 = result[i].getValue(searchLoad.columns[5]);
                    if (campoRegistro06 == '14') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro07 = result[i].getValue(searchLoad.columns[6]);
                    var campoRegistro08 = result[i].getValue(searchLoad.columns[7]);
                    if (campoRegistro08 == '.00') {
                        campoRegistro08 = '0.00';
                    }
                    var campoRegistro09 = result[i].getValue(searchLoad.columns[8]);
                    if (campoRegistro09 == '.00') {
                        campoRegistro09 = '0.00';
                    }
                    var campoRegistro10 = result[i].getValue(searchLoad.columns[9]);
                    if (campoRegistro10 == '.00') {
                        campoRegistro10 = '0.00';
                    }
                    var campoRegistro11 = result[i].getValue(searchLoad.columns[10]);
                    if (campoRegistro11 == '- None -') {
                        campoRegistro11 = '';
                    }
                    var campoRegistro12 = result[i].getValue(searchLoad.columns[11]);
                    if (campoRegistro12 == '- None -') {
                        campoRegistro12 = '';
                    }
                    var campoRegistro13 = result[i].getValue(searchLoad.columns[12]);
                    if (campoRegistro13 == '- None -') {
                        campoRegistro13 = '';
                    }
                    var campoRegistro14 = result[i].getValue(searchLoad.columns[13]);
                    if (campoRegistro14 == '- None -') {
                        campoRegistro14 = '';
                    }
                    var campoRegistro15 = result[i].getValue(searchLoad.columns[14]);
                    if (campoRegistro15 == '.00') {
                        campoRegistro15 = '0.00';
                    }
                    var campoRegistro16 = result[i].getValue(searchLoad.columns[15]);
                    if (campoRegistro16 == '.00') {
                        campoRegistro16 = '0.00';
                    }
                    var campoRegistro17 = result[i].getValue(searchLoad.columns[16]);
                    campoRegistro17 = campoRegistro17.replace(' ', '');
                    if (campoRegistro17 != '') {
                        campoRegistro17 = parseFloat(campoRegistro17).toFixed(3);
                    }
                    var campoRegistro18 = result[i].getValue(searchLoad.columns[17]);
                    if (campoRegistro18 == '.00') {
                        campoRegistro18 = '0.00';
                    }
                    var campoRegistro19 = result[i].getValue(searchLoad.columns[18]);
                    if (campoRegistro19 == '.00') {
                        campoRegistro19 = '0.00';
                    }
                    var campoRegistro20 = result[i].getValue(searchLoad.columns[19]);
                    if (campoRegistro20 == '--') {
                        campoRegistro20 = '';
                    }
                    var campoRegistro21 = result[i].getValue(searchLoad.columns[20]);
                    if (campoRegistro21 == '.00') {
                        campoRegistro21 = '0.00';
                    }
                    var campoRegistro22 = result[i].getValue(searchLoad.columns[21]);
                    if (campoRegistro22 == '.00') {
                        campoRegistro22 = '0.00';
                    }
                    var campoRegistro23 = result[i].getValue(searchLoad.columns[22]);
                    if (campoRegistro23 == '.00') {
                        campoRegistro23 = '0.00';
                    }
                    var campoRegistro24 = result[i].getValue(searchLoad.columns[23]);
                    var campoRegistro25 = result[i].getValue(searchLoad.columns[24]);
                    campoRegistro25 = campoRegistro25.replace(' ', '');
                    var campoRegistro26 = result[i].getValue(searchLoad.columns[25]);
                    if (campoRegistro26 == '.00') {
                        campoRegistro26 = '0.00';
                    }
                    var campoRegistro27 = result[i].getValue(searchLoad.columns[26]);
                    if (campoRegistro27 == '.00') {
                        campoRegistro27 = '0.00';
                    }
                    var campoRegistro28 = result[i].getValue(searchLoad.columns[27]);
                    if (campoRegistro28 == '.00') {
                        campoRegistro28 = '0.00';
                    }
                    if (campoRegistro28 != '') {
                        campoRegistro28 = parseFloat(campoRegistro28).toFixed(2);
                    }
                    var campoRegistro29 = result[i].getValue(searchLoad.columns[28]);
                    campoRegistro29 = campoRegistro29.replace('%', '');
                    campoRegistro29 = parseFloat(campoRegistro29);
                    campoRegistro29 = campoRegistro29.toFixed(2);
                    var campoRegistro30 = result[i].getValue(searchLoad.columns[29]);
                    if (campoRegistro30 == '.00') {
                        campoRegistro30 = '0.00';
                    }
                    if (campoRegistro30 != '') {
                        campoRegistro30 = parseFloat(campoRegistro30).toFixed(2);
                    }
                    var campoRegistro31 = result[i].getValue(searchLoad.columns[30]);
                    if (campoRegistro31 == '- None -') {
                        campoRegistro31 = '';
                    }
                    var campoRegistro32 = result[i].getValue(searchLoad.columns[31]);
                    if (campoRegistro32 == '- None -') {
                        campoRegistro32 = '';
                    }
                    var campoRegistro33 = result[i].getValue(searchLoad.columns[32]);
                    if (campoRegistro33 == '- None -') {
                        campoRegistro33 = '';
                    }
                    var campoRegistro34 = result[i].getValue(searchLoad.columns[33]);
                    if (campoRegistro34 == '- None -') {
                        campoRegistro34 = '';
                    }
                    var campoRegistro35 = result[i].getValue(searchLoad.columns[34]);
                    if (campoRegistro35 == '- None -') {
                        campoRegistro35 = '';
                    }
                    var campoRegistro36 = '0';
                    /*if(campoRegistro06=='02'||campoRegistro06=='03'||campoRegistro06=='10'||campoRegistro06=='19'||
                    	campoRegistro06=='21'||campoRegistro06=='22'||campoRegistro06=='44'||campoRegistro06=='45'||
                    	campoRegistro06=='49'||campoRegistro06=='91'||campoRegistro06=='97'||campoRegistro06=='98'){
                    	campoRegistro41 = '0';
                    }*/
                    
                    stringContentReport =
                        stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                        campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                        campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                        campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                        campoRegistro16 + '|' + campoRegistro17 + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                        campoRegistro20 + '|' + campoRegistro21 + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                        campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                        campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                        campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                        campoRegistro36 + '|' + '|\n';
                    //return true;
                };
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1111' + '_' + filterPage;
                log.error('nameReportGenerated', nameReportGenerated);
                var fileObj = file.create({
                    name: nameReportGenerated + '.txt',
                    fileType: file.Type.PLAINTEXT,
                    contents: stringContentReport,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                var fileId = fileObj.save();
                fileObj.url
                log.debug({
                    title: 'myObj',
                    details: 'FINALIZANDO SCHEDULED VENTAS, FILE GENERADO ' + fileId
                });
                var cadenaFileGen = '';
                if (filterPage == 0) {
                    filterArchivosGen = fileId;
                } else {
                    filterArchivosGen = filterArchivosGen + ';' + fileId;
                }
                if (i == 1000) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_8_2',
                        deploymentId: 'customdeploy_ns_schedule_ple_8_2',
                        params: {
                            custscript_ns_subsidiary_ple_8_2: filterSubsidiary,
                            custscript_ns_period_ple_8_2: filterPostingPeriod,
                            custscript_ns_page_ple_8_2: filterPage + 1,
                            custscript_ns_archivos_gen_ple_8_2: filterArchivosGen,
                            custscript_ns_formato_8_2: filterFormat
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                } else {
                    var cabeceraCSV = 'Periodo,' +
                        'Numero correlativo del mes o Codigo unico de la Operacion (CUO),' +
                        'Numero correlativo del asiento contable ,' +
                        'Fecha de emision del comprobante de pago o documento,' +
                        'Tipo de Comprobante de Pago o Documento del sujeto no domiciliado,' +
                        'Serie del comprobante de pago o documento,' +
                        'Numero del comprobante de pago o documento,' +
                        'Valor de las adquisiciones,' +
                        'Otros conceptos adicionales,' +
                        'Importe total de las adquisiciones registradas segun comprobante de pago o documento,' +
                        'Tipo de Comprobante de Pago o Documento que sustenta el credito fiscal,' +
                        'Serie del comprobante de pago o documento que sustenta el credito fiscal,' +
                        'Año de emision de la DUA o DSI que sustenta el credito fiscal,' +
                        'Numero del comprobante de pago o documento,' +
                        'Monto de retencion del IGV,' +
                        'Codigo  de la Moneda,' +
                        'Tipo de cambio,' +
                        'Pais de la residencia del sujeto no domiciliado,' +
                        'Apellidos y nombres denominacion o razon social,' +
                        'Domicilio en el extranjero del sujeto no domiciliado,' +
                        'Numero de identificacion del sujeto no domiciliado,' +
                        'Numero de identificacion fiscal del beneficiario efectivo de los pagos,' +
                        'Apellidos y nombres denominacion o razon social,' +
                        'Pais de la residencia del beneficiario efectivo de los pagos,' +
                        'Vinculo entre el contribuyente y el residente en el extranjero,' +
                        'Renta Bruta,' +
                        'Deduccion Costo de Enajenacion de bienes de capital,' +
                        'Renta Neta,' +
                        'Tasa de retencion,' +
                        'Impuesto retenido,' +
                        'Convenios para evitar la doble imposicion,' +
                        'Exoneracion aplicada,' +
                        'Tipo de Renta,' +
                        'Modalidad del servicio prestado por el no domiciliado ,' +
                        'Aplicacion del penultimo parrafo del Art. 76,' +
                        'Estado,\n';
                    if (filterArchivosGen == fileId) {
                        //Se generĂ³ un solo archivo menor a 1000 registros
                        log.debug({
                            title: 'myObj',
                            details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
                        });
                        var fileLoad = file.load({
                            id: filterArchivosGen
                        });
                        var contentFile = '';
                        if (fileLoad.size < 10485760) {
                            contentFile = fileLoad.getContents();
                        }
                        log.error('tieneInfo 1', tieneInfo);
                        var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1' + tieneInfo + '11_' + filterArchivosGen;
                        if (filterFormat == 'CSV') {
                            contentFile = contentFile.replace(/\|/g, ',');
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
                            details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url
                        });
                        /*var customRecord = record.create({
                        	type: 'customrecord_ns_custrec_gen_logs',
                        	isDynamic: true
                        });*/
                        var customRecord = record.load({
                            type: 'customrecord_ns_custrec_gen_logs',
                            id: recordIdAux
                        });
                        if(featureSubsidiary || featureSubsidiary == 'T'){
                        	var nameData = {
	                            custrecord_ns_subsidiary_log: filterSubsidiary,
	                            custrecord_ns_periodo_log: filterPostingPeriod,
	                            custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                            custrecord_ns_status_log: 'Generated',
	                            custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                            custrecord_ns_book_log: 'Registro de Compras 8.2'
	                        };
                        }else{
                        	var nameData = {
	                            custrecord_ns_periodo_log: filterPostingPeriod,
	                            custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                            custrecord_ns_status_log: 'Generated',
	                            custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                            custrecord_ns_book_log: 'Registro de Compras 8.2'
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
                            log.error('tieneInfo 2', tieneInfo);
                            var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1' + tieneInfo + '11_' + correlativoFile;
                            if (filterFormat == 'CSV') {
                                contentFile = contentFile.replace(/\|/g, ',');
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
                            var customRecord = record.load({
                                type: 'customrecord_ns_custrec_gen_logs',
                                id: recordIdAux
                            });
                            /*var customRecord = record.create({
                            	type: 'customrecord_ns_custrec_gen_logs',
                            	isDynamic: true
                            });*/
                            if(featureSubsidiary || featureSubsidiary == 'T'){
                            	var nameData = {
	                                custrecord_ns_subsidiary_log: filterSubsidiary,
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                                custrecord_ns_book_log: 'Registro de Compras 8.2'
	                            };
                            }else{
                            	var nameData = {
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                                custrecord_ns_book_log: 'Registro de Compras 8.2'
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
                                    log.error('tieneInfo 3', tieneInfo);
                                    var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1' + tieneInfo + '11_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                    if (filterFormat == 'CSV') {
                                        contentFile = contentFile.replace(/\|/g, ',');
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
                                    cuentaRegistroCreado++;
                                    /*var customRecord = record.create({
                                    	type: 'customrecord_ns_custrec_gen_logs',
                                    	isDynamic: true
                                    });*/
                                    var customRecord = record.load({
                                        type: 'customrecord_ns_custrec_gen_logs',
                                        id: recordIdAux
                                    });
                                    if(featureSubsidiary || featureSubsidiary == 'T'){
                                    	var nameData = {
	                                        custrecord_ns_subsidiary_log: filterSubsidiary,
	                                        custrecord_ns_periodo_log: filterPostingPeriod,
	                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                        custrecord_ns_status_log: 'Generated',
	                                        custrecord_ns_file_cabinet_log: fileAux.url,
	                                        custrecord_ns_book_log: 'Registro de Compras 8.2'
	                                    };
                                    }else{
                                    	var nameData = {
	                                        custrecord_ns_periodo_log: filterPostingPeriod,
	                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                        custrecord_ns_status_log: 'Generated',
	                                        custrecord_ns_file_cabinet_log: fileAux.url,
	                                        custrecord_ns_book_log: 'Registro de Compras 8.2'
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
                                    /*
                                  var featureRecord = record.delete({
                       type: 'customrecord_ns_custrec_gen_logs',
                       id: recordIdAux,
                      });*/

                                }
                            }
                        }
                    }
                }
            } catch (e) {
                var subject = 'Fatal Error: Unable to transform salesorder to item fulfillment!';
                var authorId = -5;
                var recipientEmail = 'wfcg.only30@gmail.com';
                email.send({
                    author: authorId,
                    recipients: recipientEmail,
                    subject: subject,
                    body: 'Fatal error occurred in script: ' + runtime.getCurrentScript().id + '\n\n' + JSON.stringify(e)
                });
            }
        }

        function retornaPeriodoString(campoRegistro01) {
            if (campoRegistro01 >= '') {
                var valorAnio = campoRegistro01.split(' ')[1];
                var valorMes = campoRegistro01.split(' ')[0].toLowerCase();
                if (valorMes.indexOf('jan') >= 0 || valorMes.indexOf('ene') >= 0) {
                    valorMes = '01';
                } else {
                    if (valorMes.indexOf('feb') >= 0) {
                        valorMes = '02';
                    } else {
                        if (valorMes.indexOf('mar') >= 0) {
                            valorMes = '03';
                        } else {
                            if (valorMes.indexOf('abr') >= 0 || valorMes.indexOf('apr') >= 0) {
                                valorMes = '04';
                            } else {
                                if (valorMes.indexOf('may') >= 0) {
                                    valorMes = '05';
                                } else {
                                    if (valorMes.indexOf('jun') >= 0) {
                                        valorMes = '06';
                                    } else {
                                        if (valorMes.indexOf('jul') >= 0) {
                                            valorMes = '07';
                                        } else {
                                            if (valorMes.indexOf('aug') >= 0 || valorMes.indexOf('ago') >= 0) {
                                                valorMes = '08';
                                            } else {
                                                if (valorMes.indexOf('set') >= 0 || valorMes.indexOf('sep') >= 0) {
                                                    valorMes = '09';
                                                } else {
                                                    if (valorMes.indexOf('oct') >= 0) {
                                                        valorMes = '10';
                                                    } else {
                                                        if (valorMes.indexOf('nov') >= 0) {
                                                            valorMes = '11';
                                                        } else {
                                                            valorMes = '12';
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                campoRegistro01 = valorAnio + valorMes + '00';
            }
            return campoRegistro01;
        }

        function getLegacyOrSuiteTaxSearchIds() {
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            if (suitetaxFeature) {
                return {
                    searchId: "customsearch_ns_reg_compras_8_2_st"
                }
            } else {
                return {
                    searchId: "customsearch_ns_reg_compras_8_2"
                }
            }
        }
  
        return {
            execute: execute
        };
    });