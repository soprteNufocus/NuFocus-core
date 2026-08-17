/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function(search, record, email, runtime, log, file, task, config, format) {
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
            var enviromentIdsJson = getLegacyOrSuiteTaxSearchIds();
            log.error("searchJson", enviromentIdsJson);
            var searchId = enviromentIdsJson.registroVenta1Search;
            var searchId2 = enviromentIdsJson.registroVentaTTGSearch;
            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_regventres'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_regventres'
            }); //2;
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_regventres'
            });
            var filterBusqueda = scriptObj.getParameter({
                name: 'custscript_ns_busqueda_regventres'
            });
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_regventres'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_log_regventres'
            });
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_regventres'
            });
            var incluirDocs = scriptObj.getParameter({
                name: 'custscript_ns_incluir_regventres'
            });
            log.error("datos", {filterPostingPeriod:filterPostingPeriod, filterSubsidiary:filterSubsidiary, filterFormat:filterFormat, filterBusqueda:filterBusqueda, filterArchivosGen:filterArchivosGen, fileIdLog:fileIdLog,
                filterPage:filterPage, incluirDocs:incluirDocs});
            log.error('incluirDocs', incluirDocs);
            filterPage = parseInt(filterPage, 10);
            if (filterBusqueda != '1') {
                searchId = enviromentIdsJson.registroVenta2Search;
            }
            if (filterArchivosGen == null) {
                filterArchivosGen = '';
            }
            log.debug({
                title: 'PARAMETROS OBTENIDOS',
                details: filterPostingPeriod + ' - ' + filterSubsidiary + ' - ' + filterFormat + ' - ' + filterBusqueda + ' - ' + filterArchivosGen + ' - ' + fileIdLog + ' - ' + filterPage
            });
            //var filterPage = 0;
            var customRecordAux = record.create({
                type: 'customrecord_ns_custrec_gen_logs',
                isDynamic: true
            });
            if(featureSubsidiary || featureSubsidiary == 'T'){
            	var nameDataAux01 = {
	                custrecord_ns_subsidiary_log: filterSubsidiary,
	                custrecord_ns_periodo_log: filterPostingPeriod,
	                custrecord_ns_report_log: "Procesando...",
	                custrecord_ns_status_log: "Procesando...",
	                custrecord_ns_file_cabinet_log: "",
	                custrecord_ns_book_log: "Registro de Ventas (Resumen)"
	            };
            }else{
            	var nameDataAux01 = {
	                custrecord_ns_periodo_log: filterPostingPeriod,
	                custrecord_ns_report_log: "Procesando...",
	                custrecord_ns_status_log: "Procesando...",
	                custrecord_ns_file_cabinet_log: "",
	                custrecord_ns_book_log: "Registro de Ventas (Resumen)"
	            };
            }
            for (var key in nameDataAux01) {
                if (nameDataAux01.hasOwnProperty(key)) {
                    customRecordAux.setValue({
                        fieldId: key,
                        value: nameDataAux01[key]
                    });
                }
            }
            var recordIdAux1 = '';
            if (fileIdLog == null || fileIdLog == '') {
                recordIdAux1 = customRecordAux.save({
                    enableSourcing: false,
                    ignoreMandatoryFields: false
                });
            } else {
                recordIdAux1 = fileIdLog;
            }
            var customRecordAux02 = record.create({
                type: 'customrecord_ns_custrec_gen_logs',
                isDynamic: true
            });
            if(featureSubsidiary || featureSubsidiary == 'T'){
            	nameDataAux02 = {
	                custrecord_ns_subsidiary_log: filterSubsidiary,
	                custrecord_ns_periodo_log: filterPostingPeriod,
	                custrecord_ns_report_log: "Procesando...",
	                custrecord_ns_status_log: "Procesando...",
	                custrecord_ns_file_cabinet_log: "",
	                custrecord_ns_book_log: "PLAME 4ta - Recibos por honorarios"
	            };
            }else{
            	nameDataAux02 = {
	                custrecord_ns_periodo_log: filterPostingPeriod,
	                custrecord_ns_report_log: "Procesando...",
	                custrecord_ns_status_log: "Procesando...",
	                custrecord_ns_file_cabinet_log: "",
	                custrecord_ns_book_log: "PLAME 4ta - Recibos por honorarios"
	            };
            }
            for (var key in nameDataAux02) {
                if (nameDataAux02.hasOwnProperty(key)) {
                    customRecordAux02.setValue({
                        fieldId: key,
                        value: nameDataAux02[key]
                    });
                }
            }
            /*recordIdAux2 = customRecordAux02.save({
            	enableSourcing: false,
            	ignoreMandatoryFields: false
            });*/

            var tipoFormato = file.Type.PLAINTEXT;
            var terminacionFile = '.txt'
            var cambiaCSV = false;
            if (filterFormat == 'CSV') {
                tipoFormato = file.Type.CSV;
                terminacionFile = '.csv';
                cambiaCSV = true;
            }
            var corteRegistros = 25;

            var customerSum = "";
            if(featureSubsidiary || featureSubsidiary == 'T'){
            	if(suitetaxFeature){
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxregistrationnumber','custrecord_ns_pe_customer_sum']
                });

                var fedIdNumb = subLookup.taxregistrationnumber; 
              }else {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: filterSubsidiary,
                    columns: ['taxidnum','custrecord_ns_pe_customer_sum']
                });
                var fedIdNumb = subLookup.taxidnum;
              }

                if (subLookup.custrecord_ns_pe_customer_sum.length) {
                    var customerSum = subLookup.custrecord_ns_pe_customer_sum[0].value;
                }
            }else{
            	var fedIdNumb = configpage.getValue('employerid');

                var customerSum = configpage.getValue('custrecord_ns_pe_customer_sum');
            }

            if (customerSum == "") {
                ClienteResumenNoConfigurado(recordIdAux1);
                return;
            }

            var perLookup = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: filterPostingPeriod,
                columns: ['periodname', 'startdate']
            });

            periodStartDate = perLookup.startdate;

            log.debug('periodStartDate', periodStartDate)
            
            perLookup = perLookup.periodname;
            /**/
            log.debug({
                title: 'customerSum',
                details: customerSum
            });
            var myFilter = search.createFilter({
                name: 'internalId',
                operator: search.Operator.IS,
                values: customerSum
            });
            var mySearchSubs = search.create({
                type: search.Type.CUSTOMER,
                columns: ['internalId', 'custentity_ns_cod_doc_type_iden', enviromentIdsJson.vatregnumber, 'custentity_ns_legal_name', 'companyname', 'lastname', 'firstname'],
                filters: myFilter
            });
            var customerSumDocType = '';
            var customerSumVatRegNumber = '';
            var customerSumNSLegalName = '';
            var customerSumCompanyName = '';
            var customerSumLastName = '';
            var customerSumFirstName = '';
            mySearchSubs.run().each(function(result) {
                customerSumDocType = result.getValue({
                    name: 'custentity_ns_cod_doc_type_iden'
                });
                customerSumVatRegNumber = result.getValue({
                    name: enviromentIdsJson.vatregnumber
                });
                customerSumNSLegalName = result.getValue({
                    name: 'custentity_ns_legal_name'
                });
                customerSumCompanyName = result.getValue({
                    name: 'companyname'
                });
                customerSumLastName = result.getValue({
                    name: 'lastname'
                });
                customerSumFirstName = result.getValue({
                    name: 'firstname'
                });
                return true;
            });
            /*if(customerSumDocType==1){
            	customerSumDocType='1'
            }else{
            	customerSumDocType='2'
            }*/
            log.debug({
                title: 'DATOS CUSTOMER SUM',
                details: customerSumDocType + '|' + customerSumVatRegNumber + '|' + customerSumNSLegalName + '|' + customerSumCompanyName + '|' + customerSumLastName + '|' + customerSumFirstName
            });
            /**/
            var fileCabinetId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            }); //223
            var tieneInfo = 0;
            try {
                log.debug({
                    title: 'myObj',
                    details: 'INICIANDO PLAME 4TA' + fedIdNumb
                });
                var indexesForCustomerData = getIndexesForCustomerData();
                log.error("indexesForCustomerData", indexesForCustomerData);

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

                if(featureSubsidiary || featureSubsidiary == 'T'){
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
                var stringContentReport01 = '';
                var stringContentReport02 = '';
                var periodString = '';
                var folderReportGenerated = fileCabinetId;
                var result = searchLoad.run().getRange({
                    start: filterPage * 1000,
                    end: filterPage * 1000 + 1000
                }); //.each(function(result) {
                var i = 0;
                log.debug({
                    title: 'CANTIDAD DE REGISTROS',
                    details: result.length
                });
                var periodoRegistro = retornaPeriodoString(periodStartDate);
                for (i; i < result.length; i++) {
                    tieneInfo = '1';
                    columns = result[i].columns;
                    var campoRegistro00 = result[i].getValue(columns[0]);
                    var campoRegistro01 = result[i].getValue(columns[1]);
                    campoRegistro01 = periodoRegistro;
                    var campoRegistro02 = result[i].getValue(columns[2]);
                    var campoRegistro03 = result[i].getValue(columns[3]);
                    var campoRegistro04 = result[i].getValue(columns[4]);
                    var campoRegistro05 = result[i].getValue(columns[5]);
                    if (campoRegistro05 == '- None -') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro06 = result[i].getValue(columns[6]);
                    var campoRegistro07 = result[i].getValue(columns[7]);
                    if (campoRegistro07 == '- None -') {
                        campoRegistro07 = '';
                    }
                    var campoRegistro08 = result[i].getValue(columns[8]);
                    if (campoRegistro08 == '- None -') {
                        campoRegistro08 = '';
                    }
                    var campoRegistro09 = result[i].getValue(columns[9]);
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    }
                    var campoRegistro10 = result[i].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
                    var campoRegistro11 = result[i].getValue(columns[indexesForCustomerData.numeroRuc]);
                    var campoRegistro12 = result[i].getValue(columns[indexesForCustomerData.nombreCompleto]);

                    var campoRegistro13 = result[i].getValue(columns[13]);
                    var campoRegistro14 = result[i].getValue(columns[14]);
                    var campoRegistro15 = result[i].getValue(columns[15]);
                    var campoRegistro16 = result[i].getValue(columns[16]);
                    var campoRegistro17 = result[i].getValue(columns[17]);
                    var campoRegistro18 = result[i].getValue(columns[18]);
                    var campoRegistro19 = result[i].getValue(columns[19]);
                    var campoRegistro20 = result[i].getValue(columns[20]);
                    var campoRegistro21 = result[i].getValue(columns[21]);
                    var campoRegistro22 = result[i].getValue(columns[22]);
                    var campoRegistro225= result[i].getValue(columns[49]);
                    var campoRegistro23 = result[i].getValue(columns[23]);
                    var campoRegistro24 = result[i].getValue(columns[24]);
                    var campoRegistro25 = result[i].getValue(columns[25]);
                    var campoRegistro26 = result[i].getValue(columns[26]);
                    var campoRegistro27 = result[i].getValue(columns[27]);
                    var campoRegistro28 = result[i].getValue(columns[28]);
                    var campoRegistro29 = result[i].getValue(columns[29]);
                    campoRegistro29 = campoRegistro29.replace(' ', '');
                    var campoRegistro30 = result[i].getValue(columns[30]);
                    
                    if (campoRegistro225 == '.00') {
                        campoRegistro225 = '0.00';
                    }else{
                        campoRegistro225 = parseFloat(campoRegistro225).toFixed(2);
                    }
                    
                    if (campoRegistro30 == '- None -') {
                        campoRegistro30 = '';
                    }
                    var campoRegistro31 = result[i].getValue(columns[31]);
                    if (campoRegistro31 == '- None -') {
                        campoRegistro31 = '';
                    }
                    var campoRegistro32 = result[i].getValue(columns[32]);
                    if (campoRegistro32 == '- None -') {
                        campoRegistro32 = '';
                    }
                    var campoRegistro33 = result[i].getValue(columns[33]);
                    if (campoRegistro33 == '- None -') {
                        campoRegistro33 = '';
                    }
                    var campoRegistro34 = result[i].getValue(columns[34]);
                    if (campoRegistro34 == '- None -') {
                        campoRegistro34 = '';
                    }
                    var campoRegistro35 = result[i].getValue(columns[35]);
                    if (campoRegistro35 == '- None -') {
                        campoRegistro35 = '';
                    }
                    var campoRegistro36 = result[i].getValue(columns[36]);
                    var campoRegistro37 = result[i].getValue(columns[37]);
                    var campoRegistro38 = result[i].getValue(columns[38]);
                    var campoRegistro39 = result[i].getValue(columns[39]);
                    var campoRegistro40 = result[i].getValue(columns[40]);
                    var campoRegistro41 = result[i].getValue(columns[41]);
                    var campoRegistro42 = result[i].getValue(columns[42]);
                    var campoRegistro43 = result[i].getValue(columns[43]);
                    //var campoRegistro44 = result[i].getValue(columns[44]);
                    var campoRegistro44 = 0;
                    var campoRegistro45 = result[i].getValue(columns[45]);
                    var campoRegistro46 = result[i].getValue(columns[46]);
                    var campoRegistro47 = result[i].getValue(columns[47]);
                    //var campoRegistro48 = result[i].getValue(columns[48]);
                    var campoRegistro48 = 0;

                    //20 X-PE - 47 Descuento X-PE
                    var campoRegistro13Corregido = parseFloat(campoRegistro20) + parseFloat(campoRegistro47);
                    campoRegistro13Corregido = parseFloat(campoRegistro13Corregido).toFixed(2);

                    //Sumatoria de Columnas 13 S-PE + 16 SNop-PE + 17 SNoc-PE + 19 INoc-PE
                    var campoRegistro14Corregido = parseFloat(campoRegistro13) + parseFloat(campoRegistro16) + parseFloat(campoRegistro17) + parseFloat(campoRegistro19);
                    campoRegistro14Corregido = parseFloat(campoRegistro14Corregido).toFixed(2);

                    var campoRegistro15Corregido = parseFloat(campoRegistro45);
                    campoRegistro15Corregido = parseFloat(campoRegistro15Corregido).toFixed(2);

                    var campoRegistro16Corregido = parseFloat(campoRegistro25);
                    campoRegistro16Corregido = parseFloat(campoRegistro16Corregido).toFixed(2);

                    var campoRegistro17Corregido = parseFloat(campoRegistro46);
                    campoRegistro17Corregido = parseFloat(campoRegistro17Corregido).toFixed(2);

                    //14 E-PE - 44 Descuento exonerada
                    var campoRegistro18Corregido = parseFloat(campoRegistro14) + parseFloat(campoRegistro44);
                    campoRegistro18Corregido = parseFloat(campoRegistro18Corregido).toFixed(2);

                    //23 Inaf-PE - 48 Descuento Inaf-PE
                    var campoRegistro19Corregido = parseFloat(campoRegistro23) + parseFloat(campoRegistro48);
                    campoRegistro19Corregido = parseFloat(campoRegistro19Corregido).toFixed(2);

                    var campoRegistro20Corregido = parseFloat('0');
                    var campoRegistro21Corregido = parseFloat('0');
                    var campoRegistro22Corregido = parseFloat('0');

                    var campoRegistro23Corregido = parseFloat(campoRegistro24);
                    campoRegistro23Corregido = parseFloat(campoRegistro23Corregido).toFixed(2);

                    var campoRegistro24Corregido = parseFloat(campoRegistro27);
                    campoRegistro24Corregido = parseFloat(campoRegistro24Corregido).toFixed(2);

                    var campoFinal = '1'

                    if (filterBusqueda == '2') {
                        customerSumDocType + '|' + customerSumVatRegNumber + '|' + customerSumNSLegalName + '|' + customerSumCompanyName + '|' + customerSumLastName + '|' + customerSumFirstName
                        campoRegistro10 = customerSumDocType;
                        campoRegistro11 = customerSumVatRegNumber;
                        if (customerSumNSLegalName != '') {
                            campoRegistro12 = customerSumNSLegalName;
                        } else {
                            campoRegistro12 = customerSumCompanyName;
                        }
                    }

                    stringContentReport01 =
                        stringContentReport01 +
                        campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                        campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                        campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                        campoRegistro12 + '|' + campoRegistro13Corregido + '|' + campoRegistro14Corregido + '|' + campoRegistro15Corregido + '|' +
                        campoRegistro16Corregido + '|' + campoRegistro17Corregido + '|' + campoRegistro18Corregido + '|' + campoRegistro19Corregido + '|' +
                        campoRegistro20Corregido + '|' + campoRegistro21Corregido + '|' + campoRegistro22Corregido + '|' + campoRegistro225 + '|' + campoRegistro23Corregido + '|' +
                        campoRegistro24Corregido + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                        campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                        campoRegistro36 + '|' + campoFinal + '|\n';
                };
                
                log.error('INICIO SEGUNDA BUSQUEDA');

                // SEGUNDA BUSQUEDA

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

                if(featureSubsidiary || featureSubsidiary == 'T'){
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
                
                var folderReportGenerated = fileCabinetId;
                var result = searchLoad.run().getRange({
                    start: filterPage * 1000,
                    end: filterPage * 1000 + 1000
                });
                //.each(function(result) {
                var i = 0;
                var periodoRegistro = retornaPeriodoString(periodStartDate);
                for (i; i < result.length; i++) {
                    tieneInfo = '1';
                    var columns = result[i].columns;
                    var campoRegistro00 = result[i].getValue(columns[0]);
                    var campoRegistro01 = result[i].getValue(columns[1]);
                    campoRegistro01 = periodoRegistro;
                    var campoRegistro02 = result[i].getValue(columns[2]);
                    var campoRegistro03 = result[i].getValue(columns[3]);
                    var campoRegistro04 = result[i].getValue(columns[4]);
                    var campoRegistro05 = result[i].getValue(columns[5]);
                    if (campoRegistro05 == '- None -') {
                        campoRegistro05 = '';
                    }
                    var campoRegistro06 = result[i].getValue(columns[6]);
                    var campoRegistro07 = result[i].getValue(columns[7]);
                    if (campoRegistro07 == '- None -') {
                        campoRegistro07 = '';
                    }
                    var campoRegistro08 = result[i].getValue(columns[8]);
                    if (campoRegistro08 == '- None -') {
                        campoRegistro08 = '';
                    }
                    var campoRegistro09 = result[i].getValue(columns[9]);
                    if (campoRegistro09 == '- None -') {
                        campoRegistro09 = '';
                    }
                    var campoRegistro10 = result[i].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
                    var campoRegistro11 = result[i].getValue(columns[indexesForCustomerData.numeroRuc]);
                    var campoRegistro12 = result[i].getValue(columns[indexesForCustomerData.nombreCompleto]);
                    var campoRegistro13 = result[i].getValue(columns[13]);
                    var campoRegistro14 = result[i].getValue(columns[14]);
                    var campoRegistro15 = result[i].getValue(columns[15]);
                    var campoRegistro16 = result[i].getValue(columns[16]);
                    var campoRegistro17 = result[i].getValue(columns[17]);
                    var campoRegistro18 = result[i].getValue(columns[18]);
                    var campoRegistro19 = result[i].getValue(columns[19]);
                    var campoRegistro20 = result[i].getValue(columns[20]);
                    var campoRegistro21 = result[i].getValue(columns[21]);
                    var campoRegistro22 = result[i].getValue(columns[22]);
                    var campoRegistro225= result[i].getValue(columns[49]);
                    var campoRegistro23 = result[i].getValue(columns[23]);
                    var campoRegistro24 = result[i].getValue(columns[24]);
                    var campoRegistro25 = result[i].getValue(columns[25]);
                    var campoRegistro26 = result[i].getValue(columns[26]);
                    var campoRegistro27 = result[i].getValue(columns[27]);
                    var campoRegistro28 = result[i].getValue(columns[28]);
                    var campoRegistro29 = result[i].getValue(columns[29]);
                    campoRegistro29 = campoRegistro29.replace(' ', '');
                    var campoRegistro30 = result[i].getValue(columns[30]);
                    
                    if (campoRegistro225 == '.00') {
                        campoRegistro225 = '0.00';
                    }else{
                        campoRegistro225 = parseFloat(campoRegistro225).toFixed(2);
                    }
                    
                    if (campoRegistro30 == '- None -') {
                        campoRegistro30 = '';
                    }
                    var campoRegistro31 = result[i].getValue(columns[31]);
                    if (campoRegistro31 == '- None -') {
                        campoRegistro31 = '';
                    }
                    var campoRegistro32 = result[i].getValue(columns[32]);
                    if (campoRegistro32 == '- None -') {
                        campoRegistro32 = '';
                    }
                    var campoRegistro33 = result[i].getValue(columns[33]);
                    if (campoRegistro33 == '- None -') {
                        campoRegistro33 = '';
                    }
                    var campoRegistro34 = result[i].getValue(columns[34]);
                    if (campoRegistro34 == '- None -') {
                        campoRegistro34 = '';
                    }
                    var campoRegistro35 = result[i].getValue(columns[35]);
                    if (campoRegistro35 == '- None -') {
                        campoRegistro35 = '';
                    }
                    var campoRegistro36 = result[i].getValue(columns[36]);
                    var campoRegistro37 = result[i].getValue(columns[37]);
                    var campoRegistro38 = result[i].getValue(columns[38]);
                    var campoRegistro39 = result[i].getValue(columns[39]);
                    var campoRegistro40 = result[i].getValue(columns[40]);
                    var campoRegistro41 = result[i].getValue(columns[41]);
                    var campoRegistro42 = result[i].getValue(columns[42]);
                    var campoRegistro43 = result[i].getValue(columns[43]);
                    var campoRegistro44 = result[i].getValue(columns[44]);
                    var campoRegistro45 = result[i].getValue(columns[45]);
                    var campoRegistro46 = result[i].getValue(columns[46]);
                    var campoRegistro47 = result[i].getValue(columns[47]);
                    var campoRegistro48 = result[i].getValue(columns[48]);

                    //20 X-PE - 47 Descuento X-PE
                    var campoRegistro13Corregido = parseFloat(campoRegistro20) + parseFloat(campoRegistro47);
                    campoRegistro13Corregido = parseFloat(campoRegistro13Corregido).toFixed(2);

                    //Sumatoria de Columnas 13 S-PE + 16 SNop-PE + 17 SNoc-PE + 19 INoc-PE
                    var campoRegistro14Corregido = parseFloat(campoRegistro13) + parseFloat(campoRegistro16) + parseFloat(campoRegistro17) + parseFloat(campoRegistro19);
                    campoRegistro14Corregido = parseFloat(campoRegistro14Corregido).toFixed(2);

                    var campoRegistro15Corregido = parseFloat(campoRegistro45);
                    campoRegistro15Corregido = parseFloat(campoRegistro15Corregido).toFixed(2);

                    var campoRegistro16Corregido = parseFloat(campoRegistro25);
                    campoRegistro16Corregido = parseFloat(campoRegistro16Corregido).toFixed(2);

                    var campoRegistro17Corregido = parseFloat(campoRegistro46);
                    campoRegistro17Corregido = parseFloat(campoRegistro17Corregido).toFixed(2);

                    //14 E-PE - 44 Descuento exonerada
                    var campoRegistro18Corregido = parseFloat(campoRegistro14) + parseFloat(campoRegistro44);
                    campoRegistro18Corregido = parseFloat(campoRegistro18Corregido).toFixed(2);

                    //23 Inaf-PE - 48 Descuento Inaf-PE
                    var campoRegistro19Corregido = parseFloat(campoRegistro23) + parseFloat(campoRegistro48);
                    campoRegistro19Corregido = parseFloat(campoRegistro19Corregido).toFixed(2);

                    var campoRegistro20Corregido = parseFloat('0');
                    var campoRegistro21Corregido = parseFloat('0');
                    var campoRegistro22Corregido = parseFloat('0');

                    var campoRegistro23Corregido = parseFloat(campoRegistro24);
                    campoRegistro23Corregido = parseFloat(campoRegistro23Corregido).toFixed(2);

                    var campoRegistro24Corregido = parseFloat(campoRegistro27);
                    campoRegistro24Corregido = parseFloat(campoRegistro24Corregido).toFixed(2);

                    var campoFinal = '1'

                    if (filterBusqueda == '2') {
                        customerSumDocType + '|' + customerSumVatRegNumber + '|' + customerSumNSLegalName + '|' + customerSumCompanyName + '|' + customerSumLastName + '|' + customerSumFirstName
                        campoRegistro10 = customerSumDocType;
                        campoRegistro11 = customerSumVatRegNumber;
                        if (customerSumNSLegalName != '') {
                            campoRegistro12 = customerSumNSLegalName;
                        } else {
                            campoRegistro12 = customerSumCompanyName;
                        }
                    }

                    log.error('incluirDocs', incluirDocs);

                    if(incluirDocs == 'T'){
                        stringContentReport01 =
                            stringContentReport01 +
                            campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                            campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                            campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                            campoRegistro12 + '|' + campoRegistro13Corregido + '|' + campoRegistro14Corregido + '|' + campoRegistro15Corregido + '|' +
                            campoRegistro16Corregido + '|' + campoRegistro17Corregido + '|' + campoRegistro18Corregido + '|' + campoRegistro19Corregido + '|' +
                            campoRegistro20Corregido + '|' + campoRegistro21Corregido + '|' + campoRegistro22Corregido + '|' + campoRegistro225 + '|' + campoRegistro23Corregido + '|' +
                            campoRegistro24Corregido + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                            campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                            campoRegistro36 + '|' + campoFinal + '|\n';
                    }else{
                        stringContentReport01 =
                            stringContentReport01 +
                            campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                            campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                            campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                            campoRegistro12 + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' +
                            '0.00' + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' +
                            '0.00' + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' + '0.00' + '|' +
                            '0.00' + '|' + '0.00' + '|' + campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' +
                            campoRegistro32 + '|' + campoRegistro33 + '|' + campoRegistro34 + '|' + campoRegistro35 + '|' +
                            campoRegistro36 + '|' + campoFinal + '|\n';
                    }
                };
                // FIN SEGUNDA BUSQUEDA
                const d = new Date();
                var horaCustom = ('00' + d.getHours()).slice(-2) + ('00' + d.getMinutes()).slice(-2);
                var nameReportGenerated01 = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '140100001' + tieneInfo + '11' + '_' + horaCustom + filterBusqueda + filterPage;
                var terminacionFile01 = '.txt';
                var terminacionFile02 = '.ps4';
                if (cambiaCSV) {
                    stringContentReport = stringContentReport.replace(/\|/g, ',');
                }
                var fileObj01 = file.create({
                    name: nameReportGenerated01 + terminacionFile01,
                    fileType: tipoFormato,
                    contents: stringContentReport01,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                var fileObj02 = file.create({
                    name: nameReportGenerated01 + terminacionFile02,
                    fileType: tipoFormato,
                    contents: stringContentReport02,
                    encoding: file.Encoding.UTF8,
                    folder: folderReportGenerated,
                    isOnline: true
                });
                var fileId01 = fileObj01.save();
                var fileId02 = fileObj02.save();
                log.debug({
                    title: 'myObj',
                    details: 'FINALIZANDO SCHEDULED VENTAS, FILE GENERADO ' + fileId01
                });
                var cadenaFileGen = '';
                if (filterArchivosGen == '') {
                    filterArchivosGen = fileId01;
                } else {
                    filterArchivosGen = filterArchivosGen + ';' + fileId01;
                }
                log.debug({
                    title: 'filterArchivosGen al momento',
                    details: filterArchivosGen
                });
                filterArchivosGen02 = fileId02;
                if (i == 1000) {
                    log.debug({
                        title: 'ESTATUS A',
                        details: 'CONTADOR ES 1000'
                    });
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_14_res',
                        deploymentId: 'customdeploy_ns_schedule_ple_14_res',
                        params: {
                            custscript_ns_subsidiary_regventres: filterSubsidiary,
                            custscript_ns_period_regventres: filterPostingPeriod,
                            custscript_ns_formato_regventres: filterFormat,
                            custscript_ns_busqueda_regventres: filterBusqueda,
                            custscript_ns_archivos_regventres: filterArchivosGen,
                            custscript_ns_log_regventres: recordIdAux1,
                            custscript_ns_page_regventres: filterPage + 1,
                            custscript_ns_incluir_regventres: incluirDocs
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                } else {
                    log.debug({
                        title: 'ESTATUS B',
                        details: 'CONTADOR DISTINTO A 1000 - FINALIZANDO REPORTE ' + filterBusqueda
                    });
                    if (filterBusqueda == '1') {
                        log.debug({
                            title: 'ESTATUS B1',
                            details: 'CONTADOR DISTINTO A 1000 - FINALIZANDO REPORTE ' + filterBusqueda
                        });
                        filterBusqueda = '2';
                        var scriptTask = task.create({
                            taskType: task.TaskType.SCHEDULED_SCRIPT,
                            scriptId: 'customscript_ns_schedule_ple_14_res',
                            deploymentId: 'customdeploy_ns_schedule_ple_14_res',
                            params: {
                                custscript_ns_subsidiary_regventres: filterSubsidiary,
                                custscript_ns_period_regventres: filterPostingPeriod,
                                custscript_ns_formato_regventres: filterFormat,
                                custscript_ns_busqueda_regventres: filterBusqueda,
                                custscript_ns_archivos_regventres: filterArchivosGen,
                                custscript_ns_log_regventres: recordIdAux1,
                                custscript_ns_page_regventres: 0,
                                custscript_ns_incluir_regventres: incluirDocs
                            }
                        });
                        var scriptTaskId = scriptTask.submit();
                    } else {
                        log.debug({
                            title: 'ESTATUS B2',
                            details: 'CONTADOR DISTINTO A 1000 - FINALIZANDO REPORTE ' + filterBusqueda
                        });
                        /*SUPER SCRIPT - INICIO*/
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
                            'Impuesto al Consumo de la Bolsa de Plastico,' + 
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
                            //if(true){
                            //Se generĂ³ un solo archivo menor a 1000 registros
                            log.debug({
                                title: 'myObj',
                                details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
                            });
                            var fileLoad01 = file.load({
                                id: filterArchivosGen01
                            });
                            var fileLoad02 = file.load({
                                id: filterArchivosGen02
                            });
                            var contentFile01 = '';
                            if (fileLoad01.size < 10485760) {
                                contentFile01 = fileLoad01.getContents();
                            }
                            var contentFile02 = '';
                            if (fileLoad02.size < 10485760) {
                                contentFile02 = fileLoad02.getContents();
                            }
                            var nameReportGenerated_N01 = nameReportGenerated01 + terminacionFile01;
                            var nameReportGenerated_N02 = nameReportGenerated01 + terminacionFile02;
                            if (filterFormat == 'CSV') {
                                contentFile = contentFile.replace(/\|/g, ',');
                                contentFile = cabeceraCSV + contentFile;
                            }

                            var fileFinal01 = file.create({
                                name: nameReportGenerated_N01,
                                fileType: tipoFormato,
                                contents: contentFile01,
                                encoding: file.Encoding.UTF8,
                                folder: folderReportGenerated,
                                isOnline: true
                            });
                            var fileId01 = fileFinal01.save();

                            var fileFinal02 = file.create({
                                name: nameReportGenerated_N02,
                                fileType: tipoFormato,
                                contents: contentFile02,
                                encoding: file.Encoding.UTF8,
                                folder: folderReportGenerated,
                                isOnline: true
                            });
                            var fileId02 = fileFinal02.save();

                            var fileAux01 = file.load({
                                id: fileId01
                            });

                            var fileAux02 = file.load({
                                id: fileId02
                            });

                            var customRecord01 = record.load({
                                type: 'customrecord_ns_custrec_gen_logs',
                                id: recordIdAux1
                            });
                            if(featureSubsidiary || featureSubsidiary == 'T'){
                            	var nameData01 = {
	                                custrecord_ns_subsidiary_log: filterSubsidiary,
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N01,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux01.url + '&_xd=T',
	                                custrecord_ns_book_log: 'Registro de Ventas (Resumen)'
	                            };
                            }else{
                            	var nameData01 = {
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N01,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux01.url + '&_xd=T',
	                                custrecord_ns_book_log: 'Registro de Ventas (Resumen)'
	                            };
                            }
                            for (var key in nameData01) {
                                if (nameData01.hasOwnProperty(key)) {
                                    customRecord01.setValue({
                                        fieldId: key,
                                        value: nameData01[key]
                                    });
                                }
                            }
                            var recordId01 = customRecord01.save({
                                enableSourcing: false,
                                ignoreMandatoryFields: false
                            });

                            var customRecord02 = record.load({
                                type: 'customrecord_ns_custrec_gen_logs',
                                id: recordIdAux2
                            });
                            if(featureSubsidiary || featureSubsidiary == 'T'){
                            	var nameData02 = {
	                                custrecord_ns_subsidiary_log: filterSubsidiary,
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N02,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux02.url + '&_xd=T',
	                                custrecord_ns_book_log: 'PLAME 4ta - Recibos por honorarios'
	                            };
                            }else{
                            	var nameData02 = {
	                                custrecord_ns_periodo_log: filterPostingPeriod,
	                                custrecord_ns_report_log: nameReportGenerated_N02,
	                                custrecord_ns_status_log: 'Generated',
	                                custrecord_ns_file_cabinet_log: fileAux02.url + '&_xd=T',
	                                custrecord_ns_book_log: 'PLAME 4ta - Recibos por honorarios'
	                            };
                            }
                            for (var key in nameData02) {
                                if (nameData02.hasOwnProperty(key)) {
                                    customRecord02.setValue({
                                        fieldId: key,
                                        value: nameData02[key]
                                    });
                                }
                            }
                            /*var recordId02 = customRecord02.save({
                            	enableSourcing: false,
                            	ignoreMandatoryFields: false
                            });*/

                            /*var featureRecord = record.delete({
                             type: 'customrecord_ns_custrec_gen_logs',
                             id: recordIdAux,
                            });*/

                        } else {
                            //Se generaron mas de un archivo de 1000 registros
                            log.debug({
                                title: 'myObj',
                                details: 'CADENA DE ARCHIVOS GENERADOS FILA 508 ' + filterArchivosGen
                            });
                            var filesCreados = filterArchivosGen.split(';');
                            var correlativoFile = '';
                            if (filesCreados.length <= corteRegistros) {
                                var contentFile = '';
                                for (var i = 0; i < filesCreados.length; i++) {
                                    log.debug({
                                        title: 'filesCreados[i]',
                                        details: filesCreados[i]
                                    });
                                    var fileLoad = file.load({
                                        id: filesCreados[i]
                                    });
                                    if (fileLoad.size < 10485760) {
                                        contentFile = contentFile + fileLoad.getContents();
                                    }
                                    if (i == 0) {
                                        correlativoFile = filesCreados[i]
                                    }
                                    log.debug({
                                        title: 'contentFile',
                                        details: contentFile
                                    });
                                }

                                var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '140100001' + tieneInfo + '11' + '_' + horaCustom + correlativoFile;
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
                                    id: recordIdAux1
                                });
                                if(featureSubsidiary || featureSubsidiary == 'T'){
                                	var nameData = {
	                                    custrecord_ns_subsidiary_log: filterSubsidiary,
	                                    custrecord_ns_periodo_log: filterPostingPeriod,
	                                    custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                    custrecord_ns_status_log: 'Generated',
	                                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                                    custrecord_ns_book_log: 'Registro de Ventas (Resumen)'
	                                };
                                }else{
                                	var nameData = {
	                                    custrecord_ns_periodo_log: filterPostingPeriod,
	                                    custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                    custrecord_ns_status_log: 'Generated',
	                                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                                    custrecord_ns_book_log: 'Registro de Ventas (Resumen)'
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
                                        if(featureSubsidiary || featureSubsidiary == 'T'){
                                        	var nameData = {
	                                            custrecord_ns_subsidiary_log: filterSubsidiary,
	                                            custrecord_ns_periodo_log: filterPostingPeriod,
	                                            custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
	                                            custrecord_ns_status_log: 'Generated',
	                                            custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
	                                            custrecord_ns_book_log: 'Registro de Ventas 14.1'
	                                        };
                                        }else{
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
                        /*SUPER SCRIPT - FINAL*/
                    }
                }
            } catch (e) {
                log.debug({
                    title: 'ERROR DURANTE GENERACION DE PLAME 4TA',
                    details: e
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

            if((month + '').length == 1){
                month = '0' + month;
            }

            var year = periodStartDate.getFullYear();

            return '' + year + month + '00';
        }

        function getIndexesForCustomerData() {
            var indexes = {
                tipoDocumentoIdentidad : 10,
                numeroRuc: 11,
                nombreCompleto: 12
            };
            var hasJobsFeature = runtime.isFeatureInEffect({feature: "JOBS"});
            log.error("hasJobsFeature",hasJobsFeature);
            if (!hasJobsFeature) return indexes;
            indexes.tipoDocumentoIdentidad = 50;
            indexes.numeroRuc = 51;
            indexes.nombreCompleto = 52;           
            return indexes;
        }

        function ClienteResumenNoConfigurado(recordIdAux1) {
            var customRecord = record.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: recordIdAux1
            });
            var nameData = {
                custrecord_ns_report_log: 'No está configurado el cliente resumen en la subsidiaria',
                custrecord_ns_status_log: '',
                custrecord_ns_file_cabinet_log: "",
                custrecord_ns_book_log: 'Registro de Ventas (Resumen)'
            };

            for (var key in nameData) {
                customRecord.setValue({
                    fieldId: key,
                    value: nameData[key]
                });
            }
            var recordId = customRecord.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });
        }

        function getLegacyOrSuiteTaxSearchIds() {
            var suitetaxFeature = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });
            if (suitetaxFeature) {
                return {
                    registroVenta1Search: "customsearch_ns_pe_reg_ventas_res1_st",
                    registroVenta2Search: "customsearch_ns_pe_reg_ventas_res2_st",
                    registroVentaTTGSearch: "customsearch_ns_pe_reg_ventas_ttg_st",
                    vatregnumber: "defaulttaxreg"
                }
            } else {
                return {
                    registroVenta1Search: "customsearch_ns_pe_registro_ventas_resu1",
                    registroVenta2Search: "customsearch_ns_pe_registro_ventas_resu2",
                    registroVentaTTGSearch: "customsearch_ns_pe_registro_ventas_ttg",
                    vatregnumber: "vatregnumber"
                }
            }
        }

        return {
            execute: execute
        };
    }
);