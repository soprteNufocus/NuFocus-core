/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_Consig_URET.js                                ||
 ||                                                              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope public
 */
 define(['N/log', 'N/runtime', 'N/record', 'N/search'],

 function (log, runtime, record, search) {

     function beforeLoad(scriptContext) {
         try {

             log.error("INI beforeLoad", "INI beforeLoad");
             var type_interface = runtime.executionContext;
             var type_event = scriptContext.type;
             var currentRecord = scriptContext.newRecord;
             log.error(currentRecord.type + " - " + type_event + " - " + type_interface);
             if (currentRecord.type == 'purchaseorder' && type_event == scriptContext.UserEventType.VIEW && type_interface == 'USERINTERFACE') {

                 var form = scriptContext.form;

                 var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                  });

                 if (validarFeature(subsidiary, 7)) {
                    var button = form.addButton({
                        id: 'custpage_ns_actualizar_consig',
                        label: 'Actualizar Consignacion',
                        functionName: 'Actualizar_Consignacion(' + currentRecord.id + ',"' + currentRecord.type + '")'
                    });
                    if (showButton(currentRecord)) {
                        form.clientScriptModulePath = "./NS_Consig_CLNT.js";
                    } else {
                        if (button != null && button != '') {
                            button.isDisabled = true;
                        }
                    }
                 }
             }
             log.error("FIN beforeLoad", "FIN beforeLoad");
         } catch (err) {
             log.error("Error", "[ beforeLoad ] " + err);
         }
     }

     function afterSubmit(scriptContext) {
         try {
             log.error("INI afterSubmit", "INI afterSubmit");
             var currentRecord = scriptContext.newRecord;
             log.error("type : " + currentRecord.type);
             if (currentRecord.type == 'salesorder') {

                 var curr_subsi = currentRecord.getValue('subsidiary');

                 if (validarFeature(curr_subsi, 7)) {
                    //var arr_lines = [];
                    var numLines = currentRecord.getLineCount({
                        sublistId: 'item'
                    });

                    for (var i = 0; i < numLines; i++) {
                        var invt_location = currentRecord.getSublistValue({
                            sublistId: 'item',
                            fieldId: 'inventorylocation',
                            line: i
                        });
                        var consig_location = currentRecord.getSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_ns_consig_location',
                            line: i
                        });
                        //log.error("de : " + consig_location + " hasta : " + invt_location);
                        //if (consig_location != '' && consig_location != null && invt_location != '' && invt_location != null) {
                        if (consig_location != '' && consig_location != null && invt_location != '' && invt_location != null && consig_location != invt_location) {
                            var item_id = currentRecord.getSublistValue({
                                sublistId: 'item',
                                fieldId: 'item',
                                line: i
                            });
                            var item_qty = currentRecord.getSublistValue({
                                sublistId: 'item',
                                fieldId: 'quantity',
                                line: i
                            });
                            //
                            var objSubRecord = currentRecord.getSublistSubrecord({
                                sublistId: 'item',
                                fieldId: 'inventorydetail',
                                line: i
                            });
                            var item_serial = objSubRecord.getSublistValue({
                                sublistId: 'inventoryassignment',
                                fieldId: 'issueinventorynumber',
                                line: i
                            });
                            log.error("item_serial", item_serial);
                            //
                            log.error("iniciando creacion..");
                            var rec_invtrans = record.create({
                                type: record.Type.INVENTORY_TRANSFER,
                                isDynamic: true
                            });

                            rec_invtrans.setValue('subsidiary', curr_subsi);
                            rec_invtrans.setValue('location', consig_location);
                            rec_invtrans.setValue('transferlocation', invt_location);

                            var objLine = rec_invtrans.selectNewLine({
                                sublistId: 'inventory'
                            });
                            objLine.setCurrentSublistValue({
                                sublistId: 'inventory',
                                fieldId: 'item',
                                value: item_id
                            });
                            objLine.setCurrentSublistValue({
                                sublistId: 'inventory',
                                fieldId: 'adjustqtyby',
                                value: item_qty
                            });

                            //inventory detail
                            var newInventoryDetails = rec_invtrans.getCurrentSublistSubrecord({
                                sublistId: 'inventory',
                                fieldId: 'inventorydetail'
                            });
                            newInventoryDetails.selectNewLine({
                                sublistId: 'inventoryassignment'
                            });
                            newInventoryDetails.setCurrentSublistValue({
                                sublistId: 'inventoryassignment',
                                fieldId: 'issueinventorynumber',
                                value: item_serial
                            });
                            newInventoryDetails.setCurrentSublistValue({
                                sublistId: 'inventoryassignment',
                                fieldId: 'quantity',
                                value: item_qty
                            });
                            newInventoryDetails.commitLine({
                                sublistId: 'inventoryassignment',
                            });
                            rec_invtrans.commitLine({
                                sublistId: 'inventory'
                            });
                            var recordId = rec_invtrans.save({
                                enableSourcing: true,
                                ignoreMandatoryFields: true
                            });
                            log.error("recordId creado : " + recordId);

                            if (recordId) {

                                var inventorytransferSearchObj = search.create({
                                    type: "inventorytransfer",
                                    filters: [["mainline", "is", "F"], "AND", ["internalid", "anyof", recordId]],
                                    columns:
                                        [
                                            search.createColumn({
                                                name: "formulacurrency",
                                                formula: "{debitamount}",
                                                label: "DEBE"
                                            }),
                                            search.createColumn({
                                                name: "formulacurrency",
                                                formula: "{creditamount}",
                                                label: "HABER"
                                            }),
                                            search.createColumn({
                                                name: "internalid",
                                                join: "account",
                                                label: "CUENTA ID"
                                            }),
                                            search.createColumn({
                                                name: "formulanumeric",
                                                formula: "{location.internalid}",
                                                label: "UBICACION"
                                            }),
                                            search.createColumn({
                                                name: "formulanumeric",
                                                formula: "{subsidiary.internalid}",
                                                label: "SUBSIDIARIA"
                                            }),
                                            search.createColumn({
                                                name: "formulanumeric",
                                                formula: "{class.internalid}",
                                                label: "CLASE"
                                            }),
                                            search.createColumn({
                                                name: "formulanumeric",
                                                formula: "{department.internalid}",
                                                label: "DEP"
                                            })
                                        ]
                                });
                                var searchResultCount = inventorytransferSearchObj.run().getRange(0, 30);
                                if (searchResultCount != null && searchResultCount.length != 0) {

                                    var objRecordJournal = record.create({
                                        type: record.Type.JOURNAL_ENTRY,
                                        isDynamic: true,
                                    });

                                    var aux_row = searchResultCount[0].columns;
                                    var c_subsi = searchResultCount[0].getValue(aux_row[4]);

                                    objRecordJournal.setValue({
                                        fieldId: 'subsidiary',
                                        value: c_subsi,
                                        ignoreFieldChange: true,
                                        forceSyncSourcing: true
                                    });
                                    var _contad = 0;
                                    for (var yy = 0; yy < 2; yy++) {
                                        for (var ii = 0; ii < searchResultCount.length; ii++) {
                                            var _row = searchResultCount[ii].columns;
                                            //var _debit = searchResultCount[ii].getValue(_row[0]);
                                            var _credit = searchResultCount[ii].getValue(_row[1]);
                                            var _account_id = searchResultCount[ii].getValue(_row[2]);
                                            var _loc_id = searchResultCount[ii].getValue(_row[3]);
                                            var _class_id = searchResultCount[ii].getValue(_row[5]);
                                            var _dpto_id = searchResultCount[ii].getValue(_row[6]);

                                            if (_credit > 0) {
                                            
                                                objRecordJournal.insertLine({
                                                    sublistId: 'line',
                                                    line: _contad,
                                                    ignoreRecalc: true
                                                });

                                                var objLine = objRecordJournal.selectNewLine({
                                                    sublistId: 'line'
                                                });                                            

                                                if (yy == 0) {
                                                    objLine.setCurrentSublistValue({
                                                        sublistId: 'line',
                                                        fieldId: 'account',
                                                        value: _account_id
                                                    });

                                                    objLine.setCurrentSublistValue({
                                                        sublistId: 'line',
                                                        fieldId: 'debit',
                                                        value: Math.abs(_credit)
                                                    });
                                                } else if (yy == 1) {
                                                    objLine.setCurrentSublistValue({
                                                        sublistId: 'line',
                                                        fieldId: 'account',
                                                        value: 115
                                                    });

                                                    objLine.setCurrentSublistValue({
                                                        sublistId: 'line',
                                                        fieldId: 'credit',
                                                        value: Math.abs(_credit)
                                                    });
                                                }                                        

                                                objLine.setCurrentSublistValue({
                                                    sublistId: 'line',
                                                    fieldId: 'department',
                                                    value: _dpto_id
                                                });

                                                objLine.setCurrentSublistValue({
                                                    sublistId: 'line',
                                                    fieldId: 'class',
                                                    value: _class_id
                                                });

                                                objLine.setCurrentSublistValue({
                                                    sublistId: 'line',
                                                    fieldId: 'location',
                                                    value: _loc_id
                                                });

                                                _contad++;
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
             }
             log.error("FIN afterSubmit", "FIN afterSubmit");
         } catch (err) {
             log.error("Error", "[ afterSubmit ] " + err);
         }
     }

     function showButton(curr_record) {
         var txnStatus = curr_record.getValue('status');
         log.error("status: " + txnStatus);
         if (txnStatus == 'Pending Bill' || txnStatus == 'Factura pendiente' || txnStatus == 'Pending Billing/Partially Received' || txnStatus == 'Facturación pendiente/parcialmente recibido' || txnStatus == 'Approved by Supervisor/Pending Bill' || txnStatus == 'Aprobado por el supervisor/Factura pendiente') {
             return true;
         }
         return false;
     }

    
     function validarFeature(subsidiary, idFeature) {

        try {
  
          if (subsidiary == null || subsidiary == '')
            return false;
            
          var filtros = new Array();
          filtros[0] = search.createFilter({
            name: 'isinactive',
            operator: 'is',
            values: ['F']
          });
          filtros[1] = search.createFilter({
            name: 'internalid',
            operator: 'is',
            values: idFeature
          });
          filtros[2] = search.createFilter({
            name: 'custrecord_ns_feature_subsidiary',
            operator: 'anyof',
            values: subsidiary
          });
          var searchFeatures = search.create({
            type: "customrecord_ns_features",
            filters: filtros,
            columns: ['internalid']
          });
          resultSearchFeatures = searchFeatures.run().getRange({
            start: 0,
            end: 10
          });
          if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
            return true;
          }
  
        } catch (e) {
          log.error('NS - Error - validarFeature', e);
        }
  
        return false;
  
      }

     return {
         beforeLoad: beforeLoad,
         afterSubmit: afterSubmit
     };
 });