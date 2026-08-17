/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */

// this creates a Suitelet form that lets you write and send an email
define(['N/ui/serverWidget', 'N/email', 'N/runtime', 'N/search', 'N/redirect', 'N/task'],
    function (ui, email, runtime, search, redirect, task) {
        function onRequest(context) {
            if (context.request.method === 'GET') {
                var pageId = parseInt(context.request.parameters.custscript_ns_paginacion_form);
                if (pageId = '') {
                    pageId = 0;
                }

                var featureSubsidiary = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });

                var form = ui.createForm({
                    title: 'Generador Libros Electrónicos - SUNAT '
                });

                form.clientScriptModulePath = "./NS_Client_PLE_Sunat.js";

                var field_reporte = form.addField({
                    id: 'field_reporte',
                    type: ui.FieldType.SELECT,
                    source: 'customrecord_ns_custrec_electr_books',
                    label: 'Reporte'
                });
                field_reporte.layoutType = ui.FieldLayoutType.NORMAL;
                field_reporte.breakType = ui.FieldBreakType.STARTCOL;
                field_reporte.isMandatory = true;
                /*
                var field_subsidiary = form.addField({
                    id: 'field_subsidiary',
                    type: ui.FieldType.SELECT,
                    source: 'subsidiary',
                    label: 'Subsidiaria'
                });
                field_subsidiary.layoutType = ui.FieldLayoutType.NORMAL;
                field_subsidiary.isMandatory = true;*/

                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var field_subsidiary = form.addField({
                        id: 'field_subsidiary',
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
                }

                var field_acc_period = form.addField({
                    id: 'field_acc_period',
                    type: ui.FieldType.SELECT,
                    source: 'accountingperiod',
                    label: 'Periodo Contable'
                });
                field_acc_period.layoutType = ui.FieldLayoutType.NORMAL;
                field_acc_period.isMandatory = true;
                //DeV 2
                var field_ano = form.addField({
                    id: 'field_ano',
                    type: ui.FieldType.SELECT,
                    label: 'Año Contable'
                });

                var accountingperiodSearchObj = search.create({
                    type: "accountingperiod",
                    filters: [
                        ["isyear", "is", "T"]
                    ],
                    columns: [
                        search.createColumn({
                            name: "periodname",
                            sort: search.Sort.ASC,
                            label: "Nombre"
                        }),
                        search.createColumn({
                            name: "internalid",
                            label: "ID"
                        })
                    ]
                });
                accountingperiodSearchObj.run().each(function (result) {
                    var anoId = result.getValue({
                        name: 'internalId'
                    });
                    var anoName = result.getValue({
                        name: 'periodname'
                    });
                    field_ano.addSelectOption({
                        value: anoId,
                        text: anoName
                    });
                    return true;
                });

                //Fin Dev2
                form.addSubmitButton({
                    label: 'Generar reporte'
                });

                /*25/09/2019 Developer 1*/
                var field_format = form.addField({
                    id: 'field_format',
                    type: ui.FieldType.SELECT,
                    label: 'Formato de descarga'
                });
                field_format.addSelectOption({
                    value: 'TXT',
                    text: 'Formato Texto'
                });
                field_format.addSelectOption({
                    value: 'CSV',
                    text: 'Formato CSV'
                });
                field_format.addSelectOption({
                    value: 'PDF',
                    text: 'Formato PDF'
                });
                /*25/09/2019 Developer 1*/
                var field_vendor =  form.addField({
                    id: 'field_vendor',
                    type: ui.FieldType.SELECT,
                    source: 'vendor',
                    label: 'Proveedor'
                });
                var field_activityandservice =  form.addField({
                    id: 'field_activityandservice',
                    type: ui.FieldType.TEXT,
                    label: 'Actividad y Servicio'
                });
                var field_boleta = form.addField({
                    id: 'field_boletas_venta',
                    type: ui.FieldType.CHECKBOX,
                    label: 'Incluir Boletas de Venta'
                });

                var field_rrhh = form.addField({
                    id: 'field_rrhh',
                    type: ui.FieldType.CHECKBOX,
                    label: 'Incluir Recibos por Honorarios'
                });

                var field_incluir_ventas = form.addField({
                    id: 'field_incluir_ventas',
                    type: ui.FieldType.CHECKBOX,
                    label: 'TTG considerado en Base Imponible'
                });

                /*MULTIBOOKING*/

                var isMultibookingEnabled = runtime.isFeatureInEffect({ feature: 'MULTIBOOK' });

                if (isMultibookingEnabled) {
                   

                  var field_multiboking = form.addField({
                    id: 'field_accounting_book',
                    type: ui.FieldType.SELECT,
                    label: 'Libro Contable'
                });
               
                // Realiza una búsqueda para obtener los libros contables

                var accountingBookSearch = search.create({
                    type: 'accountingbook',
                    columns: ['internalid', 'name'], // Incluye el internalid
                });

                var searchResults = accountingBookSearch.run().getRange({ start: 0, end: 1000 }); // Ajusta el rango según tus necesidades

                // Llena el control select con los resultados de la búsqueda
                for (var i = 0; i < searchResults.length; i++) {
                    field_multiboking.addSelectOption({ value: searchResults[i].getValue('internalid'), text: searchResults[i].getValue('name') });
                }    


                }
                /* FIN MULTIBOOKING */


                /*SIRE - SELECT */
                //RCE

                var field_format = form.addField({
                    id: 'field_sire_rce',
                    type: ui.FieldType.SELECT,
                    label: 'Anexos RCE'
                });
                field_format.addSelectOption({
                    value: 'C',
                    text: 'Anexo C'
                });
                field_format.addSelectOption({
                    value: 'D',
                    text: 'Anexo D'
                });
                field_format.addSelectOption({
                    value: 'E',
                    text: 'Anexo E'
                });
                field_format.addSelectOption({
                    value: 'F',
                    text: 'Anexo F'
                });
                field_format.addSelectOption({
                    value: 'G84',
                    text: 'Anexo G - 8.4'
                });
                field_format.addSelectOption({
                    value: 'G85',
                    text: 'Anexo G - 8.5'
                });
                field_format.addSelectOption({
                    value: 'H51',
                    text: 'Anexo H - 5.1'
                });
                field_format.addSelectOption({
                    value: 'H52',
                    text: 'Anexo H - 5.2'
                });
                field_format.addSelectOption({
                    value: 'H53',
                    text: 'Anexo H - 5.3'
                });

                //RVIE
                var field_format = form.addField({
                    id: 'field_sire_rvie',
                    type: ui.FieldType.SELECT,
                    label: 'Anexos RVIE'
                });
                field_format.addSelectOption({
                    value: '2',
                    text: 'Anexo 2'
                });
                field_format.addSelectOption({
                    value: '3',
                    text: 'Anexo 3'
                });
                field_format.addSelectOption({
                    value: '4',
                    text: 'Anexo 4'
                });
                field_format.addSelectOption({
                    value: '5.1',
                    text: 'Anexo 5.1'
                });
                field_format.addSelectOption({
                    value: '5.2',
                    text: 'Anexo 5.2'
                });

                /*FIN SIRE - SELECT*/

                /* SIRE - LIBRO DIARIO */
                var field_boleta = form.addField({
                    id: 'field_diario_sire',
                    type: ui.FieldType.CHECKBOX,
                    label: 'Formato SIRE'
                });
                /* FIN SIRE - LIBRO DIARIO */

                field_incluir_ventas.defaultValue = "T";

                var field_boletas_rrhh = form.addField({
                    id: 'field_incluir_columnas_caja_bcos',
                    type: ui.FieldType.CHECKBOX,
                    label: 'Incluir Columnas Caja y Bancos'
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
                    id: 'customsearch_ns_generation_logs_sublist'
                });
                var resultSetNS = mySearch.run(); //.getRange({start: pageId*10,end: pageId*10+10});
                // Agregar un filtro de orden para ordenar por 'name' en orden descendente
   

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
                    if (txtStatus != "") {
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
                    }
                    j++;
                    return true;
                });
                context.response.writePage(form);
            } else {
                var request = context.request;
                //log.debug('context.request', request);
                var selectSubs = context.request.parameters.field_subsidiary;
                var selectRepo = context.request.parameters.field_reporte;
                var selectPeri = context.request.parameters.field_acc_period;
                var selectForm = context.request.parameters.field_format;
                var selectano = context.request.parameters.field_ano;
                //var selectCheck = context.request.parameters.field_boletas_rrhh;
                var selectBoletVenta = context.request.parameters.field_boletas_venta;
                var selectReciboHonorario = context.request.parameters.field_rrhh;
                var selectCheckVentas = context.request.parameters.field_incluir_ventas;
                var selectCheckDiario = context.request.parameters.field_incluir_columnas_caja_bcos;
                //SIRE
                var selectRCEAnexo = context.request.parameters.field_sire_rce;
                var selectRVIEAnexo = context.request.parameters.field_sire_rvie;
                var selectCheckDiarioSIRE = context.request.parameters.field_diario_sire;
                //MULTIBOOK
                var selectMultiBook= context.request.parameters.field_accounting_book;
                var selectVendor = context.request.parameters.field_vendor;
                var selecActivity = context.request.parameters.field_activityandservice

                // log.debug('selectRepo', selectRepo);
                // log.debug('selectano', selectano);
                // log.debug('selectPeri', selectPeri);
                // log.debug('selectRCEAnexo', selectRCEAnexo);
                // log.debug('selectRVIEAnexo', selectRVIEAnexo);
                // log.debug('selectCheckDiarioSIRE', selectCheckDiarioSIRE);

                if (selectRepo == 1) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_14',
                        deploymentId: 'customdeploy_ns_schedule_ple_14',
                        params: {
                            custscript_ns_subsidiary_ple_14: selectSubs,
                            custscript_ns_period_ple_14: selectPeri,
                            custscript_ns_page_ple_14: 0,
                            custscript_ns_page2_ple_14: 0,
                            custscript_ns_archivos_gen_ple_14: '',
                            custscript_ns_formato_ple_14: selectForm,
                            custscript_ns_incluir_ple_14: selectCheckVentas,
                            custscript_ns_ple_14_acc_book: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 2) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_8_1',
                        deploymentId: 'customdeploy_ns_schedule_ple_8_1',
                        params: {
                            custscript_ns_subsidiary_ple_8_1: selectSubs,
                            custscript_ns_period_ple_8_1: selectPeri,
                            custscript_ns_page_ple_8_1: 0,
                            custscript_ns_archivos_gen_ple_8_1: '',
                            custscript_ns_formato_8_1: selectForm,
                            //custscript_ns_incluir_8_1: selectCheck,
                            custscript_ns_inc_bol_venta_8_1: selectBoletVenta,
                            custscript_ns_inc_rrhh_8_1: selectReciboHonorario,
                            custscript_ns_ple_8_1_acc_book: selectMultiBook

                        }
                    });
                    var scriptTaskId = scriptTask.submit();


                    var scriptTask2 = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_8_2',
                        deploymentId: 'customdeploy_ns_schedule_ple_8_2',
                        params: {
                            custscript_ns_subsidiary_ple_8_2: selectSubs,
                            custscript_ns_period_ple_8_2: selectPeri,
                            custscript_ns_page_ple_8_2: 0,
                            custscript_ns_archivos_gen_ple_8_2: '',
                            custscript_ns_formato_8_2: selectForm,
                            custscript_ns_ple_8_2_acc_book: selectMultiBook
                        }
                    });
                    var scriptTaskId2 = scriptTask2.submit();
                }
                //Developer 2
                if (selectRepo == 3) {
                    /*var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_5_1_diario',
                        deploymentId: 'customdeploy_ns_schedule_ple_5_1_diario',
                        params: {
                            custscript_ns_subsidiary_ple_5_1: selectSubs,
                            custscript_ns_period_ple_5_1: selectPeri,
                            custscript_ns_format_ple_5_1: selectForm,
                            custscript_ns_ini_ple_5_1: 0
                        }
                    });
                    var scriptTaskId = scriptTask.submit();*/

                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_libro_diario_map_reduce',
                        deploymentId: 'customdeploy_libro_diario_map_reduce',
                        params: {
                            custscript_subsi_diario_mprd: selectSubs,
                            custscript_period_diario_mprd: selectPeri,
                            custscript_format_diario_mprd: selectForm,
                            custscript_incluir_columnas_mprd: selectCheckDiario,
                            custscript_ini_diario_mprd: 0,
                            custscript_formato_sire: selectCheckDiarioSIRE,
                            custscript_acc_mprd: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                    var scriptTask2 = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_5_3_cuentas',
                        deploymentId: 'customdeploy_ns_schedule_ple_5_3_cuentas',
                        params: {
                            custscript_ns_subsidiary_ple_5_3: selectSubs,
                            custscript_ns_period_ple_5_3: selectPeri,
                            custscript_ns_format_ple_5_3: selectForm
                            //custscript_ns_archivos_gen_ple_8_1: ''
                        }
                    });
                    var scriptTaskId2 = scriptTask2.submit();

                }
                if (selectRepo == 4) {
                    /*var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_6_1_mayor',
                        deploymentId: 'customdeploy_ns_schedule_ple_6_1_mayor',
                        params: {
                            custscript_ns_subsidiary_ple_6_1: selectSubs,
                            custscript_ns_period_ple_6_1: selectPeri,
                            custscript_ns_format_ple_6_1: selectForm,
                            custscript_ns_ini_ple_6_1: 0
                        }
                    });
                    var scriptTaskId = scriptTask.submit();*/

                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_libro_mayor_map_reduce',
                        deploymentId: 'customdeploy_libro_mayor_map_reduce',
                        params: {
                            custscript_subsi_mayor_mprd: selectSubs,
                            custscript_period_mayor_mprd: selectPeri,
                            custscript_format_mayor_mprd: selectForm,
                            custscript_ini_mayor_mprd: 0,
                            custscript_ns_accbook_mayor_mprd: selectMultiBook
                         
                        }
                    });

                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 6) {
                   /* var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_kardex_repo_21',
                        deploymentId: 'customdeploy_ns_schedule_kardex_repo_21',
                        params: {
                            custscript_ns_subsidiary_kardex_rpt_inv: selectSubs,
                            custscript_ns_period_kardex_rpt_inv: selectPeri,
                            custscript_ns_format_kardex_rpt_inv: selectForm,
                            custscript_ns_kardex_type: "T",
                            custscript_ns_accbook: selectMultiBook
                            //custscript_ns_ini_ple_6_1: 0
                        }
                    });
                    var scriptTaskId = scriptTask.submit();*/
                  var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ptly_rep_kard_val',
                        params: {
                            custscript_ptly_rep_kard_val_1: selectSubs,
                            custscript_ptly_rep_kard_val_2: selectPeri,
                            custscript_ptly_rep_kard_val_3: selectForm
                        }
                    });
                    var scriptTaskId = scriptTask.submit();


                }
                if (selectRepo == 5) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_balance_comprob',
                        deploymentId: 'customdeploy_ns_schedule_balance_comprob',
                        params: {
                            custscript_ns_subsidiary_balance: selectSubs,
                            custscript_ns_period_balance: selectano,
                            custscript_ns_format_balance: 'CSV',
                            custscript_ns_acc: selectMultiBook
                            //custscript_ns_ini_ple_6_1: 0
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 7) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_balance_comprob',
                        deploymentId: 'customdeploy_ns_schedule_balance_comprob',
                        params: {
                            custscript_ns_subsidiary_balance: selectSubs,
                            custscript_ns_period_balance: selectPeri,
                            custscript_ns_format_balance: 'CSV',
                            custscript_ns_acc: selectMultiBook
                            //custscript_ns_ini_ple_6_1: 0
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 8) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_4_retenc',
                        deploymentId: 'customdeploy_ns_schedule_ple_4_retenc',
                        params: {
                            custscript_ns_subsidiary_ple_4: selectSubs,
                            custscript_ns_period_ple_4: selectPeri,
                            custscript_ns_acc_ple_4: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 9) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_plame_4ta',
                        deploymentId: 'customdeploy_ns_schedule_plame_4ta',
                        params: {
                            custscript_ns_subsidiary_plame_4ta: selectSubs,
                            custscript_ns_period_plame_4ta: selectPeri,
                            custscript_ns_formato_plame_4ta: selectForm,
                            custscript_ns_acc_plame_4ta: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 10) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_14_res',
                        deploymentId: 'customdeploy_ns_schedule_ple_14_res',
                        params: {
                            custscript_ns_subsidiary_regventres: selectSubs,
                            custscript_ns_period_regventres: selectPeri,
                            custscript_ns_formato_regventres: selectForm,
                            custscript_ns_busqueda_regventres: '1',
                            custscript_ns_archivos_regventres: '',
                            custscript_ns_log_regventres: '',
                            custscript_ns_page_regventres: '0',
                            custscript_ns_incluir_regventres: selectCheckVentas,
                            custscript_ns_acc_book: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 11) {
                    /*var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_10_efectivo',
                        deploymentId: 'customdeploy_ns_schedule_ple_10_efectivo',
                        params: {
                            custscript_ns_ple_10_subsidiary: selectSubs,
                            custscript_ns_ple_10_year_acc: selectano,
                            custscript_ns_ple_10_format: selectForm
                        }
                    });*/
                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ns_mprd_ple_10_efectivo',
                        deploymentId: 'customdeploy_ns_mprd_ple_10_efectivo',
                        params: {
                            custscript_ns_ple_10_subsidiary_mprd: selectSubs,
                            custscript_ns_ple_10_year_acc_mprd: selectano,
                            custscript_ns_ple_10_format_mprd: selectForm,
                            custscript_ns_ple_10_page_acc: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 12) {
                    // var scriptTask = task.create({
                    //     taskType: task.TaskType.SCHEDULED_SCRIPT,
                    //     scriptId: 'customscript_ns_ple_12_schdl_ap',
                    //     deploymentId: 'customdeploy_ns_ple_12_schdl_ap',
                    //     params: {
                    //         custscript_ns_ple_12_ap_subsidiary_2: selectSubs,
                    //         custscript_ns_ple_12_ap_period_sc_2: selectano,
                    //         custscript_ns_ple_12_ap_format_2: selectForm,
                    //     }
                    // });
                    // var scriptTaskId = scriptTask.submit();
                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ns_mprd_ple_12_cxc_comer',
                        deploymentId: 'customdeploy_ns_mprd_ple_12_cxc_comer',
                        params: {
                            custscript_ns_ple_12_subsidiary_mprd: selectSubs,
                            custscript_ns_ple_12_year_acc_mprd: selectano,
                            custscript_ns_ple_12_format_mprd: selectForm,
                            // custscript_ns_ple_14_page_acc: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                if (selectRepo == 13) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ns_mprd_ple_14_cxc_perso',
                        deploymentId: 'customdeploy_ns_mprd_ple_14_cxc_perso',
                        params: {
                            custscript_ns_ple_14_subsidiary_mprd: selectSubs,
                            custscript_ns_ple_14_year_acc_mprd: selectano,
                            custscript_ns_ple_14_format_mprd: selectForm,
                            custscript_ns_ple_14_page_acc: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                if (selectRepo == 14) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ns_mprd_ple_16_cxc_div',
                        deploymentId: 'customdeploy_ns_mprd_ple_16_cxc_div',
                        params: {
                            custscript_ns_ple_16_subsidiary_mprd: selectSubs,
                            custscript_ns_ple_16_year_acc_mprd: selectano,
                            custscript_ns_ple_16_format_mprd: selectForm,
                            custscript_ns_ple_16_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                if (selectRepo == 15) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schdl_ple_19',
                        deploymentId: 'customdeploy_ns_schdl_ple_19',
                        params: {
                            custscript_ns_ple_19_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_19_period_schdl: selectano,
                            custscript_ns_ple_19_format_schdl: selectForm,
                            custscript_ns_ple_19_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 16) {
                    var json = {
                        custscript_ns_ple_2021_subsidiary_schdl: selectSubs,
                        custscript_ns_ple_2021_period_schdl: selectano,
                        custscript_ns_ple_2021_format_schdl: selectForm,
                        custscript_ns_ple_2021_accbook: selectMultiBook
                    };
                    log.error("json", json);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schdl_ple_20_21',
                        deploymentId: 'customdeploy_ns_schdl_ple_20_21',
                        params: {
                            custscript_ns_ple_2021_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_2021_period_schdl: selectano,
                            custscript_ns_ple_2021_format_schdl: selectForm,
                            custscript_ns_ple_2021_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 17) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schdl_ple_30',
                        deploymentId: 'customdeploy_ns_schdl_ple_30',
                        params: {
                            custscript_ns_ple_30_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_30_period_schdl: selectano,
                            custscript_ns_ple_30_format_schdl: selectForm,
                            custscript_ns_ple_30_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 18) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_34_schdl_2_1',
                        deploymentId: 'customdeploy_ns_ple_34_schdl_2_1',
                        params: {
                            custscript_ns_ple_34_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_34_period_schdl: selectano,
                            custscript_ns_ple_34_format_schdl: selectForm,
                            custscript_ns_ple_34_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 19) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_41_schdl_2_1',
                        deploymentId: 'customdeploy_ns_ple_41_schdl_2_1',
                        params: {
                            custscript_ns_ple_41_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_41_period_schdl: selectano,
                            custscript_ns_ple_41_format_schdl: selectForm,
                            custscript_ns_ple_41_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 20) {
                    log.error('selectSubs', selectSubs)
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_42_43_schdl_2_1',
                        deploymentId: 'customdeploy_ns_ple_42_43_schdl_2_1',
                        params: {
                            custscript_ns_ple_42_subsidiar: selectSubs,
                            custscript_ns_ple_42_period_sc: selectano,
                            custscript_ns_ple_42_format_sc: selectForm,
                            custscript_ns_ple_42_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 21) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_46_schdl_21',
                        deploymentId: 'customdeploy_ns_ple_46_schdl_21',
                        params: {
                            custscript_ns_ple_46_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_46_period_schdl: selectano,
                            custscript_ns_ple_46_format_schdl: selectForm,
                            custscript_ns_ple_46_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 22) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_310_schdl',
                        deploymentId: 'customdeploy_ns_ple_310_schdl',
                        params: {
                            custscript_ns_ple_bal_est_fin_subsi_schd: selectSubs,
                            custscript_ns_ple_bal_est_fin_period_sch: selectano,
                            custscript_ns_ple_bal_est_fin_format_sch: selectForm,
                            custscript_ns_ple_bal_est_fin_acc_book_s: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 23) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_37_schdl_2_1',
                        deploymentId: 'customdeploy_ns_ple_37_schdl_2_1',
                        params: {
                            custscript_ns_ple_37_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_37_period_schdl: selectano,
                            custscript_ns_ple_37_format_schdl: selectForm,
                            custscript_ns_ple_37_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 24) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_50_schdl_2_1',
                        deploymentId: 'customdeploy_ns_ple_50_schdl_2_1',
                        params: {
                            custscript_ns_ple_50_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_50_period_schdl: selectano,
                            custscript_ns_ple_50_format_schdl: selectForm,
                            custscript_ns_ple_50_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 25) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_9_1',
                        deploymentId: 'customdeploy_ns_schedule_ple_9_1',
                        params: {
                            custscript_ns_subsidiary_ple_9_1: selectSubs,
                            custscript_ns_period_ple_9_1: selectPeri,
                            custscript_ns_format_ple_9_1: selectForm,
                            custscript_ns_accbook_ple_9_1: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                if (selectRepo == 26) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_9_2',
                        deploymentId: 'customdeploy_ns_schedule_ple_9_2',
                        params: {
                            custscript_ns_subsidiary_ple_9_2: selectSubs,
                            custscript_ns_period_ple_9_2: selectPeri,
                            custscript_ns_format_ple_9_2: selectForm,
                            custscript_ns_accbook_ple_9_2: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                if (selectRepo == 27) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schdl_dam_report',
                        deploymentId: 'customdeploy_ns_schdl_dam_report',
                        params: {
                            custscript_dam_subsidiary: selectSubs,
                            custscript_dam_period: selectPeri
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 28) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_10_2',
                        deploymentId: 'customdeploy_ns_schedule_ple_10_2',
                        params: {
                            custscript_ns_subsidiary_ple_10_2: selectSubs,
                            custscript_ns_period_ple_10_2: selectano,
                            custscript_ns_format_ple_10_2: selectForm,
                            custscript_ns_acc_10_2: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 29) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_ple_10_1',
                        deploymentId: 'customdeploy_ns_schedule_ple_10_1',
                        params: {
                            custscript_ns_subsidiary_ple_10_1: selectSubs,
                            custscript_ns_period_ple_10_1: selectano,
                            custscript_ns_format_ple_10_1: selectForm,
                            custscript_ns_acc_10_1: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 30) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_kardex_repo_21',
                        deploymentId: 'customdeploy_ns_schedule_kardex_repo_21',
                        params: {
                            custscript_ns_subsidiary_kardex_rpt_inv: selectSubs,
                            custscript_ns_period_kardex_rpt_inv: selectPeri,
                            custscript_ns_format_kardex_rpt_inv: selectForm,
                            custscript_ns_kardex_type: "F",
                            custscript_ns_accbook: selectMultiBook
                            //custscript_ns_ini_ple_6_1: 0
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                if (selectRepo == 31) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_balance_comprobacion',
                        deploymentId: 'customdeploy_ns_ple_balance_comprobacion',
                        params: {
                            custscript_ns_ple_bal_comp_subsidia: selectSubs,
                            custscript_ns_ple_bal_comp_period: selectano,
                            custscript_ns_ple_bal_comp_formato: selectForm,
                            custscript_ns_ple_bal_comp_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }
                if (selectRepo == 32) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_pdt_0626_exec',
                        deploymentId: 'customdeploy_ns_schedule_pdt_0626_exec',
                        params: {
                            custscript_ns_subsidiary_pdt0626_i: selectSubs,
                            custscript_ns_period_pdt0626_i: selectPeri,
                            custscript_ns_formato_pdt0626_i: selectForm,
                            custscript_ns_page_pdt0626_i: 0,
                            custscript_ns_archivosgen_pdt0626_i: '',
                            custscript_ns_incluir_pdt0626_i: selectCheckVentas,
                            custscript_ns_log_pdt0626_i: '',
                            custscript_ns_acc_pdt0626_i: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 33) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_pdt_0633_exec',
                        deploymentId: 'customdeploy_ns_schedule_pdt_0633_exec',
                        params: {
                            custscript_ns_subsidiary_pdt0633_i: selectSubs,
                            custscript_ns_period_pdt0633_i: selectPeri,
                            custscript_ns_formato_pdt0633_i: selectForm,
                            custscript_ns_page_pdt0633_i: 0,
                            custscript_ns_archivosgen_pdt0633_i: '',
                            custscript_ns_incluir_pdt0633_i: selectCheckVentas,
                            custscript_ns_log_pdt0633_i: '',
                            custscript_ns_acc_pdt0633_i: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });

                //SIRE - RCE
                if (selectRepo == 34) {
                    switch (selectRCEAnexo) {
                        case 'C':
                        case 'E':
                        case 'F':
                        case 'G84':
                        case 'H51':
                        case 'H53':
                            {
                                var scriptTask = task.create({
                                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                                    scriptId: 'customscript_ns_sched_sire_rce',
                                    deploymentId: 'customdeploy_ns_sched_sire_rce',
                                    params: {
                                        custscript_ns_subsidiary_sire_: selectSubs,
                                        custscript_ns_periodo_sire_rce: selectPeri,
                                        custscript_ns_page_sire_rce1: 0,
                                        custscript_ns_archivos_gen_sire_rce: '',
                                        custscript_ns_formato_sire_rce1: selectForm,
                                        //custscript_ns_incluir_8_1: selectCheck,
                                        custscript_ns_inc_bol_venta_sire: selectBoletVenta,
                                        custscript_ns_inc_rrhh_sire_rce: selectReciboHonorario,
                                        custscript_ns_log_sire_rce: '',
                                        custscript_ns_selectRCEAnexo_sire_rce: selectRCEAnexo,
                                        custscript_ns_acc_book_rce: selectMultiBook

                                    }
                                });
                                break;
                            }
                        case 'D':
                        case 'G85':
                        case 'H52':
                            {
                                var scriptTask = task.create({
                                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                                    scriptId: 'customscript_ns_sched_sire_rce_nd',
                                    deploymentId: 'customdeploy_ns_sched_sire_rce_nd',
                                    params: {
                                        custscript_ns_subsidiary_sire_nd: selectSubs,
                                        custscript_ns_periodo_sire_rce_nd: selectPeri,
                                        custscript_ns_page_sire_rce_nd: 0,
                                        custscript_ns_archivos_gen_sire_rce_nd: '',
                                        custscript_ns_formato_sire_rce_nd: selectForm,
                                        //custscript_ns_incluir_8_1: selectCheck,
                                        custscript_ns_log_sire_rce_nd: '',
                                        custscript_ns_selectrceanexo_sire_nd: selectRCEAnexo,
                                        custscript_ns_acc_book_rce_nd: selectMultiBook

                                    }
                                });
                                break;
                            }
                    }

                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });
                //SIRE - RVIE
                if (selectRepo == 35) {

                    switch (selectRVIEAnexo) {
                        case '2':
                        case '3':
                        case '4':
                        case '5.1':
                        case '5.2':
                            {
                                var scriptTask = task.create({
                                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                                    scriptId: 'customscript_ns_sched_sire_rvie',
                                    deploymentId: 'customdeploy_ns_sched_sire_rvie',
                                    params: {
                                        custscript_ns_subsidiary: selectSubs,
                                        custscript_ns_period: selectPeri,
                                        custscript_ns_formato: selectForm,
                                        custscript_ns_page: 0,
                                        custscript_ns_page2: 0,
                                        custscript_ns_archivosgen: '',
                                        custscript_ns_incluir_regven: selectCheckVentas,
                                        custscript_ns_log: '',
                                        custscript_ns_selectRVIEAnexo: selectRVIEAnexo,
                                        custscript_ns_acc_book_rvie: selectMultiBook
                                    }


                                });

                                break;
                            }
                        /*
                        case '52':
                            {
                                var scriptTask = task.create({
                                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                                    scriptId: 'customscript_ns_sched_sire_rvie_5_2',
                                    deploymentId: 'customdeploy_ns_sched_sire_rvie_5_2',
                                    params: {
                                        custscript_ns_subsidiary52: selectSubs,
                                        custscript_ns_period52: selectPeri,
                                        custscript_ns_formato52: selectForm,
                                        custscript_ns_page52: 0,
                                        custscript_ns_busqueda52: '1',
                                        custscript_ns_archivosgen52: '',
                                        custscript_ns_incluir_regven52: selectCheckVentas,
                                        custscript_ns_log52:'',
                                        custscript_ns_selectAnexo52: selectRVIEAnexo,
                                    }
           
                                   
                                });
                            }
                            */

                    }

                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 36) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_47_schdl_2_1',
                        deploymentId: 'customdeploy_ns_ple_47_schdl_2_1',
                        params: {
                            custscript_ns_ple_47_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_47_period_schdl: selectano,
                            custscript_ns_ple_47_format_schdl: selectForm,
                            custscript_ns_ple_47_acc_book_schdl: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

               /* if (selectRepo == 38) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_caja_ban_efectivo_sc',
                        deploymentId: 'customdeploy_ns_ple_caja_ban_efectivo_sc',
                        params: {
                            custscript_ns_ple_efec_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_efec_period_schdl: selectPeri,
                            custscript_ns_ple_efec_format_schdl: selectForm,
                            custscript_ns_ple_caj_ban_det_efec_acc_b: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }  */
              if (selectRepo == 37) {
                    log.debug('ingreso', selectRepo);
                    //SE VALIDARÁ EN EL SCRIPT CLIENT QUE LA INSTANCIA POSEA EL MÓDULO DE ACTIVOS FIJOS INSTALADO
                    var json = {
                        custscript_ns_ple_71_subsidiary_schdl: selectSubs,
                        custscript_ns_ple_71_period_schdl: selectano,
                        custscript_ns_ple_71_format_schdl: selectForm,
                        custscript_ns_ple_71_page_schdl: 0
                    };
                    log.debug("json", json);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_7_1_act_fijo_detalle',
                        deploymentId: 'customdeploy_ns_ple_7_1_act_fijo_detalle',
                        params: {
                            custscript_ns_ple_71_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_71_period_schdl: selectano,
                            custscript_ns_ple_71_format_schdl: selectForm,
                            custscript_ns_ple_71_page_schdl:0
                        }
                    });
                    
                    try
                    {
                    var scriptTaskId = scriptTask.submit();
                    }
                    catch(ex)
                    {
                        log.debug('error', ex);
                    }

                }
              if (selectRepo == 38) {
                    log.debug('ingreso', selectRepo);
                    //SE VALIDARÁ EN EL SCRIPT CLIENT QUE LA INSTANCIA POSEA EL MÓDULO DE ACTIVOS FIJOS INSTALADO
                    var json = {
                        custscript_ns_ple_7_3_subsidiary_schdl: selectSubs,
                        custscript_ns_ple_7_3_period_schdl: selectano,
                        custscript_ns_ple_7_3_format_schdl: selectForm,
                        custscript_ns_ple_7_3_page_schdl: 0
                    };
                    log.debug("json", json);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_sched_ple_73_act_fij_dc',
                        deploymentId: 'customdeploy_ns_sched_ple_73_act_fij_dc',
                        params: {
                            custscript_ns_ple_7_3_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_7_3_period_schdl: selectano,
                            custscript_ns_ple_7_3_format_schdl: selectForm,
                            custscript_ns_ple_7_3_page_schdl:0,
                            custscript_ns_ple_7_3_logid_schdl:''
                        }
                    });
                    
                    try
                    {
                    var scriptTaskId = scriptTask.submit();
                    }
                    catch(ex)
                    {
                        log.debug('error', ex);
                    }

                }
              if (selectRepo == 39) {
                    log.debug('ingreso', selectRepo);
                    //SE VALIDARÁ EN EL SCRIPT CLIENT QUE LA INSTANCIA POSEA EL MÓDULO DE ACTIVOS FIJOS INSTALADO
                    var json = {
                        custscript_ns_ple_74_subsidiary_schdl: selectSubs,
                        custscript_ns_ple_74_period_schdl: selectano,
                        custscript_ns_ple_74_format_schdl: selectForm,
                        custscript_ns_ple_74_page_schdl: 0,
                        custscript_ns_ple_74_logid_schdl: ''
                    };
                    log.debug("json", json);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_74_act_fijo_arren_fi',
                        deploymentId: 'customdeploy_ns_ple_74_act_fijo_arren_fi',
                        params: {
                            custscript_ns_ple_74_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_74_period_schdl: selectano,
                            custscript_ns_ple_74_format_schdl: selectForm,
                            custscript_ns_ple_74_page_schdl:0,
                            custscript_ns_ple_74_logid_schdl: ''
                        }
                    });
                    
                    try
                    {
                    var scriptTaskId = scriptTask.submit();
                    }
                    catch(ex)
                    {
                        log.debug('error', ex);
                    }

                }
             /*
                if (selectRepo == 39) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_caja_ban_cta_cte_sch',
                        deploymentId: 'customdeploy_ns_ple_caja_ban_cta_cte_sch',
                        params: {
                            custscript_ns_ple_ctcte_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_ctcte_period_schdl: selectPeri,
                            custscript_ns_ple_ctcte_format_schdl: selectForm,
                            custscript_ns_ple_caj_ban_cta_cte_efec_a: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }
                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });*/
                if (selectRepo == 40) {
                    log.debug('selectRepo',selectRepo);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_diario_simp_schdl_21',
                        deploymentId: 'customdeploy_ns_ple_diario_simp_schdl_21',
                        params: {
                            custscript_ns_ple_diariosmp_subsidiar: selectSubs,
                            custscript_ns_ple_diariosmp_period_sc: selectPeri,
                            custscript_ns_ple_diariosmp_format_sc: selectForm,
                            custscript_ns_ple_diariosmp_accbook: selectMultiBook
                         
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }
                if (selectRepo == 41) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_pe_libro_diario_simp_det',
                        deploymentId: 'customdeploy_ns_pe_libro_diario_simp_det',
                        params: {
                            custscript_ns_pe_diariosimpd_subsidiar: selectSubs,
                            custscript_ns_pe_diariosimpd_period: selectPeri,
                            custscript_ns_pe_diariosimpd_format: selectForm,
                            custscript_ns_pe_diariosimpd_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }
               
                if (selectRepo == 42) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_pe_costo_prod_10_3',
                        deploymentId: 'customdeploy_ns_pe_costo_prod_10_3',
                        params: {
                            custscript_ns_pe_10_3_subsidiary: selectSubs,
                            custscript_ns_pe_10_3_period: selectano,
                            custscript_ns_pe_10_3_format: selectForm,
                            custscript_ns_pe_10_3_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }
               

                if (selectRepo == 43) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_reg_costos_cc_schdl_',
                        deploymentId: 'customdeploy_ns_ple_reg_costos_cc_schdl_',
                        params: {
                            custscript_ns_ple_cc_subsidiary_schdl: selectSubs,
                            custscript_ns_ple_cc_period_schdl: selectano,
                            custscript_ns_ple_cc_format_schdl: selectForm,
                            custscript_ns_ple_cc_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

                if (selectRepo == 44) {
                    log.debug('selectRepo', selectRepo);
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_319_schdl',
                        deploymentId: 'customdeploy_ns_ple_319_schdl',
                        params: {
                            custscript_ns_ple_est_cam_pat_subsi_schd: selectSubs,
                            custscript_ns_ple_est_cam_pat_period_sch: selectPeri,
                            custscript_ns_ple_est_cam_pat_format_sch: selectForm,
                            custscript_ns_ple_est_cam_pat_acc_book_s: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();
                }

              if (selectRepo == 45) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_320_schdl',
                        deploymentId: 'customdeploy_ns_ple_320_schdl',
                        params: {
                            custscript_ns_ple_resul_subsi_schd: selectSubs,
                            custscript_ns_ple_resul_period_sch: selectano,
                            custscript_ns_ple_resul_format_sch: selectForm,
                            custscript_ns_ple_resul_acc_book_s: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });

                if (selectRepo == 46) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_fljefe_direct',
                        deploymentId: 'customdeploy_ns_ple_fljefe_direct',
                        params: {
                            custscript_ns_ple_fljefe_d_subs: selectSubs,
                            custscript_ns_ple_fljefe_d_periodo: selectano,
                            custscript_ns_ple_fljefe_d_format: selectForm,
                            custscript_ns_ple_fljefe_d_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });
               
                //3.18 Libro De Inventarios Y Balances - Estado De Flujos De Efectivo - Método Directo
                if (selectRepo == 47) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_fljefe_indirect',
                        deploymentId: 'customdeploy_ns_ple_fljefe_indirect',
                        params: {
                            custscript_ns_ple_fljefe_i_subs: selectSubs,
                            custscript_ns_ple_fljefe_i_periodo: selectano,
                            custscript_ns_ple_fljefe_i_format: selectForm
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

               if (selectRepo == 48) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_324_schdl',
                        deploymentId: 'customdeploy_ns_ple_324_schdl',
                        params: {
                            custscript_ns_ple_est_res_gen_subsi_schd: selectSubs,
                            custscript_ns_ple_est_res_gen_period_sch: selectano,
                            custscript_ns_ple_est_res_gen_format_sch: selectForm
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
              redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });

                if (selectRepo == 49) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ns_kardex_invetario_new',
                        deploymentId: 'customdeploy_ns_kardex_invetario_new_des',
                        params: {
                            custscript_ns_subsidiary_kardex_rpt_inv3: selectSubs,
                            custscript_ns_period_kardex_rpt_inv3: selectPeri,
                            custscript_ns_format_kardex_rpt_inv3: selectForm,
                            custscript_ns_kardex_type3: "T"
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                // REPORTE PDT 697 - Agentes de Percepción
                if (selectRepo == 50) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_pdt_697_percep',
                        deploymentId: 'customdeploy_ns_schedule_pdt_697_percep',
                        params: {

                            custscript_ns_period_pdt697_i: selectPeri,     		
                            custscript_ns_subsidiary_pdt697_i: selectSubs,        		
                            custscript_ns_formato_pdt697_i: selectForm,         		
                            custscript_ns_page_pdt697_i: 0,                		
                            custscript_ns_archivosgen_pdt697_i: '',        		
                            custscript_ns_log_pdt697_i: '',             		
                            custscript_ns_incluir_pdt697_i: selectCheckVentas,           		
                            custscript_ns_page2_pdt697_i: '',              		
                            custscript_ns_acc_pdt697_i: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
                if (selectRepo == 51) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_report_4_cate',
                        deploymentId: 'customdeploy_ns_schedule_ple_rep_4_cate',
                        params: {
                            custscript_ns_vendor_ple_4_rep_cat: selectVendor,
                            custscript_ns_year_ple_4_rep_cat: selectano,
                            custscript_ns_subsidiary_ple_4_rep_cat: selectSubs,
                            custscript_ns_act_ser_ple_4_rep_cat: selecActivity
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }
             
            //   if (selectRepo == 49) {
            //         var scriptTask = task.create({
            //             taskType: task.TaskType.SCHEDULED_SCRIPT,
            //             scriptId: 'customscript_ns_sched_invbal_res_int_324',
            //             deploymentId: 'customdeploy_ns_sched_invbal_res_int_324',
            //             params: {
            //                 custscript_ns_ple_pa_324_subsidia: selectSubs,
            //                 custscript_ns_ple_pa_324_period: selectano,
            //                 custscript_ns_ple_pa_324_formato: selectForm
            //             }
            //         });
            //         var scriptTaskId = scriptTask.submit();

            //     }

              if (selectRepo == 52) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE,
                        scriptId: 'customscript_ns_cuenta_10_seidor',
                        deploymentId: 'customdeploy_ns_cuenta_10_seidor',
                        params: {
                            custscript_ns_ple_10_subsidiary_seidor: selectSubs,
                            custscript_ns_ple_10_year_acc_seidor: selectano,
                            custscript_ns_ple_10_format_seidor: selectForm
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });

              //3.25 Libro De Inventarios Y Balances - Estado De Flujos De Efectivo - Método Indirecto
              /*  if (selectRepo == 50) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_sched_invbal_fl_ef_mi325',
                        deploymentId: 'customdeploy_ns_sched_invbal_fl_ef_mi325',
                        params: {
                            custscript_ns_ple_pa_325_subsidiary: selectSubs,
                            custscript_ns_ple_pa_325_period: selectano,
                            custscript_ns_ple_pa_325_formato: selectForm
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }*/

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });
                /*
                //3.19 Libro De Inventarios Y Balances - Estado De Cambios En El Patrimonio Neto
                if (selectRepo == 48) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_inv_bal_pa_3162',
                        deploymentId: 'customdeploy_ns_ple_inv_bal_pa_3162',
                        params: {
                            custscript_ns_ple_pa_3162_subsidia: selectSubs,
                            custscript_ns_ple_pa_3162_period: selectano,
                            custscript_ns_ple_pa_3162_formato: selectForm,
                            custscript_ns_ple_pa_3162_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });

                //3.24 Libro De Inventarios Y Balances - Estado De Resultados Integrales
                if (selectRepo == 49) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_inv_bal_pa_3162',
                        deploymentId: 'customdeploy_ns_ple_inv_bal_pa_3162',
                        params: {
                            custscript_ns_ple_pa_3162_subsidia: selectSubs,
                            custscript_ns_ple_pa_3162_period: selectano,
                            custscript_ns_ple_pa_3162_formato: selectForm,
                            custscript_ns_ple_pa_3162_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });
               
                //3.25 Libro De Inventarios Y Balances - Estado De Flujos De Efectivo - Método Indirecto
                if (selectRepo == 50) {
                    var scriptTask = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_ple_inv_bal_pa_3162',
                        deploymentId: 'customdeploy_ns_ple_inv_bal_pa_3162',
                        params: {
                            custscript_ns_ple_pa_3162_subsidia: selectSubs,
                            custscript_ns_ple_pa_3162_period: selectano,
                            custscript_ns_ple_pa_3162_formato: selectForm,
                            custscript_ns_ple_pa_3162_accbook: selectMultiBook
                        }
                    });
                    var scriptTaskId = scriptTask.submit();

                }

                redirect.toSuitelet({
                    scriptId: 'customscript_ns_suitelet_ple_sunat',
                    deploymentId: 'customdeploy_ns_suitelet_ple_sunat',
                    parameters: {}
                });
                */
            }

         
            }
       
        return {
            onRequest: onRequest
        };
    });