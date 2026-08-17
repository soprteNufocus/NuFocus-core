/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config"],
    function (search, record, email, runtime, log, file, task, config) {
        function execute(context) {
            var idUnico = runtime.getCurrentScript().getParameter('custscript_ns_id_unico_bnacion_autodetra');
            var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });

            //var searchId = 'customsearch_ns_pe_detrac_pagar_3';
            var searchId = 'customsearch_ns_pe_detrac_pagar_unitario';
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_perio_bnacion_sunat_autode'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsi_bnacion_sunat_autode'
            }); //2;
            var filterVendor = scriptObj.getParameter({
              name: 'custscript_ns_client_bnacion_sunat_autod'
            });
            
            var fedIdNumb;
            var companyname;
            var consecutivo = ObtenerConsecutivo();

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
                    columns: ['taxidnum']
                });
                fedIdNumb = subLookup.taxidnum;
              }
            } else {
                fedIdNumb = configpage.getValue('employerid');

                companyname = configpage.getValue('legalname');
            }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname']
            });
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
                /*var filterOne = search.createFilter({ //create new filter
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

                if(filterVendor != '' && filterVendor != null){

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
              
                var stringContentReport = '';
                var periodString = retornaPeriodoString(periodName);

                var folderReportGenerated = fileCabinetId;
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
                var filteridUnico = search.createFilter({ //create new filter
                    name: 'custrecord_ns_decc_id_unico',
                    operator: search.Operator.IS,
                    values: Number(idUnico)
                });
                filters.push(filteridUnico);
                var result = searchLoad.run().getRange({
                    start: 0,
                    end: 1000
                }); //.each(function(result) {
    
                var i = 0;
                var cuentaMonto = parseFloat(0);
                var rucAdquiriente = '';
                var razAdquiriente = '';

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
                    //var campoRegistro21 = result[i].getValue(searchLoad.columns[21]);
                    stringContentReport =
                        stringContentReport + ' ' +
                        //campoRegistro06 + campoRegistro13 + campoRegistro09 + campoRegistro10 + campoRegistro11 + campoRegistro12 + 
                        //campoRegistro00 + campoRegistro15 + campoRegistro16 + campoRegistro14 + '\n';
                        campoRegistro06 +
                        '                                       ' +
                        campoRegistro00 + '    ' + campoRegistro09 + campoRegistro10 + campoRegistro11 + campoRegistro12 +
                        campoRegistro13 + campoRegistro14 + '    ' + campoRegistro16 + '\n';
                };

                cuentaMonto = parseFloat(cuentaMonto).toFixed(2) + '';
                cuentaMonto = cuentaMonto.replace('.', '');
                cuentaMonto = cuentaMonto.replace(',', '');
                cuentaMonto = ('000000000000000' + cuentaMonto).slice(-15);

                var anioTemp = periodString.substring(2, 4);

                var lineaPrincipal = '*' + rucAdquiriente + razAdquiriente + anioTemp + consecutivo + cuentaMonto;

                stringContentReport = lineaPrincipal + '\n' + stringContentReport;

                var d = new Date();

                log.debug('stringContentReport', stringContentReport);

                log.debug({
                    title: 'date:',
                    details: 'Fecha: ' + d.getDate() + '. Dia de la semana: ' + d.getDay() +
                        '. Mes (0 al 11): ' + d.getMonth() + '. Año: ' + d.getFullYear() +
                        '. Hora: ' + d.getHours() + '. Hora UTC: ' + d.getUTCHours() +
                        '. Minutos: ' + d.getMinutes() + '. Segundos: ' + d.getSeconds()
                });

                var fechaHoraGen = d.getDate() + '' + (d.getMonth() + 1) + '' + d.getFullYear() + '' + d.getHours() + '' + d.getMinutes() + '' + d.getSeconds();

                var nameReportGenerated = 'D' + fedIdNumb + anioTemp + consecutivo;

                log.debug('nameReportGenerated', nameReportGenerated);

                var fileObj = file.create({
                    name: nameReportGenerated + '.TXT',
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

                GuardarConsecutivo(consecutivo,result);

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
                        custrecord_ns_subsidiary_log_uni: filterSubsidiary,
                        custrecord_ns_periodo_log_uni: filterPostingPeriod,
                        custrecord_ns_report_log_uni: nameReportGenerated,
                        custrecord_ns_status_log_uni: 'Generated',
                        custrecord_ns_file_cabinet_log_uni: fileAux.url + '&_xd=T',
                        custrecord_ns_book_log_uni: 'Auto Detracciones BANCO NACION',
                        custrecord_ns_check_auto_dectra_log: true
                    };
                } else {
                    var nameData = {
                        custrecord_ns_periodo_log_uni: filterPostingPeriod,
                        custrecord_ns_report_log_uni: nameReportGenerated,
                        custrecord_ns_status_log_uni: 'Generated',
                        custrecord_ns_file_cabinet_log_uni: fileAux.url + '&_xd=T',
                        custrecord_ns_book_log_uni: 'Auto Detracciones BANCO NACION',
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

                var scriptTask = task.create({
                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                    scriptId: 'customscript_ns_sched_auto_detracc_sunat',
                    deploymentId: 'customdeploy_ns_sched_auto_detracc_sunat',
                    params: {
                        custscript_ns_subsi_auto_detracc_sunat: scriptObj.getParameter({ name: 'custscript_ns_subsi_bnacion_sunat_autode' }),
                        custscript_ns_period_auto_detracc_sunat: scriptObj.getParameter({ name: 'custscript_ns_perio_bnacion_sunat_autode' }),
                        custscript_ns_consecu_auto_detracc_sunat: consecutivo,
                        custscript_ns_client_auto_detracc_sunat: scriptObj.getParameter({ name: 'custscript_ns_client_bnacion_sunat_autod' }),
                        custscript_ns_id_unico_auto_dectra: idUnico
                    }
                });
                var scriptTaskId2 = scriptTask.submit();
            } catch (e) {
              log.debug('ERROR EN SCRIPT',e)
              /*  var subject = 'Fatal Error: Unable to transform salesorder to item fulfillment!';
                var authorId = -5;
                var recipientEmail = 'wfcg.only30@gmail.com';
                email.send({
                    author: authorId,
                    recipients: recipientEmail,
                    subject: subject,
                    body: 'Fatal error occurred in script: ' + runtime.getCurrentScript().id + '\n\n' + JSON.stringify(e)
                });*/
            }
        }

        /*function GuardarConsecutivo(consecutivo) {
            try {
                var recordConsecutivo = record.create({
                    type: 'customrecord_consecutivo_detrac'
                });

                recordConsecutivo.setValue({
                    fieldId: 'custrecord_consecutivo_detrac_num',
                    value: consecutivo
                });

                recordConsecutivo.save();
            } catch (err) {
                log.error('err', err);
            }
        }*/

        function GuardarConsecutivo(consecutivo,idRecordConsecutivo) {
          for(var i=0;i<idRecordConsecutivo.length; i++){
            log.debug('idRecordConsecutivo',idRecordConsecutivo[i].id)
            try {
                record.submitFields({
                    type: 'customrecord_ns_pe_detrac_pagar_unitario',
                    id: idRecordConsecutivo[i].id,
                    values: {
                        custrecord_ns_consec_auto_detrac_num: consecutivo,
                    },
                    options: {
                        enableSourcing: false,
                        ignoreMandatoryFields: true
                    }
                })
            } catch (err) {
                log.error('err', err);
            }
          } 
        }
        
        /*function ObtenerConsecutivo() {
            var newSearch = search.create({
                type: "customrecord_consecutivo_detrac",
                columns: [
                    search.createColumn({
                        name: "created",
                        sort: search.Sort.DESC,
                        label: "Date Created"
                    }),
                    search.createColumn({
                        name: "custrecord_consecutivo_detrac_num",
                        label: "Numero"
                    })
                ]
            });

            var searchResult = newSearch.run();

            var objResult = searchResult.getRange(0, 10);

            if (objResult != null && objResult.length != 0) {
                var columns = objResult[0].columns;

                var ultimo = objResult[0].getValue(columns[1]);

                ultimo = Number(ultimo) + 1;
            } else {
                ultimo = 1;
            }

            ultimo = completar_cero(4, ultimo);

            return ultimo;
        }*/

        function ObtenerConsecutivo() {
            var newSearch = search.create({
                type: "customrecord_ns_pe_detrac_pagar_unitario",
                filters: ['custrecord_ns_check_auto_dectraa','IS',true],
                columns: [
                    search.createColumn({
                        name: "created",
                        sort: search.Sort.DESC,
                        label: "Date Created"
                    }),
                    search.createColumn({
                        name: "custrecord_ns_consec_auto_detrac_num",
                        label: "Numero"
                    })
                ]
            });

            var searchResult = newSearch.run();

            var objResult = searchResult.getRange(0, 10);

            if (objResult != null && objResult.length != 0) {
                var columns = objResult[0].columns;

                var ultimo = objResult[0].getValue(columns[1]);

                ultimo = Number(ultimo) + 1;
            } else {
                ultimo = 1;
            }

            ultimo = completar_cero(4, ultimo);

            return ultimo;
        }

        function completar_cero(long, valor) {
            var length = ('' + valor).length;
            if (length <= long) {
                if (long != length) {
                    for (var i = length; i < long; i++) {
                        valor = '0' + valor;
                    }
                } else {
                    return valor;
                }
                return valor;
            } else {
                valor = ('' + valor).substring(0, long);
                return valor;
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
                campoRegistro01 = valorAnio + valorMes;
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
                formula: "CASE WHEN {abbrev}='BILL' THEN {customer.defaulttaxreg}  WHEN {abbrev}='EXPREPT' THEN {custcol_ns_vendor.defaulttaxreg} END",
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

        return {
            execute: execute
        };
    });