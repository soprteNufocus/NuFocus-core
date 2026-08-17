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
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_8_1_ex'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_8_1_ex'
            }); //2;
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_ple_8_1_ex'
            }); //2;
            filterPage = parseInt(filterPage, 10);
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_gen_ple_8_1_ex'
            });
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_8_1_ex'
            });
            var tipoFormato = file.Type.PLAINTEXT;
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_id_log_2'
            });
            var incluirFlag = scriptObj.getParameter({
                name: 'custscript_ns_incluir_8_2'
            });
            var incluirBoletaventa = scriptObj.getParameter({
                name: 'custscript_ns_inc_bol_venta_8_1_ex'
            });
            var incluirRRHH = scriptObj.getParameter({
                name: 'custscript_ns_inc_rrhh_8_1_ex'
            });
            log.error("json", {
                "filterPostingPeriod":filterPostingPeriod,
                "filterSubsidiary":filterSubsidiary,
                "filterPage":filterPage,
                "filterArchivosGen":filterArchivosGen,
                "filterFormat":filterFormat,
                "tipoFormato":tipoFormato,
                "incluirBoletaventa":incluirBoletaventa,
                "incluirRRHH":incluirRRHH
            })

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
	                    custrecord_ns_book_log: "Registro de Compras 8.1"
	                };
                }else{
                	var nameDataAux = {
	                    custrecord_ns_periodo_log: filterPostingPeriod,
	                    custrecord_ns_report_log: "Procesando...",
	                    custrecord_ns_status_log: "Procesando...",
	                    custrecord_ns_file_cabinet_log: "",
	                    custrecord_ns_book_log: "Registro de Compras 8.1"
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
            //fedIdNumb = fedIdNumb.value;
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
                log.debug("result de search", result.length);
                var concatenaRegistro = '';
                for (i; i < result.length; i++) {
                    tieneInfo = '1';
                    var campoRegistro01 = result[i].getText(searchLoad.columns[0]);
                    campoRegistro01 = retornaPeriodoString(campoRegistro01);
                    periodString = campoRegistro01;
                    var campoRegistro02 = result[i].getValue(searchLoad.columns[1]);
                    var campoRegistro03 = result[i].getValue(searchLoad.columns[2]);

                    if(campoRegistro03.length > 10){
                        campoRegistro03 = campoRegistro03.substr(0,10);
                    }

                    var campoRegistro04 = result[i].getValue(searchLoad.columns[3]);

                    var yearDateInit = campoRegistro01.substr(0, 4);
                    yearDateInit = parseInt(yearDateInit, 10)
                    var monthDateInit = campoRegistro01.substr(4, 2);
                    monthDateInit = parseInt(monthDateInit, 10)

                    var yearDateTran = campoRegistro04.substr(6, 10);
                    yearDateTran = parseInt(yearDateTran, 10)
                    var monthDateTran = campoRegistro04.substr(3, 5);
                    monthDateTran = parseInt(monthDateTran, 10)
                    var beforeDate = false;
                  var hanPasadoMasDe1Anio = false;
                    //Logica Nueva 
                          var FechaPeriodo = '01/'+campoRegistro01.substr(4, 2)+'/'+campoRegistro01.substr(0, 4);
                          var Fechatransaccion = campoRegistro04;
                          hanPasadoMasDe1Anio = hanPasadoMasDeUnAnio(Fechatransaccion,FechaPeriodo)
                          log.debug("Validacion Fecha","Fechatransaccion: "+Fechatransaccion+" FechaPeriodo: "+FechaPeriodo+ " hanPasadoMasDe1Anio: "+hanPasadoMasDe1Anio )

                    //Fin Logica Nueva


                    /*log.debug({
                    	title: 'DATOS FECHAS',
                    	details: 'yearDateTran: ' + yearDateTran + '. yearDateInit: ' + yearDateInit + '. monthDateTran: ' +monthDateTran + '. monthDateInit: ' + monthDateInit
                    });*/

                    if ((yearDateTran < yearDateInit) || (yearDateTran == yearDateInit && monthDateTran < monthDateInit)) {
                        beforeDate = true;
                    }
                    var campoRegistro05 = result[i].getValue(searchLoad.columns[4]);
                    var campoRegistro06 = result[i].getValue(searchLoad.columns[5]);
                    if (campoRegistro06 != '14') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro07 = result[i].getValue(searchLoad.columns[6]);
                    if (campoRegistro06 == '01' || campoRegistro06 == '02' || campoRegistro06 == '03' || campoRegistro06 == '04' ||
                        campoRegistro06 == '06' || campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '10' ||
                        campoRegistro06 == '22' || campoRegistro06 == '23' || campoRegistro06 == '25' || campoRegistro06 == '34' ||
                        campoRegistro06 == '35' || campoRegistro06 == '36' || campoRegistro06 == '46' || campoRegistro06 == '48' ||
                        campoRegistro06 == '56' || campoRegistro06 == '89') {
                        campoRegistro07 = corregirLongitud(campoRegistro07, "0000", -4);
                    }
                    var campoRegistro08 = result[i].getValue(searchLoad.columns[7]);
                    if (campoRegistro08 == '- None -') {
                        campoRegistro08 = '';
                    }

                    var campoRegistro09 = result[i].getValue(searchLoad.columns[8]);
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    }
                    if (campoRegistro06 == '01' || campoRegistro06 == '03' || campoRegistro06 == '04' || campoRegistro06 == '06' ||
                        campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '36') {
                        campoRegistro09 = corregirLongitud(campoRegistro09, "00000000", -8)
                    }
                    if (campoRegistro06 == '02' || campoRegistro06 == '23' || campoRegistro06 == '25') {
                        campoRegistro09 = corregirLongitud(campoRegistro09, "0000000", -7)
                    }
                    if (campoRegistro06 == '05') {
                        campoRegistro09 = corregirLongitud(campoRegistro09, "00000000000", -11)
                    }
                    if (campoRegistro06 == '10' || campoRegistro06 == '12' || campoRegistro06 == '13' || campoRegistro06 == '14' ||
                        campoRegistro06 == '15' || campoRegistro06 == '16' || campoRegistro06 == '17' || campoRegistro06 == '18' ||
                        campoRegistro06 == '19' || campoRegistro06 == '21' || campoRegistro06 == '22' || campoRegistro06 == '24') {
                        campoRegistro09 = corregirLongitud(campoRegistro09, "00000000000000000000", -20)
                    }

                    var campoRegistro10 = result[i].getValue(searchLoad.columns[9]);
                    if (campoRegistro10 == '- None -') {
                        campoRegistro10 = '';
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
                    if (campoRegistro14 == '.00') {
                        campoRegistro14 = '0.00';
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
                    if (campoRegistro17 == '.00') {
                        campoRegistro17 = '0.00';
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
                    if (campoRegistro20 == '.00') {
                        campoRegistro20 = '0.00';
                    }
                    var campoRegistro21 = result[i].getValue(searchLoad.columns[20]);
                    if (campoRegistro21 == '.00') {
                        campoRegistro21 = '0.00';
                    }

                    var campoRegistro215 = Number(result[i].getValue(searchLoad.columns[47])).toFixed(2);
                    if (campoRegistro215 == '.00') {
                        campoRegistro215 = '0.00';
                    }

                    var campoRegistro22 = result[i].getValue(searchLoad.columns[21]);
                    if (campoRegistro22 == '.00') {
                        campoRegistro22 = '0.00';
                    }
                    /*var campoRegistro23 = result[i].getValue(searchLoad.columns[22]);
                    if (campoRegistro23 == '.00') {
                        campoRegistro23 = '0.00';
                    }*/

                    var campoRegistro23 =   Number(campoRegistro14) + Number(campoRegistro15) + Number(campoRegistro16) +
                                            Number(campoRegistro17) + Number(campoRegistro18) + Number(campoRegistro19) +
                                            Number(campoRegistro20) + Number(campoRegistro21) + Number(campoRegistro215) +
                                            Number(campoRegistro22);

                    var campoRegistro24 = result[i].getValue(searchLoad.columns[23]);
                    var campoRegistro25 = result[i].getValue(searchLoad.columns[24]);
                    campoRegistro25 = campoRegistro25.replace(' ', '');
                    if (campoRegistro25 != '') {
                        campoRegistro25 = parseFloat(campoRegistro25).toFixed(3);
                    }
                    var campoRegistro26 = result[i].getValue(searchLoad.columns[25]);
                    //if(campoRegistro26=='- None -'){campoRegistro26='';}
                    var campoRegistro27 = result[i].getValue(searchLoad.columns[26]);
                    //if(campoRegistro27=='- None -'){campoRegistro27='';}
                    var campoRegistro28 = result[i].getValue(searchLoad.columns[27]);
                    //if(campoRegistro28=='- None -'){campoRegistro28='';}
                    if (campoRegistro27 == '01' || campoRegistro27 == '02' || campoRegistro27 == '03' || campoRegistro27 == '04' ||
                        campoRegistro27 == '06' || campoRegistro27 == '07' || campoRegistro27 == '08' || campoRegistro27 == '10' ||
                        campoRegistro27 == '22' || campoRegistro27 == '23' || campoRegistro27 == '25' || campoRegistro27 == '34' ||
                        campoRegistro27 == '35' || campoRegistro27 == '36' || campoRegistro27 == '46' || campoRegistro27 == '48' ||
                        campoRegistro27 == '56' || campoRegistro27 == '89') {
                        campoRegistro28 = corregirLongitud(campoRegistro28, "0000", -4);
                    }
                    var campoRegistro29 = result[i].getValue(searchLoad.columns[28]);
                    //if(campoRegistro29=='- None -'){campoRegistro29='';}
                    //if(campoRegistro27=='50'||campoRegistro27=='52'){
                    //	campoRegistro29 = '';
                    //}
                    var campoRegistro30 = result[i].getValue(searchLoad.columns[29]);
                    //if(campoRegistro30=='- None -'){campoRegistro30='';}
                    /*if(campoRegistro06=='07'||campoRegistro06=='07'||campoRegistro06=='87'||campoRegistro06=='88'||campoRegistro06=='97'||campoRegistro06=='98'){
                    	campoRegistro26 = '';
                    	campoRegistro27 = '';
                    	campoRegistro28 = '';
                    	campoRegistro30 = '';
                    }*/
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
                    var campoRegistro36 = result[i].getValue(searchLoad.columns[35]);
                    if (campoRegistro36 == '- None -') {
                        campoRegistro36 = '';
                    }

                    var campoRegistro37 = result[i].getValue(searchLoad.columns[36]);
                    var campoRegistro38 = result[i].getValue(searchLoad.columns[37]);
                    var campoRegistro39 = result[i].getValue(searchLoad.columns[38]);

                    var campoRegistro40 = result[i].getValue(searchLoad.columns[39]);

                    var campoRegistro41;
                    if (beforeDate) {
                      
                          if(hanPasadoMasDe1Anio){
                            campoRegistro41 = '7';
                          } else{
                            if(campoRegistro14 + campoRegistro16 == 0 && campoRegistro18 + campoRegistro20 <= 0){
                            // No da credito fiscal
                            campoRegistro41 = '0';
                        }else{
                            // Si da credito fiscal

                            campoRegistro41 = '6';
                        }
                          }
                      
                        
                    }else{
                        if(campoRegistro14 + campoRegistro16 == 0 && campoRegistro18 + campoRegistro20 <= 0){
                            // No da credito fiscal

                            campoRegistro41 = '0';
                        } else {
                            // Si da credito fiscal

                            campoRegistro41 = '1';
                        }
                    }
                  if (campoRegistro06 == '02' || campoRegistro06 == '03' || campoRegistro06 == '10' || campoRegistro06 == '19' ||
                        campoRegistro06 == '21' || campoRegistro06 == '22' || campoRegistro06 == '44' || campoRegistro06 == '45' ||
                        campoRegistro06 == '49' || campoRegistro06 == '91' || campoRegistro06 == '97' || campoRegistro06 == '98') {
                        campoRegistro41 = '0'
                    }

                    var variableConcatenacionReg = campoRegistro12 + campoRegistro06 + campoRegistro07 + campoRegistro09 + campoRegistro04;

                    var noEsBoletaVentaNiRRHH = Number(campoRegistro06) != 3 && Number(campoRegistro06) != 2;
                    var esEIncluyeBoletaVenta = Number(campoRegistro06) == 3 && incluirBoletaventa == "T";
                    var esEIncluyeRRHH = Number(campoRegistro06) == 2 && incluirRRHH == "T";
                    
                    if (parseFloat(campoRegistro23) != 0 && (noEsBoletaVentaNiRRHH || esEIncluyeRRHH || esEIncluyeBoletaVenta)) {
                        if (concatenaRegistro == variableConcatenacionReg && concatenaRegistro != '') {
                            var cantidadReg = stringContentReport.split('\n').length;
                            var lineaReemplazo = cantidadReg - 2;
                            var stringReemplazo = stringContentReport.split('\n')[lineaReemplazo];
                            campoRegistro14 = (parseFloat(campoRegistro14) + parseFloat(stringReemplazo.split('|')[13])).toFixed(2);
                            campoRegistro15 = (parseFloat(campoRegistro15) + parseFloat(stringReemplazo.split('|')[14])).toFixed(2);
                            campoRegistro16 = (parseFloat(campoRegistro16) + parseFloat(stringReemplazo.split('|')[15])).toFixed(2);
                            campoRegistro17 = (parseFloat(campoRegistro17) + parseFloat(stringReemplazo.split('|')[16])).toFixed(2);
                            campoRegistro18 = (parseFloat(campoRegistro18) + parseFloat(stringReemplazo.split('|')[17])).toFixed(2);
                            campoRegistro19 = (parseFloat(campoRegistro19) + parseFloat(stringReemplazo.split('|')[18])).toFixed(2);
                            campoRegistro20 = (parseFloat(campoRegistro20) + parseFloat(stringReemplazo.split('|')[19])).toFixed(2);
                            campoRegistro21 = (parseFloat(campoRegistro21) + parseFloat(stringReemplazo.split('|')[20])).toFixed(2);
                            campoRegistro215= (parseFloat(campoRegistro215)+ parseFloat(stringReemplazo.split('|')[21])).toFixed(2);
                            campoRegistro22 = (parseFloat(campoRegistro22) + parseFloat(stringReemplazo.split('|')[22])).toFixed(2);
                            campoRegistro23 = (parseFloat(campoRegistro23) + parseFloat(stringReemplazo.split('|')[23])).toFixed(2);
                            
                            if(i != result.length - 1){
                                stringContentReport = stringContentReport.replace(stringReemplazo + '\n', '');
                            }else{
                                stringContentReport = stringContentReport.replace(stringReemplazo + '\n', '');
                            }
                            if (parseFloat(campoRegistro23) != 0) {
                              if(validarCampo27(campoRegistro27,incluirBoletaventa,incluirRRHH)){
                                stringContentReport =
                                    stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                    campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + quitaCaracterEspecial(campoRegistro07) + '|' +
                                    campoRegistro08 + '|' + quitaCaracterEspecial(campoRegistro09) + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                    campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                                    campoRegistro16 + '|' + campoRegistro17 + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                                    campoRegistro20 + '|' + campoRegistro21 + '|' + campoRegistro215+ '|' + campoRegistro22 + '|' + 
                                    campoRegistro23 + '|' + campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + 
                                    campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + 
                                    campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + 
                                    campoRegistro35 + '|' + campoRegistro36 + '|' + campoRegistro37 + '|' + campoRegistro38 + '|' + 
                                    campoRegistro39 + '|' + campoRegistro40 + '|' + campoRegistro41 + '|\n';
                              }  
                            }
                        } else {
                            if (parseFloat(campoRegistro23) != 0) {
                              if(validarCampo27(campoRegistro27,incluirBoletaventa,incluirRRHH)){
                                stringContentReport =
                                    stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                    campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + quitaCaracterEspecial(campoRegistro07) + '|' +
                                    campoRegistro08 + '|' + quitaCaracterEspecial(campoRegistro09) + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                    campoRegistro12 + '|' + campoRegistro13 + '|' + (parseFloat(campoRegistro14)).toFixed(2) + '|' + (parseFloat(campoRegistro15)).toFixed(2) + '|' +
                                    (parseFloat(campoRegistro16)).toFixed(2) + '|' + (parseFloat(campoRegistro17)).toFixed(2) + '|' + (parseFloat(campoRegistro18)).toFixed(2) + '|' + (parseFloat(campoRegistro19)).toFixed(2) + '|' +
                                    (parseFloat(campoRegistro20)).toFixed(2) + '|' + (parseFloat(campoRegistro21)).toFixed(2) + '|' + (parseFloat(campoRegistro215)).toFixed(2) + '|' +
                                    (parseFloat(campoRegistro22)).toFixed(2) + '|' + (parseFloat(campoRegistro23)).toFixed(2) + '|' +
                                    campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                                    campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                                    campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                                    campoRegistro36 + '|' + campoRegistro37 + '|' + campoRegistro38 + '|' + campoRegistro39 + '|' +
                                    campoRegistro40 + '|' + campoRegistro41 + '|\n';
                              } 
                            }
                        }
                    }
                    concatenaRegistro = variableConcatenacionReg;
                };
                log.error("stringContentReport", stringContentReport);
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080100' + '00' + '1111_ex' + '_' + filterPage;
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
                //if(filterPage==0){
                //	filterArchivosGen = fileId;
                //}else{
                filterArchivosGen = filterArchivosGen + ';' + fileId;
                //}
                if (i == 1000) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_8_1_ex',
                        deploymentId: 'customdeploy_ns_schedule_ple_8_1_ex',
                        params: {
                            custscript_ns_subsidiary_ple_8_1_ex: filterSubsidiary,
                            custscript_ns_period_ple_8_1_ex: filterPostingPeriod,
                            custscript_ns_page_ple_8_1_ex: filterPage + 1,
                            custscript_ns_archivos_gen_ple_8_1_ex: filterArchivosGen,
                            custscript_ns_formato_8_1_ex: filterFormat,
                            custscript_ns_id_log_2: recordIdAux,
                            custscript_ns_inc_bol_venta_8_1_ex: incluirBoletaventa,
                            custscript_ns_inc_rrhh_8_1_ex: incluirRRHH
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                } else {
                    var cabeceraCSV = 'Periodo,' +
                        'Numero correlativo del mes o Codigo unico de la Operacion (CUO),' +
                        'Numero correlativo del asiento contable,' +
                        'Fecha de emision del comprobante de pago o documento,' +
                        'Fecha de Vencimiento o Fecha de Pago,' +
                        'Tipo de Comprobante de Pago o Documento,' +
                        'Serie del comprobante de pago o documento,' +
                        'Emision de la DUA o DSI,' +
                        'Numero del comprobante de pago o documento,' +
                        'En caso de optar por anotar el importe total de las operaciones diarias ,' +
                        'Tipo de Documento de Identidad del proveedor,' +
                        'Numero de RUC del proveedor o numero de documento de Identidad,' +
                        'Apellidos y nombres denominacion o razon social  del proveedor,' +
                        'Base imponible de las adquisiciones gravadas que dan derecho a credito fiscal,' +
                        'Monto del Impuesto General a las Ventas,' +
                        'Base imponible de las adquisiciones gravadas que dan derecho a credito fiscal,' +
                        'Monto del Impuesto General a las Ventas,' +
                        'Base imponible de las adquisiciones gravadas que no dan derecho a credito fiscal ,' +
                        'Monto del Impuesto General a las Ventas,' +
                        'Valor de las adquisiciones no gravadas,' +
                        'Monto del Impuesto Selectivo al Consumo,' +
                        'Impuesto al Consumo de las Bolsas de Plastico,' + 
                        'Otros conceptos tributos y cargos que no formen parte de la base imponible,' +
                        'Importe total de las adquisiciones registradas segun comprobante de pago,' +
                        'Codigo  de la Moneda,' +
                        'Tipo de cambio,' +
                        'Fecha de emision del comprobante de pago que se modifica,' +
                        'Tipo de comprobante de pago que se modifica,' +
                        'Numero de serie del comprobante de pago que se modifica,' +
                        'Codigo de la dependencia Aduanera de la Declaracion unica de Aduanas (DUA),' +
                        'Numero del comprobante de pago que se modifica,' +
                        'Fecha de emision de la Constancia de Deposito de Detraccion,' +
                        'Numero de la Constancia de Deposito de Detraccion,' +
                        'Marca del comprobante de pago sujeto a retencion,' +
                        'Clasificacion de los bienes y servicios adquiridos,' +
                        'Identificacion del Contrato o del proyecto en el caso de los Operadores de las sociedades irregulares,' +
                        'Error tipo 1,' +
                        'Error tipo 2,' +
                        'Error tipo 3,' +
                        'Error tipo 4,' +
                        'Indicador de Comprobantes de pago cancelados con medios de pago,' +
                        'Estado que identifica la oportunidad de la anotacion o indicacion si esta corresponde a un ajuste\n';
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
                        var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080100' + '00' + '1' + tieneInfo + '11_' + filterArchivosGen;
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
	                            custrecord_ns_book_log: 'Registro de Compras 8.1'
	                        };
                        }else{
                        	var nameData = {
	                            custrecord_ns_periodo_log: filterPostingPeriod,
	                            custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                            custrecord_ns_status_log: 'Generated',
	                            custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                            custrecord_ns_book_log: 'Registro de Compras 8.1'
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
                                
                                var contenido = fileLoad.getContents();
                                
                                /*if(i == filesCreados.length - 1){
                                    contenido = contenido.slice(0, -1);    // remove \
                                    contenido = contenido.slice(0, -1);    // remove n
                                }*/
                                
                                if (fileLoad.size < 10485760) {
                                    contentFile = contentFile + contenido;
                                }
                                
                                if (i == 0) {
                                    correlativoFile = filesCreados[i]
                                }
                            }
                            if(contentFile != ''){
                                tieneInfo = '1';
                            }
                            var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080100' + '00' + '1' + tieneInfo + '11_' + correlativoFile;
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
	                                custrecord_ns_book_log: 'Registro de Compras 8.1'
	                            };
                            }else{
                            	var nameData = {
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                                custrecord_ns_book_log: 'Registro de Compras 8.1'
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
                                    var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080100' + '00' + '1' + tieneInfo + '11_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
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
                                    var customRecord = record.load({
                                        type: 'customrecord_ns_custrec_gen_logs',
                                        id: recordIdAux
                                    });
                                    /*       var customRecord = record.create({
										type: 'customrecord_ns_custrec_gen_logs',
										isDynamic: true
									});*/
									if(featureSubsidiary || featureSubsidiary == 'T'){
										var nameData = {
	                                        custrecord_ns_subsidiary_log: filterSubsidiary,
	                                        custrecord_ns_periodo_log: filterPostingPeriod,
	                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                        custrecord_ns_status_log: 'Generated',
	                                        custrecord_ns_file_cabinet_log: fileAux.url,
	                                        custrecord_ns_book_log: 'Registro de Compras 8.1'
	                                    };
									}else{
										var nameData = {
	                                        custrecord_ns_periodo_log: filterPostingPeriod,
	                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                        custrecord_ns_status_log: 'Generated',
	                                        custrecord_ns_file_cabinet_log: fileAux.url,
	                                        custrecord_ns_book_log: 'Registro de Compras 8.1'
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
                                    /* var featureRecord = record.delete({
                       type: 'customrecord_ns_custrec_gen_logs',
                       id: recordIdAux,
                      });*/
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                log.error('e', e);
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

        function quitaCaracterEspecial(texto) {
            texto = texto.replace('.', '');
            texto = texto.replace(',', '');
            texto = texto.replace('-', '');
            texto = texto.replace('_', '');
            texto = texto.replace(';', '');
            texto = texto.replace('|', '');
            texto = texto.replace('%', '');
            texto = texto.replace('&', '');
            texto = texto.replace('(', '');
            texto = texto.replace(')', '');
            texto = texto.replace('=', '');
            texto = texto.replace('"', '');
            texto = texto.replace('·', '');
            texto = texto.replace('$', '');
            texto = texto.replace('!', '');
            texto = texto.replace('^', '');
            texto = texto.replace('+', '');
            texto = texto.replace('`', '');
            texto = texto.replace('ç', '');
            return texto;
        }

        function getLegacyOrSuiteTaxSearchIds() {
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            if (suitetaxFeature) {
                return {
                    searchId: "customsearch_ns_reg_compras_8_1_er_st"
                }
            } else {
                return {
                    searchId: "customsearch_ns_reg_compras_8_1_er"
                }
            }
        }
        function hanPasadoMasDeUnAnio(fecha1, fecha2) {
            // Parsea las fechas y obtén sus timestamps
              var partesFecha1 = fecha1.split('/');
               var partesFecha2 = fecha2.split('/');
    
             // Asegura que las fechas están en formato DD/MM/AAAA
            var timestampFecha1 = new Date(partesFecha1[2], partesFecha1[1] - 1, partesFecha1[0]).getTime();
            var timestampFecha2 = new Date(partesFecha2[2], partesFecha2[1] - 1, partesFecha2[0]).getTime();


            // Calcula la diferencia en milisegundos
            var diferenciaEnMillis = Math.abs(timestampFecha2 - timestampFecha1);

            // Convierte la diferencia en días
            var diferenciaEnDias = diferenciaEnMillis / (1000 * 60 * 60 * 24);

            // Calcula el número de días en un año
            var diasEnUnAnio = 365.25; // Se usa un valor aproximado para tener en cuenta años bisiestos

            // Comprueba si han pasado más de un año
            return diferenciaEnDias > diasEnUnAnio;
           }

       function validarCampo27(campoRegistro27,incluirBoletaventa,incluirRRHH){
           if(campoRegistro27 != ''){
             if(incluirBoletaventa == 'T' && incluirRRHH == 'T'){
               return true
             }else{
               if(incluirBoletaventa == 'T'){
                  if(campoRegistro27 == '03'){
                    return true
                  }else if(campoRegistro27 != '02'){
                    return true
                  }else{
                    return false
                  }
               }else if(incluirRRHH == 'T'){
                  if(campoRegistro27 == '02'){
                    return true
                  }else if(campoRegistro27 != '03'){
                    return true
                  }else{
                    return false
                  }
               }else{
                 if(campoRegistro27 != '03' && campoRegistro27 != '02'){
                   return true
                 }else{
                   return false
                 }
               }
            }
           }else{
             return true
           }
       }

        return {
            execute: execute
        };
    });