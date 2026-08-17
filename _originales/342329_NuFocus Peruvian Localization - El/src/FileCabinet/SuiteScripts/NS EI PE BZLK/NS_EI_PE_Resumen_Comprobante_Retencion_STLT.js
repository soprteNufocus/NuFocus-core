/* = = = = = = = = = = = = = = = = = = = = == = = = = = = = = = =\
||   This script for customer center (Time)                     ||
||                                                              ||
||  File Name: NS_EI_PE_Resumen_Comprobante_Retencion_STLT.js   ||
||                                                              ||
||  Version Date         Author        Remarks                  ||
||  2.0     Oct 12 2022  NuFocus    Use Script 2.0              ||
 \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */
define(['N/search', 'N/runtime', 'N/redirect', 'N/ui/serverWidget', 'N/task', 'N/url', 'N/config'],
    function (search, runtime, redirect, serverWidget, task, url, config) {

        var featuresubs = runtime.isFeatureInEffect({
            feature: 'SUBSIDIARIES'
        });
        var param = {};

        function onRequest(context) {
            var scriptObj = runtime.getCurrentScript();

            try {
                if (context.request.method == 'GET') {

                    var param_subsi = context.request.parameters.subsi;
                    var param_start = context.request.parameters.start;
                    var param_end = context.request.parameters.end;

                    try {
                        var form = serverWidget.createForm('Envío de Resumen Diario de Reversiones del Comprobante de Retención');

                        form.addFieldGroup({
                            id: 'group_environment',
                            label: 'Información de Subsidiaria'
                        });
                        form.addFieldGroup({
                            id: 'group_setup',
                            label: 'Fecha de Reversión'
                        });

                        if (featuresubs) {

                            var f_subsidiaria = form.addField({
                                id: 'custpage_subsi',
                                type: serverWidget.FieldType.SELECT,
                                label: 'Subsidiaria',
                                container: 'group_environment'
                            });

                            var srch_subsi = search.create({
                                type: 'subsidiary',
                                filters: [
                                    ['isinactive', 'is', 'F'], 'and'
									,['country', 'is', 'PE']
                                ],
                                columns: ['internalid', 'name']
                            })
                            var rs_subsi = srch_subsi.run().getRange(0, 1000);

                            if (rs_subsi != null && rs_subsi.length > 0) {
                                f_subsidiaria.addSelectOption({
                                    value: '',
                                    text: ''
                                });

                                for (i = 0; i < rs_subsi.length; i++) {
                                    var subsi_id = rs_subsi[i].getValue('internalid');
                                    var subsi_name = rs_subsi[i].getValue('name');
                                    f_subsidiaria.addSelectOption({
                                        value: subsi_id,
                                        text: subsi_name
                                    })
                                }
                            }

                            if (param_subsi) {
                                f_subsidiaria.defaultValue = param_subsi;
                            }
                            f_subsidiaria.isMandatory = true;
                        } else {
                            var f_country = form.addField({
                                id: 'custpage_country',
                                type: serverWidget.FieldType.TEXT,
                                label: 'Country',
                                container: 'group_environment'
                            });

                            var configCompany = config.load({
                                type: config.Type.COMPANY_INFORMATION
                            });
                            var country_id = configCompany.getValue('country');

                            f_country.defaultValue = country_id;
                            f_country.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.DISABLED
                            });
                            f_country.isMandatory = true;
                        }

                        var f_start_date = form.addField({
                            id: 'custpage_start_date',
                            type: serverWidget.FieldType.DATE,
                            label: 'Fecha',
                            container: 'group_setup'
                        });

                        if (param_start) {
                            f_start_date.defaultValue = param_start;
                        }
/*
                        var f_endDate = form.addField({
                            id: 'custpage_end_date',
                            type: serverWidget.FieldType.DATE,
                            label: 'Fecha de Fin',
                            container: 'group_setup'
                        });

                        if (param_end) {
                            f_endDate.defaultValue = param_end;
                        }
*/
                        var subTransacciones = form.addSublist({
                            id: 'custpage_tran',
                            type: serverWidget.SublistType.LIST,
                            label: 'Comprobantes'
                        });
                        subTransacciones.addRefreshButton();
                        subTransacciones.addMarkAllButtons();
                        subTransacciones.addField({
                            id: 'custpage_tran_check',
                            label: 'Seleccionados',
                            type: serverWidget.FieldType.CHECKBOX
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_id',
                            label: 'ID',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_name',
                            label: 'Comprobante',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_prov',
                            label: 'Proveedor',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_date',
                            label: 'Fecha',
                            type: serverWidget.FieldType.DATE
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_type',
                            label: 'Tipo de Documento',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_serie',
                            label: 'Serie',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_number',
                            label: 'Número',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_status',
                            label: 'Status',
                            type: serverWidget.FieldType.TEXT
                        })
                        var subsidiaryInactive = false;

                        if (param_subsi) {
                            subsidiaryInactive = isSubsidiaryInactive(param_subsi);
                        }

                        if ((param_subsi != '' && param_subsi != null && !subsidiaryInactive) || ((param_subsi == '' || param_subsi == null) && !featuresubs)) {

                            var srch_transacciones = search.load({
                                id: 'customsearch_ns_ei_pe_consult_txn_2'
                            });

                            log.error("param_subsi", param_subsi);
                            if (param_subsi != '' && param_subsi != null) {
                                var filterSubsi = search.createFilter({
                                    name: 'subsidiary',
                                    operator: 'anyof',
                                    values: param_subsi
                                });
                                srch_transacciones.filters.push(filterSubsi);
                            }

                            log.error("fechas", param_start + ' - ' + param_end);
                            if (param_start != '' && param_start != null) {
                                var filterStartDate = search.createFilter({
                                    name: 'trandate',
                                    operator: 'is',
                                    values: param_start
                                });
                                srch_transacciones.filters.push(filterStartDate);
                            }
/*
                            if (param_end != '' && param_end != null) {
                                var filterEndDate = search.createFilter({
                                    name: 'trandate',
                                    operator: 'onorbefore',
                                    values: param_end
                                });
                                srch_transacciones.filters.push(filterEndDate);
                            }
*/
                            var range_init = 0;
                            var range_max = 1000;
                            var busquedaStop = false;
                            var contador = 0;

                            var rs_transacciones = srch_transacciones.run().getRange(range_init, range_max);
                            //log.error("rs_transacciones", rs_transacciones);

                            while (!busquedaStop) {
                                if (rs_transacciones != null) {
                                    for (var i = 0; i < rs_transacciones.length; i++) {
                                        cont = i;
                                        row = rs_transacciones[contador].columns;
                                        var transactionId = rs_transacciones[contador].getValue(row[7]);
                                        var transactionName = rs_transacciones[contador].getValue(row[0]);
                                        var transactionDate = rs_transacciones[contador].getValue(row[1]);
                                        var transactionDocumentType = rs_transacciones[contador].getText(row[2]);
                                        var transactionSerie = rs_transacciones[contador].getValue(row[3]);
                                        var transactionNumber = rs_transacciones[contador].getValue(row[4]);
                                        var transactionStatus = rs_transacciones[contador].getValue(row[5]);
                                        var transactionVendor = rs_transacciones[contador].getText(row[9]);
                                        transactionName = getUrl(transactionName, transactionId);
                                        if (transactionId) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_id',
                                            line: contador,
                                            value: transactionId
                                        });
                                        if (transactionName) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_name',
                                            line: contador,
                                            value: transactionName
                                        });
                                        if (transactionVendor) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_prov',
                                            line: contador,
                                            value: transactionVendor
                                        });
                                        if (transactionDate) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_date',
                                            line: contador,
                                            value: transactionDate
                                        });
                                        if (transactionDocumentType) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_type',
                                            line: contador,
                                            value: transactionDocumentType
                                        });
                                        if (transactionSerie) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_serie',
                                            line: contador,
                                            value: transactionSerie
                                        });
                                        if (transactionNumber) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_number',
                                            line: contador,
                                            value: transactionNumber
                                        });
                                        if (transactionStatus) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_status',
                                            line: contador,
                                            value: transactionStatus
                                        });
                                        contador++;
                                        i = cont;
                                    }
                                }

                                if (contador == range_max) {
                                    range_init = range_init + 1000;
                                    range_max = range_max + 1000;
                                    rs_transacciones = srch_transacciones.run().getRange(range_init, range_max);
                                } else {
                                    busquedaStop = true;
                                }
                            }
                        }
                    } catch (e) {
                        log.error('Error GET', e);
                    }

                    form.clientScriptModulePath = './NS_EI_PE_Resumen_Comprobante_Retencion_CLNT.js';
                    form.addSubmitButton('Submit');
                    context.response.writePage(form);

                } else if (context.request.method == 'POST') {

                    var configCompany = '';
                    var startDate = context.request.parameters.custpage_start_date;
                    var endDate = context.request.parameters.custpage_end_date;
                    var param_subsi = context.request.parameters.custpage_subsi;
                    log.error('Inicio', 'Inicio');
                    log.error('Parametros POST', 'startDate: ' + startDate + ' | endDate: ' + endDate);

                    try {
                        var arrayTransacciones = [];
                        var numLines = context.request.getLineCount('custpage_tran');
                        for (i = 0; i < numLines; i++) {
                            var estaSeleccionado = context.request.getSublistValue('custpage_tran', 'custpage_tran_check', i);
                            if (estaSeleccionado == 'T') arrayTransacciones.push(context.request.getSublistValue('custpage_tran', 'custpage_tran_id', i))
                        }

                        log.error('Transacciones', arrayTransacciones);

                        param['custscript_ns_pe_ret_txn'] = arrayTransacciones;
                        if (featuresubs) {
                            param['custscript_ns_pe_ret_subsi'] = param_subsi;
                        }
                        var taskID = rellamado('customscript_ns_ei_pe_resumen_ret_schdl', 'customdeploy_ns_ei_pe_resumen_ret_schdl');
                        //if (taskID) {
                        sleep(5000);
                        resTask = task.checkStatus(taskID).status;
                        log.error('taskStatus', resTask);
                        //context.response.write(resTask.toString());
                        log.error('Fin_Button', 'Fin_Button');
                        redirect.toSuitelet({
                            scriptId: scriptObj.id,
                            deploymentId: scriptObj.deploymentId,
                        });
                    } catch (e) {
                        log.error('Error POST', e)
                    }
                }
            } catch (error) {
                log.error('error', error);
                var form = serverWidget.createForm({
                    title: 'ERROR'
                });
                log.error('', form);
                context.response.writePage(form);
            }
        }

        function rellamado(p_schdl, p_deploy) {
            var res = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: p_schdl,
                deploymentId: p_deploy,
                params: param
            }).submit();
            return res
        }

        function isSubsidiaryInactive(p_subsi) {
            var srch_inactive = search.lookupFields({
                type: 'subsidiary',
                id: p_subsi,
                columns: ['isinactive']
            })
            return srch_inactive.isinactive;;
        }

        function getUrl(p_name, p_id) {
            var host = url.resolveDomain({
                hostType: url.HostType.APPLICATION,
                accountId: runtime.accountId
            });
            var output = url.resolveRecord({
                recordType: 'customtransaction_ns_comp_ret',
                recordId: p_id
            });
            return '<a target="_blank" href=https://' + host + output + '>' + p_name + '</a>';
        }

        function sleep(milliseconds) {
            var start = new Date().getTime();
            for (var i = 0; i < 1e7; i++) {
                if ((new Date().getTime() - start) > milliseconds) {
                    break;
                }
            }
        }

        return {
            onRequest: onRequest
        };

    });
