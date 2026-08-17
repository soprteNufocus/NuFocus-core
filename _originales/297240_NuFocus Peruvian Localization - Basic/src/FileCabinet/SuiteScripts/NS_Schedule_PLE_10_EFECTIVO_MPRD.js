/**
 * @NApiVersion 2.x
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
 define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],

 function(search, record, runtime, log, file, config, format, task) {

     function getInputData() {
         try {
             var configpage = config.load({
                 type: config.Type.COMPANY_INFORMATION
             });

             var searchId = 'customsearch_ns_pe_inv_bal_det_10';

             var scriptObj = runtime.getCurrentScript();

             var filterSubsidiary = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_subsidiary_mprd'
             });

             var filterYearAcc = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_year_acc_mprd'
             });

             var filterFormat = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_format_mprd'
             });

             var filterPage = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_page_mprd'
             });

             if (filterPage == null || filterPage == '') {
                 filterPage = 0;
             }

             log.debug({
                 title: 'FILTROS INGRESADOS',
                 details: 'filterSubsidiary: ' + filterSubsidiary + ' - filterYearAcc: ' + filterYearAcc + ' - filterFormat ' + filterFormat + ' - filterPage ' + filterPage
             });

             var periodLookUp = search.lookupFields({
                 type: search.Type.ACCOUNTING_PERIOD,
                 id: filterYearAcc,
                 columns: ['startdate']
             });

             //var ArrCurrencies = ObtenerMonedas();

             var startdatePeriod_temp = periodLookUp.startdate;

             startdatePeriod_temp = format.parse({
                 value: startdatePeriod_temp,
                 type: format.Type.DATE
             });

             var periodYear = startdatePeriod_temp.getFullYear();

             var periodStartDate = new Date(periodYear, 0, 1);

             var periodEndDate = new Date(periodYear, 11, 31);

             var periodEndDateYearObject = periodEndDate.getFullYear();

             var periodEndDateMonthObject = periodEndDate.getMonth() + 1;

             var periodEndDateDayObject = periodEndDate.getDate();

             periodStartDate = format.format({
                 value: periodStartDate,
                 type: format.Type.DATE
             });

             periodEndDate = format.format({
                 value: periodEndDate,
                 type: format.Type.DATE
             });

             var periodForLog = getPeriodForLog(periodEndDate);

             var featureSubsidiary = runtime.isFeatureInEffect({
                 feature: "SUBSIDIARIES"
             });

             var recordIdAux = null;

             var customRecordAux = record.create({
                 type: 'customrecord_ns_custrec_gen_logs',
                 isDynamic: true
             });

             if (featureSubsidiary) {
                 var nameDataAux = {
                     custrecord_ns_subsidiary_log: filterSubsidiary,
                     custrecord_ns_report_log: "Procesando...",
                     custrecord_ns_status_log: "Procesando...",
                     custrecord_ns_file_cabinet_log: "",
                     custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 10",
                     custrecord_ns_periodo_log: periodForLog
                 };
             } else {
                 var nameDataAux = {
                     custrecord_ns_report_log: "Procesando...",
                     custrecord_ns_status_log: "Procesando...",
                     custrecord_ns_file_cabinet_log: "",
                     custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 10",
                     custrecord_ns_periodo_log: periodForLog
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

             var tipoFormato = file.Type.PLAINTEXT;

             if (filterFormat == 'CSV') {
                 tipoFormato = file.Type.CSV;
             }

             var corteRegistros = 25;

             if (featureSubsidiary) {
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
             //try {
             log.debug({
                 title: 'myObj',
                 details: 'INICIANDO REPORTE INVENTARIO DETALLE 10 - ' + fedIdNumb
             });
             //var cuentaRegistro = 0 ;
             var searchLoad = search.load({
                 id: searchId
             });
             var filters = searchLoad.filters; //reference Search.filters object to a new variable

             log.error('on or after', periodStartDate);

             /*var filterOne = search.createFilter({
                 name: 'startdate',
                 join: 'accountingperiod',
                 operator: search.Operator.ONORAFTER,
                 values: periodStartDate
             });*/

             log.error('on or before', periodEndDate);

             var filterTwo = search.createFilter({
                 name: 'startdate',
                 join: 'accountingperiod',
                 operator: search.Operator.ONORBEFORE,
                 values: periodEndDate
             });

             //filters.push(filterOne);

             filters.push(filterTwo);

             if (featureSubsidiary) {
                 var filterThree = search.createFilter({
                     name: 'subsidiary',
                     operator: search.Operator.ANYOF,
                     values: filterSubsidiary
                 });

                 filters.push(filterThree);
             }

             var stringContentReport = '';

             var periodString = '';

             var folderReportGenerated = fileCabinetId;

             var intDMinReg = (filterPage * 40000);

             var intDMaxReg = intDMinReg + 1000;

             var DbolStop = false;

             var flag_rellamado = false;

             var savedsearch = searchLoad.run();

             var ArrReturn = [];

             while (!DbolStop) {
                 var objResult = savedsearch.getRange(intDMinReg, intDMaxReg);

                 if (objResult != null) {

                     if (objResult.length != 1000) {
                         DbolStop = true;
                     }

                     for (var i = 0; i < objResult.length; i++) {
                         var columns = objResult[i].columns;

                         var arrTemp = [];

                         tieneInfo = '1';

                         var Tienesaldo = objResult[i].getValue(columns[5])
                        if (Tienesaldo != 0){
                          // 0. Periodo
                         var campoRegistro00 = '' + periodEndDateYearObject + periodEndDateMonthObject + periodEndDateDayObject;

                         // 1. Cod. Cuenta Contable
                         var AccountID = objResult[i].getValue(columns[1]);

                         //var campoRegistro01 = ValidarCaracteres(objResult[i].getValue(columns[1]));
                         var campoRegistro01 = AccountID;

                         // 2. Cod. Entidad Financiera
                         var campoRegistro02 = ValidarCaracteres(objResult[i].getValue(columns[2]));
                         

                         // 3. Número Cuenta Entidad Financiera
                         if (campoRegistro02 == '99') {
                             var campoRegistro03 = '-';
                         } else {
                             if (objResult[i].getValue(columns[3]) != '- None -') {
                                 var campoRegistro03 = ValidarCaracteres(objResult[i].getValue(columns[3]));
                             } else {
                                 var campoRegistro03 = '';
                             }
                         }

                         // 4. Moneda
                         //var currencySymbol = ObtenerCurrency(AccountID);
                         var campoRegistro04 = AccountID;

                         var saldo = objResult[i].getValue(columns[5]);

                         if (saldo > 0) {
                             var campoRegistro05 = Math.abs(saldo);

                             var campoRegistro06 = '0.00';
                         } else if (saldo < 0) {
                             var campoRegistro05 = '0.00';

                             var campoRegistro06 = Math.abs(saldo);

                         } else {
                             var campoRegistro05 = '0.00';

                             var campoRegistro06 = '0.00';
                         }

                         // 7. Estado de la operación
                         var campoRegistro07;

                         var añoPeriodo = campoRegistro00.substring(0, 4);

                         if (añoPeriodo == periodYear) {
                             campoRegistro07 = '1';
                         } else {
                             campoRegistro07 = '8';
                         }

                         arrTemp.push(campoRegistro00);
                         arrTemp.push(campoRegistro01);
                         arrTemp.push(campoRegistro02);
                         arrTemp.push(campoRegistro03);
                         arrTemp.push(campoRegistro04);
                         arrTemp.push(campoRegistro05);
                         arrTemp.push(campoRegistro06);
                         arrTemp.push(campoRegistro07);

                         ArrReturn.push(arrTemp);
                        }

                         
                     }

                     if (!DbolStop) {
                         // Para el rellamado cada 40000
                         if (intDMaxReg == 40000) {
                             filterPage++;
                             DbolStop = true;
                             flag_rellamado = tue;
                         } else {
                             intDMinReg = intDMaxReg;
                             intDMaxReg += 1000;
                         }
                     }

                 } else {
                     DbolStop = true;
                 }
             }

             log.error('ArrReturn.length', ArrReturn.length);

             log.error('ArrReturn', ArrReturn);

             var arrRecord = [];
             arrRecord[0] = 'LOGID';
             arrRecord[1] = recordIdAux;

             var arrRellamado = [];
             arrRellamado[0] = 'RELLAMADO'
             arrRellamado[1] = flag_rellamado;

             var arrPage = [];
             arrPage[0] = 'PAGE'
             arrPage[1] = filterPage;

             ArrReturn.push(arrRecord);
             ArrReturn.push(arrRellamado);
             ArrReturn.push(arrPage);

             if (ArrReturn.length != 0) {
                 return ArrReturn;
             } else {
                 Nodata();
             }
         } catch (err) {
             log.error('err getInputData', err);
         }
     }

     function map(context) {
         try {
             var scriptObj = runtime.getCurrentScript();

             var filterFormat = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_format_mprd'
             });

             var arrTemp = JSON.parse(context.value);

             log.error("context", context.key);
             log.error('arrTemp map', arrTemp);

             if (['LOGID', 'RELLAMADO', 'PAGE'].indexOf(arrTemp[0]) >= 0) {
                var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                var mapArray = [arrTemp[0], arrTemp[1]];
                 context.write({
                     key: arrTemp[0],
                     value: {StrReturn: mapArray.join('|')}
                 });
             } else {
                 var campoRegistro00 = arrTemp[0];
                 var campoRegistro01 = arrTemp[1];

                 var accountLookUp = search.lookupFields({
                     type: search.Type.ACCOUNT,
                     id: campoRegistro01,
                     columns: ['number']
                 });

                 campoRegistro01 = accountLookUp.number;

                 var campoRegistro02 = arrTemp[2];
                 var campoRegistro03 = arrTemp[3];
                 var campoRegistro04 = ObtenerCurrency(arrTemp[4]);
                 var campoRegistro05 = (Number(arrTemp[5])).toFixed(2);
                 var campoRegistro06 = (Number(arrTemp[6])).toFixed(2);
                 var campoRegistro07 = arrTemp[7];

                 var separador = '';

                 if (filterFormat == 'CSV') {
                     separador = ',';
                 } else {
                     separador = '|';
                 }

                 var StrReturn = campoRegistro00 + separador + campoRegistro01 + separador +
                     campoRegistro02 + separador + campoRegistro03 + separador +
                     campoRegistro04 + separador + campoRegistro05 + separador +
                     campoRegistro06 + separador + campoRegistro07 + separador + '\r\n';

                 var mapArray = [campoRegistro00, campoRegistro01, campoRegistro02, campoRegistro03, campoRegistro04, campoRegistro05, campoRegistro06, campoRegistro07,"\r\n"];
                 log.error("mapArray", mapArray);
                 context.write({
                     key: "A"+arrTemp[0],
                     value: {StrReturn: StrReturn
                    }
                 });
             }
         } catch (err) {
             log.error('err map', err);
         }
     }

     function summarize(context) {
         try {
             var scriptObj = runtime.getCurrentScript();

             var filterFormat = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_format_mprd'
             });

             var filterSubsidiary = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_subsidiary_mprd'
             });

             var filterYearAcc = scriptObj.getParameter({
                 name: 'custscript_ns_ple_10_year_acc_mprd'
             });

             var featureSubsidiary = runtime.isFeatureInEffect({
                 feature: "SUBSIDIARIES"
             });

             var featureSuiteTax = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
             });

             var arrContentReport = [];
             var stringContentReport = '';
             var logID = '';

             var separador = '';

             if (filterFormat == 'CSV') {
                 separador = ',';
             } else {
                 separador = '|';
             }

             context.output.iterator().each(function (key, value) {
                log.error("key", key);
                log.error("value", value);/*
                var array = JSON.parse(value);

                if (array[0] == 'LOGID') {
                    logID = array[1];
                } else if (array[0] == 'RELLAMADO') {
                    flag_rellamado = array[1];
                } else if (array[0] == 'PAGE') {
                    filterPage = array[1];
                } else {
                    array.push("\n");
                    arrContentReport.push(array);
                }*/

                 var objString = JSON.parse(value);

                 if(objString.StrReturn.split('|')[0] == 'LOGID'){
                     log.error('objString.StrReturn', objString.StrReturn);
                     logID = objString.StrReturn.split('|')[1];
                 }else if(objString.StrReturn.split('|')[0] == 'RELLAMADO'){
                     log.error('objString.StrReturn', objString.StrReturn);
                     flag_rellamado = objString.StrReturn.split('|')[1];
                 }else if(objString.StrReturn.split('|')[0] == 'PAGE'){
                     log.error('objString.StrReturn', objString.StrReturn);
                     filterPage = objString.StrReturn.split('|')[1];
                 }else{
                     var arrTemp = objString.StrReturn.split(separador);
                     arrContentReport.push(arrTemp);
                 }

                 return true;
             });

             recordIdAux = logID;

             arrContentReport.sort(sortFunctionTwo);

             function sortFunctionTwo(a, b) {
                 var aAct = a[1];
                 var bAct = b[1];

                 return (aAct < bAct) ? -1 : (aAct > bAct) ? 1 : 0;
             }

             for(var i = 0; i < arrContentReport.length; i++){
                 for(var j = 0; j < arrContentReport[i].length; j++){
                     if(j != arrContentReport[i].length - 1){
                         stringContentReport += arrContentReport[i][j] + '|';
                     }
                 }

                 if(i != arrContentReport.length - 1){
                     stringContentReport += '\r\n';
                 }
             }

             if(stringContentReport != ''){
                 var tieneInfo = 1;
             }else{
                 var tieneInfo = 0;
             }

             var periodLookUp = search.lookupFields({
                 type: search.Type.ACCOUNTING_PERIOD,
                 id: filterYearAcc,
                 columns: ['startdate']
             });

             var startdatePeriod_temp = periodLookUp.startdate;

             startdatePeriod_temp = format.parse({
                 value: startdatePeriod_temp,
                 type: format.Type.DATE
             });

             var periodYear = startdatePeriod_temp.getFullYear();

             if (featureSubsidiary) {  
                var _taxInformationColumn = featureSuiteTax ? "taxregistrationnumber" : "taxidnum";
                log.error('taxInformationColumn', _taxInformationColumn);
                fedIdNumb = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: [_taxInformationColumn]
                    });
                if (fedIdNumb[_taxInformationColumn]) {
                        fedIdNumb = fedIdNumb[_taxInformationColumn];
                } else {
                        fedIdNumb = ''; 
                    }
            } else {
                fedIdNumb = config.load({ type: config.Type.COMPANY_INFORMATION }).getValue('employerid');
            }
             if(filterPage != 0 || flag_rellamado == 'true'){
                 var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030200' + '01' + '1' + tieneInfo + '1' + '1' + '_' + filterPage;
             }else{
                 var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030200' + '01' + '1' + tieneInfo + '1' + '1';
             }

             if(filterFormat == 'CSV'){
                 nameReportGenerated = nameReportGenerated + '.csv';

                 var cabeceraCSV = 'Periodo,' + 'Codigo de la cuenta contable,' + 'Codigo de la Entidad financiera,' + 'Numero de la cuenta,' +
                     'Tipo de moneda,' + 'Saldo deudor,' + 'Saldo acreedor,' + 'Estado de la operacion\r\n';

                 stringContentReport = stringContentReport.replace(/\|/g, ',');

                 stringContentReport = cabeceraCSV + stringContentReport;
             }else{
                 nameReportGenerated = nameReportGenerated + '.txt';
             }

             var tipoFormato = file.Type.PLAINTEXT;

             if (filterFormat == 'CSV') {
                 tipoFormato = file.Type.CSV;
             }

             var fileCabinetId = scriptObj.getParameter({
                 name: 'custscript_ns_filecabinet_id'
             });

             var folderReportGenerated = fileCabinetId;

             if(stringContentReport != ''){
                 var fileObj = file.create({
                     name: nameReportGenerated,
                     fileType: tipoFormato,
                     contents: stringContentReport,
                     encoding: file.Encoding.UTF8,
                     folder: folderReportGenerated,
                     isOnline: true
                 });

                 var fileId = fileObj.save();

                 var fileAux = file.load({
                     id: fileId
                 });

                 var customRecord = record.load({
                     type: 'customrecord_ns_custrec_gen_logs',
                     id: recordIdAux
                 });

                 log.error('fileAux.url', fileAux.url);

                 if (featureSubsidiary) {
                     var nameData = {
                         custrecord_ns_subsidiary_log: filterSubsidiary,
                         custrecord_ns_report_log: nameReportGenerated,
                         custrecord_ns_status_log: 'Generated',
                         custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                         custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
                     };
                 } else {
                     var nameData = {
                         custrecord_ns_report_log: nameReportGenerated,
                         custrecord_ns_status_log: 'Generated',
                         custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                         custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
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
             }else{
                 var customRecord = record.load({
                     type: 'customrecord_ns_custrec_gen_logs',
                     id: recordIdAux
                 });

                 if (featureSubsidiary) {
                     var nameData = {
                         custrecord_ns_subsidiary_log: filterSubsidiary,
                         custrecord_ns_report_log: 'No Data',
                         custrecord_ns_status_log: 'No Data',
                         custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
                     };
                 } else {
                     var nameData = {
                         custrecord_ns_report_log: 'No Data',
                         custrecord_ns_status_log: 'No Data',
                         custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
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
             }

             if(flag_rellamado == 'true'){
                 RellamarScript(filterPage, filterSubsidiary, filterYearAcc, filterFormat);
             }
         } catch (err) {
             log.error('err summarize', err);
         }
     }

     function RellamarScript(filterPage, filterSubsidiary, filterYearAcc, filterFormat){
         var scriptTask = task.create({
             taskType: task.TaskType.MAP_REDUCE,
             scriptId: 'customscript_ns_mprd_ple_10_efectivo',
             deploymentId: 'customdeploy_ns_mprd_ple_10_efectivo',
             params: {
                 custscript_ns_ple_10_subsidiary_mprd: filterSubsidiary,
                 custscript_ns_ple_10_year_acc_mprd: filterYearAcc,
                 custscript_ns_ple_10_format_mprd: filterFormat,
                 custscript_ns_ple_10_page_mprd: filterPage
             }
         });
         var scriptTaskId = scriptTask.submit();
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

     function ObtenerMonedas() {
         var ArrReturn = [];

         var savedsearch = search.create({
             type: search.Type.CURRENCY,
             columns: ['internalid', 'symbol']
         });

         var intDMinReg = 0;

         var intDMaxReg = 1000;

         var DbolStop = false;

         var savedsearch = savedsearch.run();

         while (!DbolStop) {
             var objResult = savedsearch.getRange(intDMinReg, intDMaxReg);

             if (objResult != null) {

                 if (objResult.length != 1000) {
                     DbolStop = true;
                 }

                 for (var i = 0; i < objResult.length; i++) {
                     var columns = objResult[i].columns;

                     var arrTemp = [];

                     // 0. Internal Id
                     arrTemp[0] = objResult[i].getValue(columns[0]);

                     // 1. Symbol
                     arrTemp[1] = objResult[i].getValue(columns[1]);

                     ArrReturn.push(arrTemp);
                 }

                 if (!DbolStop) {
                     intDMinReg = intDMaxReg;
                     intDMaxReg += 1000;
                 }
             } else {
                 DbolStop = true;
             }
         }

         return ArrReturn;
     }

     function ValidarCaracteres(s) {
         var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—ªº·@´%!¡.$&¿?Ñ-_";
         var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo--ao        Y  N";

         s = s.toString();
         for (var c = 0; c < s.length; c++) {
             for (var special = 0; special < AccChars.length; special++) {
                 if (s.charAt(c) == AccChars.charAt(special)) {
                     s = s.substring(0, c) + RegChars.charAt(special) + s.substring(c + 1, s.length);
                 }
             }
         }
         return s;
     }

     function ObtenerCurrency(accountID) {
         var AccountRecord = record.load({
             type: record.Type.ACCOUNT,
             id: accountID
         })

         var CurrencyID = AccountRecord.getValue({
             fieldId: 'currency'
         });

         var currencyLookUp = search.lookupFields({
             type: search.Type.CURRENCY,
             id: CurrencyID,
             columns: ['symbol']
         });

         log.error('currencyLookUp.symbol', currencyLookUp.symbol);

         return currencyLookUp.symbol;
     }

     function getPeriodForLog(periodEndDate){
         log.error('periodEndDate function', periodEndDate);

         var datosSearch = search.create({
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
         });

         datosSearch = datosSearch.run().getRange(0, 10);

         var idReturn;
         
         if (datosSearch != null && datosSearch != '') {
             var columns = datosSearch[0].columns;
             idReturn = datosSearch[0].getValue(columns[0]);
         }

         return idReturn;
     }

     return {
         getInputData: getInputData,
         map: map,
         summarize: summarize
     };
});