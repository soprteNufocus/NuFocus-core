/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config"],
    function (search, record, email, runtime, log, file, task, config) {
        function execute(context) {
            /*if (context.type >== context.InvocationType.ON_DEMAND){
                return;
            }*/
            /**/
            var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });

            var enviromentIdsJson = getLegacyOrSuiteTaxSearchIds();
            var searchId = enviromentIdsJson.searchId;
            //var searchId = 'customsearch_ns_reg_compras_8_2';
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_periodo_sire_rce_nd'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_sire_nd'
            }); //2;
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_sire_rce_nd'
            }); //2;
            filterPage = parseInt(filterPage, 10);
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_gen_sire_rce_nd'
            });
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_sire_rce_nd'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_log_sire_rce_nd'
            });
            var anexo = scriptObj.getParameter({
                name: 'custscript_ns_selectrceanexo_sire_nd'
            });

            log.debug('Params:', filterPostingPeriod + ' ' + filterSubsidiary + ' ' + filterPage + ' ' + filterArchivosGen + ' ' + filterFormat + ' ' + fileIdLog + ' ' + anexo);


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
                        custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
                    };
                } else {
                    var nameDataAux = {
                        custrecord_ns_periodo_log: filterPostingPeriod,
                        custrecord_ns_report_log: "Procesando...",
                        custrecord_ns_status_log: "Procesando...",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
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

            /*if(featureSubsidiary || featureSubsidiary == 'T'){
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum']
                });
   
                var fedIdNumb = subLookup.taxidnum;
            }else{
                var fedIdNumb = configpage.getValue('employerid');
            }*/
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            if (featureSubsidiary || featureSubsidiary == 'T') {
                if (suitetaxFeature) {
                    var subLookup = search.lookupFields({
                        type: search.Type.SUBSIDIARY,
                        id: filterSubsidiary,
                        columns: ['taxregistrationnumber']
                    });

                    var fedIdNumb = subLookup.taxregistrationnumber;
                } else {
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

                if (featureSubsidiary || featureSubsidiary == 'T') {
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

                    switch (anexo) {

                        case 'D':
                        case 'G85':
                            {
                                //1 - Periodo
                                var campoRegistro01 = result[i].getText(searchLoad.columns[0]);
                                campoRegistro01 = retornaPeriodoAAAAMM(campoRegistro01);
                                periodString = campoRegistro01;
                                //2 - CAR SUNAT
                                var campoRegistro02 = '';//result[i].getValue(searchLoad.columns[39]);
                                //3 - Fecha de emisión
                                var campoRegistro03 = result[i].getValue(searchLoad.columns[3]);
                                /*
                                if(campoRegistro03.length > 10){
                                    campoRegistro03 = campoRegistro03.substr(0,10);
                                }
                                */
                                //4 - Tipo CP/Doc.
                                var campoRegistro04 = result[i].getValue(searchLoad.columns[4]);
                                if (campoRegistro04 == '- None -') {
                                    campoRegistro04 = '';
                                }
                                //5 - Serie del CDP
                                var campoRegistro05 = result[i].getValue(searchLoad.columns[5]);
                                if (campoRegistro05 == '- None -') {
                                    campoRegistro05 = '';
                                }
                                //6 - Nro CP o Doc.
                                var campoRegistro06 = result[i].getValue(searchLoad.columns[6]);
                                if (campoRegistro06 == '- None -') {
                                    campoRegistro06 = '';
                                }
                                /*
                                if (campoRegistro06 == '14') {
                                    campoRegistro05 = '';
                                }*/
                                //7 - Val Adquisiciones
                                var campoRegistro07 = result[i].getValue(searchLoad.columns[7]);
                                if (campoRegistro07 == '.00') {
                                    campoRegistro07 = '0.00';
                                }
                                //8 - Otros
                                var campoRegistro08 = result[i].getValue(searchLoad.columns[8]);
                                if (campoRegistro08 == '.00') {
                                    campoRegistro08 = '0.00';
                                }
                                //9 - Total CP
                                var campoRegistro09 = result[i].getValue(searchLoad.columns[9]);
                                if (campoRegistro09 == '.00') {
                                    campoRegistro09 = '0.00';
                                }
                                //10 - Tipo CP CF
                                var campoRegistro10 = result[i].getValue(searchLoad.columns[10]);
                                if (campoRegistro10 == '- None -') {
                                    campoRegistro10 = '';
                                }
                                //11 - Serie CP CF
                                var campoRegistro11 = result[i].getValue(searchLoad.columns[11]);
                                if (campoRegistro11 == '- None -') {
                                    campoRegistro11 = '';
                                }
                                //12 - Año
                                var campoRegistro12 = result[i].getValue(searchLoad.columns[12]);
                                if (campoRegistro12 == '- None -') {
                                    campoRegistro12 = '';
                                }
                                //13 - Nro CP o Doc. CF
                                var campoRegistro13 = result[i].getValue(searchLoad.columns[13]);
                                if (campoRegistro13 == '- None -') {
                                    campoRegistro13 = '';
                                }
                                //14 - Monto Ret
                                var campoRegistro14 = result[i].getValue(searchLoad.columns[14]);
                                if (campoRegistro14 == '.00') {
                                    campoRegistro14 = '0.00';
                                }
                                //15 - Moneda
                                var campoRegistro15 = result[i].getValue(searchLoad.columns[15]);
                                //16 - Tipo de Cambio
                                var campoRegistro16 = result[i].getValue(searchLoad.columns[16]);
                                if (campoRegistro16 == '- None -' || campoRegistro15 == 'PEN') {
                                    campoRegistro16 = '';
                                } else if (campoRegistro16 == '.00') {
                                    campoRegistro16 = '0.000';
                                } else {
                                    campoRegistro16 = campoRegistro16.trim();
                                }

                                //17 - País
                                var campoRegistro17 = result[i].getValue(searchLoad.columns[17]);
                                //campoRegistro17 = campoRegistro17.replace(' ', '');
                                /*if (campoRegistro17 != '') {
                                    campoRegistro17 = parseFloat(campoRegistro17).toFixed(3);
                                }*/
                                //18 - Apellidos Nombres/ Razon Social del sujeto
                                var campoRegistro18 = result[i].getValue(searchLoad.columns[18]);
                                /*
                                if (campoRegistro18 == '.00') {
                                    campoRegistro18 = '0.00';
                                }*/
                                //19 - Domicilio
                                var campoRegistro19 = result[i].getValue(searchLoad.columns[19]);
                                if (campoRegistro19 == '--') {
                                    campoRegistro19 = '';
                                }
                                //campoRegistro19=campoRegistro19.replace(/^--/, '');
                                //campoRegistro19=campoRegistro19.replace(/^-/, '');
                                campoRegistro19 = campoRegistro19.replace(/-/g, ' ')
                                //log.debug('Docimicilio', campoRegistro19);

                                //20 - ID sujeto
                                var campoRegistro20 = result[i].getValue(searchLoad.columns[20]);
                                if (campoRegistro20 == '- None -') {
                                    campoRegistro20 = '';
                                }
                                /*if (campoRegistro20 == '--') {
                                    campoRegistro20 = '';
                                }*/
                                //21 - ID beneficiario
                                var campoRegistro21 = result[i].getValue(searchLoad.columns[21]);
                                if (campoRegistro21 == '- None -') {
                                    campoRegistro21 = '';
                                }
                                //22 - Apellidos Nombres/ Razon Social del beneficiario
                                var campoRegistro22 = result[i].getValue(searchLoad.columns[22]);
                                /*if (campoRegistro22 == '.00') {
                                    campoRegistro22 = '0.00';
                                }*/
                                //23 - País beneficiario
                                var campoRegistro23 = result[i].getValue(searchLoad.columns[23]);
                                /*if (campoRegistro23 == '.00') {
                                    campoRegistro23 = '0.00';
                                }*/
                                //24 - Vínculo
                                var campoRegistro24 = result[i].getValue(searchLoad.columns[24]);
                                //25 - Rta Bta
                                var campoRegistro25 = result[i].getValue(searchLoad.columns[25]);
                                if (campoRegistro25 == '.00') {
                                    campoRegistro25 = '0.00';
                                }
                                //campoRegistro25 = campoRegistro25.replace(' ', '');
                                //26 - Deduc/Costo
                                var campoRegistro26 = result[i].getValue(searchLoad.columns[26]);
                                if (campoRegistro26 == '.00') {
                                    campoRegistro26 = '0.00';
                                }
                                //27 - Rta Neta
                                var campoRegistro27 = result[i].getValue(searchLoad.columns[27]);
                                if (campoRegistro27 == '.00') {
                                    campoRegistro27 = '0.00';
                                }
                                //28 - Tasa
                                var campoRegistro28 = result[i].getValue(searchLoad.columns[28]);
                                if (campoRegistro28 == '.00') {
                                    campoRegistro28 = '0.00';
                                }
                                if (campoRegistro28 != '') {
                                    campoRegistro28 = parseFloat(campoRegistro28).toFixed(2);
                                }
                                //29 - Impto
                                var campoRegistro29 = result[i].getValue(searchLoad.columns[29]);
                                campoRegistro29 = campoRegistro29.replace('%', '');
                                campoRegistro29 = parseFloat(campoRegistro29);
                                campoRegistro29 = campoRegistro29.toFixed(2);
                                //30 - Convenio
                                var campoRegistro30 = result[i].getValue(searchLoad.columns[30]);
                                if (campoRegistro30 == '- None -') {
                                    campoRegistro30 = '';
                                }
                                /*
                                if (campoRegistro30 != '') {
                                    campoRegistro30 = parseFloat(campoRegistro30).toFixed(2);
                                }*/
                                //31 - Exon.
                                var campoRegistro31 = result[i].getValue(searchLoad.columns[31]);
                                if (campoRegistro31 == '- None -') {
                                    campoRegistro31 = '';
                                }
                                //32 - Tipo Rta
                                var campoRegistro32 = result[i].getValue(searchLoad.columns[32]);
                                if (campoRegistro32 == '- None -') {
                                    campoRegistro32 = '';
                                }
                                //33 - Mod Serv
                                var campoRegistro33 = result[i].getValue(searchLoad.columns[33]);
                                if (campoRegistro33 == '- None -') {
                                    campoRegistro33 = '';
                                }
                                //34 - Art. 76
                                var campoRegistro34 = result[i].getValue(searchLoad.columns[34]);
                                if (campoRegistro34 == '- None -') {
                                    campoRegistro34 = '';
                                }
                                //35 - CAR Orig
                                var CAR_RUC = __fixLengthCero(campoRegistro20, 11); //11
                                var CAR_TIPODOC = __fixLengthCero(campoRegistro04, 2); //(2) - (10)
                                var CAR_SERDOC = __fixLengthCero(campoRegistro05, 4); //(4) - (11)
                                var CAR_NRODOC = __fixLengthCero(campoRegistro06, 10); //(10) 
                                var campoRegistro35 = CAR_RUC.substr(-11, 11) + CAR_TIPODOC.substr(-2, 2) + CAR_SERDOC.substr(-4, 4) + CAR_NRODOC.substr(-10, 10);
                                var campoRegistro36 = result[i].getValue(searchLoad.columns[1]);
                                var campoRegistro37 = result[i].getValue(searchLoad.columns[39]);
                                //var campoRegistro35 = '';// result[i].getValue(searchLoad.columns[39]);
                                /*if (campoRegistro35 == '- None -') {
                                    campoRegistro35 = '';
                                }*/
                                //var campoRegistro36 = '0';
                                /*if(campoRegistro06=='02'||campoRegistro06=='03'||campoRegistro06=='10'||campoRegistro06=='19'||
                                    campoRegistro06=='21'||campoRegistro06=='22'||campoRegistro06=='44'||campoRegistro06=='45'||
                                    campoRegistro06=='49'||campoRegistro06=='91'||campoRegistro06=='97'||campoRegistro06=='98'){
                                    campoRegistro41 = '0';
                                }*/
                                break;
                            }
                        case 'H52':
                            {
                                //1 - Periodo
                                var campoRegistro01 = result[i].getText(searchLoad.columns[0]);
                                campoRegistro01 = retornaPeriodoAAAAMM(campoRegistro01);
                                periodString = campoRegistro01;
                                //2 - CUO SUNAT
                                var campoRegistro02 = result[i].getValue(searchLoad.columns[2]);
                                //3 - CORRELATIVO
                                var campoRegistro03 = result[i].getValue(searchLoad.columns[1]);
                                if (campoRegistro03.length > 10) {
                                    campoRegistro03 = campoRegistro03.substr(0, 10);
                                }
                                //4 - FECHA EMISION
                                var campoRegistro04 = result[i].getValue(searchLoad.columns[3]);
                                //5 - Tipo CP/Doc.
                                var campoRegistro05 = result[i].getValue(searchLoad.columns[4]);
                                //6 - Serie del CDP
                                var campoRegistro06 = result[i].getValue(searchLoad.columns[5]);
                                //7 - Nro CP o Doc.
                                var campoRegistro07 = result[i].getValue(searchLoad.columns[6]);
                                /*
                                if (campoRegistro06 == '14') {
                                    campoRegistro05 = '';
                                }*/
                                //8 - Val Adquisiciones
                                var campoRegistro08 = result[i].getValue(searchLoad.columns[7]);
                                if (campoRegistro08 == '.00') {
                                    campoRegistro08 = '0.00';
                                }
                                //9 - Otros
                                var campoRegistro09 = result[i].getValue(searchLoad.columns[8]);
                                if (campoRegistro09 == '.00') {
                                    campoRegistro09 = '0.00';
                                }
                                //10 - Total CP
                                var campoRegistro10 = result[i].getValue(searchLoad.columns[9]);
                                if (campoRegistro10 == '.00') {
                                    campoRegistro10 = '0.00';
                                }
                                //11 - Tipo CP CF
                                var campoRegistro11 = result[i].getValue(searchLoad.columns[10]);
                                if (campoRegistro11 == '- None -') {
                                    campoRegistro11 = '';
                                }
                                //12 - Serie CP CF
                                var campoRegistro12 = result[i].getValue(searchLoad.columns[11]);
                                if (campoRegistro12 == '- None -') {
                                    campoRegistro12 = '';
                                }
                                //13 - Año
                                var campoRegistro13 = result[i].getValue(searchLoad.columns[12]);
                                if (campoRegistro13 == '- None -') {
                                    campoRegistro13 = '';
                                }
                                //14 - Nro CP o Doc. CF
                                var campoRegistro14 = result[i].getValue(searchLoad.columns[13]);
                                if (campoRegistro14 == '- None -') {
                                    campoRegistro14 = '';
                                }
                                //15 - Monto Ret
                                var campoRegistro15 = result[i].getValue(searchLoad.columns[14]);
                                if (campoRegistro15 == '.00') {
                                    campoRegistro15 = '0.00';
                                }
                                //16 - Moneda
                                var campoRegistro16 = result[i].getValue(searchLoad.columns[15]);

                                //17 - Tipo de Cambio
                                var campoRegistro17 = result[i].getValue(searchLoad.columns[16]);
                                /*if (campoRegistro17 == '.00') {
                                    campoRegistro17 = '0.00';
                                }
                                if (campoRegistro16=='PEN')
                                    campoRegistro17='';*/
                                if (campoRegistro17 == '- None -' || campoRegistro16 == 'PEN') {
                                    campoRegistro17 = '';
                                } else if (campoRegistro17 == '.00') {
                                    campoRegistro17 = '0.000';
                                } else {
                                    campoRegistro17 = campoRegistro17.trim();
                                }

                                //18 - País
                                var campoRegistro18 = result[i].getValue(searchLoad.columns[17]);
                                //campoRegistro17 = campoRegistro17.replace(' ', '');
                                /*if (campoRegistro17 != '') {
                                    campoRegistro17 = parseFloat(campoRegistro17).toFixed(3);
                                }*/

                                //19 - Apellidos Nombres/ Razon Social del sujeto
                                var campoRegistro19 = result[i].getValue(searchLoad.columns[18]);
                                /*
                                if (campoRegistro18 == '.00') {
                                    campoRegistro18 = '0.00';
                                }*/
                                //20 - Domicilio
                                var campoRegistro20 = result[i].getValue(searchLoad.columns[19]);
                                if (campoRegistro20 == '--') {
                                    campoRegistro20 = '';
                                }

                                //campoRegistro20=campoRegistro20.replace(/^--/, '');
                                //campoRegistro20=campoRegistro20.replace(/^-/, '');
                                campoRegistro20 = campoRegistro20.replace(/-/g, ' ')


                                //21 - ID sujeto
                                var campoRegistro21 = result[i].getValue(searchLoad.columns[20]);
                                /*if (campoRegistro20 == '--') {
                                    campoRegistro20 = '';
                                }*/

                                //22 - ID beneficiario
                                var campoRegistro22 = result[i].getValue(searchLoad.columns[21]);
                                /*if (campoRegistro21 == '.00') {
                                    campoRegistro21 = '0.00';
                                }*/

                                //23 - Apellidos Nombres/ Razon Social del beneficiario
                                var campoRegistro23 = result[i].getValue(searchLoad.columns[22]);
                                /*if (campoRegistro22 == '.00') {
                                    campoRegistro22 = '0.00';
                                }*/

                                //24 - País beneficiario
                                var campoRegistro24 = result[i].getValue(searchLoad.columns[23]);
                                /*if (campoRegistro23 == '.00') {
                                    campoRegistro23 = '0.00';
                                }*/

                                //25 - Vínculo
                                var campoRegistro25 = result[i].getValue(searchLoad.columns[24]);

                                //26 - Rta Bta
                                var campoRegistro26 = result[i].getValue(searchLoad.columns[25]);
                                if (campoRegistro26 == '.00') {
                                    campoRegistro26 = '0.00';
                                }
                                //campoRegistro25 = campoRegistro25.replace(' ', '');

                                //27 - Deduc/Costo
                                var campoRegistro27 = result[i].getValue(searchLoad.columns[26]);
                                if (campoRegistro27 == '.00') {
                                    campoRegistro27 = '0.00';
                                }

                                //28 - Rta Neta
                                var campoRegistro28 = result[i].getValue(searchLoad.columns[27]);
                                if (campoRegistro28 == '.00') {
                                    campoRegistro28 = '0.00';
                                }

                                //29 - Tasa
                                var campoRegistro29 = result[i].getValue(searchLoad.columns[28]);
                                if (campoRegistro29 == '.00') {
                                    campoRegistro29 = '0.00';
                                }
                                if (campoRegistro29 != '') {
                                    campoRegistro29 = parseFloat(campoRegistro29).toFixed(2);
                                }

                                //30 - Impto
                                var campoRegistro30 = result[i].getValue(searchLoad.columns[29]);
                                campoRegistro30 = campoRegistro30.replace('%', '');
                                campoRegistro30 = parseFloat(campoRegistro30);
                                campoRegistro30 = campoRegistro30.toFixed(2);

                                //31 - Convenio
                                var campoRegistro31 = result[i].getValue(searchLoad.columns[30]);
                                /*if (campoRegistro30 == '.00') {
                                    campoRegistro30 = '0.00';
                                }
                                if (campoRegistro30 != '') {
                                    campoRegistro30 = parseFloat(campoRegistro30).toFixed(2);
                                }*/

                                //32 - Exon.
                                var campoRegistro32 = result[i].getValue(searchLoad.columns[31]);
                                if (campoRegistro32 == '- None -') {
                                    campoRegistro32 = '';
                                }

                                //33 - Tipo Rta
                                var campoRegistro33 = result[i].getValue(searchLoad.columns[32]);
                                if (campoRegistro33 == '- None -') {
                                    campoRegistro33 = '';
                                }

                                //34 - Mod Serv
                                var campoRegistro34 = result[i].getValue(searchLoad.columns[33]);
                                if (campoRegistro34 == '- None -') {
                                    campoRegistro34 = '';
                                }

                                //35 - Art. 76
                                var campoRegistro35 = result[i].getValue(searchLoad.columns[34]);
                                if (campoRegistro35 == '- None -') {
                                    campoRegistro35 = '';
                                }

                                //36 - ESTADO QUE IDENTIFICA OPORTUNUDAD
                                var campoRegistro36 = result[i].getValue(searchLoad.columns[1]);
                                var campoRegistro37 = result[i].getValue(searchLoad.columns[39]); 
                                /*if(campoRegistro06=='02'||campoRegistro06=='03'||campoRegistro06=='10'||campoRegistro06=='19'||
                                    campoRegistro06=='21'||campoRegistro06=='22'||campoRegistro06=='44'||campoRegistro06=='45'||
                                    campoRegistro06=='49'||campoRegistro06=='91'||campoRegistro06=='97'||campoRegistro06=='98'){
                                    campoRegistro41 = '0';
                                }*/
                                break;
                            }
                    }

                    switch (anexo) {
                        case 'D':
                            {
                                campoRegistro35 = '';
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
                                    campoRegistro36 + '|' + campoRegistro37 + '|\n';
                                break;
                            }
                        case 'G85':
                            {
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
                                    campoRegistro36 + '|' + campoRegistro37 + '|\n';
                                break;
                            }
                        case 'H52':
                            {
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
                                    campoRegistro36 + '|' + campoRegistro37 + '|\n';
                                break;
                            }
                    }

                    //return true;
                };

                //NOMBRES DE ARCHIVO SEGUN ANEXO
                //CONSTANTES
                var codigoLibro = '080500';
                var codigoOportunidad = '0';
                var indicadorOperaciones = '1';
                var indicadorInformacion = tieneInfo;
                if (stringContentReport.length > 0)
                    indicadorInformacion = '1';
                var indicadorMoneda = '1'
                var indicadorLibroElecronicoGeneradoSire = '2';
                var correlativo = '';

                switch (anexo) {
                    case 'D':
                        {
                            codigoOportunidad = '00';
                            //var nameReportGenerated = 'LE' + NroRuc + periodString + '00' + codigoLibro + codigoOportunidad + indicadorOperaciones + indicadorInformacion + indicadorMoneda + indicadorLibroElecronicoGeneradoSire + '_' + filterPage;
                            break;
                        }
                    case 'G85':
                        {
                            codigoOportunidad = '03';
                            correlativo = '01';
                            break;
                        }
                    case 'H52':
                        {
                            codigoOportunidad = '04';
                            correlativo = '01';
                            break;
                        }

                };


                //var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1111' + '_' + filterPage;
                var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + codigoLibro + codigoOportunidad + indicadorOperaciones + indicadorInformacion + indicadorMoneda + indicadorLibroElecronicoGeneradoSire + correlativo + '_' + filterPage;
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
                    details: 'FINALIZANDO SCHEDULED COMPRAS, FILE GENERADO ' + fileId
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
                        scriptId: 'customscript_ns_sched_sire_rce_nd',
                        deploymentId: 'customdeploy_ns_sched_sire_rce_nd',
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
                    switch (anexo) {
                        case 'D':
                        case 'G85':
                            {
                                var cabeceraCSV = 'Periodo,' +
                                    'Car,' +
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
                                    'Car,\n';
                                break;
                            }
                        case 'H52':
                            {
                                var cabeceraCSV = 'Periodo,' +
                                    'CUO,' +
                                    'Nro. Correlativo,' +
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
                                    'Estado Oportunidad,\n';
                                break;
                            }
                    }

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
                        //var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1' + tieneInfo + '11_' + filterArchivosGen;
                        var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + codigoLibro + codigoOportunidad + indicadorOperaciones + indicadorInformacion + indicadorMoneda + indicadorLibroElecronicoGeneradoSire + correlativo + '_' + filterArchivosGen;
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
                                custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
                            };
                        } else {
                            var nameData = {
                                custrecord_ns_periodo_log: filterPostingPeriod,
                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                custrecord_ns_status_log: 'Generated',
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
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
                            //var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1' + tieneInfo + '11_' + correlativoFile;
                            var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + codigoLibro + codigoOportunidad + indicadorOperaciones + indicadorInformacion + indicadorMoneda + indicadorLibroElecronicoGeneradoSire + correlativo + '_' + correlativoFile;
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
                            if (featureSubsidiary || featureSubsidiary == 'T') {
                                var nameData = {
                                    custrecord_ns_subsidiary_log: filterSubsidiary,
                                    custrecord_ns_periodo_log: filterPostingPeriod,
                                    custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                    custrecord_ns_status_log: 'Generated',
                                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                    custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
                                };
                            } else {
                                var nameData = {
                                    custrecord_ns_periodo_log: filterPostingPeriod,
                                    custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                    custrecord_ns_status_log: 'Generated',
                                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                    custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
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
                                    //var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '080200' + '00' + '1' + tieneInfo + '11_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                    var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + codigoLibro + codigoOportunidad + indicadorOperaciones + indicadorInformacion + indicadorMoneda + indicadorLibroElecronicoGeneradoSire + correlativo + '_' + cuentaRegistroCreado;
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
                                    if (featureSubsidiary || featureSubsidiary == 'T') {
                                        var nameData = {
                                            custrecord_ns_subsidiary_log: filterSubsidiary,
                                            custrecord_ns_periodo_log: filterPostingPeriod,
                                            custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                            custrecord_ns_status_log: 'Generated',
                                            custrecord_ns_file_cabinet_log: fileAux.url,
                                            custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
                                        };
                                    } else {
                                        var nameData = {
                                            custrecord_ns_periodo_log: filterPostingPeriod,
                                            custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                            custrecord_ns_status_log: 'Generated',
                                            custrecord_ns_file_cabinet_log: fileAux.url,
                                            custrecord_ns_book_log: "Sire - Registro de Compras - Anexo " + anexo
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
                var recipientEmail = 'rlopez@procontsys.com';// 'wfcg.only30@gmail.com';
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

        function __fixLengthCero(valorCampo, longitud) {
            var getvalorCampo = String(valorCampo);
            var resultado = ''
            if (valorCampo == '' || valorCampo == null || valorCampo == 'null') {
                for (var i = 0; i < longitud; i++) {
                    resultado = resultado + '0'
                }
            } else {
                for (var i = 0; i < (longitud - getvalorCampo.length); i++) {
                    resultado = resultado + '0'
                }
                resultado = resultado + getvalorCampo
            }
            return resultado;
        }

        function retornaPeriodoAAAAMM(campoRegistro01) {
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
                campoRegistro01 = valorAnio + valorMes;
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