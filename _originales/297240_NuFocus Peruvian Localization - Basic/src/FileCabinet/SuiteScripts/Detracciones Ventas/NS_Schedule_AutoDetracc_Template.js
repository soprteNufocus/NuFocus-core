/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', 'N/format', "N/config"],
    function (search, record, email, runtime, log, file, task, format, config) {
        function execute(context) {
            var idUnico = runtime.getCurrentScript().getParameter('custscript_ns_id_unico_journal_auto_det');
            var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });

            var configUser = config.load({
                type: config.Type.USER_PREFERENCES
            });

            var formatDatePref = configUser.getValue('DATEFORMAT');
          
            var searchId = 'customsearch_ns_pe_detrac_pagar_unitario';
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_bnacion_auto_detra'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidia_journal_auto_detr'
            }); //2;
            var filterAccountBank = scriptObj.getParameter({
                name: 'custscript_ns_acco_bank_journal_auto_det'
            });
            var filterAccountBankOrigen = scriptObj.getParameter({
              name: 'custscript_ns_acco_bank_jour_auto_det_or'
            });
            var filterVendor = scriptObj.getParameter({
              name: 'custscript_ns_customer_journal_auto_det'
            });
            var language = scriptObj.getParameter({name:'LANGUAGE'});
            language = language.substring(0,2);

            var fedIdNumb;

            var recordAccount;

            var companyname;

            var detraccionAccountId = "";
            var detraccionAccountName = "";

            if (featureSubsidiary || featureSubsidiary == 'T') {
                if(suitetaxFeature){
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxregistrationnumber', 'custrecord_ns_detraccion_account']
                });

                fedIdNumb = subLookup.taxregistrationnumber; 
              } else {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum', 'custrecord_ns_detraccion_account']
                });

                fedIdNumb = subLookup.taxidnum;
              }
                recordAccount = subLookup.custrecord_ns_detraccion_account;
                if (recordAccount.length) {
                    recordAccount = JSON.stringify(recordAccount);
                    detraccionAccountId = recordAccount.split('"')[3];
                    detraccionAccountName = recordAccount.split('"')[7];
                }
                
            } else {
                fedIdNumb = configpage.getValue('employerid');

                companyname = configpage.getValue('legalname');

                recordAccount = configpage.getValue('custrecord_ns_detraccion_account');

                detraccionAccountId = recordAccount;

                var accLookup = search.lookupFields({
                    type: search.Type.ACCOUNT,
                    id: recordAccount,
                    columns: ['name']
                });

                detraccionAccountName = accLookup.name;
            }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname']
            });
            /*var accLookup = search.lookupFields({
                type: search.Type.ACCOUNT,
                id: filterAccountBank,
                columns: ['name']
            });


            var accBankName = accLookup.name;*/
            var periodName = perLookup.periodname;

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223

            try {
                log.debug({
                    title: 'INICIO',
                    details: 'INICIANDO SCHEDULED COMPRAS: ' + fedIdNumb + ' - ' + fedIdNumb
                });
                //var cuentaRegistro = 0 ;
                var searchLoad = search.load({
                    id: searchId
                });
                var filters = searchLoad.filters; //reference Search.filters object to a new variable
               /* var filterOne = search.createFilter({ //create new filter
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
                }*/
                /*if (suitetaxFeature) {
                    configureSearchForTaxResult(searchLoad);
                } else {
                    var taxItemFilter = search.createFilter({
                        name: "formulatext",
                        operator: search.Operator.IS,
                        formula: "CASE WHEN {taxitem} IN ('UNDEF_PE', 'UNDEF-PE') THEN 0 ELSE 1 END",
                        values: "1"
                    });
                    searchLoad.filters.push(taxItemFilter);
                }*/

                /*if(filterVendor != '' && filterVendor != null){
                        
                  var formulaText = "CASE WHEN {abbrev}='BILL' THEN {vendor.internalid} WHEN {abbrev}='EXPREPT' THEN {custcol_ns_vendor.internalid} END"
                  var filterThree = search.createFilter({ //create new filter
                      name: 'formulatext',
                      operator: search.Operator.IS,
                      formula: formulaText,
                      values: filterVendor
                  });
                  //log.debug('filterVendor',filterVendor);
                  filters.push(filterThree); //add the filter using .push() method
                  
                }*/
                var filteridUnico = search.createFilter({ //create new filter
                    name: 'custrecord_ns_decc_id_unico',
                    operator: search.Operator.IS,
                    values: Number(idUnico)
                });
                filters.push(filteridUnico);
                var stringContentReport = '';
                var periodString = retornaPeriodoString(periodName);

                var folderReportGenerated = fileCabinetId;

                var result = searchLoad.run().getRange({
                    start: 0,
                    end: 1000
                }); //.each(function(result) {
                var i = 0;
                var cuentaMonto = parseFloat(0);
                var rucAdquiriente = '';
                var razAdquiriente = '';

                var d = new Date();

                var fechaHoraGen = d.getDate() + '' + (d.getMonth() + 1) + '' + d.getFullYear() + '' + d.getHours() + '' + d.getMinutes() + '' + d.getSeconds();

                //var fechaGen = d.getDate() + '/' + (d.getMonth() + 1) + '/' + (d.getFullYear() + '').substr(2, 4) + '';

                var fechaGen = formatDate(d, formatDatePref);
              
                var fechaDetalle = d.getDate() + ('00' + (d.getMonth() + 1) + '').slice(-2) + (d.getFullYear() + '') + '';
                var externalID = fechaDetalle+idUnico
                //var fechaGenInic = '01/' + ('00' + (d.getMonth() + 1) + '').slice(-2) + '/' + (d.getFullYear() + '') + '';
               var fechaGenInic = formatDate(primerDiaDelMes(d), formatDatePref);

                var customAccountingPeriod = search.create({
                    type: search.Type.ACCOUNTING_PERIOD,
                    columns: [{
                        name: 'internalId'
                    },
                    {
                        name: 'periodname'
                    }
                    ]
                });

                var parsedSampleDate = format.parse({
                    value: fechaGenInic,
                    type: format.Type.DATE
                });

                var parsedSampleDate = format.format({
                    value: parsedSampleDate,
                    type: format.Type.DATE
                });

                customAccountingPeriod.filters = [
                    search.createFilter({
                        name: 'startdate',
                        operator: search.Operator.ON,
                        values: fechaGenInic
                    })
                ]

                var resultSet = customAccountingPeriod.run();
                var results = resultSet.getRange({
                    start: 0,
                    end: 1
                });
                var nameAcc = '';
                for (var i in results) {
                    nameAcc = results[i].getValue({
                        name: 'periodname'
                    });
                };

                for (i; i < result.length; i++) {
                    var campoRegistro00 = result[i].getValue(searchLoad.columns[0]);
                    var campoRegistro01 = result[i].getValue(searchLoad.columns[1]);
                    if (featureSubsidiary || featureSubsidiary == 'T') {
                        var campoRegistro02 = result[i].getValue(searchLoad.columns[2]);
                        var campoRegistro03 = result[i].getValue(searchLoad.columns[3]);
                    } else {
                        var campoRegistro02 = fedIdNumb;
                        var campoRegistro03 = companyname;
                    }
                    rucAdquiriente = campoRegistro02;
                    razAdquiriente = campoRegistro03;
                    if (razAdquiriente == '- None -') {
                        razAdquiriente = '';
                    }
                    if (razAdquiriente.length >= 35) {
                        razAdquiriente = razAdquiriente.substr(0, 35);
                    } else {
                        razAdquiriente = ('                                   ' + razAdquiriente).slice(-35);
                    }
                    var campoRegistro04 = result[i].getValue(searchLoad.columns[4]);
                    var campoRegistro05 = result[i].getValue(searchLoad.columns[5]);
                    var campoRegistro06 = result[i].getValue(searchLoad.columns[6]);
                    var campoRegistro07 = result[i].getValue(searchLoad.columns[7]);
                    var campoRegistro08 = result[i].getValue(searchLoad.columns[8]);
                    var campoRegistro09 = result[i].getValue(searchLoad.columns[9]);
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    }
                    campoRegistro09 = ('000' + campoRegistro09).slice(-3);
                    var campoRegistro10 = result[i].getValue(searchLoad.columns[10]);
                    if (campoRegistro10 == '- None -') {
                        campoRegistro10 = '';
                    }
                    campoRegistro10 = ('00000000000' + campoRegistro10).slice(-11);
                    var campoRegistro11 = result[i].getValue(searchLoad.columns[11]);
                    //cuentaMonto     = (parseFloat(cuentaMonto).toFixed(2) + parseFloat(campoRegistro11).toFixed(2));
                    campoRegistro11 = parseFloat(campoRegistro11).toFixed(2);
                    cuentaMonto = parseFloat(cuentaMonto) + parseFloat(campoRegistro11);
                    campoRegistro11 = campoRegistro11.replace('.', '');
                    campoRegistro11 = campoRegistro11.replace(',', '');
                    campoRegistro11 = ('000000000000000' + campoRegistro11).slice(-15);
                    var campoRegistro12 = result[i].getValue(searchLoad.columns[12]);
                    if (campoRegistro12 == '- None -') {
                        campoRegistro12 = '';
                    }
                    campoRegistro12 = ('00' + campoRegistro12).slice(-2);
                    var campoRegistro13 = result[i].getValue(searchLoad.columns[13]);
                    var campoRegistro14 = result[i].getValue(searchLoad.columns[14]);

                    var campoRegistro15 = result[i].getValue(searchLoad.columns[15]);
                    campoRegistro15 = ('0000' + campoRegistro15).slice(-4);
                    var campoRegistro16 = result[i].getValue(searchLoad.columns[16]);
                    campoRegistro16 = ('00000000' + campoRegistro16).slice(-8);
                    var campoRegistro17 = result[i].getValue(searchLoad.columns[17]);
                    var campoRegistro18 = result[i].getValue(searchLoad.columns[18]);
                    var campoRegistro19 = result[i].getValue(searchLoad.columns[19]);
                    var campoRegistro20 = result[i].getValue(searchLoad.columns[20]);
                    var campoRegistro21 = result[i].getValue(searchLoad.columns[21]);
                    var uniqueLineNumber = result[i].getValue(searchLoad.columns[22]);
                    if (!featureSubsidiary) {
                        filterSubsidiary = '';
                    }

                    if(language == 'en'){
                        var strAfirmacion = 'Yes';
                    }else{
                        var strAfirmacion = 'T';
                    }

                    stringContentReport =
                        stringContentReport +
                        'AUTODET' + externalID + ',' +
                        filterSubsidiary + ',' +
                        'Soles' + ',' +
                        '1' + ',' +
                        fechaGen + ',' +
                        nameAcc + ',' +
                        'Transferencia de fondos' + ',' +
                        '' + ',' +
                        getAccountName(filterAccountBank) + ',' +
                        result[i].getValue(searchLoad.columns[11]) + ',' +
                        '0' + ',' +
                        ',' +
                        ',' +
                        ',' +
                        ',' +
                        'Pago de AutoDetracciones Ventas Individual Periodo ' + periodName + ',' +
                        filterAccountBank + ',' +
                        strAfirmacion + ',' +
                        strAfirmacion + ',' +
                        campoRegistro21 + ',' +
                        campoRegistro20 + ',' +
                        uniqueLineNumber + ',' +
                        ',' +
                        ',' +
                        campoRegistro07 + ',' +
                        campoRegistro15 + '-' + campoRegistro16 +
                        '\n';
                };

                cuentaMonto = parseFloat(cuentaMonto).toFixed(2) + '';
                /*cuentaMonto = cuentaMonto.replace('.','');
                cuentaMonto = cuentaMonto.replace(',','');
                cuentaMonto = ('000000000000000'+cuentaMonto).slice(-15);*/

                var lineaPrincipal = 'External ID,Subsidiary,Currency,Exchange Rate,Date,Accounting Period,NS Metodo de Pago,NS # Operacion,Account,Debit,Credit,Department,Location,Class,Name,Pago de AutoDetraccion Periodo,Account ID,NS AUTODETRACCION?,NS LN DETRACCION?,NS CUSTOMER DETRACCION,NS INVOICE DETRACCION,NS TRANSACTION LINE ID,NS LN DETRACCION DATE,NS LN DETRACCION NUMBER,Cliente,Numero de Documento';

                if (!featureSubsidiary) {
                    filterSubsidiary = '';
                }

                var lineaFinal = 'AUTODET' + externalID + ',' +
                    filterSubsidiary + ',' +
                    'Soles' + ',' +
                    '1' + ',' +
                    fechaGen + ',' +
                    nameAcc + ',' +
                    'Transferencia de fondos' + ',' +
                    '' + ',' +
                    getAccountName(filterAccountBankOrigen) + ',' +
                    '0' + ',' +
                    cuentaMonto + ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',' +
                    'Pago de AutoDetracciones Ventas Periodo ' + periodName + ',' +
                    filterAccountBankOrigen + ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',' +
                    ',';

                stringContentReport = lineaPrincipal + '\n' + stringContentReport + lineaFinal;

                var nameReportGenerated = 'D' + fedIdNumb + periodString + '_' + fechaHoraGen;
                var fileObj = file.create({
                    name: nameReportGenerated + '.CSV',
                    fileType: file.Type.CSV,
                    contents: stringContentReport,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                var fileId = fileObj.save();
                var fileAux = file.load({
                    id: fileId
                });
                log.debug({
                    title: 'myObj',
                    details: 'FINALIZANDO DETRACCIONES BANCO NACION, FILE GENERADO ' + fileId
                });
                var customRecord = record.create({
                    type: 'customrecord_ns_custrec_gen_logs_unitari',
                    isDynamic: true
                });
                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var nameData = {
                        custrecord_ns_subsidiary_log_uni: parseInt(filterSubsidiary, 10),
                        custrecord_ns_periodo_log_uni: filterPostingPeriod,
                        custrecord_ns_report_log_uni: nameReportGenerated,
                        custrecord_ns_status_log_uni: 'Generated',
                        custrecord_ns_file_cabinet_log_uni: fileAux.url + '&_xd=T',
                        custrecord_ns_book_log_uni: 'Auto Detraccion Plantilla Asiento',
                        custrecord_ns_check_auto_dectra_log: true
                    };
                } else {
                    var nameData = {
                        custrecord_ns_periodo_log_uni: filterPostingPeriod,
                        custrecord_ns_report_log_uni: nameReportGenerated,
                        custrecord_ns_status_log_uni: 'Generated',
                        custrecord_ns_file_cabinet_log_uni: fileAux.url + '&_xd=T',
                        custrecord_ns_book_log_uni: 'Auto Detraccion Plantilla Asiento',
                        custrecord_ns_check_auto_dectra_log: true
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
            } catch (err) {
                /*var subject = 'Fatal Error: Unable to transform salesorder to item fulfillment!';
                var authorId = -5;
                var recipientEmail = 'wfcg.only30@gmail.com';
                email.send({
                    author: authorId,
                    recipients: recipientEmail,
                    subject: subject,
                    body: 'Fatal error occurred in script: ' + runtime.getCurrentScript().id + '\n\n' + JSON.stringify(e)
                });*/
                 log.debug('ERROR EN SCRIPT',e)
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
                campoRegistro01 = valorAnio.substr(2, 4) + valorMes;
            }
            return campoRegistro01;
        }

        function configureSearchForTaxResult(savedSearch) {
            var taxRegistrationNumberColumn = search.createColumn({
                name: "formulatext",
                summary: "GROUP",
                formula: "{subsidiary.taxregistrationnumber}",
                label: "2 RUC del adquiriente"
            });
            savedSearch.columns[2] = taxRegistrationNumberColumn;

            var rucColumn = search.createColumn({
                name: "formulatext",
                summary: "GROUP",
                formula: "CASE WHEN {abbrev}='BILL' THEN {vendor.defaulttaxreg}  WHEN {abbrev}='EXPREPT' THEN {custcol_ns_vendor.defaulttaxreg} END",
                label: "7 RUC del Proveedor"
            });
            savedSearch.columns[6] = rucColumn;

            var suiteTaxFilter = search.createFilter({
                name: "formulatext",
                operator: search.Operator.IS,
                formula: "CASE WHEN {custcol_ns_ln_impuesto_st} IN ('UNDEF_PE', 'UNDEF-PE','') THEN 0 WHEN {custcol_ns_ln_impuesto_st} IS NULL THEN 0 ELSE 1 END",
                values: "1"
            });
            savedSearch.filters.push(suiteTaxFilter);
        }

        function formatDate(MyDate,formato){
            var separador
            if(formato[0] == 'D' || formato[0] == 'M'){
                if(formato[1] == 'D' || formato[1] == 'M'){
                    separador = formato[2]
                }else{
                    separador = formato[1]
                }

                if(formato[0] == 'D'){
                    MyDateString = ('0' + MyDate.getDate()).slice(-2) + separador
                        + ('0' + (MyDate.getMonth()+1)).slice(-2) + separador
                        + MyDate.getFullYear();
                }else{
                    MyDateString = ('0' + (MyDate.getMonth()+1)).slice(-2)+ separador
                        + ('0' + MyDate.getDate()).slice(-2)+ separador
                        + MyDate.getFullYear();
                }
                //log.debug('separador',separador)
            }else if(formato[0] == 'Y'){
                separador = formato[4]
                MyDateString =  MyDate.getFullYear() + separador
                    + ('0' + (MyDate.getMonth()+1)).slice(-2)+ separador
                    + ('0' + MyDate.getDate()).slice(-2);
            }
            //log.debug('MyDateString',MyDateString)
            /*MyDateString = ('0' + MyDate.getDate()).slice(-2) + '/'
                + ('0' + (MyDate.getMonth()+1)).slice(-2) + '/'
                + MyDate.getFullYear();*/
            return MyDateString
        }
        function primerDiaDelMes(fecha) {
              return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
         }

        function getAccountName(filterAccountBank) {
          var accLookup = search.lookupFields({
                type: search.Type.ACCOUNT,
                id: filterAccountBank,
                columns: ['description','number']
            });


            var accBankName = accLookup.description;
            var accBankNumber = accLookup.number
            return accBankNumber+' '+accBankName
        }

        return {
            execute: execute
        }

        return {
            execute: execute
        };
    });