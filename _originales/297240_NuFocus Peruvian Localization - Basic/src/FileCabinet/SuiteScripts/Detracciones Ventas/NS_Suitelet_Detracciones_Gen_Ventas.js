/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/email', 'N/runtime', 'N/search', 'N/redirect', 'N/task', 'N/log', 'N/file', 'N/encode', 'N/config','N/record','N/format'],
    function (ui, email, runtime, search, redirect, task, log, file, encode, config,record, format) {
        function onRequest(context) {
            if (context.request.method === 'GET') {
                var featureSubsidiary = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });
                var suitetaxFeature = runtime.isFeatureInEffect({
                    feature: "TAX_OVERHAULING"
                });

                var blnTxtProcesando = 'Procesando...';

                var companyruc;
                var companyname;

                var configpage = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                //companyruc = configpage.getValue('employerid');
                //companyname = configpage.getValue('legalname');
                var estado = context.request.parameters.custscript_ns_estado_stlt_auto_det;
                var filterPostingPeriod = context.request.parameters.custscript_ns_period_stlt_auto_det;
                var filterSubsidiary = context.request.parameters.custscript_ns_subsidiary_stlt_auto_det;
                var filterPage = context.request.parameters.custscript_ns_page_stlt_auto_det;
                var filterCustomer = context.request.parameters.custscript_ns_cliente_stlt_auto_det;
                var scriptObj = runtime.getCurrentScript();
                
                if (filterPage == '3' || filterPage == 3) {
                    var form = ui.createForm({
                        title: 'Archivos de Auto Detracción Generados Ventas'
                    });
                    form.clientScriptModulePath = './NS_Client_Detracciones_Ventas.js';
                    var btnInicio = form.addButton({
                        id: 'btnInicio',
                        label: 'Ir al Generador de Archivos',
                        functionName: 'cancelarDetraccion'
                    });
                    var sublist_reports = form.addSublist({
                        id: '_customsearch_ns_generation_logs_sublist',
                        type: ui.SublistType.STATICLIST,
                        label: 'Log de generacion'
                    });
                    sublist_reports.addRefreshButton();
                    var internalId = sublist_reports.addField({
                        id: 'id',
                        label: 'ID',
                        type: ui.FieldType.TEXT
                    });
                    var user = sublist_reports.addField({
                        id: 'user',
                        label: ' Creado por',
                        type: ui.FieldType.TEXT
                    });
                    var datecreate = sublist_reports.addField({
                        id: 'datecreate',
                        label: 'Fecha de creacion',
                        type: ui.FieldType.TEXT
                    });
                    var subsidiary = sublist_reports.addField({
                        id: 'subsidiary',
                        label: 'Subsidiaria',
                        type: ui.FieldType.TEXT
                    });
                    var period = sublist_reports.addField({
                        id: 'period',
                        label: 'Periodo',
                        type: ui.FieldType.TEXT
                    });
                    var bookReport = sublist_reports.addField({
                        id: 'bookreport',
                        label: 'Libro Contable',
                        type: ui.FieldType.TEXT
                    });
                    var reportname = sublist_reports.addField({
                        id: 'reportname',
                        label: 'Reporte',
                        type: ui.FieldType.TEXT
                    });
                    var link = sublist_reports.addField({
                        id: 'link',
                        label: 'Descargar',
                        type: ui.FieldType.TEXT
                    });
                    var mySearch = search.load({
                        id: 'customsearch_ns_generati_logs_sublis_uni'
                    });
                    var filtersmySearch = mySearch.filters; //reference Search.filters object to a new variable
                    var filterAutoDetrac = search.createFilter({ //create new filter
                        name: 'custrecord_ns_check_auto_dectra_log',
                        operator: search.Operator.IS,
                        values: true
                    })
                    filtersmySearch.push(filterAutoDetrac);
                    var resultSetNS = mySearch.run();

                    var j = 0;
                    resultSetNS.each(function (result) {
                        var txtId = result.getValue(resultSetNS.columns[0]);
                        var txtUsuario = result.getText(resultSetNS.columns[1]);
                        var txtDate = result.getValue(resultSetNS.columns[2]);
                        var txtSubsidi = result.getText(resultSetNS.columns[3]);
                        var txtPeriod = result.getText(resultSetNS.columns[4]);
                        var txtReport = result.getValue(resultSetNS.columns[5]);
                        var txtStatus = result.getValue(resultSetNS.columns[6]);
                        var txtFileLog = result.getValue(resultSetNS.columns[7]);
                        var txtBookLog = result.getValue(resultSetNS.columns[8]) + ' ';
                        sublist_reports.setSublistValue({
                            id: 'id',
                            line: j,
                            value: txtId
                        });
                        sublist_reports.setSublistValue({
                            id: 'user',
                            line: j,
                            value: txtUsuario
                        });
                        sublist_reports.setSublistValue({
                            id: 'datecreate',
                            line: j,
                            value: txtDate
                        });

                        if (featureSubsidiary || featureSubsidiary == 'T') {
                            sublist_reports.setSublistValue({
                                id: 'subsidiary',
                                line: j,
                                value: txtSubsidi
                            });
                        }

                        sublist_reports.setSublistValue({
                            id: 'period',
                            line: j,
                            value: txtPeriod
                        });
                        sublist_reports.setSublistValue({
                            id: 'bookreport',
                            line: j,
                            value: txtBookLog
                        });
                        sublist_reports.setSublistValue({
                            id: 'reportname',
                            line: j,
                            value: txtReport
                        });
                        if (txtStatus != 'Generated') {
                            sublist_reports.setSublistValue({
                                id: 'link',
                                line: j,
                                value: txtStatus //txtLink
                            });
                        } else {
                            sublist_reports.setSublistValue({
                                id: 'link',
                                line: j,
                                value: "<a href='" + txtFileLog + "'>Descargar</a>" //txtLink
                            });
                        }
                        j++;
                        return true;
                    });
                    
                } else {
                    var form = ui.createForm({
                        title: 'Generador Archivos de Auto Detracción Ventas'
                    });
                    form.clientScriptModulePath = './NS_Client_Detracciones_Ventas.js';
                    //form.clientScriptFileId = 16203;
                    /*var field_subsidiary = form.addField({
                    	id: 'custpage_subsidiary',
                    	type: ui.FieldType.SELECT,
                    	source: 'subsidiary',
                    	label: 'Subsidiaria'
                    });*/

                    if (featureSubsidiary || featureSubsidiary == 'T') {
                        /*INICIO SUBS*/
                        var field_subsidiary = form.addField({
                            id: 'custpage_subsidiary',
                            type: ui.FieldType.SELECT,
                            label: 'Subsidiaria'
                        });

                        var myFilter = search.createFilter({
                            name: 'country',
                            operator: search.Operator.IS,
                            values: 'PE'
                        });
                        var mySearchSubs = search.create({
                            type: search.Type.SUBSIDIARY,
                            columns: ['internalId', 'name'],
                            filters: myFilter
                        });

                        mySearchSubs.run().each(function (result) {
                            var subId = result.getValue({
                                name: 'internalId'
                            });
                            var subName = result.getValue({
                                name: 'name'
                            });
                            field_subsidiary.addSelectOption({
                                value: subId,
                                text: subName
                            });
                            return true;
                        });
                        field_subsidiary.isMandatory = true;
                        /*FIN SUBS*/
                    }


                    var field_acc_period = form.addField({
                        id: 'custpage_field_acc_period',
                        type: ui.FieldType.SELECT,
                        source: 'accountingperiod',
                        label: 'Periodo Contable'
                    });
                    var field_acc_customer = form.addField({
                        id: 'custpage_field_acc_customer',
                        type: ui.FieldType.SELECT,
                        source: 'customer',
                        label: 'Cliente'
                    });
                    var field_acc_bank = form.addField({
                        id: 'custpage_field_acc_bank',
                        type: ui.FieldType.SELECT,
                        label: 'Banco Origen'
                    });
                    field_acc_bank.isMandatory = true;
                    var field_acc_bank_destino = form.addField({
                        id: 'custpage_field_acc_bank_destino',
                        type: ui.FieldType.SELECT,
                        label: 'Banco Destino'
                    });
                    field_acc_bank_destino.isMandatory = true;
                    var field_page = form.addField({
                        id: 'custpage_field_page',
                        type: ui.FieldType.TEXT,
                        label: 'Pagina'
                    });
                    field_page.updateDisplayType({
                        displayType: ui.FieldDisplayType.HIDDEN
                    });

                    var field_estado = form.addField({
                        id: 'custpage_estado',
                        type: ui.FieldType.TEXT,
                        label: "Estado"
                    });
                    field_estado.defaultValue = estado;
                    field_estado.updateDisplayType({
                        displayType: ui.FieldDisplayType.HIDDEN
                    });

                    /*var field_idunico = form.addField({
                        id: 'field_idunico',
                        type: ui.FieldType.TEXT,
                        label: "Id Unico"
                    });
                    field_idunico.updateDisplayType({
                        displayType: ui.FieldDisplayType.HIDDEN
                    });
                    field_idunico.defaultValue = blnTxtProcesando;*/

                    //Banco Origen                  
                    var mySearchBankOrigen = search.load({
                        id: 'customsearch_ns_bank_accounting'
                    });
                    var filtersBankOrigen = mySearchBankOrigen.filters; //reference Search.filters object to a new variable
                    if (filterSubsidiary != '' && filterSubsidiary != null) {
                        var filterOneBank = search.createFilter({ //create new filter
                            name: 'subsidiary',
                            operator: search.Operator.ANYOF,
                            values: filterSubsidiary
                        })
                        filtersBankOrigen.push(filterOneBank);
                    }
                    var filterTwoBank = search.createFilter({ //create new filter
                            name: 'custrecord_ns_pe_cuenta_detracc',
                            operator: search.Operator.IS,
                            values: false
                    })
                    filtersBankOrigen.push(filterTwoBank);
                  var resultSetNSOrigen = mySearchBankOrigen.run(); //.getRange({start: pageId*10,end: pageId*10+10});
                  resultSetNSOrigen.each(function (result) {
                        var txtCampo01 = result.getValue(resultSetNSOrigen.columns[0]);
                        var txtCampo02 = result.getValue(resultSetNSOrigen.columns[1]);
                        var txtCampo03 = result.getValue(resultSetNSOrigen.columns[2]);
                        var txtCampo04 = result.getValue(resultSetNSOrigen.columns[3]);
                        var txtCampo05 = result.getValue(resultSetNSOrigen.columns[4]);
                        field_acc_bank.addSelectOption({
                            value: txtCampo01,
                            text: txtCampo02
                        });
                        return true;
                  });
                  //
                  
                    field_acc_bank.updateDisplayType({
                        displayType: ui.FieldDisplayType.HIDDEN
                    });
                    field_acc_bank_destino.updateDisplayType({
                        displayType: ui.FieldDisplayType.HIDDEN
                    });
                    field_acc_period.layoutType = ui.FieldLayoutType.NORMAL;
                    field_acc_period.isMandatory = true;

                    if (filterPage != '2') {
                        var btnSubmit = form.addSubmitButton({
                            label: 'Mostrar'
                        });
                        var btnLog = form.addButton({
                            id: 'btnGoToLog',
                            label: 'Ir a log',
                            functionName: 'goToLog'
                        });
                    }
                    if (filterPage == '2') {
                        var btnSubmit = form.addSubmitButton({
                            label: 'Generar'
                        });

                    //Banco Destino
                     var mySearchBankDestino = search.load({
                        id: 'customsearch_ns_bank_accounting'
                    });
                    var filtersBankDestino = mySearchBankDestino.filters; //reference Search.filters object to a new variable
                    filtersBankDestino.push(filterOneBank);
                    var filterTwoBankDestino = search.createFilter({ //create new filter
                            name: 'custrecord_ns_pe_cuenta_detracc',
                            operator: search.Operator.IS,
                            values: true
                    });
                    filtersBankDestino.push(filterTwoBankDestino);
                  
                    var resultSetNSDestino = mySearchBankDestino.run(); //.getRange({start: pageId*10,end: pageId*10+10});
                    var j = 0;
                    resultSetNSDestino.each(function (result1) {
                        var txtCampo01 = result1.getValue(resultSetNSDestino.columns[0]);
                        var txtCampo02 = result1.getValue(resultSetNSDestino.columns[1]);
                        var txtCampo03 = result1.getValue(resultSetNSDestino.columns[2]);
                        var txtCampo04 = result1.getValue(resultSetNSDestino.columns[3]);
                        var txtCampo05 = result1.getValue(resultSetNSDestino.columns[4]);
                        field_acc_bank_destino.addSelectOption({
                            value: txtCampo01,
                            text: txtCampo02
                        });
                        return true;
                    });
                      
                        var btnCancelar = form.addButton({
                            id: 'btnCancelar',
                            label: 'Cancelar',
                            functionName: 'cancelarDetraccion'
                        });

                        if (featureSubsidiary || featureSubsidiary == 'T') {
                            field_subsidiary.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                        }

                        field_acc_period.updateDisplayType({
                            displayType: ui.FieldDisplayType.DISABLED
                        });
                        field_acc_customer.updateDisplayType({
                            displayType: ui.FieldDisplayType.DISABLED
                        });
                        field_acc_bank.updateDisplayType({
                            displayType: ui.FieldDisplayType.NORMAL
                        });
                        field_acc_bank_destino.updateDisplayType({
                            displayType: ui.FieldDisplayType.NORMAL
                        });

                        if (featureSubsidiary || featureSubsidiary == 'T') {
                            field_subsidiary.defaultValue = filterSubsidiary;
                        }

                        field_acc_period.defaultValue = filterPostingPeriod;
                        field_acc_customer.defaultValue = filterCustomer;
                        field_page.defaultValue = filterPage;

                        var searchLoad = search.load({
                            id: 'customsearch_ns_pe_autodetrac_ventas'
                        });
                        var filters = searchLoad.filters; //reference Search.filters object to a new variable
                        var filterOne = search.createFilter({ //create new filter
                            name: 'postingperiod',
                            operator: search.Operator.ANYOF,
                            values: filterPostingPeriod
                        });

                        filters.push(filterOne); //add the filter using .push() method
                        //new Filter
                        if (filterCustomer != '') {
                            var formulaText = "CASE WHEN {abbrev}='INV' THEN {customer.internalid} END"
                            //var formulaText = "CASE WHEN {abbrev}='BILL' THEN {customer.internalid} WHEN {abbrev}='EXPREPT' THEN {custcol_ns_customer.internalid} END"
                            var filterThree = search.createFilter({ //create new filter
                                name: 'formulatext',
                                operator: search.Operator.IS,
                                formula: formulaText,
                                values: filterCustomer
                            });
                            log.debug('filterVendor', filterCustomer);
                            filters.push(filterThree); //add the filter using .push() method
                        }

                        //fin new Filter
                        if (featureSubsidiary || featureSubsidiary == 'T') {
                            var filterTwo = search.createFilter({ //create new filter
                                name: 'subsidiary',
                                operator: search.Operator.ANYOF,
                                values: filterSubsidiary
                            });

                            filters.push(filterTwo); //add the filter using .push() method
                        }
                        if (suitetaxFeature) {
                            configureSearchForTaxResult(searchLoad);
                        } else {
                            var taxItemFilter = search.createFilter({
                                name: "formulatext",
                                operator: search.Operator.IS,
                                formula: "CASE WHEN {taxitem} IN ('UNDEF_PE', 'UNDEF-PE') THEN 0 ELSE 1 END",
                                values: "1"
                            });
                            searchLoad.filters.push(taxItemFilter);
                        }

                        var resultSetNS = searchLoad.run(); //.getRange({start: pageId*10,end: pageId*10+10});
                        log.debug({
                            title: 'Busquedad',
                            details: resultSetNS
                        });
                        var sublist_reports = form.addSublist({
                            id: 'custpage_customsearch_detracciones_sublist',
                            type: ui.SublistType.LIST,
                            label: 'Registros de detracciones por realizar'
                        });
                        sublist_reports.addField({
                            id: 'chkapply',
                            label: 'Seleccionar',
                            type: ui.FieldType.CHECKBOX,
                        }).updateDisplayType({
                            displayType: ui.FieldDisplayType.NORMAL
                        });
                        var refresh = sublist_reports.addRefreshButton();
                        refresh.label = 'Actualizar Lista'
                        sublist_reports.addMarkAllButtons();
                        var cabeceraColumnas = '';
                        var inicioExcel = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
                        inicioExcel += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
                        inicioExcel += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
                        inicioExcel += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
                        inicioExcel += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
                        inicioExcel += 'xmlns:html="http://www.w3.org/TR/REC-html40">';
                        /*xmlStr  =     '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
                        xmlStr +=     '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
                        xmlStr +=     'xmlns:o="urn:schemas-microsoft-com:office:office" ';
                        xmlStr +=     'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
                        xmlStr +=     'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
                        xmlStr +=     'xmlns:html="http://www.w3.org/TR/REC-html40">';*/
                        inicioExcel += '<Worksheet ss:Name="Sheet1">';
                        inicioExcel += '<Table><Row>';
                        for (var i = 0; i < resultSetNS.columns.length; i++) {
                            sublist_reports.addField({
                                id: 'campo' + i,
                                label: resultSetNS.columns[i].label,
                                type: ui.FieldType.TEXT
                            });
                            if (i == 0) {
                                cabeceraColumnas = resultSetNS.columns[i].label;
                            } else {
                                cabeceraColumnas = cabeceraColumnas + ',' + resultSetNS.columns[i].label
                            }
                            var cabecera = resultSetNS.columns[i].label;
                            cabecera.replace('á', 'a');
                            cabecera.replace('é', 'e');
                            cabecera.replace('í', 'i');
                            cabecera.replace('ó', 'o');
                            cabecera.replace('ú', 'u');
                            inicioExcel += '<Cell><Data ss:Type="String">' + cabecera + '</Data></Cell>';
                        }
                        inicioExcel += '</Row>'
                        var j = 0;
                        var contenidoCSV = '';
                        var montoTotalSearch = 0;

                        if (featureSubsidiary || featureSubsidiary == 'T') {
                            if (suitetaxFeature) {
                                var subLookup = search.lookupFields({
                                    type: search.Type.SUBSIDIARY,
                                    id: filterSubsidiary,
                                    columns: ['taxregistrationnumber', 'legalname']
                                });

                                companyruc = subLookup.taxregistrationnumber;
                                companyname = subLookup.legalname;

                            } else {
                                var subLookup = search.lookupFields({
                                    type: search.Type.SUBSIDIARY,
                                    id: filterSubsidiary,
                                    columns: ['taxidnum', 'legalname']
                                });
                                companyruc = subLookup.taxidnum;
                                companyname = subLookup.legalname;
                            }
                        } else {

                            companyruc = configpage.getValue('employerid');
                            companyname = configpage.getValue('legalname');
                        }
                        resultSetNS.each(function (result) {
                            inicioExcel += '<Row>'
                            var contenidoLinea = '';
                            for (var i = 0; i < resultSetNS.columns.length; i++) {
                                if (i == 2 || i == 3) {
                                    if (featureSubsidiary || featureSubsidiary == 'T') {
                                        contenidoLinea = contenidoLinea + result.getValue(resultSetNS.columns[i]);
                                    } else {
                                        if (i == 2) {
                                            contenidoLinea = contenidoLinea + companyruc;
                                        } else {
                                            contenidoLinea = contenidoLinea + companyname;
                                        }
                                    }
                                } else {
                                    contenidoLinea = contenidoLinea + result.getValue(resultSetNS.columns[i]);
                                }
                                if (i == 11) {
                                    var valorMontoLinea = result.getValue(resultSetNS.columns[i]);
                                    montoTotalSearch = parseFloat(montoTotalSearch) + parseFloat(valorMontoLinea);
                                    montoTotalSearch = montoTotalSearch.toFixed(2);
                                }
                                if (i == resultSetNS.columns.length - 1) {
                                    contenidoLinea = contenidoLinea + '\n';
                                } else {
                                    contenidoLinea = contenidoLinea + ',';
                                }
                                if (i == 11 || i == 19) {
                                    inicioExcel += '<Cell><Data ss:Type="Number">' + result.getValue(resultSetNS.columns[i]) + '</Data></Cell>';
                                } else {
                                    if (i == 2) {
                                        inicioExcel += '<Cell><Data ss:Type="String">' + companyruc + '</Data></Cell>';
                                    } else if (i == 3) {
                                        inicioExcel += '<Cell><Data ss:Type="String">' + companyname + '</Data></Cell>';
                                    } else {
                                        inicioExcel += '<Cell><Data ss:Type="String">' + result.getValue(resultSetNS.columns[i]) + '</Data></Cell>';
                                    }
                                }
                                if (i == 2 || i == 3) {
                                    if (featureSubsidiary || featureSubsidiary == 'T') {
                                        sublist_reports.setSublistValue({
                                            id: 'campo' + i,
                                            line: j,
                                            value: result.getValue(resultSetNS.columns[i])
                                        });
                                    } else {
                                        if (i == 2) {
                                            sublist_reports.setSublistValue({
                                                id: 'campo' + i,
                                                line: j,
                                                value: companyruc
                                            });
                                        } else {
                                            sublist_reports.setSublistValue({
                                                id: 'campo' + i,
                                                line: j,
                                                value: companyname
                                            });
                                        }
                                    }
                                } else {
                                    sublist_reports.setSublistValue({
                                        id: 'campo' + i,
                                        line: j,
                                        value: result.getValue(resultSetNS.columns[i])
                                    });
                                }
                            }
                            inicioExcel += '</Row>'
                            contenidoCSV = contenidoCSV + contenidoLinea;
                            j++;
                            return true;
                        });
                        inicioExcel += '</Table></Worksheet></Workbook>'

                        /*var fileFinal = file.create({
                            name: 'ReporteDetracciones.csv',
                            fileType: file.Type.CSV,
                            contents: cabeceraColumnas + '\n' + contenidoCSV,
                            encoding: file.Encoding.UTF8,
                            folder: scriptObj.getParameter({
                                name: 'custscript_ns_filecabinet_id'
                            }),
                            isOnline: true
                        });
                        var fileId = fileFinal.save();
                        var fileAux = file.load({
                            id: fileId
                        });
                        log.debug({
                            title: 'myObj',
                            details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url
                        });*/
                        var baseEncode = encode.convert({
                            string: inicioExcel,
                            inputEncoding: encode.Encoding.UTF_8,
                            outputEncoding: encode.Encoding.BASE_64
                        });
                        var fileFinal2 = file.create({
                            name: 'ReporteDetracciones.xls',
                            fileType: file.Type.EXCEL,
                            contents: baseEncode,
                            folder: scriptObj.getParameter({
                                name: 'custscript_ns_filecabinet_id'
                            })
                        });
                        var fileId2 = fileFinal2.save();
                        var fileAux2 = file.load({
                            id: fileId2
                        });
                        log.debug({
                            title: 'myObj',
                            details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux2.url
                        });

                        var fieldtotal = form.addField({
                            id: 'custpagetotal',
                            type: ui.FieldType.TEXT,
                            label: 'totalDetraccion'
                        });
                        fieldtotal.defaultValue = montoTotalSearch;
                        fieldtotal.updateDisplayType({
                            displayType: ui.FieldDisplayType.HIDDEN
                        });
                        var fielddescargar = form.addField({
                            id: 'custpagefielddescargar',
                            type: ui.FieldType.INLINEHTML,
                            label: 'Descargar resumen'
                        });
                        fielddescargar.defaultValue = "<br><br><a href='" + fileAux2.url + "'>Descargar archivo EXCEL</a>";
                        refresh.isHidden = true;
                        //field_idunico.defaultValue = 'Terminado'
                    }
                }
                context.response.writePage(form);
            } 
            else {
                var filterPagePOST = context.request.parameters.custpage_field_page;
                log.debug('filterPagePOST', filterPagePOST)
                var sAccion = isEmpty(context.request.parameters.custpage_accion) ? context.request.parameters.submitter : context.request.parameters.custpage_accion;
                log.debug('sAccion', sAccion)
                if (filterPagePOST == '2' || filterPagePOST == 2) {
                        if (sAccion == 'Generar') {
                            var idUnicoPrimer = random();
                            log.debug('idUnicoPrimer',idUnicoPrimer)
                            var idrecord = guardarDatosSublista(context,idUnicoPrimer.toString())
                            log.debug('guardarDatosSublista',idrecord)
                            var scriptTask = task.create({
                                taskType: task.TaskType.SCHEDULED_SCRIPT,
                                //scriptId: 212,
                                scriptId: 'customscript_ns_sched_auto_detra_bnacion',
                                deploymentId: 'customdeploy_ns_sched_auto_detra_bnacion',
                                params: {
                                    custscript_ns_subsi_bnacion_sunat_autode: context.request.parameters.custpage_subsidiary,
                                    custscript_ns_perio_bnacion_sunat_autode: context.request.parameters.custpage_field_acc_period,
                                    custscript_ns_client_bnacion_sunat_autod: context.request.parameters.custpage_field_acc_customer,
                                    custscript_ns_id_unico_bnacion_autodetra: idUnicoPrimer
                                }
                            });
                            var scriptTaskId = scriptTask.submit();
                            /*var scriptTask2 = task.create({
                                taskType: task.TaskType.SCHEDULED_SCRIPT,
                                //scriptId: 210,
                                scriptId: 'customscript_ns_schedul_detracc_sunat_v2',
                                deploymentId: 'customdeploy_ns_schedul_detracc_sunat_v2',
                                params: {
                                    custscript_ns_subsidiary_detracc_sunat: context.request.parameters.custpage_subsidiary,
                                    custscript_ns_period_detracc_sunat: context.request.parameters.custpage_field_acc_period
                                }
                            });
                            var scriptTaskId2 = scriptTask2.submit();*/
                           var scriptTask3 = task.create({
                                taskType: task.TaskType.SCHEDULED_SCRIPT,
                                //scriptId: 214,
                                scriptId: 'customscript_ns_sched_auto_detracc_jour',
                                deploymentId: 'customdeploy_ns_sched_auto_detracc_jour',
                                params: {
                                    custscript_ns_subsidia_journal_auto_detr: context.request.parameters.custpage_subsidiary,
                                    custscript_ns_period_bnacion_auto_detra: context.request.parameters.custpage_field_acc_period,
                                    custscript_ns_acco_bank_journal_auto_det: context.request.parameters.custpage_field_acc_bank_destino,
                                    custscript_ns_acco_bank_jour_auto_det_or: context.request.parameters.custpage_field_acc_bank,
                                    custscript_ns_customer_journal_auto_det: context.request.parameters.custpage_field_acc_customer,
                                    custscript_ns_id_unico_journal_auto_det: idUnicoPrimer
                                }
                            });
                            var scriptTaskId3 = scriptTask3.submit();
                            redirect.toSuitelet({
                                /*scriptId: 209 ,
                                deploymentId: 1,*/
                                scriptId: 'customscript_ns_suit_auto_detracciones',
                                deploymentId: 'customdeploy_ns_suit_auto_detracciones',
                                parameters: {
                                    custscript_ns_period_stlt_auto_det: context.request.parameters.custpage_field_acc_period,
                                    custscript_ns_subsidiary_stlt_auto_det: context.request.parameters.custpage_subsidiary,
                                    custscript_ns_page_stlt_auto_det: '3',
                                    custscript_ns_estado_stlt_auto_det: '',
                                    custscript_ns_cliente_stlt_auto_det: context.request.parameters.custpage_field_acc_customer
                                }
                            });
                        } else {
                            redirect.toSuitelet({
                                /*scriptId: 209 ,
                                deploymentId: 1,*/
                                scriptId: 'customscript_ns_suit_auto_detracciones',
                                deploymentId: 'customdeploy_ns_suit_auto_detracciones',
                                parameters: {
                                    custscript_ns_period_stlt_auto_det: context.request.parameters.custpage_field_acc_period,
                                    custscript_ns_subsidiary_stlt_auto_det: context.request.parameters.custpage_subsidiary,
                                    custscript_ns_page_stlt_auto_det: '2',
                                    custscript_ns_estado_stlt_auto_det: 2,
                                    custscript_ns_cliente_stlt_auto_det: context.request.parameters.custpage_field_acc_customer
                                }
                            });
                        }


                }
                if (filterPagePOST == '1' || filterPagePOST == '' || filterPagePOST == null) {
                    redirect.toSuitelet({
                        /*scriptId: 209 ,
                        deploymentId: 1,*/
                        scriptId: 'customscript_ns_suit_auto_detracciones',
                        deploymentId: 'customdeploy_ns_suit_auto_detracciones',
                        parameters: {
                            custscript_ns_period_stlt_auto_det: context.request.parameters.custpage_field_acc_period,
                            custscript_ns_subsidiary_stlt_auto_det: context.request.parameters.custpage_subsidiary,
                            custscript_ns_page_stlt_auto_det: '2',
                            custscript_ns_estado_stlt_auto_det: 1,
                            custscript_ns_cliente_stlt_auto_det: context.request.parameters.custpage_field_acc_customer
                        }
                    });

                }
            }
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

        function getControlLog(idUnico) {
            var respuesta
            var searchControl = search.create({
                type: "customrecord_ns_log_control_gen",
                filters: ['custrecord_ns_id_unico_control', 'is', idUnico],
                columns: ['custrecord_nf_rpt_control_log_estado']
            });
            var searchControlResult = searchControl.run().getRange(0, 1);
            if (searchControlResult.length != null && searchControlResult.length > 0) {
                respuesta = searchControlResult[0].getValue('custrecord_nf_rpt_control_log_estado')
            } else {
                respuesta = 'Procesando'
            }
            return respuesta
        }

        function isEmpty(value) {

            if (value === '') {
                return true;
            }

            if (value === null) {
                return true;
            }

            if (value === undefined) {
                return true;
            }

            if (value === 'undefined') {
                return true;
            }

            if (value === 'null') {
                return true;
            }

            return false;
        }

        function random() {
            var today = new Date();
            return today.getTime();
        }

        function guardarDatosSublista(context,idUnico) {
          log.debug('context',context)
            var numLines = context.request.getLineCount('custpage_customsearch_detracciones_sublist');
            for (i = 0; i < numLines; i++) {
                var estaSeleccionado = context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'chkapply', i);
                if (estaSeleccionado == 'T'){
                 var recordLog = record.create({
                     type: 'customrecord_ns_pe_detrac_pagar_unitario',
                     isDynamic: false
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_dec_tipo_doc_adqui',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo0', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_indicador_maestra',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo1', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_ruc_adqui',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo2', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_razon_nom_adqui',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo3', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_num_lote',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo4', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_tipo_doc_prove',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo5', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_ruc_provee',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo6', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_nomb_razon_provee',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo7', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_num_proforma',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo8', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_cod_bien_servi',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo9', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_num_cuenta_corr_prove',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo10', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_impor_deposito',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo11', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_cod_tipo_ope_reali',
                    value:context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo12', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_perdiodo_tribu',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo13', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_tipo_compro',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo14', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_serie_compro',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo15', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_num_compro',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo16', i)
                });
                var fecha = context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo17', i)
                recordLog.setValue({
                  fieldId: 'custrecord_ns_decc_fech_comprobo',
                  value: format.parse({value:fecha, type: format.Type.DATE})
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_tasa_detracc',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo18', i).replace('%','')
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_base_detracc',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo19', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_internal_id',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo20', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_vendor_internal_id',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo21', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_line_id',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo22', i)
                });
                recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_type',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo23', i)
                });
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_internal_id_prove',
                    value: context.request.getSublistValue('custpage_customsearch_detracciones_sublist', 'campo24', i)
                });
                  recordLog.setValue({
                    fieldId:'custrecord_ns_check_auto_dectraa',
                    value: true
                  })
                  recordLog.setValue({
                    fieldId: 'custrecord_ns_decc_id_unico',
                    value: idUnico
                });
                var idRecordControl = recordLog.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });
                }
            }
            //log.debug('idRecordControl',idRecordControl)
            return idRecordControl
        }

        return {
            onRequest: onRequest
        };
    });