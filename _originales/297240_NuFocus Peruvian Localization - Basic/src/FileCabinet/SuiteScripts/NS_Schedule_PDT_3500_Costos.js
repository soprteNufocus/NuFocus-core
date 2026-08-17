/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */


//customscript_ns_schedule_pdt_3500_costos
//NS_Schedule_PDT_3500_Costos.js

//ID 31

define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function (search, record, email, runtime, log, file, task, config, format) {
        var periodStartDate;

        function execute(context) {
            var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            var isMultibookingEnabled = runtime.isFeatureInEffect({
                feature: "MULTIBOOK"
            });

            var configpage = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
             
            var searchId = 'customsearch_ns_daot_3500_costos';
            var scriptObj = runtime.getCurrentScript();
            /*Valor UIT 2022*/
            var uit = scriptObj.getParameter({
                name: 'custscript_ns_config_tc'
            });
            uit = 4700;
            var uitEvaluar = uit * 2;
            /*Valor UIT 2022*/
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_pdt3500_c'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_pdt3500_c'
            }); //2;
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_pdt3500_c'
            });

            var filterAccbook = scriptObj.getParameter("custscript_ns_acc_pdt3500_c");
            

            var accounts = [''];
            var accountIds = findAccountsByMultipleAccounts(accounts);
            log.debug('accountIds'.accountIds);
            var multibookname = getMultibookName(filterAccbook);

            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_pdt3500_c'
            });
            log.error('vaFilter',filterPage);

            var filterPage2 = scriptObj.getParameter({
                name: 'custscript_ns_page2_pdt3500_c'
            }); //2;

            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivosgen_pdt3500_c'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_log_pdt3500_c'
            });
            var incluirDocs = scriptObj.getParameter({
                name: 'custscript_ns_incluir_pdt3500_c'
            });
            var json = {
                "filterPostingPeriod": filterPostingPeriod,
                "filterSubsidiary": filterSubsidiary,
                "filterFormat": filterFormat, 
                "filterArchivosGen": filterArchivosGen,
                "fileIdLog": fileIdLog,
                "filterPage": filterPage,
                "filterPage2": filterPage2,
                "incluirDocs": incluirDocs
            }

            filterPage = parseInt(filterPage, 10);
            filterPage2 = parseInt(filterPage2, 10);

            log.error("json", json);
            log.error('incluirDocs', incluirDocs);

            if (filterArchivosGen == null) {
                filterArchivosGen = '';
            }
            /*Se imprime los parámetros obtenidos*/
            log.debug({
                title: 'PARAMETROS OBTENIDOS',
                details: filterPostingPeriod + ' - ' + filterSubsidiary + ' - '+ uit + ' - ' + filterFormat +  ' - ' + filterArchivosGen + ' - ' + fileIdLog + ' - ' + filterPage + ' - ' + filterPage2 + ' - ' + filterAccbook + ' - ' + multibookname
            });


            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname', 'startdate']
            });

            periodStartDate = perLookup.startdate;

            var perLookup = perLookup.periodname;


            /*Obteniendo el Año*/
            var periodRecord = {
                endDate: "",
                periodYear: "",
                periodIdForLog: ""
            };
            var periodSearch = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['startdate']
            });

            var startDate = format.parse({
                value: periodSearch.startdate,
                type: format.Type.DATE
            });

            var periodYear = startDate.getFullYear();
            var periodEndDate = new Date(periodYear, 11, 31);
            periodRecord.periodYear = periodYear;
            periodRecord.endDate = format.format({
                value: periodEndDate,
                type: format.Type.DATE
            });
            periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
            filterPostingPeriod = periodRecord.periodIdForLog;
            log.error("periodYear", periodYear);
            /*Obteniendo el Año*/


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
                        custrecord_ns_book_log: "PDT 3500 DAOT Costos - " + multibookname
                    };
                } else {
                    var nameDataAux = {
                        custrecord_ns_periodo_log: filterPostingPeriod,
                        custrecord_ns_report_log: "Procesando...",
                        custrecord_ns_status_log: "Procesando...",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: "PDT 3500 DAOT Costos - " + multibookname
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
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum']
                });
                var fedIdNumb = subLookup.taxidnum;
            } else {
                var fedIdNumb = configpage.getValue('employerid');
            }

            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223
            var tieneInfo = 0;


            try {
                log.debug({
                    title: 'myObj',
                    details: 'INICIANDO SCHEDULED PDT 3500 DAOT COSTOS ' + fedIdNumb
                });

                /*FECHA INICIAL Y FECHA FINAL*/
                var periodStartDate = new Date(periodYear, 0, 1);
			    var periodEndDate = new Date(periodYear, 11, 31);
			    var periodEndDateYearObject = periodEndDate.getFullYear();
			    var periodEndDateMonthObject = periodEndDate.getMonth() + 1;
			    var periodEndDateDayObject = periodEndDate.getDate();

                periodStartDate = format.format({
			    	value : periodStartDate,
			        type  : format.Type.DATE
			    });

			    periodEndDate = format.format({
			        value : periodEndDate,
			        type  : format.Type.DATE
			    });
                /*SE CONECTA AL SEARCH*/
                var searchLoad = search.load({
                    id: searchId
                });

                log.debug("periodStartDate",periodStartDate);
                log.debug("periodEndDate",periodEndDate);
                log.error("searchLoad",searchLoad);

                var filters = searchLoad.filters;  

                var filterOne = search.createFilter({
				    name: 'startdate',
				    join: 'accountingperiod',
				    operator: search.Operator.AFTER,
				    values: periodStartDate
			    });

                filters.push(filterOne);  /*SE AGREGA EL FILTRO DE INICIO DE FECHA*/

                log.error("filterOne",filterOne);

                var filterOneTwo = search.createFilter({
                    name: 'enddate',
                    join: 'accountingperiod',
                    operator: search.Operator.BEFORE,
                    values: periodEndDate
                });
                filters.push(filterOneTwo);  /*SE AGREGA EL FILTRO DE FIN DE FECHA*/

                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var filterTwo = search.createFilter({  
                        name: 'subsidiary',
                        operator: search.Operator.ANYOF,
                        values: filterSubsidiary
                    });

                    filters.push(filterTwo);  /*SE AGREGA EL FILTRO DE FIN DE subsidiary*/

                    var filterThree = search.createFilter({  
                        name: 'formulatext',
                        formula: '{subsidiary.country}',
                        operator: search.Operator.STARTSWITH,
                        values: 'PE'
                    });

                    filters.push(filterThree); /*SE AGREGA EL FILTRO DEL PAIS*/
                }
                var stringContentReport = ''; 
                var folderReportGenerated = fileCabinetId;

                if(isMultibookingEnabled){
                    var multibookFilter = search.createFilter({
                        name: 'accountingbook',
                        join: 'accountingtransaction',
                        operator: search.Operator.IS,
                        values: [filterAccbook]
                    });
                    filters.push(multibookFilter);
                 }

                /*SE OBTIENEN LOS RESULTADOS*/
                var result = searchLoad.run().getRange({
                    start: filterPage * 1000,
                    end: filterPage * 1000 + 1000
                });  
                log.debug('cantidad de registros',result.length);
                log.debug('result',result);
                var i = 0;
                var j = 0; 

                for (i; i < result.length; i++) { /*SE HACE EL RECORRIDO DE CADA REGISTRO EN SU RESPECTIVA COLUMNA*/
                    tieneInfo = '1';
                    columns = result[i].columns;
                    
                    var campoRegistro01 = result[i].getValue(columns[0]); /*Campo D_TIPODOC - 2*/

                    var campoRegistro02 = result[i].getValue(columns[1]); /*Campo D_NUMDOC - 3*/

                    var campoRegistro03 = result[i].getValue(columns[2]); /*Campo PERIODO - 4*/ 

                    var campoRegistro04 = result[i].getValue(columns[3]); /*Campo TIPO_PER - 5*/

                    /*CONCATENAR '0' SEGUN CODIGO DE TABLA 2*/
                    if (campoRegistro04 == '1') {
                        campoRegistro04 = '01';
                    } else if (campoRegistro04 == '2') {
                        campoRegistro04 = '02';
                    } else if (campoRegistro04 == '3') {
                        campoRegistro04 = '03';
                    } else if (campoRegistro04 == '4') {
                        campoRegistro04 = '04';
                    }

                    var campoRegistro05 = result[i].getValue(columns[4]); /*Campo TIPO_DOC*/

                    var campoRegistro06 = result[i].getValue(columns[5]); /*Campo NUM_DOC*/
                    var campoRegistro07 = Math.round(Math.abs((result[i].getValue(columns[6])).replace(',', ''))); /*Campo IMPORTE*/
                    var campoRegistro08 = result[i].getValue(columns[7]); /*Campo AP_PATER*/
                    if (campoRegistro08 == '- None -') {
                        campoRegistro08 = '';
                    } else {
                        var strn = campoRegistro08.split(' ');
                        if (strn.length > 1) {
                            campoRegistro08 = strn[0];
                        }
                    }
                    var campoRegistro09 = result[i].getValue(columns[8]); /*Campo AP_MATER*/
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    } else {
                        var strn = campoRegistro09.split(' ');
                        if (strn.length > 1) {
                            campoRegistro09 = strn[1];
                        }
                    }
                    var campoRegistro10 = result[i].getValue(columns[9]); /*Campo NOMBRE1*/
                    if (campoRegistro10 == '- None -') {
                        campoRegistro10 = '';
                    } else {
                        var strn = campoRegistro10.split(' ');
                        if (strn.length > 1) {
                            campoRegistro10 = strn[0];
                        }
                    }
                    var campoRegistro11 = result[i].getValue(columns[9]); /*Campo NOMBRE2*/
                    if (campoRegistro11 == '- None -') {
                        campoRegistro11 = '';
                    } else {
                        var strn = campoRegistro11.split(' ');
                        if (strn.length > 1) {
                            campoRegistro11 = strn[1];
                        }else{
                            campoRegistro11 = '';
                        }
                    }
                    var campoRegistro12 = result[i].getValue(columns[11]); /*Campo RAZON SOCIAL*/
                    campoRegistro12 = campoRegistro12.substring(0,40);
                    if (campoRegistro12 == '- None -') {
                        campoRegistro12 = '';
                    }

                    if(campoRegistro04 =='02' ){
                        campoRegistro08 = ''; //Campo AP_PATER
                        campoRegistro09 = ''; //Campo AP_MATER
                        campoRegistro10 = ''; //Campo NOMBRE1
                        campoRegistro11 = ''; //Campo NOMBRE2
                    }else{
                        campoRegistro12 = ''; //Campo RAZON SOCIAL
                    }

                    /*if(campoRegistro05 =='6' ){
                        campoRegistro08 = ''; //Campo AP_PATER
                        campoRegistro09 = ''; //Campo AP_MATER
                        campoRegistro10 = ''; //Campo NOMBRE1
                        campoRegistro11 = ''; //Campo NOMBRE2
                    }else{
                        campoRegistro12 = ''; //Campo RAZON SOCIAL
                    }*/

                    /*Campo Importe mayor a uitEvaluar - 2 UIT del 2022*/
                    /*Campo Periodo debe ser igual al año seleccionado*/
                    if (campoRegistro07 > uitEvaluar && periodYear == campoRegistro03) {
                        j = j + 1;
                        stringContentReport =
                            stringContentReport + j + '|' + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                            campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' + campoRegistro08 + '|' + 
                            campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' + campoRegistro12 + '|\r\n';
                    }

                }
                log.error('imprimiendo registros', stringContentReport); /*SE IMPRIME EL RESULTADO*/

                var nameReportGenerated = 'COSTOS';
                var terminacionFile01 = '.txt';
                if (cambiaCSV) {
                    stringContentReport = stringContentReport.replace(/\|/g, ',');
                }
                var fileObj = file.create({
                    name: nameReportGenerated + terminacionFile01,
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
                    details: 'FINALIZANDO SCHEDULED PDT 3500 COSTOS, FILE GENERADO ' + fileId
                });
                var cadenaFileGen = '';
                if (filterPage == 0 || j < 1000) {
                    filterArchivosGen = fileId;
                } else {
                    filterArchivosGen = filterArchivosGen + ';' + fileId;
                }

                if (i == 1000) {
                    log.debug({
                        title: 'ESTATUS A',
                        details: 'CONTADOR ES 1000'
                    });
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_pdt_3500_costos',
                        deploymentId: 'customdeploy_ns_schedule_pdt_3500_costos',
                        params: {
                            custscript_ns_subsidiary_pdt3500_c: filterSubsidiary,
                            custscript_ns_period_pdt3500_c: filterPostingPeriod,
                            custscript_ns_page_pdt3500_c: filterPage + 1,
                            custscript_ns_page2_pdt3500_c: filterPage2 + 1,
                            custscript_ns_archivosgen_pdt3500_c: filterArchivosGen,
                            custscript_ns_formato_pdt3500_c: filterFormat,
                            custscript_ns_log_pdt3500_c: recordIdAux,
                            custscript_ns_incluir_pdt3500_c: incluirDocs
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                } else {
                    var cabeceraCSV = 'NUMERO CORRELATIVO ASIGNADO A CADA REGISTRO,' +
                        'TIPO DOCUMENTO DEL DECLARANTE,' +
                        'NUMERO DOCUMENTO DEL DECLARANTE,' +
                        'EJERCICIO A DECLARAR,' +
                        'TIPO DE PERSONA,' +
                        'TIPO DOCUMENTO DEL DECLARADO,' +
                        'NUMERO DE DOCUMENTO DEL DECLARADO,' +
                        'MONTO O IMPORTE TOTAL,' +
                        'APELLIDO PATERNO DEL DECLARADO,' +
                        'APELLIDO MATERNO DEL DECLARADO,' +
                        'PRIMER NOMBRE DEL DECLARADO,' +
                        'SEGUNDO NOMBRE DEL DECLARADO,' +
                        'RAZON SOCIAL DEL DECLARADO \n';
                        log.error('filterArchivosGen1',filterArchivosGen);
                    if (filterArchivosGen == fileId) {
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
                        var nameReportGenerated_N = 'COSTOS';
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
                                custrecord_ns_book_log: 'PDT 3500 DAOT Costos - ' + multibookname
                            };
                        } else {
                            var nameData = {
                                custrecord_ns_periodo_log: filterPostingPeriod,
                                custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                custrecord_ns_status_log: 'Generated',
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                custrecord_ns_book_log: 'PDT 3500 DAOT Costos - ' + multibookname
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
                    } else {
                        var cuentaRegistroCreado = 1;
                        var contentFile = '';
                        log.error('filesCreados',filesCreados);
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
                                var nameReportGenerated_N = 'COSTOS' + '_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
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
                                 
                                if (featureSubsidiary || featureSubsidiary == 'T') {
                                    var nameData = {
                                        custrecord_ns_subsidiary_log: filterSubsidiary,
                                        custrecord_ns_periodo_log: filterPostingPeriod,
                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                        custrecord_ns_status_log: 'Generated',
                                        custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                        custrecord_ns_book_log: 'PDT 3500 DAOT Costos - ' + multibookname
                                    };
                                } else {
                                    var nameData = {
                                        custrecord_ns_periodo_log: filterPostingPeriod,
                                        custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                        custrecord_ns_status_log: 'Generated',
                                        custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                        custrecord_ns_book_log: 'PDT 3500 DAOT Costos - ' + multibookname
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
                                
                            }
                        }
                    }
                }

            } catch (e) {
                log.error('e', e);
                var subject = 'Fatal Error: Unable to transform salesorder to item fulfillment!';
                var authorId = -5;
                var recipientEmail = 'jesus131624@gmail.com';
                email.send({
                    author: authorId,
                    recipients: recipientEmail,
                    subject: subject,
                    body: 'Fatal error occurred in script: ' + runtime.getCurrentScript().id + '\n\n' + JSON.stringify(e)
                });
            }

        }

        function getMultibookName(InternalId){
          if(InternalId){
            var accountingBookSearch = search.create({
                type: 'accountingbook',
                columns: ['internalid', 'name'],
                filters: [
                    search.createFilter({
                        name: 'internalid',
                        operator: search.Operator.IS,
                        values: InternalId
                    })
                ],
            });
            // var accountIds = []
            var bookName = ""
            accountingBookSearch.run().each(function(result){
                    bookName = result.getValue('name');
                    // log.debug('bookName1', bookName)
                    return true
                });
            
            log.debug('bookName2', bookName)
            // log.debug('searchResults', searchResults)
            return bookName
          }
          else {
            return ''
          }
            
        }

        function findAccountsByMultipleAccounts(Accounts){
            var accountsIds = [];
            var accountsSearch;
            var accountsStr = "";
            
            if(Accounts.length > 0){
    
               for(var i = 1; i < Accounts.length; i++){
                accountsStr += "'" + Accounts[i] + "'";
                if (i < Accounts.length - 1) {
                  accountsStr += ", ";
                }
               }
    
               var formulaTextAccounts = 'CASE WHEN SUBSTRING({number},1,2) IN (' + accountsStr + ') THEN 1 ELSE 0 END';
    
               for(var i = 0; i < Accounts.length; i++){
                var accountsSearch = search.create({
                    type: search.Type.ACCOUNT,
                    filters: [
                        search.createFilter({
                            name: 'number',
                            operator: search.Operator.STARTSWITH,
                            values: Accounts[i]
                        }),
                        search.createFilter({
                            name: 'custrecord_ns_localbook',
                            operator: search.Operator.IS,
                            values: true
                        })
                    ],
                    columns: ['internalid']
                });
                //log.debug("Numero de cuenta ", Accounts[i]);
    
                accountsSearch.run().each(function(result){
                    var accountId = result.getValue('internalid');
                    accountsIds.push(accountId);
                    return true;
                });
                log.debug('Cuentas de este numero ' , accountsIds);
               }
               log.debug('Texto formula ' , formulaTextAccounts);
            }else{
                var accountSearch = search.create({
                    type: search.Type.ACCOUNT,
                    filters: [
                        search.createFilter({
                            name: 'custrecord_ns_localbook',
                            operator: search.Operator.IS,
                            values: true
                        })
                    ],
                    columns: ['internalid']
                });
                log.debug("Cuentas de este numero ", Accounts[i]);
    
                accountSearch.run().each(function(result){
                    var accountId = result.getValue('internalid');
                    accountsIds.push(accountId);
                    return true
                });
                log.debug("Cuentas de este numero ", accountsIds);
            }
            return accountsIds;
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

        function getPeriodForLog(periodEndDate) {
            log.error("periodEndDate", periodEndDate);
            var resultSearch = search.create({
                type: "accountingperiod",
                filters: [
                    ["enddate", "on", periodEndDate]
                ],
                columns: [
                    search.createColumn({
                        name: "internalid",
                        sort: search.Sort.DESC,
                        label: "Internal ID"
                    })
                ]
            }).run().getRange(0, 10);
            var periodId = resultSearch[0].getValue(resultSearch[0].columns[0]);
            log.error("periodId", periodId);
            return periodId;
        }
        return {
            execute: execute
        };
    });