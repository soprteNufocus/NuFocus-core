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

                    var searchId = 'customsearch_ns_pe_inv_bal_det_14';

                    var scriptObj = runtime.getCurrentScript();

                    var filterSubsidiary = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_subsidiary_mprd'
                    });

                    var filterYearAcc = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_year_acc_mprd'
                    });

                    var filterFormat = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_format_mprd'
                    });

                    var filterPage = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_page_mprd'
                    });

                    var filterAcc = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_page_acc'
                    });

                    var filterContext = scriptObj.getParameter("custscript_ns_ple_14_context");

                    if (filterPage == null || filterPage == '') {
                        filterPage = 0;
                    }
                    // var accountsid = ['14']
                    var accountIds = findAccountsByMultipleAccounts(['14'], filterSubsidiary, filterContext)
                    log.debug('accountsIds', accountIds)

                    log.debug({
                        title: 'FILTROS INGRESADOS',
                        details: 'filterSubsidiary: ' + filterSubsidiary + ' - filterYearAcc: ' + filterYearAcc + ' - filterFormat ' + filterFormat + ' - filterPage ' + filterPage + ' - filterAcc: ' + filterAcc + ' - filterContext: ' + filterContext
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

                    var featureMultibooking = runtime.isFeatureInEffect({
                        feature: "MULTIBOOK"
                    });

                    var recordIdAux = null;

                    var customRecordAux = record.create({
                        type: 'customrecord_ns_custrec_gen_logs',
                        isDynamic: true
                    });
                  if (filterAcc!=null)
                  {
                    var bookName = getMultibookName(filterAcc);
                  }
                  else
                  {
                     var bookName='';
                  }

                    if (featureSubsidiary) {
                        var nameDataAux = {
                            custrecord_ns_subsidiary_log: filterSubsidiary,
                            custrecord_ns_report_log: "Procesando...",
                            custrecord_ns_status_log: "Procesando...",
                            custrecord_ns_file_cabinet_log: "",
                            custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 14 - " + bookName,
                            custrecord_ns_periodo_log: periodForLog
                        };
                    } else {
                        var nameDataAux = {
                            custrecord_ns_report_log: "Procesando...",
                            custrecord_ns_status_log: "Procesando...",
                            custrecord_ns_file_cabinet_log: "",
                            custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 14 - " + bookName,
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
                        details: 'INICIANDO REPORTE INVENTARIO DETALLE 14 - ' + fedIdNumb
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
                        name: 'trandate',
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

                    if (featureMultibooking){
                        if(filterAcc){
                            var multibookFilter = search.createFilter({
                                name: 'accountingbook',
                                join: 'accountingtransaction',
                                operator: search.Operator.IS,
                                values: [filterAcc]
                            });
                            filters.push(multibookFilter);
                        }else {
                            log.error('Error: Multibooking está habilitado pero accbook no está definido', filterAcc);
                        }
                        
                    }
               
                    if (featureMultibooking){
                        var formulaText = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
                        var reemplaza05Column = search.createColumn({
                            name: 'formulacurrency',
                            summary: 'SUM',
                            formula: "NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)"
                        });
                        searchLoad.columns[5]=reemplaza05Column;
                        // log.debug('searchLoad', searchLoad)
                        log.debug('reemplaza columna', true);
                    } else {
                        var formulaText = "CASE WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
                    }

                    var formulaFilter = search.createFilter({
                        name: 'formulatext',
                        operator: search.Operator.IS,
                        values: [1], 
                        formula: formulaText
                    });
        
                    //log.debug('formulaText', formulaText);
        
                    // Agrega la expresión de filtro al search
                    filters.push(formulaFilter);

                    log.debug('savedsearch', searchLoad)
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
                            log.error ("objResult",objResult)
                            for (var i = 0; i < objResult.length; i++) {
                                var columns = objResult[i].columns;

                                var arrTemp = [];

                                tieneInfo = '1';

                                // 0. Periodo
                                var campoRegistro00 = '' + periodEndDateYearObject + periodEndDateMonthObject + periodEndDateDayObject;
                                // 1. CUO
                                var campoRegistro01 = objResult[i].getValue(columns[0]);
                                // 2. Correlativo
                                var campoRegistro02 = 'M' + objResult[i].getValue(columns[0]);
                                // 3. Tipo de doc de identidad
                                var campoRegistro03 = objResult[i].getValue(columns[1]); 
                                // 4. Numero de doc de identidad
                                //var campoRegistro04 = objResult[i].getValue(columns[2]);
                                var campoRegistro04 = objResult[i].getValue(columns[2]) || '';
                                // 5. Nombres
                                var campoRegistro05 = objResult[i].getValue(columns[3]);
                                // 6. Fecha de emision
                                var campoRegistro06 = objResult[i].getValue(columns[4]);
                                // 7. Monto
                                var campoRegistro07 = objResult[i].getValue(columns[5]);
                                // 8. Estado
                                var campoRegistro08;

                                var anioTX = campoRegistro06.substring(6, 10);

                                if (anioTX == periodYear) {
                                    campoRegistro08 = '1';
                                } else {
                                    campoRegistro08 = '8';
                                }

                                arrTemp.push(campoRegistro00);
                                arrTemp.push(campoRegistro01);
                                arrTemp.push(campoRegistro02);
                                arrTemp.push(campoRegistro03);
                                arrTemp.push(campoRegistro04);
                                arrTemp.push(campoRegistro05);
                                arrTemp.push(campoRegistro06);
                                arrTemp.push(campoRegistro07);
                                arrTemp.push(campoRegistro08);

                                ArrReturn.push(arrTemp);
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

                    log.error('ArrReturn.length 1', ArrReturn.length);

                    //log.error('ArrReturn', ArrReturn);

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

                   log.error('ArrReturn.length 2', ArrReturn.length);

                    if (ArrReturn.length != 0) {
                        return ArrReturn;
                    } else {
                        Nodata();
                    }
                    //log.error('Output GetInputData', context.output);
                    log.error('Output GetInputData ArrReturn', ArrReturn);
                } catch (err) {
                    log.error('err getInputData', err);
                }
            }

            function map(context) {
                try {
                    var scriptObj = runtime.getCurrentScript();

                    var filterFormat = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_format_mprd'
                    });

                    var filterSubsidiary = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_subsidiary_mprd'
                    });

                    var featureSubsidiary = runtime.isFeatureInEffect({
                        feature: "SUBSIDIARIES"
                    });

                    var arrTemp = JSON.parse(context.value);

                    log.error('arrTemp map', arrTemp);
                    log.error('arrTemp map ', arrTemp[0]);

                    if(arrTemp[0] == 'LOGID'){
                        var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                        log.error('StrReturn', StrReturn);
                        context.write({
                            key: arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                    }
                    else if(arrTemp[0] == 'RELLAMADO'){
                        var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                        log.error('StrReturn', StrReturn);
                        context.write({
                            key: arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                    }
                    else if(arrTemp[0] == 'PAGE'){
                        var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                        log.error('StrReturn', StrReturn);
                        context.write({
                            key: arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                    }
                    else{
                        if(arrTemp[3] == '' || arrTemp[3] == null  || arrTemp[3] == '- None -' || 
                            arrTemp[4] == '' || arrTemp[4] == null  || arrTemp[4] == '- None -' || 
                            arrTemp[5] == '' || arrTemp[5] == null  || arrTemp[5] == '- None -' ){
                            if(featureSubsidiary){
                                var customRecord = record.load({
                                    type: 'subsidiary',
                                    id: filterSubsidiary
                                });

                                arrTemp[3] = '6';
                                arrTemp[4] = customRecord.getValue('federalidnumber');
                                arrTemp[5] = customRecord.getValue('legalname'); 
                            }else{
                                var configpage = config.load({
                                    type: config.Type.COMPANY_INFORMATION
                                });

                                arrTemp[3] = '6';
                                arrTemp[4] = configpage.getValue('employerid');
                                arrTemp[5] = configpage.getValue('legalname');
                            }
                        }

                        var campoRegistro00 = arrTemp[0];
                        var campoRegistro01 = arrTemp[1];
                        var campoRegistro02 = arrTemp[2];
                        var campoRegistro03 = arrTemp[3];
                        //var campoRegistro04 = arrTemp[4];
                        var campoRegistro04 = arrTemp[4] || '';
                        var campoRegistro05 = ValidarCaracteres(arrTemp[5]);
                        var campoRegistro06 = arrTemp[6];
                        var campoRegistro07 = (Number(arrTemp[7])).toFixed(2);
			            var campoRegistro08 = arrTemp[8];

                        var separador = '';

                        if (filterFormat == 'CSV') {
                            separador = ',';
                        } else {
                            separador = '|';
                        }
                       if(Number(campoRegistro07) != 0) {
                         var StrReturn = campoRegistro00 + separador + campoRegistro01 + separador +
                            campoRegistro02 + separador + campoRegistro03 + separador +
                            campoRegistro04 + separador + campoRegistro05 + separador +
                            campoRegistro06 + separador + campoRegistro07 + separador + campoRegistro08 + separador + '\r\n';
                       log.error('StrReturn', StrReturn);
                        context.write({
                            key: "A"+arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                       }

                    }
                  log.error('Output map', StrReturn);
                } catch (err) {
                    log.error('err map', err);
                }
            }

            function summarize(context) {
                try {
                    var scriptObj = runtime.getCurrentScript();

                    var filterFormat = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_format_mprd'
                    });

                    var filterSubsidiary = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_subsidiary_mprd'
                    });

                    var filterYearAcc = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_year_acc_mprd'
                    });

                   var filterPage = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_page_mprd'
                    });

                    var featureSubsidiary = runtime.isFeatureInEffect({
                        feature: "SUBSIDIARIES"
                    });

                    var featureSuiteTax = runtime.isFeatureInEffect({
                        feature: "TAX_OVERHAULING"
                    });

                    var filterAcc = scriptObj.getParameter({
                        name: 'custscript_ns_ple_14_page_acc'
                    });

                    if (filterAcc!=null)
                    {
                    var bookName = getMultibookName(filterAcc);
                    }
                    else
                    {
                        var bookName = '';
                    }

                    // log.debug('bookName', bookName)
                    var arrContentReport = [];
                    var stringContentReport = '';
                    var logID = '';
                    var filterPage = 0;

                    var separador = '';
                    var recordIdAux;
                    var flag_rellamado = false;

                    if (filterFormat == 'CSV') {
                        separador = ',';
                    } else {
                        separador = '|';
                    }

                    //log.debug('context', context.values);
                    //log.debug('context.output', context.output);

                    context.output.iterator().each(function (key, value) {
                        contents = (key + ' ' + value);
                        log.debug('contents', contents);
                        var objString = JSON.parse(value);
                        log.debug('iteracion', objString);
                        if(objString.StrReturn.split('|')[0] == 'LOGID'){
                            logID = objString.StrReturn.split('|')[1];
                        } 
                        else if(objString.StrReturn.split('|')[0] == 'RELLAMADO'){
                            flag_rellamado = objString.StrReturn.split('|')[1];
                        }
                        else if(objString.StrReturn.split('|')[0] == 'PAGE'){
                            filterPage = objString.StrReturn.split('|')[1];
                        }
                        else {
                            log.error('Else summarize', objString);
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

                    var fedIdNumb = '';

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
                        var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030400' + '01' + '1' + tieneInfo + '1' + '1' + '_' + filterPage;
                    }else{
                        var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030400' + '01' + '1' + tieneInfo + '1' + '1';
                    }

                    if(filterFormat == 'CSV'){
                        nameReportGenerated = nameReportGenerated + '.csv';
                    
                        var cabeceraCSV = 'Periodo,' + 'Codigo unico de la operacion,' + 'Numero correlativo,' + 'Tipo de documento de identidad,' +
                            'Numero de documento de identidad,' + 'Apellidos y nombres,' + 'Fecha de incio de la operacion,' + 'Monto,' + 'Estado de la operacion\r\n';
                    
                        // Reemplazo de caracteres especiales sin usar normalize
                        stringContentReport = stringContentReport.replace(/[^ -~]+/g, function(char) {
                            return removeAccents(char);
                        });
                    
                        stringContentReport = stringContentReport.replace(/\|/g, ',');
                    
                        stringContentReport = cabeceraCSV + stringContentReport;
                    }else{
                        nameReportGenerated = nameReportGenerated + '.txt';
                    }

                    /*if(filterFormat == 'CSV'){
                        nameReportGenerated = nameReportGenerated + '.csv';

                        var cabeceraCSV = 'Periodo,' + 'Codigo unico de la operacion,' + 'Numero correlativo,' + 'Tipo de documento de identidad,' +
                            'Numero de documento de identidad,' + 'Apellidos y nombres,' + 'Fecha de incio de la operacion,' + 'Monto,' + 'Estado de la operacion\r\n';

                            stringContentReport = stringContentReport.replace(/[^ -~]+/g, function(char) {
                                return char.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                            });

                        stringContentReport = stringContentReport.replace(/\|/g, ',');

                        stringContentReport = cabeceraCSV + stringContentReport;
                    }else{
                        nameReportGenerated = nameReportGenerated + '.txt';
                    }*/

                    var tipoFormato = file.Type.PLAINTEXT;

                    if (filterFormat == 'CSV') {
                        tipoFormato = file.Type.CSV;
                    }

                    var fileCabinetId = scriptObj.getParameter({
                        name: 'custscript_ns_filecabinet_id'
                    });

                    var folderReportGenerated = fileCabinetId;

                    log.error('stringContentReport', stringContentReport)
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
                                custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 14'
                            };
                        } else {
                            var nameData = {
                                custrecord_ns_report_log: nameReportGenerated,
                                custrecord_ns_status_log: 'Generated',
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 14'
                            };
                        }

                        if (bookName){
                            nameData.custrecord_ns_book_log += ' - ' + bookName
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
                                custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 14'
                            };
                        } else {
                            var nameData = {
                                custrecord_ns_report_log: 'No Data',
                                custrecord_ns_status_log: 'No Data',
                                custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 14'
                            };
                        }

                        if (bookName){
                            nameData.custrecord_ns_book_log += ' - ' + bookName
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

            function removeAccents(str) {
                var accents = "ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖØòóôõöøÙÚÛÜùúûüÑñÇç";
                var accentsOut = "AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOOooooooUUUUuuuuNnCc";
                str = str.split('');
                str.forEach(function (letter, index) {
                    var accentIndex = accents.indexOf(letter);
                    if (accentIndex !== -1) {
                        str[index] = accentsOut[accentIndex];
                    }
                });
                return str.join('');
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
            
            function findAccountsByMultipleAccounts(Accounts, subsidiary, context) {
                var accountIds = [];
                
                var accountSearch;
                var accountsStr = "";
                //log.debug(accountsStr)
        
                for (var i = 0; i < Accounts.length; i++) {
                    if(i < Accounts.length - 1){
                    accountsStr = accountsStr + "'" + Accounts[i] + "', ";
                    } 
                    else{
                        accountsStr = accountsStr + "'" + Accounts[i] + "'";
                    }
                }
                //log.debug(accountsStr)
                // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los dos primeros dígitos.
                var formulaTextAccounts='CASE WHEN SUBSTRING({number},1,2) IN ('+ accountsStr + ') THEN 1 ELSE 0 END';
        
                for (var i = 0; i < Accounts.length; i++) {
                    //FILTROS (ORDEN)
                    //1. SUBSIDIARIA (SI EXISTE)
                    //2. custrecord_ns_localbook 
                    //3.1 SI TIENE CONTEXTO, CONTEXTO Y NUMERO LOCALIZADO
                    //3.2 NO TIENE CONTEXTO, EL NUMERO DE LA CUENTA
        
                    if (subsidiary!=null)
                    {
                        var accountSearch = search.create({
                            type: search.Type.ACCOUNT,
                            filters: [
                                search.createFilter({
                                    name: 'subsidiary',
                                    operator: search.Operator.ANYOF,
                                    values: subsidiary
                                }),
                            search.createFilter({
                                    name: 'custrecord_ns_localbook',
                                    operator: search.Operator.IS,
                                    values: true
                                })
                            ],
                            columns: ['internalid']
                        });
                    }
                    else
                    {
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
                    }
        
                    //log.debug('Subsidiary', subsidiary);
        
                    //EVALUAR SI INSTANCIA MANEJA CONTEXTO
                    if (context!=null)
                    {
                        //log.debug('ContextFilter', context);
                        //AGREGAR EL FILTRO DE CONTEXTO
                        
                        var contextFilter = search.createFilter({
                            name: 'accountingcontext',
                            //join: 'accountingtransaction',
                            operator: search.Operator.IS,
                            values: [context]
                        });
                        accountSearch.filters.push(contextFilter);
        
                        //AGREGA FILTRO DE NUMERO DE CUENTA LOCALIZADO
                        var contextFilter2 = search.createFilter({
                            name: 'localizednumber',
                            operator: search.Operator.STARTSWITH,
                            values: Accounts[i]
                        });
                        accountSearch.filters.push(contextFilter2);
        
                    }
                    else
                    {
                        var contextFilter2 = search.createFilter({
                            name: 'number',
                            operator: search.Operator.STARTSWITH,
                            values: Accounts[i]
                        });
                        accountSearch.filters.push(contextFilter2);
                    }
                    
                    //log.debug("Número de cuenta",Accounts[i]);
        
                    accountSearch.run().each(function(result) {
                        var accountId = result.getValue('internalid');
                        accountIds.push(accountId);
                        return true; // Continúa procesando los resultados.
                    });
                    //log.debug("Cuentas de este número",accountIds);
                }
                //log.debug('Texto formula',formulaTextAccounts);
        
                return accountIds;
            }

            function getMultibookName (InternalId){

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
                
                //log.debug('bookName2', bookName)
                // log.debug('searchResults', searchResults)
                return bookName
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