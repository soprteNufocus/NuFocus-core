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

            var cabecera = 'Periodo|CUO|Numero correlativo del asiento|Codigo de la cuenta contable|Codigo de la Unidad de Operacion|Codigo del Centro de Costos|Tipo de Moneda de origen|Tipo de documento de identidad del emisor|Tipo de documento de identidad del emisor|Tipo de Comprobante de Pago|Numero de serie del comprobante de pago|Numero del comprobante de pago|Fecha contable|Fecha de vencimiento|Fecha de la operacion o emision|Glosa o descripcion de la naturaleza de la operacion registrada|Glosa referencial|Movimientos del Debe|Movimientos del Haber|Dato Estructurado|Indica el estado de la operacion|\n';
            var searchId = 'customsearch_ns_pe_libro_diario_mayor';
            var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';
            var ran = Math.floor(Math.random() * 39) + 10;
            var d = new Date();
            var na = d.getMinutes();
            var idRandom = na + ran;
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_6_1'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_6_1'
            }); //2;
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_format_ple_6_1'
            });
            var ini_var = scriptObj.getParameter({
                name: 'custscript_ns_ini_ple_6_1'
            });

            var fedIdNumb;

            if(featureSubsidiary || featureSubsidiary == 'T'){
            	var subLookup = search.lookupFields({
	                type: search.Type.SUBSIDIARY,
	                id: filterSubsidiary,
	                columns: ['taxidnum']
	            });
	            fedIdNumb = subLookup.taxidnum;
            }else{
            	fedIdNumb = configpage.getValue('employerid');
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
            log.error(fileCabinetId);
            var tieneInfo = 0;
            try {
                //Crear Log 
                recordlog = record.create({
                    type: LOGRECORD_ID
                });
                if(featureSubsidiary || featureSubsidiary == 'T'){
                	recordlog.setValue('custrecord_ns_subsidiary_log', filterSubsidiary);
                }
                recordlog.setValue('custrecord_ns_periodo_log', filterPostingPeriod);
                recordlog.setValue('custrecord_ns_status_log', "Procesando...");
                recordlog.setValue('custrecord_ns_report_log', "Procesando...");
                recordlog.setValue('custrecord_ns_book_log', "Libro Mayor 6.1");
                id_log = recordlog.save();

                var searchLoad = search.load({
                    id: searchId
                });
                var filters = searchLoad.filters;
                var filterOne = search.createFilter({
                    name: 'postingperiod',
                    operator: search.Operator.ANYOF,
                    values: filterPostingPeriod
                });
                filters.push(filterOne);

                if(featureSubsidiary || featureSubsidiary == 'T'){
                	var filterTwo = search.createFilter({
	                    name: 'subsidiary',
	                    operator: search.Operator.ANYOF,
	                    values: filterSubsidiary
	                });
	                filters.push(filterTwo);
                }

                // Column 24
                var columnAbbrev = search.createColumn({
                    name: "abbrev",
                    label: "Abbrev."
                });
                searchLoad.columns.push(columnAbbrev);

                // Column 25
                var columnNumDoc = search.createColumn({
                    name: "formulatext",
                    formula: "CASE WHEN {abbrev} in ('BILL','BILLCRED') THEN {vendor.vatregnumber} WHEN {abbrev} in ('EXPREPT') THEN {custcol_ns_vendor.vatregnumber} END",
                    label: "Num. Doc"
                });
                searchLoad.columns.push(columnNumDoc);
                
                var initMinDoc = ini_var;
                var initMaxDoc = ini_var + 1000;
                var stringContentReport = '';
                var content_id = 0;
                var periodString = '';
                var folderReportGenerated = fileCabinetId;
                //searchLoad.columns[0]
                //var searchResult = mySearch.run().getRange({start: 0,end: 100});
                var resultSet = searchLoad.run(); //.each(function(result) {
                var busqStop = false;
                var superaMemoria = false;

                while (!busqStop) {

                    var result = resultSet.getRange({
                        start: initMinDoc,
                        end: initMaxDoc
                    });
                    if (result != null && result != '') {
                        log.error('rango', initMinDoc + '-' + initMaxDoc);
                        var intLength = result.length;
                        log.error('tamano', intLength);
                        log.error("Remaining governance units Ini: " + scriptObj.getRemainingUsage());
                        for (var i = 0; i < intLength; i++) {
                            if (scriptObj.getRemainingUsage() < 500) {
                                log.error('Supera memoria');
                                superaMemoria = true;
                                break;
                            }
                            tieneInfo = '1';

                            var campoRegistro01 = result[i].getValue(searchLoad.columns[0]);
                            var campoRegistro02 = result[i].getValue(searchLoad.columns[1]);
                            //campoRegistro02 = retornaPeriodoString(campoRegistro02);
                            //periodString = campoRegistro02;
                            var campoRegistro03 = result[i].getValue(searchLoad.columns[2]);
                            var campoRegistro04 = result[i].getValue(searchLoad.columns[3]);
                            var campoRegistro05 = result[i].getValue(searchLoad.columns[4]);
                            var campoRegistro06 = result[i].getValue(searchLoad.columns[5]);
                            var campoRegistro07 = result[i].getValue(searchLoad.columns[6]);
                            var campoRegistro08 = result[i].getValue(searchLoad.columns[7]);
                            if(featureSubsidiary || featureSubsidiary == 'T'){
                                var campoRegistro09 = result[i].getValue(searchLoad.columns[8]);
                            }else{
                                if(result[i].getValue(searchLoad.columns[24]) == 'RCPT' ||
                                    result[i].getValue(searchLoad.columns[24]) == 'INV' ||
                                    result[i].getValue(searchLoad.columns[24]) == 'CREDMEM'){
                                    var campoRegistro09 = fedIdNumb;
                                }else{
                                    var campoRegistro09 = result[i].getValue(searchLoad.columns[25]);
                                }
                            }
                            var campoRegistro10 = result[i].getValue(searchLoad.columns[9]);
                            var campoRegistro11 = result[i].getValue(searchLoad.columns[10]);
                            if (campoRegistro10 == '01' || campoRegistro10 == '03' || campoRegistro10 == '04' || campoRegistro10 == '06' ||
                                campoRegistro10 == '07' || campoRegistro10 == '08' || campoRegistro10 == '23' || campoRegistro10 == '25' ||
                                campoRegistro10 == '34' || campoRegistro10 == '35' || campoRegistro10 == '36' || campoRegistro10 == '48' ||
                                campoRegistro10 == '56') {
                                campoRegistro11 = corregirLongitud(campoRegistro11, "0000", -4);
                            }
                            var campoRegistro12 = result[i].getValue(searchLoad.columns[11]);
                            if (campoRegistro10 == '01' || campoRegistro10 == '03' || campoRegistro10 == '04' || campoRegistro10 == '06' ||
                                campoRegistro10 == '07' || campoRegistro10 == '08' || campoRegistro10 == '36') {
                                campoRegistro12 = corregirLongitud(campoRegistro12, "00000000", -8);
                            }
                            var campoRegistro13 = result[i].getValue(searchLoad.columns[12]);
                            var mesLinea = campoRegistro13.substring(3, 5);
                            var campoRegistro14 = result[i].getValue(searchLoad.columns[13]);
                            var campoRegistro15 = result[i].getValue(searchLoad.columns[14]);

                            var campoRegistro16 = result[i].getValue(searchLoad.columns[15]);
                            campoRegistro16 = campoRegistro16.replace('|', '');
                            var campoRegistro17 = result[i].getValue(searchLoad.columns[16]);
                            campoRegistro17 = campoRegistro17.replace('|', '');
                            var campoRegistro18 = result[i].getValue(searchLoad.columns[17]);
                            if (campoRegistro18 == '.00') {
                                campoRegistro18 = '0.00';
                            }
                            var campoRegistro19 = result[i].getValue(searchLoad.columns[18]);
                            if (campoRegistro19 == '.00') {
                                campoRegistro19 = '0.00';
                            }
                            var campoRegistro20_1 = result[i].getValue(searchLoad.columns[19]);

                            var campoRegistro20_2 = result[i].getText(searchLoad.columns[20]);
                            campoRegistro20_2 = retornaPeriodoString(campoRegistro20_2);
                            var mesPeriodo = campoRegistro20_2.substring(4, 6);
                            var campoRegistro20_3 = result[i].getValue(searchLoad.columns[21]);
                            var campoRegistro20_4 = result[i].getValue(searchLoad.columns[22]);
                            if (campoRegistro20_1 == '') {
                                var campoRegistro20 = '';
                            } else {
                                var campoRegistro20 = campoRegistro20_1 + '&' + campoRegistro20_2 + '&' + campoRegistro20_3 + '&' + campoRegistro20_4;
                            }
                            if (mesLinea == mesPeriodo) {
                                var campoRegistro21 = '1';
                            } else {
                                var campoRegistro21 = '8';
                            }


                            stringContentReport =
                                stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                                campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                                campoRegistro16 + '|' + campoRegistro17 + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                                campoRegistro20 + '|' + campoRegistro21 + '|\n';

                        }
                        log.error("Remaining governance units: " + scriptObj.getRemainingUsage());
                        // Quiebre de 1000 en 1000
                        initMinDoc = initMaxDoc;
                        initMaxDoc += 1000;
                        if (intLength < 1000) {
                            log.error('final');
                            busqStop = true;
                        }
                        if (initMinDoc == 30000 || initMinDoc == 60000 || initMinDoc == 80000 || initMinDoc == 100000 || initMinDoc == 120000 || initMinDoc == 140000 || initMinDoc == 160000 || initMinDoc == 180000 || initMinDoc == 200000 || initMinDoc == 240000 || initMinDoc == 260000 || initMinDoc == 280000) {
                            var scriptTask = task.create({
                                taskType: task.TaskType.SCHEDULED_SCRIPT,
                                scriptId: 'customscript_ns_schedule_ple_6_1_mayor',
                                deploymentId: 'customdeploy_ns_schedule_ple_6_1_mayor',
                                params: {
                                    custscript_ns_subsidiary_ple_6_1: filterSubsidiary,
                                    custscript_ns_period_ple_6_1: filterPostingPeriod,
                                    custscript_ns_format_ple_6_1: filterFormat,
                                    custscript_ns_ini_ple_6_1: initMinDoc
                                }
                            });
                            var scriptTaskId = scriptTask.submit();
                            busqStop = true;
                            //content_id++;
                        }
                    } else {
                        busqStop = true;
                    }

                }
                log.error('error', 'salio bucle');
                if (!superaMemoria) {
                    //var stringContentReport_='';
                    log.error("Remaining governance units: " + scriptObj.getRemainingUsage());
                    log.error("Cantidad de archivos", content_id);

                    var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '060100' + '00' + '1' + tieneInfo + '11_' + idRandom;
                    if (filterFormat == 'CSV') {
                        nameReportGenerated = nameReportGenerated + '.csv';
                        stringContentReport = cabecera + stringContentReport;
                        stringContentReport = stringContentReport.replace(/[,]/gi, ' ');
                        stringContentReport = stringContentReport.replace(/[|]/gi, ',');

                    } else {
                        nameReportGenerated = nameReportGenerated + '.txt';

                    }
                    var fileObj = file.create({
                        name: nameReportGenerated,
                        fileType: file.Type.PLAINTEXT,
                        contents: stringContentReport,
                        encoding: file.Encoding.UTF8,
                        folder: folderReportGenerated,
                        isOnline: true
                    });

                    var fileId = fileObj.save();
                    var fileAux = file.load({
                        id: fileId
                    });

                    record.submitFields({
                        type: LOGRECORD_ID,
                        id: id_log,
                        values: {
                            custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T'
                        }
                    });
                    record.submitFields({
                        type: LOGRECORD_ID,
                        id: id_log,
                        values: {
                            custrecord_ns_status_log: 'Generated'
                        }
                    });
                    record.submitFields({
                        type: LOGRECORD_ID,
                        id: id_log,
                        values: {
                            custrecord_ns_report_log: nameReportGenerated
                        }
                    });

                }


            } catch (e) {
                record.submitFields({
                    type: LOGRECORD_ID,
                    id: id_log,
                    values: {
                        custrecord_ns_status_log: 'ERROR: '
                    }
                });
                log.error("ERROR", e);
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

        function retornaPeriodoString(campoRegistro01) {
            if (campoRegistro01 >= '') {
                var valorAnio = campoRegistro01.split(' ')[1];
                var valorMes = campoRegistro01.split(' ')[0];
                if (valorMes.indexOf('Jan') >= 0 || valorMes.indexOf('Ene') >= 0) {
                    valorMes = '01';
                } else {
                    if (valorMes.indexOf('Feb') >= 0) {
                        valorMes = '02';
                    } else {
                        if (valorMes.indexOf('Mar') >= 0) {
                            valorMes = '03';
                        } else {
                            if (valorMes.indexOf('Abr') >= 0 || valorMes.indexOf('Apr') >= 0) {
                                valorMes = '04';
                            } else {
                                if (valorMes.indexOf('May') >= 0) {
                                    valorMes = '05';
                                } else {
                                    if (valorMes.indexOf('Jun') >= 0) {
                                        valorMes = '06';
                                    } else {
                                        if (valorMes.indexOf('Jul') >= 0) {
                                            valorMes = '07';
                                        } else {
                                            if (valorMes.indexOf('Aug') >= 0 || valorMes.indexOf('Ago') >= 0) {
                                                valorMes = '08';
                                            } else {
                                                if (valorMes.indexOf('Set') >= 0 || valorMes.indexOf('Sep') >= 0) {
                                                    valorMes = '09';
                                                } else {
                                                    if (valorMes.indexOf('Oct') >= 0) {
                                                        valorMes = '10';
                                                    } else {
                                                        if (valorMes.indexOf('Nov') >= 0) {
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

        return {
            execute: execute
        };
    });