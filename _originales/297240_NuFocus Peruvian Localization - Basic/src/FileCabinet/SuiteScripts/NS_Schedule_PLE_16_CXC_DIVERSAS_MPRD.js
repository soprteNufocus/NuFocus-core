/**
 * @NApiVersion 2.x
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],

        function(search, record, runtime, log, file, config, format, task) {

            function getInputData() {
                try {
                    log.error('init')
                    var configpage = config.load({
                        type: config.Type.COMPANY_INFORMATION
                    });

                    var searchId = 'customsearch_ns_pe_inv_bal_det_16';

                    var scriptObj = runtime.getCurrentScript();

                    var filterSubsidiary = scriptObj.getParameter({
                        name: 'custscript_ns_ple_16_subsidiary_mprd'
                    });

                    var filterYearAcc = scriptObj.getParameter({
                        name: 'custscript_ns_ple_16_year_acc_mprd'
                    });

                    var filterFormat = scriptObj.getParameter({
                        name: 'custscript_ns_ple_16_format_mprd'
                    });

                    var filterPage = scriptObj.getParameter({
                        name: 'custscript_ns_ple_16_page_mprd'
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
                            custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 16",
                            custrecord_ns_periodo_log: periodForLog
                        };
                    } else {
                        var nameDataAux = {
                            custrecord_ns_report_log: "Procesando...",
                            custrecord_ns_status_log: "Procesando...",
                            custrecord_ns_file_cabinet_log: "",
                            custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 16",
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
                    }); 
                    //try {
                    log.debug({
                        title: 'myObj',
                        details: 'INICIANDO REPORTE INVENTARIO DETALLE 16 - ' + fedIdNumb
                    });
                    //var cuentaRegistro = 0 ;
                    var searchLoad = search.load({
                        id: searchId
                    });
                    var filters = searchLoad.filters; //reference Search.filters object to a new variable

                    var filterTwo = search.createFilter({
                        name: 'startdate',
                        join: 'accountingperiod',
                        operator: search.Operator.ONORBEFORE,
                        values: periodEndDate
                    });

                    filters.push(filterTwo);

                    if (featureSubsidiary) {
                        var filterThree = search.createFilter({
                            name: 'subsidiary',
                            operator: search.Operator.ANYOF,
                            values: filterSubsidiary
                        });

                        filters.push(filterThree);
                    }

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

                                // 0. Periodo
                                var campoRegistro00 = '' + periodEndDateYearObject + periodEndDateMonthObject + periodEndDateDayObject;

                                // 1. CUO
                                var campoRegistro01 = objResult[i].getValue(columns[0]);

                                // 2. Correlativo
                                var campoRegistro02 = 'M' + objResult[i].getValue(columns[0]);

                                // 3. Tipo de Documento
                                if(objResult[i].getValue(columns[1]) != '' && objResult[i].getValue(columns[1]) != '- None -'){
                                    var campoRegistro03 = objResult[i].getValue(columns[1]);
                                }else{
                                    var campoRegistro03 = '';
                                }

                                // 4. Numero de Documento
                                if(objResult[i].getValue(columns[2]) != '' && objResult[i].getValue(columns[2]) != '- None -'){
                                    var campoRegistro04 = objResult[i].getValue(columns[2]);
                                }else{
                                    var campoRegistro04 = '';
                                }

                                // 5. Razon social
                                var campoRegistro05 = objResult[i].getValue(columns[3]);

                                // 6. Fecha Emision
                                var campoRegistro06 = objResult[i].getValue(columns[4]);

                                // 7. Monto                                
                                var campoRegistro07 = objResult[i].getValue(columns[5]);
                                if (campoRegistro07 === ".00") {
                                    campoRegistro07 = "0.00";
                                }

                                // 8. Estado
                                var campoRegistro08 = '1';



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
                        name: 'custscript_ns_ple_16_format_mprd'
                    });

                    var arrTemp = JSON.parse(context.value);

                    log.error('arrTemp', arrTemp);

                    if(arrTemp[0] == 'LOGID'){
                        log.error('arrTemp[0]', arrTemp[0]);
                        log.error('arrTemp[1]', arrTemp[1]);
                        var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                        context.write({
                            key: arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                    } else if(arrTemp[0] == 'RELLAMADO'){
                        var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                        context.write({
                            key: arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                    } else if(arrTemp[0] == 'PAGE'){
                        var StrReturn = arrTemp[0] + '|' + arrTemp[1];
                        context.write({
                            key: arrTemp[0],
                            value: {
                                StrReturn: StrReturn
                            }
                        });
                    } else{
                        var campoRegistro00 = arrTemp[0];
                        var campoRegistro01 = arrTemp[1];
                        var campoRegistro02 = arrTemp[2];
                        var campoRegistro03 = arrTemp[3];
                        var campoRegistro04 = arrTemp[4];
                        var campoRegistro05 = arrTemp[5];
                        var campoRegistro06 = arrTemp[6];
                        var campoRegistro07 = arrTemp[7];
                        var campoRegistro08 = arrTemp[8];

                        var separador = '';

                        if (filterFormat == 'CSV') {
                            separador = ',';
                        } else {
                            separador = '|';
                        }

                        var StrReturn = campoRegistro00 + separador + campoRegistro01 + separador +
                            campoRegistro02 + separador + campoRegistro03 + separador +
                            campoRegistro04 + separador + campoRegistro05 + separador +
                            campoRegistro06 + separador + campoRegistro07 + separador + campoRegistro08 + separador +'';

                        log.debug('StrReturn', StrReturn);

                        context.write({
                            key: "A"+arrTemp[0],
                            value: {
                                StrReturn: StrReturn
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
                        name: 'custscript_ns_ple_16_format_mprd'
                    });
            
                    var filterSubsidiary = scriptObj.getParameter({
                        name: 'custscript_ns_ple_16_subsidiary_mprd'
                    });
            
                    var filterYearAcc = scriptObj.getParameter({
                        name: 'custscript_ns_ple_16_year_acc_mprd'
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
                        var objString = JSON.parse(value);
                        if(objString.StrReturn.split('|')[0] == 'LOGID'){
                            logID = objString.StrReturn.split('|')[1];
                        } else if(objString.StrReturn.split('|')[0] == 'RELLAMADO'){
                            flag_rellamado = objString.StrReturn.split('|')[1];
                        } else if(objString.StrReturn.split('|')[0] == 'PAGE'){
                            filterPage = objString.StrReturn.split('|')[1];
                        } else {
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
                                stringContentReport += arrContentReport[i][j] + separador;
                            } else {
                                stringContentReport += arrContentReport[i][j];
                            }
                        }
            
                        if(i != arrContentReport.length - 1){
                            stringContentReport += '\n';
                        }
                    }
                    log.error('stringContentReport', stringContentReport)
                    var tieneInfo = (stringContentReport != '') ? 1 : 0;
            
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
                        var _taxInformationColumn = featureSuiteTax ? 'taxregistrationnumber' : 'taxidnum';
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
            
                    var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030500' + '01' + '1' + tieneInfo + '1' + '1';
            
                    if (filterPage != 0 || flag_rellamado == 'true') {
                        nameReportGenerated += '_' + filterPage;
                    }
            
                    if (filterFormat == 'CSV') {
                        nameReportGenerated += '.csv';
                        var cabeceraCSV = 'Periodo,' + 'Codigo Unico de la Operacion,' + 'Numero Correlativo,' + 'Tipo de documento de identidad,' +
                            'Numero de documento de identidad,' + 'Razon social,' + 'Fecha de emision,' + 'Monto,' + 'Estado de la operacion\n';
            
                        stringContentReport = cabeceraCSV + stringContentReport.replace(/\|/g, ',');
                    } else {
                        nameReportGenerated += '.txt';
                    }
            
                    var tipoFormato = (filterFormat == 'CSV') ? file.Type.CSV : file.Type.PLAINTEXT;
            
                    var fileCabinetId = scriptObj.getParameter({
                        name: 'custscript_ns_filecabinet_id'
                    });
            
                    var folderReportGenerated = fileCabinetId;
            
                    // Create the file even if there is no data, but without any additional text
                    var fileObj = file.create({
                        name: nameReportGenerated,
                        fileType: tipoFormato,
                        contents: (filterFormat == 'CSV' && stringContentReport === '') ? cabeceraCSV : stringContentReport,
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
            
                    var nameData = {
                        custrecord_ns_report_log: nameReportGenerated,
                        custrecord_ns_status_log: 'Generated',
                        custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                        custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 16'
                    };
            
                    if (featureSubsidiary) {
                        nameData.custrecord_ns_subsidiary_log = filterSubsidiary;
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
            
                    if (flag_rellamado == 'true') {
                        RellamarScript(filterPage, filterSubsidiary, filterYearAcc, filterFormat);
                    }
                } catch (err) {
                    log.error('err summarize', err);
                }
            }
            

            function RellamarScript(filterPage, filterSubsidiary, filterYearAcc, filterFormat){
                var scriptTask = task.create({
                    taskType: task.TaskType.MAP_REDUCE,
                    scriptId: 'customscript_ns_mprd_ple_16_cxc_div',
                    deploymentId: 'customdeploy_ns_mprd_ple_16_cxc_div',
                    params: {
                        custscript_ns_ple_16_subsidiary_mprd: filterSubsidiary,
                        custscript_ns_ple_16_year_acc_mprd: filterYearAcc,
                        custscript_ns_ple_16_format_mprd: filterFormat,
                        custscript_ns_ple_16_page_mprd: filterPage
                    }
                });
                var scriptTaskId = scriptTask.submit();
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
