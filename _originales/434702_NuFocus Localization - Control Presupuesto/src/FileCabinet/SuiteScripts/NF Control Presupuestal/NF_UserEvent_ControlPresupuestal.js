/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(['N/runtime', 'N/record', 'N/search', 'N/ui/serverWidget'],

    function (runtime, record, search, serverWidget) {

        function beforeLoad(context) {

            try {
                var formContext = context.form;
                var type = context.type;
                if (type == context.UserEventType.VIEW) {
                    var objRecord = context.newRecord;
                    var estado = objRecord.getValue({
                        fieldId: 'custbody_nf_estado_ppto'
                    });

                    if (estado != 1 && estado != 4) { // Cuando el Estado es diferente a Comprometido o Rechazado
                        formContext.addButton({
                            id: 'custpage_btnValidarPpto',
                            label: 'Validar Presupuesto',
                            functionName: 'validarPpto'
                        });
                        formContext.clientScriptModulePath = './NF_Client_ControlPresupuestal.js';
                    }

                    // Si es Closed
                    var statusRef = objRecord.getValue({
                        fieldId: 'statusRef'
                    });
                    if (statusRef.toUpperCase() == "CLOSED") {
                        //log.error("estadoPpto", estadoPpto);
                        if (estado != 4) {
                            formContext.addButton({
                                id: 'custpage_btnActEstadoCancelar',
                                label: 'Actualizar Estado de Presupuesto',
                                functionName: 'actEstadoPpt'
                            });
                            formContext.clientScriptModulePath = './NF_Client_ControlPresupuestal.js';
                        }
                    }
                }
            } catch (e) {
                log.error('NS - Error - beforeLoad', e);
            }
        }

        // Eliminación de Registros relacionados si se borra la transacción
        function beforeSubmit(context) {
            try {
                var type = context.type;
                if (type == context.UserEventType.DELETE) {
                    var recordId = context.newRecord.id;
                    deleteAll(recordId);
                }

            } catch (e) {
                log.error('NS - Error - beforeSubmit', e);
            }

        }

        function afterSubmit(context) {

            try {
                var type = context.type;
                if (type != 'create' && type != 'edit' && type != 'copy') {
                    return true
                }

                if (runtime.executionContext != runtime.ContextType.USER_INTERFACE) {
                    return true;
                }

                var objRecord = context.newRecord;
                var recordId = context.newRecord.id;

                // Eliminación de Registros relacionados si se edita la transacción
                if (type == context.UserEventType.EDIT) {
                    deleteAll(recordId);
                }

                var subsidiary = objRecord.getValue({
                    fieldId: 'subsidiary'
                });
                var period = objRecord.getValue({
                    fieldId: 'custbody_nf_postingperiod'
                });
                var location = objRecord.getValue({
                    fieldId: 'location'
                });
                var exchangeRate = objRecord.getValue({
                    fieldId: 'exchangerate'
                });
                if (exchangeRate == '' || exchangeRate == null || exchangeRate == 0) {
                    exchangeRate = 1;
                }

                var arrayLines = new Array();

                // Recorrido de Items
                var nItems = objRecord.getLineCount({
                    sublistId: 'item'
                });

                for (var i = 0; i < nItems; i++) {
                    var idItem = objRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'item',
                        line: i
                    });
                    var typeItem = objRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'itemtype',
                        line: i
                    });
                    var accountItem = '';
                    switch (typeItem) {
                        case 'InvtPart':
                            accountItem = search.lookupFields({
                                type: 'item',
                                id: idItem,
                                columns: ['assetaccount']
                            });
                            accountItem = accountItem.assetaccount[0].value;
                            break;
                        case 'NonInvtPart':
                        case 'Service':
                            accountItem = search.lookupFields({
                                type: 'item',
                                id: idItem,
                                columns: ['expenseaccount']
                            });
                            accountItem = accountItem.expenseaccount[0].value;
                            break;
                    }

                    var clase = objRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'class',
                        line: i
                    });
                    var departamento = objRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'department',
                        line: i
                    });
                    var amount = 0;
                    amount = objRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'grossamt',
                        line: i
                    });

                    // Llenado de Detalle
                    var arrayItemsDetails = new Array();
                    arrayItemsDetails[0] = accountItem;
                    arrayItemsDetails[1] = clase;
                    arrayItemsDetails[2] = departamento;
                    arrayItemsDetails[3] = location;
                    arrayItemsDetails[4] = (amount * exchangeRate).toFixed(2);

                    arrayLines.push(arrayItemsDetails);
                }

                // Recorrido de Expenses
                var nExpenses = objRecord.getLineCount({
                    sublistId: 'expense'
                });

                for (var i = 0; i < nExpenses; i++) {
                    var account = objRecord.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'account',
                        line: i
                    });
                    var clase = objRecord.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'class',
                        line: i
                    });
                    var departamento = objRecord.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'department',
                        line: i
                    });
                    var locationExpense = objRecord.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'location',
                        line: i
                    });
                    var amount = 0;
                    amount = objRecord.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'grossamt',
                        line: i
                    });

                    // Llenado de Detalle
                    var arrayExpensesDetails = new Array();
                    arrayExpensesDetails[0] = account;
                    arrayExpensesDetails[1] = clase;
                    arrayExpensesDetails[2] = departamento;
                    arrayExpensesDetails[3] = locationExpense;
                    arrayExpensesDetails[4] = (amount * exchangeRate).toFixed(2);

                    arrayLines.push(arrayExpensesDetails);
                }

                arrayLines.sort();

                for (var i = 0; i < arrayLines.length; i++) {
                    var amount = parseFloat(arrayLines[i][4]);

                    for (var j = (i + 1); j < arrayLines.length; j++) {
                        if (arrayLines[i][0] == arrayLines[j][0] && arrayLines[i][1] == arrayLines[j][1] && arrayLines[i][2] == arrayLines[j][2] && arrayLines[i][3] == arrayLines[j][3]) {
                            amount = parseFloat(amount) + parseFloat(arrayLines[j][4]);
                            i = j;
                        } else {
                            i = j - 1;
                            break;
                        }
                    }

                    // Guarda registro en record NF - Detalle de Transaccion
                    var recordDetTrans = record.create({
                        type: 'customrecord_nf_detalle_transaccion',
                        isDynamic: true
                    });
                    // Related Transaction
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_transaccionrelacionada',
                        value: recordId
                    });
                    // Subsidiary
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_subsidiaria',
                        value: subsidiary
                    });
                    // Periodo
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_periodo_contable',
                        value: period
                    });
                    // Account
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_cta_contable',
                        value: arrayLines[i][0]
                    });
                    // Clase
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_clase',
                        value: arrayLines[i][1]
                    });
                    // Departamento
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_departamento',
                        value: arrayLines[i][2]
                    });
                    // Ubicación
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_ubicacion',
                        value: arrayLines[i][3]
                    });
                    // Monto
                    amount = parseFloat(amount).toFixed(3);
                    recordDetTrans.setValue({
                        fieldId: 'custrecord_nf_det_monto',
                        value: parseFloat(amount)
                    });

                    recordDetTrans.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true
                    });
                }

                // Validación de VOID
                if (type == context.UserEventType.CREATE || type == context.UserEventType.EDIT || type == context.UserEventType.COPY) {
                    var voidStatus = objRecord.getValue({
                        fieldId: 'void'
                    });
                    if (voidStatus != "" && voidStatus != null) {
                        var transAux = record.load({
                            type: transactionType,
                            id: objRecord.id,
                            isDynamic: true
                        });
                        transAux.setValue({
                            fieldId: 'custbody_nf_estado_ppto',
                            value: 4
                        });
                        transAux.save({
                            enableSourcing: true,
                            ignoreMandatoryFields: true
                        });
                    }

                }

            } catch (error) {
                log.error('NS - Error - afterSubmit', e);
            }
        }

        function deleteAll(recordId) {
            try {
                //Delete Partidas Presupuestales
                var filterTranid = search.createFilter({
                    name: 'custrecord_nf_det_transaccionrelacionada',
                    operator: search.Operator.IS,
                    values: [recordId]
                });
                var searchDet = search.create({
                    type: 'customrecord_nf_detalle_transaccion',
                    filters: [filterTranid],
                    columns: ['internalid']
                });
                var resultSearchDet = searchDet.run().getRange({
                    start: 0,
                    end: 1000
                });

                if (resultSearchDet != null && resultSearchDet.length > 0) {
                    for (var i = 0; i < resultSearchDet.length; i++) {
                        var id = resultSearchDet[i].getValue({
                            name: 'internalid'
                        });
                        record.delete({
                            type: 'customrecord_nf_detalle_transaccion',
                            id: id
                        });
                    }
                }
            } catch (e) {
                log.error('NS - Error - deleteAll', e);
            }
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        }
    });