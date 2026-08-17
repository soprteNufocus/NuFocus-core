/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */

 //customscript_ns_schedule_pdt_0633_exec
//
//NS_Schedule_PDT_0633_exec.js

//ID 33


 define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
 function(search, record, email, runtime, log, file, task, config, format) {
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
          
         var searchId = 'customsearch_ns_pdt_0633_comp_percepcion'; 
         var scriptObj = runtime.getCurrentScript();
         var filterPostingPeriod = scriptObj.getParameter({
             name: 'custscript_ns_period_pdt0633_i'
         });  
         var filterSubsidiary = scriptObj.getParameter({
             name: 'custscript_ns_subsidiary_pdt0633_i'
         });  
         var filterFormat = scriptObj.getParameter({
             name: 'custscript_ns_formato_pdt0633_i'
         });

         var filterAccbook = scriptObj.getParameter("custscript_ns_acc_pdt0633_i");
         //var filterContext = scriptObj.getParameter("custscript_ns_contexto_pdt0633_i");

          var accounts = [''];
         var accountIds = findAccountsByMultipleAccounts(accounts);
         log.debug('accountIds',accountIds);
         var multibookname = getMultibookName(filterAccbook);

         var filterPage = scriptObj.getParameter({
            name: 'custscript_ns_page_pdt0633_i'
        });
         var filterArchivosGen = scriptObj.getParameter({
             name: 'custscript_ns_archivosgen_pdt0633_i'
         });
         var fileIdLog = scriptObj.getParameter({
             name: 'custscript_ns_log_pdt0633_i'
         });
         var incluirDocs = scriptObj.getParameter({
             name: 'custscript_ns_incluir_pdt0633_i'
         });
         var json = {
             "filterPostingPeriod": filterPostingPeriod,
             "filterSubsidiary": filterSubsidiary,
             "filterFormat": filterFormat, 
             "filterArchivosGen": filterArchivosGen,
             "fileIdLog": fileIdLog,
             "filterPage": filterPage,
             "incluirDocs": incluirDocs
         }
         filterPage = parseInt(filterPage, 10);

         log.error("json", json);
         log.error('incluirDocs', incluirDocs);

         if (filterArchivosGen == null) {
             filterArchivosGen = '';
         }
         /*Se imprime los parámetros obtenidos*/
         log.debug({
             title: 'PARAMETROS OBTENIDOS',
             details: filterPostingPeriod + ' - ' + filterSubsidiary + ' - ' + filterFormat + ' - '  + filterArchivosGen + ' - ' + fileIdLog + ' - ' + filterPage + ' - ' + filterAccbook + ' - ' + multibookname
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
                     custrecord_ns_book_log: "PDT 0633 Agente de Percepcion - " + multibookname
                 };
             }else{
                 var nameDataAux = {
                     custrecord_ns_periodo_log: filterPostingPeriod,
                     custrecord_ns_report_log: "Procesando...",
                     custrecord_ns_status_log: "Procesando...",
                     custrecord_ns_file_cabinet_log: "",
                     custrecord_ns_book_log: "PDT 0633 Agente de Percepcion - " + multibookname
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
             var subLookup = search.lookupFields({
                 type: search.Type.SUBSIDIARY,
                 id: filterSubsidiary,
                 columns: ['taxidnum']
             });
             var fedIdNumb = subLookup.taxidnum;
         }else{
             var fedIdNumb = configpage.getValue('employerid');
         }
         
         var perLookup = search.lookupFields({
             type: search.Type.ACCOUNTING_PERIOD,
             id: filterPostingPeriod,
             columns: ['periodname', 'startdate']
         });

         periodStartDate = perLookup.startdate;

         var perLookup = perLookup.periodname;
         log.debug({
            title: 'PARAMETROS OBTENIDOS',
            details: 'periodStartDate '+periodStartDate +' _ ' + 'perLookup '+perLookup 
        });
         
         
         var fileCabinetId = scriptObj.getParameter({
             name: 'custscript_ns_filecabinet_id'
         });  
         var tieneInfo = 0;
         try {
             log.debug({
                 title: 'myObj',
                 details: 'INICIANDO SCHEDULED PDT 0633 ' + fedIdNumb
             });
             /*SE CONECTA AL SEARCH*/  
             var searchLoad = search.load({
                 id: searchId
             });

             var filters = searchLoad.filters;  
             var filterOne = search.createFilter({  
                 name: 'postingperiod',
                 operator: search.Operator.ANYOF,
                 values: filterPostingPeriod
             });
              
             filters.push(filterOne);  /*SE AGREGA EL FILTRO DE POSTINGPERIOD*/
             
             if(featureSubsidiary || featureSubsidiary == 'T'){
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
                 filters.push(filterThree);  /*SE AGREGA EL FILTRO DEL PAIS*/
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
             
             log.debug("Cantidad de registros", result.length);  
             
             var i = 0;
              
             for (i; i < result.length; i++) { /*SE HACE EL RECORRIDO DE CADA REGISTRO EN SU RESPECTIVA COLUMNA*/
                tieneInfo = '1';
                columns = result[i].columns;
                var strn; 
                var campoRegistro01 = result[i].getValue(columns[0]); /*Campo RUC PROVEEDOR - 1*/
                var campoRegistro02; /*result[i].getValue(columns[1]) - Campo RAZON SOCIAL - 2*/
                var campoRegistro03; /*result[i].getValue(columns[2]) - Campo APELLIDO PATERNO - 3*/
                var campoRegistro04; /*result[i].getValue(columns[2]) - Campo APELLIDO MATERNO - 4*/
                var campoRegistro05; /*result[i].getValue(columns[3]) - Campo NOMBRES - 5*/

                if(campoRegistro01 == '' || campoRegistro01 == 'undefined' || campoRegistro01 == undefined || campoRegistro01 == 'NaN'){
                    campoRegistro01 = '';
                }else if(campoRegistro01.charAt(0)=='1'){ //RUC COMIENZA CON 1
                    campoRegistro02 = '';      /*Campo RAZON SOCIAL*/
                    campoRegistro03 = result[i].getValue(columns[2]); /*Campo APELLIDO PATERNO - 3*/
                    if (campoRegistro03 == '- None -' || campoRegistro03 == '') {
                        campoRegistro03 = '';
                    } else {
                        strn = campoRegistro03.split(' ');
                        if (strn.length > 1) {
                            campoRegistro03 = strn[0];
                            strn = strn[1]
                        }
                    }
                    campoRegistro04 = result[i].getValue(columns[2]); /*Campo APELLIDO MATERNO - 4*/
                    if (campoRegistro04 == '- None -' || campoRegistro04 == '') {
                        campoRegistro04 = '';
                    } else {
                            campoRegistro04 = strn;
                    }
                    campoRegistro05 = result[i].getValue(columns[3]); /*Campo NOMBRES - 5*/

                }else if(campoRegistro01.charAt(0)=='2'){ //RUC COMIENZA CON 2
                    campoRegistro02 = result[i].getValue(columns[1]); campoRegistro02 = campoRegistro02.substring(0,40); /*Campo RAZON SOCIAL - 2*/
                    campoRegistro03 = ''; /*Campo APELLIDO PATERNO - 3*/
                    campoRegistro04 = ''; /*Campo APELLIDO MATERNO - 4*/
                    campoRegistro05 = ''; /*Campo NOMBRES - 5*/
                }

                var campoRegistro06 = result[i].getValue(columns[4]); /*Campo SERIE DEL COMPROBANTE DE PERCEPCIÓN - 6*/
                if(campoRegistro06.length>4){
                    if(campoRegistro06.charAt(0)=='0'){
                        campoRegistro06 = campoRegistro06.substring(campoRegistro06.length - 4);
                    }else{
                        campoRegistro06 = campoRegistro06.substring(0,4);
                    }
                }

                
                var campoRegistro07 = result[i].getValue(columns[5]); /*Campo NÚMERO DEL COMPROBANTE DE PERCEPCIÓN - 7*/
                if(campoRegistro07 == '' || campoRegistro07 == 'undefined' || campoRegistro07 == undefined || campoRegistro07 == 'NaN'){
                    campoRegistro07 == '';
                }else{
                    campoRegistro07 = campoRegistro07.substring(0,8); 
                }
                var campoRegistro08 = result[i].getValue(columns[6]); /*Campo FECHA DE EMISIÓN DEL COMPROBANTE DE PERCEPCIÓN - 8*/
                var campoRegistro09 = parseFloat((result[i].getValue(columns[7])).replace(',', '')).toFixed(2); /*Campo MONTO DE PAGO DEL COMPROBANTE DE PERCEPCIÓN - 9*/
                var campoRegistro10 = result[i].getValue(columns[8]); /*Campo TIPO DE COMPROBANTE DE PAGO - 10*/

                if(campoRegistro10 == '' || campoRegistro10 == 'undefined' || campoRegistro10 == undefined || campoRegistro10 == 'NaN'){
                    campoRegistro10 = '';
                }else if(campoRegistro10.toLowerCase() == 'factura'){
                    campoRegistro10 = '01';
                }else if(campoRegistro10.toLowerCase() == 'boleta de venta'){
                    campoRegistro10 = '03';
                }else if(campoRegistro10.toLowerCase() == 'nota de credito' || campoRegistro10.toLowerCase() == 'nota de crédito'){
                    campoRegistro10 = '07';
                }else if(campoRegistro10.toLowerCase() == 'nota de debito' || campoRegistro10.toLowerCase() == 'nota de débito'){
                    campoRegistro10 = '08';
                }else if(campoRegistro10.toLowerCase() == 'ticket de maquina registradora' || campoRegistro10.toLowerCase() == 'ticket de máquina registradora' || campoRegistro10.toLowerCase().split(' ')[0]=='ticket'){
                    campoRegistro10 = '12';
                }else{
                    campoRegistro10 = '99';
                }

                var campoRegistro11 = result[i].getValue(columns[9]); /*Campo SERIE DEL COMPROBANTE DE PAGO - 11*/ 
                if(campoRegistro11.length > 4){
                    if(campoRegistro11.charAt(0)=='0'){
                        campoRegistro11 = campoRegistro11.substring(campoRegistro11.length - 4);
                    }else{
                        campoRegistro11 = campoRegistro11.substring(0,4);
                    }
                }
                var campoRegistro12 = result[i].getValue(columns[10]); /*Campo NÚMERO DE COMPROBANTE DE PAGO - 12*/
                if(campoRegistro12 == '' || campoRegistro12 == 'undefined' || campoRegistro12 == undefined || campoRegistro12 == 'NaN'){
                    campoRegistro12 = '';
                }else{
                    campoRegistro12 = campoRegistro12.substring(0,8);
                }
                var campoRegistro13 = result[i].getValue(columns[11]); /*Campo FECHA DE EMISIÓN DEL COMPROBANTE DE PAGO - 13*/
                var campoRegistro14 = parseFloat((result[i].getValue(columns[12])).replace(',', '')).toFixed(2); /*Campo VALOR TOTAL DEL COMPROBANTE DE PAGO - 14*/
                
                /*Limpiando variables*/
                campoRegistro01 = isEmpty(campoRegistro01);
                campoRegistro02 = isEmpty(campoRegistro02);
                campoRegistro03 = isEmpty(campoRegistro03);
                campoRegistro04 = isEmpty(campoRegistro04);
                campoRegistro05 = isEmpty(campoRegistro05);
                campoRegistro06 = isEmpty(campoRegistro06);
                campoRegistro07 = isEmpty(campoRegistro07);
                campoRegistro08 = isEmpty(campoRegistro08);
                campoRegistro09 = isEmpty(campoRegistro09);
                campoRegistro10 = isEmpty(campoRegistro10);
                campoRegistro11 = isEmpty(campoRegistro11);
                campoRegistro12 = isEmpty(campoRegistro12);
                campoRegistro13 = isEmpty(campoRegistro13);
                campoRegistro14 = isEmpty(campoRegistro14);

                stringContentReport =
                    stringContentReport  + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                    campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' + 
                    campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' + 
                    campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|\r\n';
                    
             };

             log.error('imprimiendo registros', stringContentReport); /*SE IMPRIME EL RESULTADO*/

             
             var newDate = new Date();
             var nameReportGenerated = '0633' + fedIdNumb + retornaPeriodoString(periodStartDate); 
             if (cambiaCSV) {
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
                 details: 'FINALIZANDO SCHEDULED PDT 0633, FILE GENERADO ' + fileId
             });
             var cadenaFileGen = '';
             if (filterPage == 0) {
                 filterArchivosGen = fileId;
             } else {
                 filterArchivosGen = filterArchivosGen + ';' + fileId;
             }
             if (i == 1000) {
                 log.error('enviar incluirDocs', incluirDocs);
                 var scriptTask = task.create({
                     taskType: task.TaskType.SCHEDULED_SCRIPT,
                     scriptId: 'customscript_ns_schedule_pdt_0633_exec',
                     deploymentId: 'customdeploy_ns_schedule_pdt_0633_exec',
                     params: {
                         custscript_ns_subsidiary_pdt0633_i: filterSubsidiary,
                         custscript_ns_period_pdt0633_i: filterPostingPeriod,
                         custscript_ns_formato_pdt0633_i: filterFormat, 
                         custscript_ns_archivosgen_pdt0633_i: filterArchivosGen,
                         custscript_ns_log_pdt0633_i: recordIdAux,
                         custscript_ns_page_pdt0633_i: filterPage + 1,
                         custscript_ns_incluir_pdt0633_i: incluirDocs
                     }
                 });
                 var scriptTaskId = scriptTask.submit();
             } else {
                var cabeceraCSV = 'RUC PROVEEDOR,' +
                'RAZON SOCIAL,' + 
                'APELLIDO PATERNO,' +
                'APELLIDO MATERNO,' +
                'NOMBRES,' +
                'SERIE DEL COMPROBANTE DE RETENCIÓN,' +
                'NÚMERO DEL COMPROBANTE DE RETENCIÓN,' +
                'FECHA DE EMISIÓN DEL COMPROBANTE DE RETENCIÓN,' +
                'MONTO DE PAGO DEL COMPROBANTE DE RETENCIÓN,' +
                'TIPO DE COMPROBANTE DE PAGO,' +
                'SERIE DEL COMPROBANTE DE PAGO,' +
                'NÚMERO DE COMPROBANTE DE PAGO,' +
                'FECHA DE EMISIÓN DEL COMPROBANTE DE PAGO,' +
                'VALOR TOTAL DEL COMPROBANTE DE PAGO, \n';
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
                     var nameReportGenerated_N = '0633' + fedIdNumb + retornaPeriodoString(periodStartDate);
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
                     if(featureSubsidiary || featureSubsidiary == 'T'){
                         var nameData = {
                             custrecord_ns_subsidiary_log: filterSubsidiary,
                             custrecord_ns_periodo_log: filterPostingPeriod,
                             custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                             custrecord_ns_status_log: 'Generated',
                             custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                             custrecord_ns_book_log: 'PDT 0633 Agente de Percepcion - ' + multibookname
                         };
                     }else{
                         var nameData = {
                             custrecord_ns_periodo_log: filterPostingPeriod,
                             custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                             custrecord_ns_status_log: 'Generated',
                             custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                             custrecord_ns_book_log: 'PDT 0633 Agente de Percepcion - ' + multibookname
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
                         var nameReportGenerated_N = '0633' + fedIdNumb + retornaPeriodoString(periodStartDate) + '_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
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
                         if(featureSubsidiary || featureSubsidiary == 'T'){
                             var nameData = {
                                 custrecord_ns_subsidiary_log: filterSubsidiary,
                                 custrecord_ns_periodo_log: filterPostingPeriod,
                                 custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                 custrecord_ns_status_log: 'Generated',
                                 custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                 custrecord_ns_book_log: 'PDT 0633 Agente de Percepcion - ' + multibookname
                             };
                         }else{
                             var nameData = {
                                 custrecord_ns_periodo_log: filterPostingPeriod,
                                 custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                 custrecord_ns_status_log: 'Generated',
                                 custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                 custrecord_ns_book_log: 'PDT 0633 Agente de Percepcion - ' + multibookname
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
                                 var nameReportGenerated_N = '0633' + fedIdNumb + retornaPeriodoString(periodStartDate) + '_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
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
                                 
                                 if(featureSubsidiary || featureSubsidiary == 'T'){
                                     var nameData = {
                                         custrecord_ns_subsidiary_log: filterSubsidiary,
                                         custrecord_ns_periodo_log: filterPostingPeriod,
                                         custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                         custrecord_ns_status_log: 'Generated',
                                         custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                         custrecord_ns_book_log: 'PDT 0633 Agente de Percepcion - ' + multibookname
                                     };
                                 }else{
                                     var nameData = {
                                         custrecord_ns_periodo_log: filterPostingPeriod,
                                         custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                         custrecord_ns_status_log: 'Generated',
                                         custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                         custrecord_ns_book_log: 'PDT 0633 Agente de Percepcion - ' + multibookname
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
     function isEmpty(field){
        if(field=='' || field=='undefined' || field==undefined || field=='NaN'){
           field='';
        }
       return field;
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
        else{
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

         if((month + '').length == 1){
             month = '0' + month;
         }

         var year = periodStartDate.getFullYear();

         return '' + year + month /*+ '00'*/;
     }

     return {
         execute: execute
     };
 });