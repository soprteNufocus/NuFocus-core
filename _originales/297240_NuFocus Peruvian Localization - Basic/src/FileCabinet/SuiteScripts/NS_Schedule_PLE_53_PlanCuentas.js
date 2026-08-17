/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function(search, record, email, runtime, log, file, task, config, format) {
        function execute(context) {
            /*if (context.type >== context.InvocationType.ON_DEMAND){
                return;
			}*/
			var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            var IssuitetaxFeature = runtime.isFeatureInEffect({
             feature: "TAX_OVERHAULING"
         });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });

            var cabecera = 'Periodo|Codigo de la Cuenta Contable|Descripcion de la Cuenta Contable|Codigo del Plan de Cuentas|Descripcion del Plan de Cuentas utilizado|Codigo de la Cuenta Contable Corporativa|Descripcion de la Cuenta Contable Corporativa|Estado de la Operacion|\n';
            var searchId = 'customsearch_ns_coa_pe';
            var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';
            var ran = Math.floor(Math.random() * 39) + 10;
            var d = new Date();
            var na = d.getMinutes();
            var idRandom = na + ran;
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_5_3'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_5_3'
            }); //2;
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_format_ple_5_3'
            });
            if (featureSubsidiary || featureSubsidiary == 'T') {
            if(IssuitetaxFeature){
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
        } else {
            var fedIdNumb = configpage.getValue('employerid');
        }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['startdate']
            });
            var periodStartDate = perLookup.startdate;

            periodStartDate = format.parse({
                value: periodStartDate,
                type: format.Type.DATE
            });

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
                recordlog.setValue('custrecord_ns_book_log', "Plan de Cuentas 5.3");
                id_log = recordlog.save();

                var searchLoad = search.load({
                    id: searchId
                });
                var filters = searchLoad.filters;

                if(featureSubsidiary || featureSubsidiary == 'T'){
                	var filterTwo = search.createFilter({
	                    name: 'subsidiary',
	                    operator: search.Operator.ANYOF,
	                    values: filterSubsidiary
	                });
	                filters.push(filterTwo);
                }
                var initMinDoc = 0;
                var initMaxDoc = 1000;
                var stringContentReport = '';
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

                            var campoRegistro01 = retornaPeriodoStringg(periodStartDate);
                            var campoRegistro02 = result[i].getValue(searchLoad.columns[0]);
                            //campoRegistro02 = retornaPeriodoString(campoRegistro02);
                            //periodString = campoRegistro02;
                            var campoRegistro03 = result[i].getValue(searchLoad.columns[1]);
                            var campoRegistro04 = result[i].getValue(searchLoad.columns[2]);
                            var campoRegistro05 = result[i].getValue(searchLoad.columns[3]);
                            var campoRegistro06 = result[i].getValue(searchLoad.columns[4]);
                            var campoRegistro07 = result[i].getValue(searchLoad.columns[5]);
                            var campoRegistro08 = '1';



                            stringContentReport =
                                stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                                campoRegistro08 + '|\n';

                        }
                        log.error("Remaining governance units: " + scriptObj.getRemainingUsage());
                        // Quiebre de 1000 en 1000
                        initMinDoc = initMaxDoc;
                        initMaxDoc += 1000;
                        if (intLength < 1000) {
                            log.error('final');
                            busqStop = true;
                        }
                    } else {
                        busqStop = true;
                    }

                }
                log.error('error', filterFormat);
                if (!superaMemoria) {
                    log.error("Remaining governance units: " + scriptObj.getRemainingUsage());
                    var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '050300' + '00' + '1' + tieneInfo + '11_' + idRandom;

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
                        custrecord_ns_status_log: 'ERROR: ' + e.message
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
            var month = Number(campoRegistro01.getMonth()) + 1;

            if(('' + month).length == 1){
                month = '0' + month;
            }

            var year = campoRegistro01.getFullYear();

            var strReturn = '' + year + month + '00';

            return strReturn;
        }

        function retornaPeriodoStringg(campoRegistro01) {
            var month = Number(campoRegistro01.getMonth()) + 1;

            if(('' + month).length == 1){
                month = '0' + month;
            }

            var year = campoRegistro01.getFullYear();

           var TraerDia = '' + year + month + '01';

          var UltimoDia = obtenerUltimoDiaDelMes(TraerDia);
          if(('' + UltimoDia).length == 1){
                UltimoDia = '0' + UltimoDia;
            }

            //var strReturn = '' + year + month + '01';

           var strReturn = '' + year + month + UltimoDia;

            return strReturn;
        }

      function obtenerUltimoDiaDelMes(fechaEnFormatoYYYYMMDD) {
        
  // Extraer año, mes y día de la fecha proporcionada
  const año = parseInt(fechaEnFormatoYYYYMMDD.substring(0, 4), 10);
  const mes = parseInt(fechaEnFormatoYYYYMMDD.substring(4, 6), 10);
        log.error("año",año)
        log.error("mes",mes)

  // Crear un objeto Date con el año y mes de la fecha proporcionada
  const fecha = new Date(año, mes, 1);
        log.error("fecha",fecha)

  // Establecer el día en 0 para obtener el último día del mes anterior
  fecha.setDate(0);

  // Obtener el último día del mes
  const ultimoDiaDelMes = fecha.getDate();
        log.error("ultimoDiaDelMes",ultimoDiaDelMes)

  return ultimoDiaDelMes;
}

        return {
            execute: execute
        };
    });