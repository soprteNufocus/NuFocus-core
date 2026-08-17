/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function (search, record, email, runtime, log, file, task, config, format) {
        var periodStartDate;

        function execute(context) {
            var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            /*if (context.type >== context.InvocationType.ON_DEMAND){
                return;
            }*/
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_14'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_14'
            }); //2;
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_ple_14'
            }); //2;
            filterPage = parseInt(filterPage, 10);
            var filterPage2 = scriptObj.getParameter({
                name: 'custscript_ns_page2_ple_14'
            }); //2;
            filterPage2 = parseInt(filterPage2, 10);
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_gen_ple_14'
            });
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_ple_14'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_id_log_3'
            });
            var incluirDocs = scriptObj.getParameter({
                name: 'custscript_ns_incluir_ple_14'
            });
            var json = {
                "filterPostingPeriod": filterPostingPeriod,
                "filterSubsidiary": filterSubsidiary,
                "filterPage": filterPage,
                "filterPage2": filterPage2,
                "filterArchivosGen": filterArchivosGen,
                "filterFormat": filterFormat,
                "fileIdLog": fileIdLog,
                "incluirDocs": incluirDocs
            }
            log.error("json", json);

            log.error('incluirDocs', incluirDocs);

            var recordIdAux = null;
            if (fileIdLog == null || fileIdLog == '') {

                var customRecordAux = record.create({
                    type: 'customrecord_ns_custrec_gen_logs',
                    isDynamic: true
                });
                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var nameDataAux = {
                        custrecord_ns_subsidiary_log: filterSubsidiary,
                        custrecord_ns_periodo_log: filterPostingPeriod,
                        custrecord_ns_report_log: "Procesando...",
                        custrecord_ns_status_log: "Procesando...",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: "Registro de Ventas 14.1"
                    };
                } else {
                    var nameDataAux = {
                        custrecord_ns_periodo_log: filterPostingPeriod,
                        custrecord_ns_report_log: "Procesando...",
                        custrecord_ns_status_log: "Procesando...",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: "Registro de Ventas 14.1"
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
            if (featureSubsidiary || featureSubsidiary == 'T') {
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
            } else {
                var fedIdNumb = configpage.getValue('employerid');
            }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname', 'startdate']
            });

            periodStartDate = perLookup.startdate;

            var perLookup = perLookup.periodname;

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223
            var tieneInfo = 0;
            try {
                log.debug({
                    title: 'myObj',
                    details: 'INICIANDO SCHEDULED VENTAS' + fedIdNumb
                });
                var indexesForCustomerData = getIndexesForCustomerData();
                log.error("indexesForCustomerData", indexesForCustomerData);

                var enviromentIdsJson = getLegacyOrSuiteTaxSearchIds();
                log.error("enviromentIdsJson", enviromentIdsJson);
                var searchId = enviromentIdsJson.registroVentaSearch;
                var searchId2 = enviromentIdsJson.registroVentaTTGSearch;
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

                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var filterTwo = search.createFilter({ //create new filter
                        name: 'subsidiary',
                        operator: search.Operator.ANYOF,
                        values: filterSubsidiary
                    });
                    filters.push(filterTwo); //add the filter using .push() method

                    var filterThree = search.createFilter({ //create new filter
                        name: 'formulatext',
                        formula: '{subsidiary.country}',
                        operator: search.Operator.STARTSWITH,
                        values: 'PE'
                    });
                    filters.push(filterThree); //add the filter using .push() method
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
                for (i; i < result.length; i++) {
                    tieneInfo = '1';
                    /*log.debug({
                        title: 'myObj',
                        details: 'Registro ' + result.getValue(searchLoad.columns[0])
                    });*/
                    var campoRegistro00 = result[i].getValue(searchLoad.columns[0]);
                    var campoRegistro01 = result[i].getText(searchLoad.columns[1]);
                    campoRegistro01 = retornaPeriodoString(periodStartDate);
                    periodString = campoRegistro01;
                    var campoRegistro02 = result[i].getValue(searchLoad.columns[2]);
                    var campoRegistro03 = result[i].getValue(searchLoad.columns[3]);
                    var campoRegistro04 = result[i].getValue(searchLoad.columns[4]);
                    var campoRegistro05 = result[i].getValue(searchLoad.columns[5]);
                    if (campoRegistro05 == '- None -') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro06 = result[i].getValue(searchLoad.columns[6]);
                    if (campoRegistro06 != '14') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro07 = result[i].getValue(searchLoad.columns[7]);
                    if (campoRegistro06 == '01' || campoRegistro06 == '03' || campoRegistro06 == '04' || campoRegistro06 == '06' ||
                        campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '23' || campoRegistro06 == '25' ||
                        campoRegistro06 == '34' || campoRegistro06 == '35' || campoRegistro06 == '36' || campoRegistro06 == '48' ||
                        campoRegistro06 == '56') {
                        campoRegistro07 = corregirLongitud(campoRegistro07, "0000", -4);
                    }
                    /*WFCG - 11/02/2020*/
                    if (campoRegistro07 == '14') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro08 = result[i].getValue(searchLoad.columns[8]);
                    if (campoRegistro06 == '01' || campoRegistro06 == '03' || campoRegistro06 == '04' || campoRegistro06 == '06' ||
                        campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '36') {
                        campoRegistro08 = corregirLongitud(campoRegistro08, "00000000", -8);
                    }
                    if (campoRegistro08 == "- None -") {
                        campoRegistro08 = "";
                    }
                    var campoRegistro09 = result[i].getValue(searchLoad.columns[9]);
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    }
                    var campoRegistro10 = result[i].getValue(searchLoad.columns[indexesForCustomerData.tipoDocumentoIdentidad]);
                    var campoRegistro11 = result[i].getValue(searchLoad.columns[indexesForCustomerData.numeroRuc]);
                    var campoRegistro12 = result[i].getValue(searchLoad.columns[indexesForCustomerData.nombreCompleto]);

                    var campoRegistro13 = '';
                    var campoRegistro13A = result[i].getValue(searchLoad.columns[20]);
                    if (campoRegistro13A == '.00') {
                        campoRegistro13A = '0.00';
                    }
                    var campoRegistro13B = result[i].getValue(searchLoad.columns[47]);
                    if (campoRegistro13B == '.00') {
                        campoRegistro13B = '0.00';
                    }
                    campoRegistro13 = parseFloat(campoRegistro13A) + parseFloat(campoRegistro13B);
                    if (campoRegistro13 == 0) {
                        campoRegistro13 = '0.00';
                    } else {
                        campoRegistro13 = parseFloat(campoRegistro13).toFixed(2);
                    }

                    var campoRegistro14 = '';
                    var campoRegistro14A = result[i].getValue(searchLoad.columns[13]);
                    var campoRegistro14B = result[i].getValue(searchLoad.columns[16]);
                    var campoRegistro14C = result[i].getValue(searchLoad.columns[17]);
                    var campoRegistro14D = result[i].getValue(searchLoad.columns[19]);
                    campoRegistro14 = parseFloat(campoRegistro14A) + parseFloat(campoRegistro14B) + parseFloat(campoRegistro14C) + parseFloat(campoRegistro14D);
                    if (campoRegistro14 == 0) {
                        campoRegistro14 = '0.00';
                    } else {
                        campoRegistro14 = parseFloat(campoRegistro14).toFixed(2);
                    }

                    var campoRegistro15 = result[i].getValue(searchLoad.columns[45]);
                    if (campoRegistro15 == '.00') {
                        campoRegistro15 = '0.00';
                    } else {
                        campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
                    }
                    var campoRegistro16 = result[i].getValue(searchLoad.columns[25]);
                    if (campoRegistro16 == '.00') {
                        campoRegistro16 = '0.00';
                    } else {
                        campoRegistro16 = parseFloat(campoRegistro16).toFixed(2);
                    }
                    var campoRegistro17 = result[i].getValue(searchLoad.columns[46]);
                    if (campoRegistro17 == '.00') {
                        campoRegistro17 = '0.00';
                    } else {
                        campoRegistro17 = parseFloat(campoRegistro17).toFixed(2);
                    }

                    var campoRegistro18 = '';
                    var campoRegistro18A = result[i].getValue(searchLoad.columns[14]);
                    //var campoRegistro18B = result[i].getValue(searchLoad.columns[44]);
                  var campoRegistro18B = 0;
                    campoRegistro18 = parseFloat(campoRegistro18A) - parseFloat(campoRegistro18B);
                    if (campoRegistro18 == 0) {
                        campoRegistro18 = '0.00';
                    } else {
                        campoRegistro18 = parseFloat(campoRegistro18).toFixed(2);
                    }

                    var campoRegistro19 = '';
                    var campoRegistro19A = result[i].getValue(searchLoad.columns[23]);
                    //var campoRegistro19B = result[i].getValue(searchLoad.columns[48]);
                    var campoRegistro19B = 0;
                    campoRegistro19 = parseFloat(campoRegistro19A) - parseFloat(campoRegistro19B);
                    if (campoRegistro19 == 0) {
                        campoRegistro19 = '0.00';
                    } else {
                        campoRegistro19 = parseFloat(campoRegistro19).toFixed(2);
                    }

                    var campoRegistro20 = '0.00';
                    var campoRegistro21 = '0.00';
                    var campoRegistro22 = '0.00';
                    var campoRegistro225 = result[i].getValue(searchLoad.columns[49]);
                    if (campoRegistro225 == '.00') {
                        campoRegistro225 = '0.00';
                    } else {
                        campoRegistro225 = parseFloat(campoRegistro225).toFixed(2);
                    }

                    var campoRegistro23 = result[i].getValue(searchLoad.columns[24]);
                    if (campoRegistro23 == '.00') {
                        campoRegistro23 = '0.00';
                    } else {
                        campoRegistro23 = parseFloat(campoRegistro23).toFixed(2);
                    }

                    var campoRegistro24 = result[i].getValue(searchLoad.columns[27]);
                    if (campoRegistro24 == '.00') {
                        campoRegistro24 = '0.00';
                    } else {
                        campoRegistro24 = parseFloat(campoRegistro24).toFixed(2);
                    }

                    var campoRegistro25 = result[i].getValue(searchLoad.columns[28]);
                    var campoRegistro26 = result[i].getValue(searchLoad.columns[29]);
                    campoRegistro26 = campoRegistro26.replace(' ', '');
                    if (campoRegistro26 != '') {
                        campoRegistro26 = parseFloat(campoRegistro26).toFixed(3);
                    }
                    var campoRegistro27 = result[i].getValue(searchLoad.columns[30]);
                    if (campoRegistro27 == '- None -') {
                        campoRegistro27 = '';
                    }
                    var campoRegistro28 = result[i].getValue(searchLoad.columns[31]);
                    if (campoRegistro28 == '- None -') {
                        campoRegistro28 = '';
                    }
                    var campoRegistro29 = result[i].getValue(searchLoad.columns[32]);
                    if (campoRegistro29 == '- None -') {
                        campoRegistro29 = '';
                    }
                    var campoRegistro30 = result[i].getValue(searchLoad.columns[33]);
                    if (campoRegistro30 == '- None -') {
                        campoRegistro30 = '';
                    }
                    var campoRegistro31 = result[i].getValue(searchLoad.columns[34]);
                    if (campoRegistro31 == '- None -') {
                        campoRegistro31 = '';
                    }
                    var campoRegistro32 = result[i].getValue(searchLoad.columns[35]);
                    if (campoRegistro32 == '- None -') {
                        campoRegistro32 = '';
                    }
                    var campoRegistro33 = result[i].getValue(searchLoad.columns[36]);
                    var campoRegistro43 = result[i].getValue(searchLoad.columns[43]);

                    var campoRegistro34 = '1'; //result.getValue(searchLoad.columns[34]);
                    if (campoRegistro43 == 'VOID' || campoRegistro43 == 'VOIDED') {
                        campoRegistro34 = '2';
                    }
                    /*if(campoRegistro06==''){
                        campoRegistro34 = '0';
                    }*/
                    stringContentReport =
                        stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                        campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                        campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                        campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                        campoRegistro16 + '|' + campoRegistro17 + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                        campoRegistro20 + '|' + campoRegistro21 + '|' + campoRegistro22 + '|' + campoRegistro225 + '|' +
                        campoRegistro23 + '|' + campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' +
                        campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' +
                        campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|\n';
                    //return true;
                };

                log.error('inicio stringContentReport', stringContentReport);

                // SEGUNDA BÚSQUEDA

                var searchLoad = search.load({
                    id: searchId2
                });
                var filters = searchLoad.filters; //reference Search.filters object to a new variable
                var filterOne = search.createFilter({ //create new filter
                    name: 'postingperiod',
                    operator: search.Operator.ANYOF,
                    values: filterPostingPeriod
                });
                filters.push(filterOne); //add the filter using .push() method

                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var filterTwo = search.createFilter({ //create new filter
                        name: 'subsidiary',
                        operator: search.Operator.ANYOF,
                        values: filterSubsidiary
                    });
                    filters.push(filterTwo); //add the filter using .push() method

                    var filterThree = search.createFilter({ //create new filter
                        name: 'formulatext',
                        formula: '{subsidiary.country}',
                        operator: search.Operator.STARTSWITH,
                        values: 'PE'
                    });
                    filters.push(filterThree); //add the filter using .push() method
                }
                //searchLoad.columns[0]
                //var searchResult = mySearch.run().getRange({start: 0,end: 100});
                var result = searchLoad.run().getRange({
                    start: filterPage2 * 1000,
                    end: filterPage2 * 1000 + 1000
                }); //.each(function(result) {
                var i2 = 0;
                for (i2; i2 < result.length; i2++) {
                    tieneInfo = '1';
                    /*log.debug({
                        title: 'myObj',
                        details: 'Registro ' + result.getValue(searchLoad.columns[0])
                    });*/
                    var campoRegistro00 = result[i2].getValue(searchLoad.columns[0]);
                    var campoRegistro01 = result[i2].getText(searchLoad.columns[1]);
                    campoRegistro01 = retornaPeriodoString(periodStartDate);
                    periodString = campoRegistro01;
                    var campoRegistro02 = result[i2].getValue(searchLoad.columns[2]);
                    var campoRegistro03 = result[i2].getValue(searchLoad.columns[3]);
                    var campoRegistro04 = result[i2].getValue(searchLoad.columns[4]);
                    var campoRegistro05 = result[i2].getValue(searchLoad.columns[5]);
                    if (campoRegistro05 == '- None -') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro06 = result[i2].getValue(searchLoad.columns[6]);
                    if (campoRegistro06 != '14') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro07 = result[i2].getValue(searchLoad.columns[7]);
                    if (campoRegistro06 == '01' || campoRegistro06 == '03' || campoRegistro06 == '04' || campoRegistro06 == '06' ||
                        campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '23' || campoRegistro06 == '25' ||
                        campoRegistro06 == '34' || campoRegistro06 == '35' || campoRegistro06 == '36' || campoRegistro06 == '48' ||
                        campoRegistro06 == '56') {
                        campoRegistro07 = corregirLongitud(campoRegistro07, "0000", -4);
                    }
                    /*WFCG - 11/02/2020*/
                    if (campoRegistro07 == '14') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro08 = result[i2].getValue(searchLoad.columns[8]);
                    if (campoRegistro06 == '01' || campoRegistro06 == '03' || campoRegistro06 == '04' || campoRegistro06 == '06' ||
                        campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '36') {
                        campoRegistro08 = corregirLongitud(campoRegistro08, "00000000", -8);
                    }
                    var campoRegistro09 = result[i2].getValue(searchLoad.columns[9]);
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    }
                    var campoRegistro10 = result[i2].getValue(searchLoad.columns[indexesForCustomerData.tipoDocumentoIdentidad]);
                    var campoRegistro11 = result[i2].getValue(searchLoad.columns[indexesForCustomerData.numeroRuc]);
                    var campoRegistro12 = result[i2].getValue(searchLoad.columns[indexesForCustomerData.nombreCompleto]);

                    var campoRegistro13 = '';
                    var campoRegistro13A = result[i2].getValue(searchLoad.columns[20]);
                    if (campoRegistro13A == '.00') {
                        campoRegistro13A = '0.00';
                    }
                    var campoRegistro13B = result[i2].getValue(searchLoad.columns[47]);
                    if (campoRegistro13B == '.00') {
                        campoRegistro13B = '0.00';
                    }
                    campoRegistro13 = parseFloat(campoRegistro13A) - parseFloat(campoRegistro13B);
                    if (campoRegistro13 == 0) {
                        campoRegistro13 = '0.00';
                    } else {
                        campoRegistro13 = parseFloat(campoRegistro13).toFixed(2);
                    }

                    var campoRegistro14 = '';
                    var campoRegistro14A = result[i2].getValue(searchLoad.columns[13]);
                    var campoRegistro14B = result[i2].getValue(searchLoad.columns[16]);
                    var campoRegistro14C = result[i2].getValue(searchLoad.columns[17]);
                    var campoRegistro14D = result[i2].getValue(searchLoad.columns[19]);
                    campoRegistro14 = parseFloat(campoRegistro14A) + parseFloat(campoRegistro14B) + parseFloat(campoRegistro14C) + parseFloat(campoRegistro14D);
                    if (campoRegistro14 == 0) {
                        campoRegistro14 = '0.00';
                    } else {
                        campoRegistro14 = parseFloat(campoRegistro14).toFixed(2);
                    }

                    var campoRegistro15 = result[i2].getValue(searchLoad.columns[45]);
                    if (campoRegistro15 == '.00') {
                        campoRegistro15 = '0.00';
                    } else {
                        campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
                    }
                    var campoRegistro16 = result[i2].getValue(searchLoad.columns[25]);
                    if (campoRegistro16 == '.00') {
                        campoRegistro16 = '0.00';
                    } else {
                        campoRegistro16 = parseFloat(campoRegistro16).toFixed(2);
                    }
                    var campoRegistro17 = result[i2].getValue(searchLoad.columns[46]);
                    if (campoRegistro17 == '.00') {
                        campoRegistro17 = '0.00';
                    } else {
                        campoRegistro17 = parseFloat(campoRegistro17).toFixed(2);
                    }

                    var campoRegistro18 = '';
                    var campoRegistro18A = result[i2].getValue(searchLoad.columns[14]);
                    //var campoRegistro18B = result[i2].getValue(searchLoad.columns[44]);
                  var campoRegistro18B = 0;
                    campoRegistro18 = parseFloat(campoRegistro18A) - parseFloat(campoRegistro18B);
                    if (campoRegistro18 == 0) {
                        campoRegistro18 = '0.00';
                    } else {
                        campoRegistro18 = parseFloat(campoRegistro18).toFixed(2);
                    }

                    var campoRegistro19 = '';
                    var campoRegistro19A = result[i2].getValue(searchLoad.columns[23]);
                    //var campoRegistro19B = result[i2].getValue(searchLoad.columns[48]);
                    var campoRegistro19B = 0;
                    campoRegistro19 = parseFloat(campoRegistro19A) - parseFloat(campoRegistro19B);
                    if (campoRegistro19 == 0) {
                        campoRegistro19 = '0.00';
                    } else {
                        campoRegistro19 = parseFloat(campoRegistro19).toFixed(2);
                    }

                    var campoRegistro20 = '0.00';
                    var campoRegistro21 = '0.00';
                    var campoRegistro22 = '0.00';
                    var campoRegistro225 = result[i2].getValue(searchLoad.columns[49]);
                    if (campoRegistro225 == '.00') {
                        campoRegistro225 = '0.00';
                    } else {
                        campoRegistro225 = parseFloat(campoRegistro225).toFixed(2);
                    }

                    var campoRegistro23 = result[i2].getValue(searchLoad.columns[24]);
                    if (campoRegistro23 == '.00') {
                        campoRegistro23 = '0.00';
                    } else {
                        campoRegistro23 = parseFloat(campoRegistro23).toFixed(2);
                    }

                    var campoRegistro24 = result[i2].getValue(searchLoad.columns[27]);
                    if (campoRegistro24 == '.00') {
                        campoRegistro24 = '0.00';
                    } else {
                        campoRegistro24 = parseFloat(campoRegistro24).toFixed(2);
                    }

                    var campoRegistro25 = result[i2].getValue(searchLoad.columns[28]);
                    var campoRegistro26 = result[i2].getValue(searchLoad.columns[29]);
                    campoRegistro26 = campoRegistro26.replace(' ', '');
                    if (campoRegistro26 != '') {
                        campoRegistro26 = parseFloat(campoRegistro26).toFixed(3);
                    }
                    var campoRegistro27 = result[i2].getValue(searchLoad.columns[30]);
                    if (campoRegistro27 == '- None -') {
                        campoRegistro27 = '';
                    }
                    var campoRegistro28 = result[i2].getValue(searchLoad.columns[31]);
                    if (campoRegistro28 == '- None -') {
                        campoRegistro28 = '';
                    }
                    var campoRegistro29 = result[i2].getValue(searchLoad.columns[32]);
                    if (campoRegistro29 == '- None -') {
                        campoRegistro29 = '';
                    }
                    var campoRegistro30 = result[i2].getValue(searchLoad.columns[33]);
                    if (campoRegistro30 == '- None -') {
                        campoRegistro30 = '';
                    }
                    var campoRegistro31 = result[i2].getValue(searchLoad.columns[34]);
                    if (campoRegistro31 == '- None -') {
                        campoRegistro31 = '';
                    }
                    var campoRegistro32 = result[i2].getValue(searchLoad.columns[35]);
                    if (campoRegistro32 == '- None -') {
                        campoRegistro32 = '';
                    }
                    var campoRegistro33 = result[i2].getValue(searchLoad.columns[36]);
                    var campoRegistro43 = result[i2].getValue(searchLoad.columns[43]);

                    var campoRegistro34 = '1'; //result.getValue(searchLoad.columns[34]);
                    if (campoRegistro43 == 'VOID' || campoRegistro43 == 'VOIDED') {
                        campoRegistro34 = '2';
                    }
                    /*if(campoRegistro06==''){
                        campoRegistro34 = '0';
                    }*/

                    log.error('incluirDocs', incluirDocs);

                    if (incluirDocs == 'T') {
                        stringContentReport =
                            stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                            campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                            campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                            campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                            campoRegistro16 + '|' + campoRegistro17 + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                            campoRegistro20 + '|' + campoRegistro21 + '|' + campoRegistro22 + '|' + campoRegistro225 + '|' +
                            campoRegistro23 + '|' + campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' +
                            campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' +
                            campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|\n';
                    } else {
                        stringContentReport =
                            stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                            campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                            campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                            campoRegistro12 + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' +
                            '0.00' + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' +
                            '0.00' + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' +
                            '0.00' + '|' + '0.00' + '|' + '0.00' + '|' + campoRegistro26 + '|' +
                            campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' +
                            campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|\n';
                    }
                    //return true;
                };

                log.error('final stringContentReport', stringContentReport);

                // FIN SEGUNDA BÚSQUEDA
                var newDate = new Date();
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '140100' + '00' + '1' + tieneInfo + '11_' + newDate.getTime();
                if (cambiaCSV) {
                    stringContentReport = stringContentReport.replace(/,/g, '');
                    stringContentReport = stringContentReport.replace(/\|/g, ',');
                }
                var fileObj = file.create({
                    name: nameReportGenerated + terminacionFile,
                    fileType: tipoFormato,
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
                if (i == 1000 || i2 == 1000) {
                    log.error('enviar incluirDocs', incluirDocs);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_14',
                        deploymentId: 'customdeploy_ns_schedule_ple_14',
                        params: {
                            custscript_ns_subsidiary_ple_14: filterSubsidiary,
                            custscript_ns_period_ple_14: filterPostingPeriod,
                            custscript_ns_page_ple_14: filterPage + 1,
                            custscript_ns_page2_ple_14: filterPage2 + 1,
                            custscript_ns_archivos_gen_ple_14: filterArchivosGen,
                            custscript_ns_formato_ple_14: filterFormat,
                            custscript_ns_id_log_3: recordIdAux,
                            custscript_ns_incluir_ple_14: incluirDocs
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                } else {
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
                        'Impuesto al consumo de las bolsas de plastico,' +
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
                        var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '140100' + '00' + '1' + tieneInfo + '11_' + fileId;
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
                            var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '140100' + '00' + '1' + tieneInfo + '11_' + correlativoFile;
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
                                    var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '140100' + '00' + '1111_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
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

                                    cuentaRegistroCreado++;
                                    /*var featureRecord = record.delete({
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
                var recipientEmail = 'soledad.galvez@nusuite.la';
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

        function retornaPeriodoString(periodStartDate) {
            var periodStartDate = format.parse({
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

        function getIndexesForCustomerData() {
            var indexes = {
                tipoDocumentoIdentidad: 10,
                numeroRuc: 11,
                nombreCompleto: 12
            };
            var hasJobsFeature = runtime.isFeatureInEffect({ feature: "JOBS" });
            log.error("hasJobsFeature", hasJobsFeature);
            if (!hasJobsFeature) return indexes;
            indexes.tipoDocumentoIdentidad = 50;
            indexes.numeroRuc = 51;
            indexes.nombreCompleto = 52;
            return indexes;
        }

        function getLegacyOrSuiteTaxSearchIds() {
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            if (suitetaxFeature) {
                return {
                    registroVentaSearch: "customsearch_ns_pe_reg_ventas_st",
                    registroVentaTTGSearch: "customsearch_ns_pe_reg_ventas_ttg_st"
                }
            } else {
                return {
                    registroVentaSearch: "customsearch_ns_pe_registro_ventas",
                    registroVentaTTGSearch: "customsearch_ns_pe_registro_ventas_ttg"
                }
            }
        }

        return {
            execute: execute
        };
    });