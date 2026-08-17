/* = = = = = = = = = = = = = = = = = = = = == = = = = = = = = = =\
||   This script for customer center (Time)                     ||
||                                                              ||
||  File Name: NS_EI_Pending_Status_STLT.js                     ||
||                                                              ||
||  Version Date         Author        Remarks                  ||
||  2.0     Sept 14 2020 NuFocus       Use Script 2.0           ||
 \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */
define(['N/search', 'N/runtime', 'N/redirect', 'N/ui/serverWidget', 'N/task', 'N/url', 'N/config'],
    function(search, runtime, redirect, serverWidget, task, url, config) {

        var featuresubs = runtime.isFeatureInEffect({
            feature: 'SUBSIDIARIES'
        });
        var param = {};

        var SCHDL_RELLAMADO = {};
        SCHDL_RELLAMADO['PE'] = 'customscript_ns_ei_pe_schdl';

        var DEPLOY_RELLAMADO = {};
        DEPLOY_RELLAMADO['PE'] = 'customdeploy_ns_ei_pe_schdl';

        var SEARCH_RELLAMADO = {};
        SEARCH_RELLAMADO['PE'] = 'customsearch_ns_ei_pe_consult_txn';

        function onRequest(context) {
            var scriptObj = runtime.getCurrentScript();

            try {
                if (context.request.method == 'GET') {

                    var param_subsi = context.request.parameters.subsi;
                    var param_status = context.request.parameters.status;
                    var param_doctype = context.request.parameters.doc;
                    var param_start = context.request.parameters.start;
                    var param_end = context.request.parameters.end;

                    try {
                        var form = serverWidget.createForm('Electronic Invoicing - Documents with Pending Status');

                        form.addFieldGroup({
                            id: 'group_environment',
                            // label: 'EI - NuFocus Subsidiary'
                            label: 'EI - Subsidiary'
                        });
                        form.addFieldGroup({
                            id: 'group_setup',
                            // label: 'EI - NuFocus Date Range'
                            label: 'EI - Date Range'
                        });

                        if (featuresubs) {

                            var f_subsidiaria = form.addField({
                                id: 'custpage_subsi',
                                type: serverWidget.FieldType.SELECT,
                                label: 'Subsidiary',
                                container: 'group_environment'
                            });

                            var srch_subsi = search.create({
                                type: 'subsidiary',
                                filters: [
                                    ['isinactive', 'is', 'F']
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
                            country_id = configCompany.getValue('country');

                            f_country.defaultValue = country_id;
                            f_country.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.DISABLED
                            });
                            f_country.isMandatory = true;
                        }

                        var doc_status = form.addField({
                            id: 'custpage_docstatus',
                            type: serverWidget.FieldType.SELECT,
                            label: 'NS DOCUMENT STATUS',
                            container: 'group_environment'
                        });

                        doc_status.addSelectOption({
                            value: '',
                            text: ''
                        });

                        doc_status.addSelectOption({
                            value: 'Procesando',
                            text: 'Procesando'
                        });

                        doc_status.addSelectOption({
                            value: 'Validado',
                            text: 'Validado'
                        });

                        if (param_status) {
                            doc_status.defaultValue = param_status;
                        }

                        var f_doctype = form.addField({
                            id: 'custpage_doctype',
                            type: serverWidget.FieldType.SELECT,
                            label: 'NS DOCUMENT TYPE',
                            container: 'group_environment'
                        });

                        if (param_subsi || (!param_subsi && !featuresubs)) {

                            var country_id = '';
                            if (featuresubs) {
                                country_id = idCountry(param_subsi);
                            } else {
                                var configCompany = config.load({
                                    type: config.Type.COMPANY_INFORMATION
                                });
                                country_id = configCompany.getValue('country');
                                country_id = idCountry(country_id);
                            }

                            var srch_docType = search.create({
                                type: 'customrecord_ns_tipo_documento',
                                filters: [
                                    ['isinactive', 'is', 'F']
                                ],
                                columns: ['internalid', 'name']
                            })
                            var rs_docType = srch_docType.run().getRange(0, 1000);
                            f_doctype.addSelectOption({
                                value: '',
                                text: ''
                            });

                            for (var i = 0; i < rs_docType.length; i++) {
                                cont = i;
                                var docType_id = rs_docType[cont].getValue('internalid');
                                var docType_name = rs_docType[cont].getValue('name');
                                f_doctype.addSelectOption({
                                    value: docType_id,
                                    text: docType_name
                                });
                                i = cont;
                            }
                        }

                        if (param_doctype) {
                            f_doctype.defaultValue = param_doctype;
                        }

                        var f_start_date = form.addField({
                            id: 'custpage_start_date',
                            type: serverWidget.FieldType.DATE,
                            label: 'Start Date',
                            container: 'group_setup'
                        });

                        if (param_start) {
                            f_start_date.defaultValue = param_start;
                        }

                        var f_endDate = form.addField({
                            id: 'custpage_end_date',
                            type: serverWidget.FieldType.DATE,
                            label: 'End Date',
                            container: 'group_setup'
                        });

                        if (param_end) {
                            f_endDate.defaultValue = param_end;
                        }

                        var subTransacciones = form.addSublist({
                            id: 'custpage_tran',
                            type: serverWidget.SublistType.LIST,
                            label: 'Transactions'
                        });
                        subTransacciones.addRefreshButton();
                        subTransacciones.addMarkAllButtons();
                        subTransacciones.addField({
                            id: 'custpage_tran_check',
                            label: 'Process',
                            type: serverWidget.FieldType.CHECKBOX
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_id',
                            label: 'ID',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_name',
                            label: 'Transaction',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_date',
                            label: 'Date',
                            type: serverWidget.FieldType.DATE
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_type',
                            label: 'Document Type',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_serie',
                            label: 'Serie',
                            type: serverWidget.FieldType.TEXT
                        })
                        subTransacciones.addField({
                            id: 'custpage_tran_number',
                            label: 'Number',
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

                            var country = '';
                            if (featuresubs) {
                                country = getCountry(param_subsi);
                            } else {
                                var configCompany = config.load({
                                    type: config.Type.COMPANY_INFORMATION
                                });
                                country = configCompany.getValue('country');
                            }
                            var srch_transacciones = searchLoad(country);

                            var filterInactive = search.createFilter({
                                name: 'formulatext',
                                formula: '{subsidiary.isinactive}',
                                operator: 'is',
                                values: 'F'
                            });
                            srch_transacciones.filters.push(filterInactive);

                            if (param_subsi != '' && param_subsi != null) {
                                var filterSubsi = search.createFilter({
                                    name: 'subsidiary',
                                    operator: 'anyof',
                                    values: param_subsi
                                });
                                srch_transacciones.filters.push(filterSubsi);
                            }

                            if (param_status != '' && param_status != null) {
                                var filterDocStatus = search.createFilter({
                                    name: "formulatext",
                                    formula: "{custrecord_ns_ei_ds_doc.custrecord_ns_ei_ds_doc_status}",
                                    operator: 'is',
                                    values: param_status
                                });
                                srch_transacciones.filters.push(filterDocStatus);
                            }

                            if (param_doctype != '' && param_doctype != null) {
                                var filterDocType = search.createFilter({
                                    name: 'custbody_ns_document_type',
                                    operator: 'anyof',
                                    values: param_doctype
                                });
                                srch_transacciones.filters.push(filterDocType);
                            }

                            if (param_start != '' && param_start != null) {
                                var filterStartDate = search.createFilter({
                                    name: 'trandate',
                                    operator: 'onorafter',
                                    values: param_start
                                });
                                srch_transacciones.filters.push(filterStartDate);
                            }

                            if (param_end != '' && param_end != null) {
                                var filterEndDate = search.createFilter({
                                    name: 'trandate',
                                    operator: 'onorbefore',
                                    values: param_end
                                });
                                srch_transacciones.filters.push(filterEndDate);
                            }

                            srch_transacciones.columns = []; //Quita las columnas ya existentes en la busqueda cargada
                            var col_id = search.createColumn({
                                name: 'internalid'
                            });
                            var col_tranid = search.createColumn({
                                name: 'tranid'
                            });
                            var col_date = search.createColumn({
                                name: 'trandate'
                            });
                            var col_serie = search.createColumn({
                                name: 'formulatext',
                                formula: '{custbody_ns_series_cxc.name}'
                            });
                            var col_number = search.createColumn({
                                name: 'custbody_ns_num_correlativo'
                            });
                            var col_doctype = search.createColumn({
                                name: 'formulatext',
                                formula: '{custbody_ns_document_type.name}'
                            });
                            var col_status = '';
                            if (country == 'PE') {
                              col_status = search.createColumn({
                                  name: 'formulatext',
                                  formula: '{custrecord_ns_ei_ds_doc.custrecord_ns_ei_ds_doc_status}'
                              });
                            }
                            var col_rectype = search.createColumn({
                                name: 'recordType'
                            });

                            srch_transacciones.columns.push(col_id);
                            srch_transacciones.columns.push(col_tranid);
                            srch_transacciones.columns.push(col_date);
                            srch_transacciones.columns.push(col_doctype);
                            srch_transacciones.columns.push(col_serie);
                            srch_transacciones.columns.push(col_number);
                            srch_transacciones.columns.push(col_status);
                            srch_transacciones.columns.push(col_rectype);

                            var range_init = 0;
                            var range_max = 1000;
                            var busquedaStop = false;
                            var contador = 0;

                            var rs_transacciones = srch_transacciones.run().getRange(range_init, range_max);

                            while (!busquedaStop) {
                                if (rs_transacciones != null) {
                                    for (var i = 0; i < rs_transacciones.length; i++) {
                                        cont = i;
                                        row = rs_transacciones[contador].columns;
                                        var tran_id = rs_transacciones[contador].getValue(row[0]);
                                        var tran_name = rs_transacciones[contador].getValue(row[1]);
                                        var tran_date = rs_transacciones[contador].getValue(row[2]);
                                        var tran_type = rs_transacciones[contador].getValue(row[3]);
                                        var tran_serie = rs_transacciones[contador].getValue(row[4]);
                                        var tran_number = rs_transacciones[contador].getValue(row[5]);
                                        var tran_status = rs_transacciones[contador].getValue(row[6]);
                                        var tran_rectype = rs_transacciones[contador].getValue(row[7]);
                                        tran_name = getUrl(tran_name, tran_rectype, tran_id);

                                        if (tran_id) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_id',
                                            line: contador,
                                            value: tran_id
                                        });
                                        if (tran_name) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_name',
                                            line: contador,
                                            value: tran_name
                                        });
                                        if (tran_date) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_date',
                                            line: contador,
                                            value: tran_date
                                        });
                                        if (tran_type) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_type',
                                            line: contador,
                                            value: tran_type
                                        });
                                        if (tran_serie) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_serie',
                                            line: contador,
                                            value: tran_serie
                                        });
                                        if (tran_number) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_number',
                                            line: contador,
                                            value: tran_number
                                        });
                                        if (tran_status) subTransacciones.setSublistValue({
                                            id: 'custpage_tran_status',
                                            line: contador,
                                            value: tran_status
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

                    //---Editar la ruta del cliente
                    form.clientScriptModulePath = './NS_EI_Pending_Status_CLNT';
                    form.addSubmitButton('Submit');
                    context.response.writePage(form);

                } else if (context.request.method == 'POST') {

                    var country = '';
                    var subsi = '';
                    var configCompany = '';
                    if (featuresubs) {
                        subsi = context.request.parameters.custpage_subsi;
                        country = getCountry(subsi);
                    } else {
                        configCompany = config.load({
                            type: config.Type.COMPANY_INFORMATION
                        });
                        country = configCompany.getValue('country');
                        log.error('country post', country);
                    }
                    var docStatus = context.request.parameters.custpage_docstatus;
                    var docType = context.request.parameters.custpage_doctype;
                    var startDate = context.request.parameters.custpage_start_date;
                    var endDate = context.request.parameters.custpage_end_date;
                    var origen = context.request.parameters.custpage_origen; //Solo al ejecutar el boton EI-Status
                    log.error('Inicio', 'Inicio');
                    log.error('Parametros POST', 'docType: ' + docType + ' | startDate: ' + startDate + ' | endDate: ' + endDate + ' | docStatus: ' + docStatus);

                    try {
                        var arrayTransacciones = [];
                        if (origen) {
                            arrayTransacciones.push(context.request.parameters.custpage_trandata);
                        } else {
                            var numLines = context.request.getLineCount('custpage_tran');
                            for (i = 0; i < numLines; i++) {
                                var estaSeleccionado = context.request.getSublistValue('custpage_tran', 'custpage_tran_check', i);
                                if (estaSeleccionado == 'T') arrayTransacciones.push(context.request.getSublistValue('custpage_tran', 'custpage_tran_id', i))
                            }
                        }

                        log.error('Transacciones', arrayTransacciones);

                        var taskID = '';
                        var resTask = '';
                        switch (country) {
                            case 'PE':
                                log.error('Pais', 'Peru');
                                param['custscript_ns_pe_transactions'] = arrayTransacciones;
                                if (featuresubs) {
                                    param['custscript_ns_pe_subsi'] = subsi;
                                }
                                taskID = rellamado(SCHDL_RELLAMADO['PE'], DEPLOY_RELLAMADO['PE']);
                                break;
                        }

                        if (origen && taskID) {
                            sleep(5000);
                            resTask = task.checkStatus(taskID).status;
                            log.error('taskStatus', resTask);
                            context.response.write(resTask.toString());
                            log.error('Fin_Button', 'Fin_Button');
                        } else {
                            log.error('Fin', 'Fin');
                            redirect.toSuitelet({
                                scriptId: scriptObj.id,
                                deploymentId: scriptObj.deploymentId,
                            });
                        }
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

        function getCountry(p_subsi) {
            var srch_country = search.lookupFields({
                type: 'subsidiary',
                id: p_subsi,
                columns: ['country']
            })
            return srch_country.country[0].value;;
        }

        function isSubsidiaryInactive(p_subsi) {
            var srch_inactive = search.lookupFields({
                type: 'subsidiary',
                id: p_subsi,
                columns: ['isinactive']
            })
            return srch_inactive.isinactive;;
        }

        function getUrl(p_name, p_rectype, p_id) {
            var host = url.resolveDomain({
                hostType: url.HostType.APPLICATION,
                accountId: runtime.accountId
            });
            var output = url.resolveRecord({
                recordType: p_rectype,
                recordId: p_id
            });
            return '<a target="_blank" href=https://' + host + output + '>' + p_name + '</a>';
        }

        function searchLoad(p_country) {
            var srch = '';
            try {
                switch (p_country) {
                    case 'PE':
                        srch = SEARCH_RELLAMADO['PE'];
                        break;
                    default:
                        srch = '-1';
                        break;
                }
                srch = search.load({
                    id: srch
                });
            } catch (e) {
                log.error('Error searchLoad', e);
            }
            return srch;
        }

        function idCountry(p_idCountry) {
            var country = '';
            if (featuresubs) country = getCountry(p_idCountry);
            else country = p_idCountry
            switch (country) {
                case 'PE':
                    retorno = '174';
                    break;
                default:
                    retorno = '-1';
                    break;
            }
            return retorno;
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
