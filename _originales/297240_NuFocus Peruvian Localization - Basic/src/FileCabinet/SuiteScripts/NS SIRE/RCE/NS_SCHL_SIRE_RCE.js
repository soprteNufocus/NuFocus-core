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

            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            var enviromentIdsJson = getLegacyOrSuiteTaxSearchIds();
            var searchId = enviromentIdsJson.searchId;
            var scriptObj = runtime.getCurrentScript();
            log.debug('ScriptId', searchId);
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_periodo_sire_rce'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_sire_'
            }); //2;
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_sire_rce1'
            }); //2;
            filterPage = parseInt(filterPage, 10);
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_gen_sire'
            });
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_sire_rce1'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_log_sire_rce'
            });
            var incluirBoletaventa = scriptObj.getParameter({
                name: 'custscript_ns_inc_bol_venta_sire'
            });
            var incluirRRHH = scriptObj.getParameter({
                name: 'custscript_ns_inc_rrhh_sire_rce'
            });
            var anexo = scriptObj.getParameter({
                name: 'custscript_ns_selectRCEAnexo_sire_rce'
            });

            var json = {
                "filterPostingPeriod": filterPostingPeriod,
                "filterSubsidiary": filterSubsidiary,
                "filterPage": filterPage,
                "filterArchivosGen": filterArchivosGen,
                "filterFormat": filterFormat,
                "fileIdLog": fileIdLog,
                "incluirBoletaventa": incluirBoletaventa,
                "incluirRRHH": incluirRRHH,
                "anexo": anexo
            }
            log.debug("json", json);

            //log.debug('Params:', filterPostingPeriod + ' ' + filterSubsidiary + ' ' + filterPage + ' ' + filterArchivosGen + ' ' + filterFormat + ' ' + fileIdLog + ' ' + incluirBoletaventa + ' ' + incluirRRHH + ' ' + anexo );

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
                        custrecord_ns_book_log: "SIRE - Registro de Compras - Anexo " + anexo
                    };
                } else {
                    var nameDataAux = {
                        custrecord_ns_periodo_log: filterPostingPeriod,
                        custrecord_ns_report_log: "Procesando...",
                        custrecord_ns_status_log: "Procesando...",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: "SIRE - Registro de Compras - Anexo " + anexo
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

            var corteRegistros = 25;
            /*if (featureSubsidiary || featureSubsidiary == 'T') {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum']
                });
   
                var fedIdNumb = subLookup.taxidnum;
            } else {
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
                        columns: ['taxregistrationnumber', 'legalname', 'currency']
                    });

                    var fedIdNumb = subLookup.taxregistrationnumber;
                    subsidi = subLookup.legalname;
                    NroRuc = fedIdNumb;
                    currencyId = subLookup.currency;
                } else {
                    var subLookup = search.lookupFields({
                        type: search.Type.SUBSIDIARY,
                        id: filterSubsidiary,
                        columns: ['taxidnum', 'legalname', 'currency']
                    });
                    var fedIdNumb = subLookup.taxidnum;
                    subsidi = subLookup.legalname;
                    NroRuc = fedIdNumb;
                    currencyId = subLookup.currency;
                }
            } else {
                var fedIdNumb = configpage.getValue('employerid');
                currencyId = configpage.getValue('currency');
                NroRuc = configpage.getValue('federalidnumber');
                subsidi = configpage.getValue('legalname');
            }

            //log.debug('Datos Subsidiaria: ' + subsidi + ' - ' + fedIdNumb);

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname']
            });

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223

            try {
                log.debug({
                    title: 'myObj',
                    details: 'INICIANDO SCHEDULED COMPRAS ' + fedIdNumb
                });
                //var cuentaRegistro = 0 ;
                var searchLoad = search.load({
                    id: searchId
                });
                log.debug('Search loaded', searchLoad.id);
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

                if (anexo == 'E') {
                    //OBTENER EL ID DE LA MONEDA
                    var currencyCode = 'USD'; // Cambia esto al código de moneda que estás buscando

                    var currencySearch = search.create({
                        type: search.Type.CURRENCY,
                        filters: [
                            search.createFilter({
                                name: 'symbol',
                                operator: search.Operator.IS,
                                values: currencyCode
                            })
                        ],
                        columns: ['internalid']
                    });

                    var currencyResult = currencySearch.run().getRange({
                        start: 0,
                        end: 1
                    });

                    var currencyId = 0;

                    if (currencyResult.length > 0) {
                        currencyId = currencyResult[0].getValue('internalid');
                    }
                    log.debug('CurrencyID', currencyId);
                    if (currencyId != 0) {

                        // Agrega un filtro utilizando el campo 'currency'
                        var currencyFilter = search.createFilter({
                            name: 'currency',
                            operator: search.Operator.IS,
                            values: currencyId
                        });
                        filters.push(currencyFilter); // Agrega el filtro usando el método .push()
                    }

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

                    //log.debug('Search result', result.length);

                    switch (anexo) {

                        case 'H51':
                        case 'H53':
                            {
                                //1 - PERIODO
                                var campoRegistro01 = result[i].getText(searchLoad.columns[0]);
                                campoRegistro01 = retornaPeriodoString(campoRegistro01);
                                periodString = campoRegistro01;
                                //2 - CUO
                                var campoRegistro02 = result[i].getValue(searchLoad.columns[2]);
                                //3 - NRO CORRELATIVO
                                var campoRegistro03 = result[i].getValue(searchLoad.columns[1]);

                                if (campoRegistro03.length > 10) {
                                    campoRegistro03 = campoRegistro03.substr(0, 10);
                                }

                                //4 - FECHA EMISION
                                var campoRegistro04 = result[i].getValue(searchLoad.columns[3]);

                                var yearDateInit = campoRegistro01.substr(0, 4); //20200100
                                yearDateInit = parseInt(yearDateInit, 10)
                                var monthDateInit = campoRegistro01.substr(4, 2);
                                monthDateInit = parseInt(monthDateInit, 10)

                                var yearDateTran = campoRegistro04.substr(6, 10); //01/01/2020
                                yearDateTran = parseInt(yearDateTran, 10)
                                var monthDateTran = campoRegistro04.substr(3, 5);
                                monthDateTran = parseInt(monthDateTran, 10)
                                var beforeDate = false;

                                /*log.debug({
                                    title: 'DATOS FECHAS',
                                    details: 'yearDateTran: ' + yearDateTran + '. yearDateInit: ' + yearDateInit + '. monthDateTran: ' +monthDateTran + '. monthDateInit: ' + monthDateInit
                                });*/

                                if ((yearDateTran < yearDateInit) || (yearDateTran == yearDateInit && monthDateTran < monthDateInit)) {
                                    beforeDate = true;
                                }

                                //5 - FECHA VENCIMIENTO
                                var campoRegistro05 = result[i].getValue(searchLoad.columns[4]);

                                //6 - TIPO COMPROBANTE
                                var campoRegistro06 = result[i].getValue(searchLoad.columns[5]);
                                /*if (campoRegistro06 != '14') {
                                    campoRegistro05 = '';
                                }*/
                                var campoRegistro07 = result[i].getValue(searchLoad.columns[6]);
                                if (campoRegistro06 == '01' || campoRegistro06 == '02' || campoRegistro06 == '03' || campoRegistro06 == '04' ||
                                    campoRegistro06 == '06' || campoRegistro06 == '07' || campoRegistro06 == '08' || campoRegistro06 == '10' ||
                                    campoRegistro06 == '22' || campoRegistro06 == '23' || campoRegistro06 == '25' || campoRegistro06 == '34' ||
                                    campoRegistro06 == '35' || campoRegistro06 == '36' || campoRegistro06 == '46' || campoRegistro06 == '48' ||
                                    campoRegistro06 == '56' || campoRegistro06 == '89') {
                                    campoRegistro07 = corregirLongitud(campoRegistro07, "0000", -4);
                                }
                                if (campoRegistro06 == '46') {
                                    campoRegistro07 = corregirLongitud(campoRegistro07, "00000", -5);
                                }
                                var campoRegistro08 = result[i].getValue(searchLoad.columns[7]);
                                if (campoRegistro08 == '- None -') {
                                    campoRegistro08 = '';
                                }

                                var campoRegistro09 = result[i].getValue(searchLoad.columns[8]);
                                if (campoRegistro09 == '- None -') {
                                    campoRegistro09 = '';
                                }
                                campoRegistro09 = quitarCerosIzquierda(campoRegistro09);
                                /*if (campoRegistro06 == '01' || campoRegistro06 == '03' || campoRegistro06 == '04' || campoRegistro06 == '06' ||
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
                                }*/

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

                                var campoRegistro215 = result[i].getValue(searchLoad.columns[44]);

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
                                if (campoRegistro25 != '') {
                                    campoRegistro25 = parseFloat(campoRegistro25).toFixed(3);
                                }
                                var campoRegistro26 = result[i].getValue(searchLoad.columns[25]);
                                if (campoRegistro26 == '- None -') {
                                    campoRegistro26 = '';
                                }
                                var campoRegistro27 = result[i].getValue(searchLoad.columns[26]);
                                if (campoRegistro27 == '- None -') {
                                    campoRegistro27 = '';
                                }
                                var campoRegistro28 = result[i].getValue(searchLoad.columns[27]);
                                if (campoRegistro28 == '- None -') {
                                    campoRegistro28 = '';
                                }
                                if (campoRegistro27 == '01' || campoRegistro27 == '02' || campoRegistro27 == '03' || campoRegistro27 == '04' ||
                                    campoRegistro27 == '06' || campoRegistro27 == '07' || campoRegistro27 == '08' || campoRegistro27 == '10' ||
                                    campoRegistro27 == '22' || campoRegistro27 == '23' || campoRegistro27 == '25' || campoRegistro27 == '34' ||
                                    campoRegistro27 == '35' || campoRegistro27 == '36' || campoRegistro27 == '46' || campoRegistro27 == '48' ||
                                    campoRegistro27 == '56' || campoRegistro27 == '89') {
                                    campoRegistro28 = corregirLongitud(campoRegistro28, "0000", -4);
                                }
                                if (campoRegistro27 == '46') {
                                    campoRegistro28 = corregirLongitud(campoRegistro28, "00000", -5);
                                }
                                var campoRegistro29 = result[i].getValue(searchLoad.columns[28]);
                                if (campoRegistro29 == '- None -') {
                                    campoRegistro29 = '';
                                }
                                if (campoRegistro27 == '50' || campoRegistro27 == '52') {
                                    campoRegistro29 = '';
                                }
                                var campoRegistro30 = result[i].getValue(searchLoad.columns[29]);
                                if (campoRegistro30 == '- None -') {
                                    campoRegistro30 = '';
                                }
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
                                var campoRegistro42 = result[i].getValue(searchLoad.columns[1]);
                                var campoRegistro43 = result[i].getValue(searchLoad.columns[51]);

                                if (beforeDate) {
                                    if ((Number(campoRegistro14) + Number(campoRegistro16)) != 0) {
                                        // Si da credito fiscal
                                        campoRegistro41 = '6';
                                    } else {
                                        //  No da credito fiscal
                                        campoRegistro41 = '0';
                                    }

                                } else {
                                    if ((Number(campoRegistro14) + Number(campoRegistro16)) != 0) {
                                        // Si da credito fiscal
                                        campoRegistro41 = '1';
                                    } else {
                                        //  No da credito fiscal
                                        campoRegistro41 = '0';
                                    }
                                }
                                if (campoRegistro06 == '02' || campoRegistro06 == '03' || campoRegistro06 == '10' || campoRegistro06 == '19' ||
                                    campoRegistro06 == '21' || campoRegistro06 == '22' || campoRegistro06 == '44' || campoRegistro06 == '45' ||
                                    campoRegistro06 == '49' || campoRegistro06 == '91' || campoRegistro06 == '97' || campoRegistro06 == '98') {
                                    campoRegistro41 = '0'
                                }


                                break;
                            }
                        case 'E':
                            {
                                /*//SOLO MONEDA DOLAR 'USD'
                                var codigoMoneda = result[i].getValue(searchLoad.columns[23]);
                                if (codigoMoneda=='USD')
                                {
                                    log.debug('MONEDA1:', codigoMoneda);*/
                                //(01) Periodo
                                var campoRegistro01 = result[i].getText(searchLoad.columns[0]);
                                campoRegistro01 = retornaPeriodoString(campoRegistro01);
                                periodString = campoRegistro01;

                                //(02) Fecha de emisión del comprobante de pago o documento
                                var campoRegistro02 = result[i].getValue(searchLoad.columns[3]);

                                //(03) Código de la Moneda
                                var campoRegistro03 = result[i].getValue(searchLoad.columns[23]);

                                //(04) Tipo de cambio Soles
                                var campoRegistro04 = result[i].getValue(searchLoad.columns[24]);
                                if (campoRegistro04 == '- None -') {
                                    campoRegistro04 = '';
                                }

                                //(05) Tipo Cambio Dolares
                                var campoRegistro05 = '';
                                //}
                                var campoRegistro42 = result[i].getValue(searchLoad.columns[1]);
                                var campoRegistro43 = result[i].getValue(searchLoad.columns[51]);
                                break;
                            }
                        default:
                            {
                                //(01) RUC del Generador o del sujeto obligado a llevar el Registro de Compras
                                var campoRegistro01 = fedIdNumb;
                                //(02) Apellidos y nombres, denominación o razón social, del generador o del sujeto obligado a llevar el Registro de Compras
                                var campoRegistro02 = subsidi;
                                //(03) Periodo
                                var campoRegistro03 = result[i].getText(searchLoad.columns[0]);
                                campoRegistro03 = retornaPeriodoString(campoRegistro03);
                                periodString = campoRegistro03;
                                //QUITAR 2 CARACTERES FINALES
                                campoRegistro03 = campoRegistro03.substring(0, 6);

                                //(04) Código de Anotación de Registro (CAR). Se estructura de acuerdo a la tabla 7 del Anexo 1 (15)
                                //******AGREGAR A SEARCH (AGREGADO - CAR (45 / 49 - expense))
                                //log.debug('fila: ' + i + ' antes de campo 45');
                                var campoRegistro04 = result[i].getValue(searchLoad.columns[45]);
                                if (campoRegistro04 == '- None -') {
                                    campoRegistro04 = '';
                                }
                                //(05) Fecha de emisión del comprobante de pago o documento
                                var campoRegistro05 = result[i].getValue(searchLoad.columns[3]);

                                //(06) Fecha de vencimiento o fecha de pago en los casos de servicios de suministros de energía electríca, agua potable y servicios telefónicos, telex y telegráficos, 
                                //lo que ocurra primero. Fecha de pago del impuesto retenido por liquidaciones de compra. Fecha de pago del impuesto que grave la importación de bienes, 
                                //utilización de servicios prestados por no domiciliados o la adquisición de intangibles provenientes del exterior, cuando corresponda, (6)
                                var campoRegistro06 = result[i].getValue(searchLoad.columns[4]);

                                //(07) Tipo de comprobante de pago o documento, de acuerdo con la codificación que apruebe la SUNAT.
                                // No permite los tipos de comprobantes o documentos "91", "97" y "98"de la "tabla 11" del Anexo N° 1.
                                var campoRegistro07 = result[i].getValue(searchLoad.columns[5]);
                                //log.debug('Tipo Comp', campoRegistro07);

                                /*
                                var yearDateInit = campoRegistro01.substr(0, 4); //20200100
                                yearDateInit = parseInt(yearDateInit, 10)
                                var monthDateInit = campoRegistro01.substr(4, 2);
                                monthDateInit = parseInt(monthDateInit, 10)
    
                                var yearDateTran = campoRegistro04.substr(6, 10); //01/01/2020
                                yearDateTran = parseInt(yearDateTran, 10)
                                var monthDateTran = campoRegistro04.substr(3, 5);
                                monthDateTran = parseInt(monthDateTran, 10)
                                var beforeDate = false;
                                */

                                /*log.debug({
                                    title: 'DATOS FECHAS',
                                    details: 'yearDateTran: ' + yearDateTran + '. yearDateInit: ' + yearDateInit + '. monthDateTran: ' +monthDateTran + '. monthDateInit: ' + monthDateInit
                                });*/
                                /*                        
                                if ((yearDateTran < yearDateInit) || (yearDateTran == yearDateInit && monthDateTran < monthDateInit)) {
                                    beforeDate = true;
                                }
                                */

                                //(08) Número de serie del comprobante de pago o documento o número de serie de la máquina registradora. 
                                //En los casos de la Declaración Aduanera de Mercancía (DAM) o de la Declaración Simplificada de Importación (DSI) Liquidación de Cobranza, 
                                //se consignará el código de la dependencia Aduanera y en el caso formulario se consignará el número de  formulario.
                                var campoRegistro08 = result[i].getValue(searchLoad.columns[6]);
                                if (campoRegistro07 == '01' || campoRegistro07 == '02' || campoRegistro07 == '03' || campoRegistro07 == '04' ||
                                    campoRegistro07 == '06' || campoRegistro07 == '07' || campoRegistro07 == '08' || campoRegistro07 == '10' ||
                                    campoRegistro07 == '22' || campoRegistro07 == '23' || campoRegistro07 == '25' || campoRegistro07 == '34' ||
                                    campoRegistro07 == '35' || campoRegistro07 == '36' || campoRegistro07 == '48' ||
                                    campoRegistro07 == '56' || campoRegistro07 == '89') {
                                    campoRegistro08 = corregirLongitud(campoRegistro08, "0000", -4);
                                }
                                if (campoRegistro07 == '46') {
                                    campoRegistro08 = corregirLongitud(campoRegistro08, "00000", -5);
                                }
                                //(09) Año de emisión de la (DAM) o DSI o Liquidación de Cobranza
                                var campoRegistro09 = result[i].getValue(searchLoad.columns[7]);
                                if (campoRegistro09 == '- None -') {
                                    campoRegistro09 = '';
                                }

                                /*
                                if (campoRegistro07 != '14') {
                                    campoRegistro04 = '';
                                }
                                */
                                //(10) Número del comprobante de pago o documento o número de orden del formulario físico o virtual donde conste el pago del impuesto, tratándose de liquidaciones de compra o de utilización de servicios prestados por no domiciliados u otros, número de la DAM, de la DSI, de la Liquidación de cobranza u otros documentos emitidos por SUNAT que acrediten el crédito fiscal en la importación de bienes.
                                //En caso de optar por anotar el importe total de las operaciones diarias que no otorguen derecho a crédito fiscal en forma consolidada, registrar el número inicial. (9)"
                                var campoRegistro10 = result[i].getValue(searchLoad.columns[8]);
                                campoRegistro10 = quitarCerosIzquierda(campoRegistro10);

                                /* if (campoRegistro07 == '01' || campoRegistro07 == '03' || campoRegistro07 == '04' || campoRegistro07 == '06' ||
                                    campoRegistro07 == '07' || campoRegistro07 == '08' || campoRegistro07 == '36') {
                                    campoRegistro10 = corregirLongitud(campoRegistro10, "00000000", -8)
                                }
                                if (campoRegistro07 == '02' || campoRegistro07 == '23' || campoRegistro07 == '25') {
                                    campoRegistro10 = corregirLongitud(campoRegistro10, "0000000", -7)
                                }
                                if (campoRegistro07 == '05') {
                                    campoRegistro10 = corregirLongitud(campoRegistro10, "00000000000", -11)
                                }
                                if (campoRegistro07 == '10' || campoRegistro07 == '12' || campoRegistro07 == '13' || campoRegistro07 == '14' ||
                                    campoRegistro07 == '15' || campoRegistro07 == '16' || campoRegistro07 == '17' || campoRegistro07 == '18' ||
                                    campoRegistro07 == '19' || campoRegistro07 == '21' || campoRegistro07 == '22' || campoRegistro07 == '24') {
                                    campoRegistro10 = corregirLongitud(campoRegistro10, "00000000000000000000", -20)
                                } */

                                //(11) En caso de optar por anotar el importe total de las operaciones diarias que no otorguen derecho a crédito fiscal en forma consolidada, registrar el número final (9)
                                var campoRegistro11 = result[i].getValue(searchLoad.columns[9]);

                                //(12) Tipo de Documento de Identidad del proveedor o del Operador o del Partícipe (11)
                                var campoRegistro12 = result[i].getValue(searchLoad.columns[10]);
                                if (campoRegistro12 == '- None -') {
                                    campoRegistro12 = '';
                                }

                                //(13) Número de RUC o Documento de Identidad del proveedor o número de RUC del Operador o Partícpe (11)
                                var campoRegistro13 = result[i].getValue(searchLoad.columns[11]);
                                if (campoRegistro13 == '- None -') {
                                    campoRegistro13 = '';
                                }


                                //(14) Apellidos y nombres, denominación o razón social del proveedor o del Operador o del Partícipe. En caso de personas naturales se debe consignar los datos en el siguiente orden: apellido paterno, apellido materno y nombre completo. (11)
                                var campoRegistro14 = result[i].getValue(searchLoad.columns[12]);
                                if (campoRegistro14 == '- None -') {
                                    campoRegistro14 = '';
                                }
                                //(15) Base imponible de las adquisiciones gravadas que dan derecho a crédito fiscal y/o saldo a favor por exportación, destinadas exclusivamente a operaciones gravadas y/o de exportación (3) y (5)
                                var campoRegistro15 = result[i].getValue(searchLoad.columns[13]);
                                if (campoRegistro15 == '- None -') {
                                    campoRegistro15 = '';
                                }
                                //(16) Monto del Impuesto General a las Ventas y/o Impuesto de Promoción Municipal, de las adquisiciones destinadas exclusivamente a operaciones gravadas y/o de exportación (3), (5) y (6)
                                var campoRegistro16 = result[i].getValue(searchLoad.columns[14]);
                                if (campoRegistro16 == '- None -') {
                                    campoRegistro16 = '';
                                }
                                //(17) Base imponible de las adquisiciones gravadas que dan derecho a crédito fiscal y/o saldo a favor por exportación, destinadas a operaciones gravadas y/o de exportación y a operaciones no gravadas (3) y (5)
                                var campoRegistro17 = result[i].getValue(searchLoad.columns[15]);
                                if (campoRegistro17 == '- None -') {
                                    campoRegistro17 = '';
                                }
                                //(18) "Monto del Impuesto General a las Ventas y/o Impuesto de Promoción Municipal, de las adquisiciones destinadas a  operaciones gravadas y/o de exportación y a operaciones no gravadas (3), (5) y
                                var campoRegistro18 = result[i].getValue(searchLoad.columns[16]);
                                if (campoRegistro18 == '.00') {
                                    campoRegistro18 = '0.00';
                                }
                                //(19) Base imponible de las adquisiciones gravadas que no dan derecho a crédito fiscal y/o saldo a favor por exportación, por no estar destinadas  a  operaciones gravadas y/o de exportación. (3) y (5)
                                var campoRegistro19 = result[i].getValue(searchLoad.columns[17]);
                                if (campoRegistro19 == '.00') {
                                    campoRegistro19 = '0.00';
                                }
                                //(20) Monto del Impuesto General a las Ventas y/o Impuesto de Promoción Municipal de las adquisiciones gravadas no destinadas a operaciones gravadas y/o de exportación. (3) y (5)
                                var campoRegistro20 = result[i].getValue(searchLoad.columns[18]);
                                if (campoRegistro20 == '.00') {
                                    campoRegistro20 = '0.00';
                                }
                                //(21) Valor de las adquisiciones no gravadas (3)
                                var campoRegistro21 = result[i].getValue(searchLoad.columns[19]);
                                if (campoRegistro21 == '.00') {
                                    campoRegistro21 = '0.00';
                                }
                                //(22) Monto del Impuesto Selectivo al Consumo, en los casos en que el sujeto pueda utilizarlo como deducción. (3) y (5)
                                var campoRegistro22 = result[i].getValue(searchLoad.columns[20]);
                                if (campoRegistro22 == '.00') {
                                    campoRegistro22 = '0.00';
                                }
                                //(23) Impuesto al Consumo de las Bolsas de Plástico. (3)
                                var campoRegistro23 = result[i].getValue(searchLoad.columns[44]);
                                if (campoRegistro23 == '.00') {
                                    campoRegistro23 = '0.00';
                                }
                                //(24) Otros conceptos, tributos y cargos que no formen parte de la base imponible. (3)
                                var campoRegistro24 = result[i].getValue(searchLoad.columns[21]);
                                if (campoRegistro24 == '.00') {
                                    campoRegistro24 = '0.00';
                                }
                                //(25) Importe total de las adquisiciones registradas según comprobante de pago. (3)
                                var campoRegistro25 = result[i].getValue(searchLoad.columns[22]);
                                if (campoRegistro25 == '.00') {
                                    campoRegistro25 = '0.00';
                                }

                                //var campoRegistro215 = result[i].getValue(searchLoad.columns[44]);
                                //(26) Código de la Moneda
                                var campoRegistro26 = result[i].getValue(searchLoad.columns[23]);

                                //(27) Tipo de cambio (4) y (5)
                                //SI CODIGO DE MONEDA ES 'PEN' NO SE COLOCA EL TIPO DE CAMBIO
                                var campoRegistro27 = result[i].getValue(searchLoad.columns[24]);
                                if (campoRegistro27 == '- None -' || campoRegistro26 == 'PEN') {
                                    campoRegistro27 = '';
                                } else {
                                    campoRegistro27 = campoRegistro27.trim();
                                }


                                //(28) Fecha de emisión del comprobante de pago o documento original que se modifica.
                                var campoRegistro28 = result[i].getValue(searchLoad.columns[25]);
                                if (campoRegistro28 == '- None -') {
                                    campoRegistro28 = '';
                                }

                                //(29) Tipo de comprobante de pago que se modifica
                                var campoRegistro29 = result[i].getValue(searchLoad.columns[26]);
                                if (campoRegistro29 == '- None -') {
                                    campoRegistro29 = '';
                                }

                                //(30) Número de serie del comprobante de pago que se modifica
                                var campoRegistro30 = result[i].getValue(searchLoad.columns[27]);
                                if (campoRegistro30 == '- None -') {
                                    campoRegistro30 = '';
                                }
                                if (campoRegistro29 == '01' || campoRegistro29 == '02' || campoRegistro29 == '03' || campoRegistro29 == '04' ||
                                    campoRegistro29 == '06' || campoRegistro29 == '07' || campoRegistro29 == '08' || campoRegistro29 == '10' ||
                                    campoRegistro29 == '22' || campoRegistro29 == '23' || campoRegistro29 == '25' || campoRegistro29 == '34' ||
                                    campoRegistro29 == '35' || campoRegistro29 == '36' || campoRegistro29 == '48' ||
                                    campoRegistro29 == '56' || campoRegistro29 == '89') {
                                    campoRegistro30 = corregirLongitud(campoRegistro30, "0000", -4);
                                }
                                if (campoRegistro29 == '46') {
                                    campoRegistro30 = corregirLongitud(campoRegistro30, "00000", -5);
                                }

                                //(31) "Código de la dependencia Aduanera de la Declaración Aduanera de Mercancía (DAM) o de la Declaración Simplificada de Importación (DSI)"
                                var campoRegistro31 = result[i].getValue(searchLoad.columns[28]);
                                if (campoRegistro31 == '- None -') {
                                    campoRegistro31 = '';
                                }

                                //(32) Número del comprobante de pago que se modifica.
                                var campoRegistro32 = result[i].getValue(searchLoad.columns[29]);
                                if (campoRegistro32 == '- None -') {
                                    campoRegistro32 = '';
                                }

                                //(33) "Clasificación de los bienes y servicios adquiridos Aplicable solo a los contribuyentes que hayan obtenido ingresos mayores a 1,500 UIT en el ejercicio anterior (5)"
                                var campoRegistro33 = result[i].getValue(searchLoad.columns[33]);
                                if (campoRegistro33 == '- None -') {
                                    campoRegistro33 = '';
                                }

                                //(34) Identificación del Contrato o del proyecto en el caso de los Operadores o partícipes de las sociedades irregulares, consorcios, joint ventures u otras formas de contratos de colaboración empresarial, que no lleven contabilidad independiente. (5)
                                var campoRegistro34 = result[i].getValue(searchLoad.columns[34]);
                                if (campoRegistro34 == '- None -') {
                                    campoRegistro34 = '';
                                }

                                //(35) Porcentaje de participación en el Contrato o proyecto en el caso de los Operadores de las sociedades irregulares, consorcios, 
                                //joint ventures u otras formas de contratos de colaboración empresarial, que no lleven contabilidad independiente. (5) y (7)
                                //******AGREGAR A SEACRH (46 / 50 - EXPENSE) */
                                var campoRegistro35 = result[i].getValue(searchLoad.columns[46]);
                                if (campoRegistro35 == '- None -') {
                                    campoRegistro35 = '';
                                }

                                //(36) Impuesto materia de beneficio Ley 31053. (5) y (10)
                                //*****ASGREGAR A SEACRH (47 / 51 - EXPENSE) */
                                var campoRegistro36 = result[i].getValue(searchLoad.columns[47]);
                                if (campoRegistro36 == '- None -') {
                                    campoRegistro36 = '';
                                }

                                //(37) CAR CP a modificar en ajustes posteriores o Indicador de exclusion o Inclusión
                                var CAR_RUC = __fixLengthCero(campoRegistro13, 11); //11
                                var CAR_TIPODOC = __fixLengthCero(campoRegistro07, 2); //(2) - (10)
                                var CAR_SERDOC = __fixLengthCero(campoRegistro08, 4); //(4) - (11)
                                var CAR_NRODOC = __fixLengthCero(campoRegistro10, 10); //(10) 
                                var campoRegistro37 = CAR_RUC.substr(-11, 11) + CAR_TIPODOC.substr(-2, 2) + CAR_SERDOC.substr(-4, 4) + CAR_NRODOC.substr(-10, 10);
                                //var campoRegistro37= '';//result[i].getValue(searchLoad.columns[35]);

                                //(38) Marca de operación sujeta a Detracción (12)
                                var campoRegistro38 = result[i].getValue(searchLoad.columns[32]);
                                if (campoRegistro38 == '- None -') {
                                    campoRegistro38 = '';
                                }

                                //(39) Tipo de Nota de Crédito o Nota de Débito. De acuerdo con el catálogo No. 09 y 10 del Anexo 8 de la Resolución de Superintendencia 097-2012/SUNAT y normas modificatorias. (12)
                                //AGREGAR A SEACRH (48 / 52 - EXPENSE)
                                var campoRegistro39 = result[i].getValue(searchLoad.columns[48]);
                                if (campoRegistro39 == '- None -') {
                                    campoRegistro39 = '';
                                }

                                //(40) Estado del Comprobante de Pago (12)
                                //AGREGAR A SEARCH (49 / 53 EXPENSE)
                                var campoRegistro40 = result[i].getValue(searchLoad.columns[49]);
                                if (campoRegistro40 == '- None -') {
                                    campoRegistro40 = '';
                                }

                                //(41) Inconsistencias (12)
                                var campoRegistro41 = '';//result[i].getValue(searchLoad.columns[49]);
                                var campoRegistro42 = result[i].getValue(searchLoad.columns[1]);
                                var campoRegistro43 = result[i].getValue(searchLoad.columns[51]);
                                break;
                            }

                    }
                    //log.debug('campoRegistro25', campoRegistro25);
                    switch (anexo) {
                        case 'C': //Domiciliado
                            {
                                campoRegistro37 = '';

                                if (parseFloat(campoRegistro25) != 0) {
                                    var noEsBoletaVentaNiRRHH = Number(campoRegistro07) != 3 && Number(campoRegistro07) != 2;
                                    var esEIncluyeBoletaVenta = Number(campoRegistro07) == 3 && incluirBoletaventa == "T";
                                    var esEIncluyeRRHH = Number(campoRegistro07) == 2 && incluirRRHH == "T";
                                    if (noEsBoletaVentaNiRRHH || esEIncluyeRRHH || esEIncluyeBoletaVenta) {
                                        if (validarCampo27(campoRegistro07, incluirBoletaventa, incluirRRHH, campoRegistro29)) {
                                            stringContentReport =
                                                stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + (quitaCaracterEspecial(campoRegistro07)) + '|' +
                                                campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                                campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + (parseFloat(campoRegistro15)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro16)).toFixed(2) + '|' + (parseFloat(campoRegistro17)).toFixed(2) + '|' + (parseFloat(campoRegistro18)).toFixed(2) + '|' + (parseFloat(campoRegistro19)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro20)).toFixed(2) + '|' + (parseFloat(campoRegistro21)).toFixed(2) + '|' + (parseFloat(campoRegistro22)).toFixed(2) + '|' + (parseFloat(campoRegistro23)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro24)).toFixed(2) + '|' + (parseFloat(campoRegistro25)).toFixed(2) + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                                                campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                                                campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                                                campoRegistro36 + '|' + campoRegistro37 + '|' + campoRegistro38 + '|' + campoRegistro39 + '|' +
                                                campoRegistro40 + '|' + campoRegistro41 + '|' + campoRegistro42 + '|' + campoRegistro43 + '|\n';
                                        }
                                    }
                                }

                                break;
                            }
                        case 'E':
                            {
                                stringContentReport =
                                    stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                    campoRegistro04 + '|' + campoRegistro05 + '|\n';
                                break;
                            }
                        case 'F':
                            {
                                campoRegistro37 = '';

                                if (parseFloat(campoRegistro25) != 0) {
                                    var noEsBoletaVentaNiRRHH = Number(campoRegistro07) != 3 && Number(campoRegistro07) != 2;
                                    var esEIncluyeBoletaVenta = Number(campoRegistro07) == 3 && incluirBoletaventa == "T";
                                    var esEIncluyeRRHH = Number(campoRegistro07) == 2 && incluirRRHH == "T";
                                    if (noEsBoletaVentaNiRRHH || esEIncluyeRRHH || esEIncluyeBoletaVenta) {
                                        if (validarCampo27(campoRegistro07, incluirBoletaventa, incluirRRHH, campoRegistro29)) {
                                            stringContentReport =
                                                stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + (quitaCaracterEspecial(campoRegistro07)) + '|' +
                                                campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                                campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + (parseFloat(campoRegistro15)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro16)).toFixed(2) + '|' + (parseFloat(campoRegistro17)).toFixed(2) + '|' + (parseFloat(campoRegistro18)).toFixed(2) + '|' + (parseFloat(campoRegistro19)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro20)).toFixed(2) + '|' + (parseFloat(campoRegistro21)).toFixed(2) + '|' + (parseFloat(campoRegistro22)).toFixed(2) + '|' + (parseFloat(campoRegistro23)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro24)).toFixed(2) + '|' + (parseFloat(campoRegistro25)).toFixed(2) + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                                                campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                                                campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                                                campoRegistro36 + '|' + campoRegistro37 + campoRegistro38 + '|\n';
                                        }
                                    }
                                }
                                break;
                            }
                        case 'G84':
                            {
                                if (parseFloat(campoRegistro25) != 0) {
                                    var noEsBoletaVentaNiRRHH = Number(campoRegistro07) != 3 && Number(campoRegistro07) != 2;
                                    var esEIncluyeBoletaVenta = Number(campoRegistro07) == 3 && incluirBoletaventa == "T";
                                    var esEIncluyeRRHH = Number(campoRegistro07) == 2 && incluirRRHH == "T";
                                    if (noEsBoletaVentaNiRRHH || esEIncluyeRRHH || esEIncluyeBoletaVenta) {
                                        if (validarCampo27(campoRegistro07, incluirBoletaventa, incluirRRHH, campoRegistro29)) {
                                            stringContentReport =
                                                stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + (quitaCaracterEspecial(campoRegistro07)) + '|' +
                                                campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                                campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + (parseFloat(campoRegistro15)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro16)).toFixed(2) + '|' + (parseFloat(campoRegistro17)).toFixed(2) + '|' + (parseFloat(campoRegistro18)).toFixed(2) + '|' + (parseFloat(campoRegistro19)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro20)).toFixed(2) + '|' + (parseFloat(campoRegistro21)).toFixed(2) + '|' + (parseFloat(campoRegistro22)).toFixed(2) + '|' + (parseFloat(campoRegistro23)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro24)).toFixed(2) + '|' + (parseFloat(campoRegistro25)).toFixed(2) + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                                                campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                                                campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                                                campoRegistro36 + '|' + campoRegistro37 + campoRegistro38 + '|\n';
                                        }
                                    }
                                }

                                break;
                            }
                        case 'H51':
                            {
                                campoRegistro37 = '';
                                if (parseFloat(campoRegistro23) != 0) {
                                    var noEsBoletaVentaNiRRHH = Number(campoRegistro06) != 3 && Number(campoRegistro06) != 2;
                                    var esEIncluyeBoletaVenta = Number(campoRegistro06) == 3 && incluirBoletaventa == "T";
                                    var esEIncluyeRRHH = Number(campoRegistro06) == 2 && incluirRRHH == "T";
                                    if (noEsBoletaVentaNiRRHH || esEIncluyeRRHH || esEIncluyeBoletaVenta) {
                                        if (validarCampo27(campoRegistro07, incluirBoletaventa, incluirRRHH, campoRegistro29)) {
                                            stringContentReport =
                                                stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                                campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + (quitaCaracterEspecial(campoRegistro07)) + '|' +
                                                campoRegistro08 + '|' + (quitaCaracterEspecial(campoRegistro09)) + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                                campoRegistro12 + '|' + campoRegistro13 + '|' + (parseFloat(campoRegistro14)).toFixed(2) + '|' + (parseFloat(campoRegistro15)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro16)).toFixed(2) + '|' + (parseFloat(campoRegistro17)).toFixed(2) + '|' + (parseFloat(campoRegistro18)).toFixed(2) + '|' + (parseFloat(campoRegistro19)).toFixed(2) + '|' +
                                                (parseFloat(campoRegistro20)).toFixed(2) + '|' + (parseFloat(campoRegistro21)).toFixed(2) + '|' + (parseFloat(campoRegistro215)).toFixed(2) + '|' + (parseFloat(campoRegistro22)).toFixed(2) + '|' + (parseFloat(campoRegistro23)).toFixed(2) + '|' +
                                                campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                                                campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                                                campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                                                campoRegistro36 + '|' + campoRegistro37 + '|' + campoRegistro38 + '|' + campoRegistro39 + '|' +
                                                campoRegistro40 + '|' + campoRegistro41 + '|' + campoRegistro42 + '|' +campoRegistro43 + '|\n';
                                        }
                                    }
                                }
                                break
                            }
                        case 'H53':
                            {
                                campoRegistro37 = '';
                                if (parseFloat(campoRegistro23) != 0) {
                                    var noEsBoletaVentaNiRRHH = Number(campoRegistro06) != 3 && Number(campoRegistro06) != 2;
                                    var esEIncluyeBoletaVenta = Number(campoRegistro06) == 3 && incluirBoletaventa == "T";
                                    var esEIncluyeRRHH = Number(campoRegistro06) == 2 && incluirRRHH == "T";
                                    if (noEsBoletaVentaNiRRHH || esEIncluyeRRHH || esEIncluyeBoletaVenta) {
                                        stringContentReport =
                                            stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                            campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + (quitaCaracterEspecial(campoRegistro07)) + '|' +
                                                    /*campoRegistro08 + '|' +*/ (quitaCaracterEspecial(campoRegistro09)) + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                            campoRegistro12 + '|' + campoRegistro13 + '|' + (parseFloat(campoRegistro14)).toFixed(2) + '|' + (parseFloat(campoRegistro15)).toFixed(2) + '|' +
                                                    /*(parseFloat(campoRegistro16)).toFixed(2) + '|' + (parseFloat(campoRegistro17)).toFixed(2) + '|' + (parseFloat(campoRegistro18)).toFixed(2) + '|' + (parseFloat(campoRegistro19)).toFixed(2) + '|' +
                                                    (parseFloat(campoRegistro20)).toFixed(2) + '|' + (parseFloat(campoRegistro21)).toFixed(2) + '|' +*/ (parseFloat(campoRegistro215)).toFixed(2) + '|' + (parseFloat(campoRegistro22)).toFixed(2) + '|' + (parseFloat(campoRegistro23)).toFixed(2) + '|' +
                                            campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' +
                                            campoRegistro28 + '|' + campoRegistro29 + '|' /*+ campoRegistro30 + '|'*/ + campoRegistro31 + '|' +
                                            campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                                            campoRegistro36 + '|' + campoRegistro37 + '|' + campoRegistro38 + '|' + /*campoRegistro39 + '|' +*/
                                                    /*campoRegistro40 + '|' +*/ campoRegistro41 + '|' + campoRegistro42 + '|' + campoRegistro43 + '|\n';
                                    }
                                }
                                break;
                            }

                    }

                    //log.debug('Contenido: ', stringContentReport);
                    //return true;
                };


                //NOMBRES DE ARCHIVO SEGUN ANEXO
                //CONSTANTES
                var codigoLibro = '080400';
                var codigoOportunidad = '0';
                var indicadorOperaciones = '1';
                var indicadorInformacion = '0';
                if (stringContentReport.length > 0)
                    indicadorInformacion = '1';
                var indicadorMoneda = '1'
                var indicadorLibroElecronicoGeneradoSire = '2';
                var correlativo = '';

                switch (anexo) {
                    case 'C':
                        {
                            codigoOportunidad = '01';
                            break;
                        }
                    case 'E':
                        {
                            codigoOportunidad = '03';
                            break;
                        }
                    case 'G84':
                        {
                            codigoOportunidad = '03';
                            correlativo = '01';
                            break;
                        }
                    case 'F':
                        {
                            codigoOportunidad = '02';
                            break;
                        }
                    case 'H51':
                        {
                            codigoOportunidad = '04';
                            correlativo = '01';
                            break;
                        }
                    case 'H53':
                        {
                            codigoOportunidad = '05';
                            correlativo = '01';
                            break;
                        }

                };

                var nameReportGenerated = 'LE' + fedIdNumb + periodString + '00' + codigoLibro + codigoOportunidad + indicadorOperaciones + indicadorInformacion + indicadorMoneda + indicadorLibroElecronicoGeneradoSire + correlativo + '_' + filterPage;
                //log.debug('Indicador Info', indicadorInformacion);

                var fileObj = file.create({
                    name: nameReportGenerated + '.txt',
                    fileType: file.Type.PLAINTEXT,
                    contents: stringContentReport,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                log.debug('content', stringContentReport);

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
                log.debug('filterArchivosGen- 1014', filterArchivosGen);
                //log.debug('Antes de llamar al scheduled', filterSubsidiary);
                if (i == 1000) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_sched_sire_rce',
                        deploymentId: 'customdeploy_ns_sched_sire_rce',
                        params: {
                            custscript_ns_subsidiary_sire_: filterSubsidiary,
                            custscript_ns_periodo_sire_rce: filterPostingPeriod,
                            custscript_ns_page_sire_rce1: filterPage + 1,
                            custscript_ns_archivos_gen_sire: filterArchivosGen,
                            custscript_ns_formato_sire_rce1: filterFormat,
                            custscript_ns_log_sire_rce: recordIdAux,
                            custscript_ns_inc_bol_venta_sire: incluirBoletaventa,
                            custscript_ns_inc_rrhh_sire_rce: incluirRRHH,
                            custscript_ns_selectrceanexo_sire_rce: anexo
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                } else {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_sched_rce_ex',
                        deploymentId: 'customdeploy_ns_sched_sire_rce_ex',
                        params: {
                            custscript_ns_subsidiary_sire_rce_ex: filterSubsidiary,
                            custscript_ns_periodo_sire_rce_ex: filterPostingPeriod,
                            custscript_ns_page_sire_rce1_ex: 0,
                            custscript_ns_archivos_gen_sire_rce_ex: filterArchivosGen,
                            custscript_ns_formato_sire_rce_ex: filterFormat,
                            custscript_ns_log_sire_rce_ex: recordIdAux,
                            //custscript_ns_incluir_8_2_rce_ex: incluirFlag,
                            custscript_ns_inc_bol_venta_sire_rce_ex: incluirBoletaventa,
                            custscript_ns_inc_rrhh_sire_rce_ex: incluirRRHH,
                            custscript_ns_selectrceanexo_sire_rce_ex: anexo

                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                    //}
                    /*
                    if(filterArchivosGen==fileId){
                        //Se generĂ³ un solo archivo menor a 1000 registros
                        log.debug({
                            title: 'myObj',
                            details: 'CADENA DE ARCHIVOS GENERADOS '+filterArchivosGen 
                        });
                        var fileLoad = file.load({
                            id: filterArchivosGen
                        });
                        var contentFile = '';
                        if (fileLoad.size < 10485760){
                            contentFile = fileLoad.getContents();
                        }
                        var nameReportGenerated_N = 'LE'+fedIdNumb+periodString+'080100'+'00'+'1111_'+filterArchivosGen;
                        var fileFinal = file.create({
                            name: nameReportGenerated + '.txt',
                            fileType: file.Type.PLAINTEXT,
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
                            details: 'URL DESCARGA DE ARCHIVO FINAL '+fileAux.url 
                        });
                        var customRecord = record.create({
                            type: 'customrecord_ns_custrec_gen_logs',
                            isDynamic: true
                        });						   
                        var nameData = {
                            custrecord_ns_subsidiary_log: filterSubsidiary,
                            custrecord_ns_periodo_log: filterPostingPeriod,
                            custrecord_ns_report_log: nameReportGenerated ,
                            custrecord_ns_status_log: 'Generated' ,
                            custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T'
                        };
                        for ( var key in nameData) {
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
                    }else{
                        //Se generaron mas de un archivo de 1000 registros
                        log.debug({
                            title: 'myObj',
                            details: 'CADENA DE ARCHIVOS GENERADOS '+filterArchivosGen 
                        });
                        var filesCreados = filterArchivosGen.split(';');
                        var correlativoFile = '';
                        log.debug('FilesCreados', filesCreados);
                        if(filesCreados.length<=corteRegistros){
                            var contentFile = '';
                            for(var i=0; i<filesCreados.length; i++){
                                var fileLoad = file.load({
                                    id: filesCreados[i]
                                });
                                if (fileLoad.size < 10485760){
                                    contentFile = contentFile + fileLoad.getContents();
                                }
                                if(i==0){
                                    correlativoFile = filesCreados[i]
                                }
                            }
                            var nameReportGenerated_N = 'LE'+fedIdNumb+periodString+'080100'+'00'+'1111_'+correlativoFile;
                            var fileFinal = file.create({
                                name: nameReportGenerated + '.txt',
                                fileType: file.Type.PLAINTEXT,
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
                                details: 'URL DESCARGA DE ARCHIVO FINAL '+fileAux.url + '&_xd=T'
                            });
                            var customRecord = record.create({
                                type: 'customrecord_ns_custrec_gen_logs',
                                isDynamic: true
                            });		
                            if(featureSubsidiary || featureSubsidiary == 'T'){
                               var nameData = {
                                   custrecord_ns_subsidiary_log: filterSubsidiary,
                                   custrecord_ns_periodo_log: filterPostingPeriod,
                                   custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                   custrecord_ns_status_log: 'Generated',
                                   custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                   custrecord_ns_book_log: "SIRE - Registro de Compras - Anexo " + anexo
                               };
                           }else{
                               var nameData = {
                                   custrecord_ns_periodo_log: filterPostingPeriod,
                                   custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                   custrecord_ns_status_log: 'Generated',
                                   custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                   custrecord_ns_book_log: "SIRE - Registro de Compras - Anexo " + anexo
                               };
                           }				   
                            /*var nameData = {
                                custrecord_ns_subsidiary_log: filterSubsidiary,
                                custrecord_ns_periodo_log: filterPostingPeriod,
                                custrecord_ns_report_log: nameReportGenerated ,
                                custrecord_ns_status_log: 'Generated' ,
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T'
                            };
                            for ( var key in nameData) {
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
                        }else{
                            var cuentaRegistroCreado = 1;
                            var contentFile = '';
                            
                            for(var i=0; i<filesCreados.length; i++){
                                var fileLoad = file.load({
                                    id: filesCreados[i]
                                });
                                if(i==0){
                                    correlativoFile = filesCreados[i]
                                }
                                if (fileLoad.size < 10485760){
                                    contentFile = contentFile + fileLoad.getContents();
                                }
                                if((i+1)%corteRegistros==0||(i+1)==filesCreados.length){
                                    var nameReportGenerated_N = 'LE'+fedIdNumb+periodString+'080100'+'00'+'1111_'+correlativoFile+'('+cuentaRegistroCreado+')';
                                    var fileFinal = file.create({
                                        name: nameReportGenerated + '.txt',
                                        fileType: file.Type.PLAINTEXT,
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
                                        details: 'URL DESCARGA DE ARCHIVO FINAL '+cuentaRegistroCreado+': '+fileAux.url 
                                    });
                                    contentFile = '';
                                    cuentaRegistroCreado++;
                                    var customRecord = record.create({
                                        type: 'customrecord_ns_custrec_gen_logs',
                                        isDynamic: true
                                    });						   
                                    /*var nameData = {
                                        custrecord_ns_subsidiary_log: filterSubsidiary,
                                        custrecord_ns_periodo_log: filterPostingPeriod,
                                        custrecord_ns_report_log: nameReportGenerated ,
                                        custrecord_ns_status_log: 'Generated' ,
                                        custrecord_ns_file_cabinet_log: fileAux.url
                                    };
                                    if(featureSubsidiary || featureSubsidiary == 'T'){
                                       var nameData = {
                                           custrecord_ns_subsidiary_log: filterSubsidiary,
                                           custrecord_ns_periodo_log: filterPostingPeriod,
                                           custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                           custrecord_ns_status_log: 'Generated',
                                           custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                           custrecord_ns_book_log: "SIRE - Registro de Compras - Anexo " + anexo
                                       };
                                   }else{
                                       var nameData = {
                                           custrecord_ns_periodo_log: filterPostingPeriod,
                                           custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                           custrecord_ns_status_log: 'Generated',
                                           custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                           custrecord_ns_book_log: "SIRE - Registro de Compras - Anexo " + anexo
                                       };
                                   }
                                    for ( var key in nameData) {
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
                            }
                        }*/
                }


            } catch (e) {
                log.error('e', e);
                var subject = 'Fatal Error: Unable to transform salesorder to item fulfillment!';
                var authorId = -5;
                //var recipientEmail = 'wfcg.only30@gmail.com';
                var recipientEmail = 'rlopez@procontsys.com';
                email.send({
                    author: authorId,
                    recipients: recipientEmail,
                    subject: subject,
                    body: 'Fatal error occurred in script: ' + runtime.getCurrentScript().id + '\n\n' + JSON.stringify(e)
                });
            }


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
                    searchId: "customsearch_ns_reg_compras_8_1_st"
                }
            } else {
                return {
                    searchId: "customsearch_ns_reg_compras_8_1"
                }
            }
        }

        function validarCampo27(campoRegistro06, incluirBoletaventa, incluirRRHH, campoRegistro27) {
            log.error('campoRegistro27 Vali', campoRegistro27)
            if (campoRegistro06 != '') {
                if (incluirBoletaventa == 'T' && incluirRRHH == 'T') {
                    return true
                } else {
                    if (incluirBoletaventa == 'T') {
                        if (campoRegistro06 == '03' || campoRegistro27 == '03') {
                            return true
                        } else if (campoRegistro06 != '02' || campoRegistro27 != '02') {
                            return true
                        } else {
                            return false
                        }
                    }
                    else if (incluirRRHH == 'T') {
                        if (campoRegistro06 == '02' || campoRegistro27 == '02') {
                            return true
                        } else if (campoRegistro06 != '03' || campoRegistro27 == '03') {
                            return true
                        } else {
                            return false
                        }
                    }
                    else {
                        if (campoRegistro06 != '03' && campoRegistro06 != '02') {
                            if (campoRegistro27 == '' || (campoRegistro27 != '03' && campoRegistro27 != '02' && campoRegistro27 != '07')) {
                                return true
                            }
                        } else {
                            return false
                        }
                    }
                }
            }
            else {
                return true
            }
        }

        function quitarCerosIzquierda(cadena) {
            // Utilizamos expresiones regulares para eliminar ceros a la izquierda
            // ^: coincide con el inicio de la cadena
            // 0*: coincide con ceros (cero o más)
            cadena = cadena.replace(/^0*/, '');
            return cadena;
        }

        return {
            execute: execute
        };
    });