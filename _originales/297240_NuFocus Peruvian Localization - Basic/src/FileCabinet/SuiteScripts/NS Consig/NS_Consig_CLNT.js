/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_Consig_CLNT.js                                ||
 ||                                                              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
 define(['N/https', 'N/record', 'N/url', 'N/runtime', 'N/ui/message', 'N/search', 'N/log', 'N/ui/dialog'],
 function(https, record, url, runtime, message, search, log, dialog) {

     function fieldChanged(scriptContext) {
         try {
             //log.error("INI fieldChanged", "INI fieldChanged");
             var currentRecord = scriptContext.currentRecord;
             var fieldId = scriptContext.fieldId;

             if (currentRecord.type == 'salesorder' && fieldId == 'custcol_ns_consig_location') {
 
                log.error("entra if1");
                var selected_consig_location = currentRecord.getCurrentSublistValue({
                    sublistId: 'item',
                    fieldId: 'custcol_ns_consig_location'
                });

                if (selected_consig_location != null && selected_consig_location != '') {
                    var subsidiary = currentRecord.getValue({
                        fieldId: 'subsidiary'
                      });
                    if (validarFeature(subsidiary, 7)) {
                        var item_stock = 0;
                        var curr_item = currentRecord.getCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'item'
                        });

                        //log.error("id del item: " + curr_item);

                        var itemSearchObj = search.create({
                            type: "item",
                            filters: [
                                ["isavailable", "is", "T"], "AND", ["inventorylocation", "anyof", selected_consig_location], "AND", ["internalidnumber", "equalto", curr_item]
                            ],
                            columns: ["quantityavailable"]
                            /*    "isavailable",
                                "locationquantityavailable",
                                "inventorylocation",
                                search.createColumn({
                                name: "internalid",
                                join: "inventoryLocation"
                                })
                            ] */
                        });

                        var resultItem = itemSearchObj.run().getRange(0, 30);
                        //log.error('resultItem', resultItem);

                        if (resultItem != null && resultItem.length != 0) {
                            var row = resultItem[0].columns;
                            item_stock = resultItem[0].getValue(row[0]);
                        }

                        //log.error("item id: " + curr_item + " stock: " + item_stock);

                        currentRecord.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_ns_consig_avail',
                            value: item_stock,
                            forceSyncSourcing: true
                        });
                    }
                }
             }
             //log.error("FIN fieldChanged", "FIN fieldChanged");
         } catch (err) {
             log.error("Error", "[ fieldChanged ] " + err);
         }
     }

     function validateLine(scriptContext) {
         try {

             log.error("INI validateLine", "INI validateLine");
             var retFlag = false;
             //log.error("scriptcot", scriptContext);
             var currentRecord = scriptContext.currentRecord;
             //log.error("curr", currentRecord);

             var sublistId = scriptContext.sublistId;

             var subsidiary = currentRecord.getValue({
                fieldId: 'subsidiary'
              });
             if (validarFeature(subsidiary, 7)) {
                if (currentRecord.type == 'purchaseorder') {
                    var trans_consig = currentRecord.getValue('custbody_ns_consignacion');
                    log.error("trans_consig: " + trans_consig + " tipo de: " + typeof trans_consig);

                    if (sublistId == 'item' && (trans_consig == true || trans_consig == 'T')) {

                        /* var item_type = currentRecord.getCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'itemtype'
                        }); */

                        //if (item_type == 'InvtPart') {

                        var item_id = currentRecord.getCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'item'
                        });

                        //if (item_id != '' && item_id != null) {
                        //log.error("id del item: " + item_id);

                        var busqItem = search.lookupFields({
                            type: 'item',
                            id: item_id,
                            columns: ['custitem_ns_consignacion']
                        });

                        var is_consig = busqItem["custitem_ns_consignacion"];
                        log.error("is_consig : " + is_consig + " tipo : " + typeof is_consig);

                        if (is_consig != true) {
                            alert("El artículo ingresado debe figurar como consignación.");
                            return false;
                        }
                        //retFlag = true;
                    }
                    /*else {
                                            retFlag = true;
                                        }*/
                    return true;
                } else if (currentRecord.type == 'salesorder') {
                    var _id = currentRecord.getCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'id'
                    });

                    var selected_consig_location = currentRecord.getCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'custcol_ns_consig_location'
                    });

                    var text_consig_location = currentRecord.getCurrentSublistText({
                        sublistId: 'item',
                        fieldId: 'custcol_ns_consig_location'
                    });

                    //if (_id == '' && selected_consig_location != '' && selected_consig_location != null) {
                    if (_id == '' && selected_consig_location != null && selected_consig_location != '') {
                        if (confirm("Confirmar la selección del almacén : " + text_consig_location)) {
                            retFlag = true;
                        } else {
                            retFlag = false;
                        }
                    } else {
                        var stand_location = currentRecord.getCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'inventorylocation'
                        });

                        log.error("stand_location : " + stand_location);

                        if (stand_location != '' && stand_location != null) {

                            var curr_item = currentRecord.getCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'item'
                            });

                            var itemSearchObj = search.create({
                                type: "item",
                                filters: [
                                    ["isavailable", "is", "T"], "AND", ["inventorylocation", "anyof", stand_location], "AND", ["internalidnumber", "equalto", curr_item]
                                ],
                                columns: ["quantityavailable"]
                            });

                            var resultItem = itemSearchObj.run().getRange(0, 30);
                            //log.error('resultItem', resultItem);

                            if (resultItem != null && resultItem.length != 0) {
                                /* var row = resultItem[0].columns;
                                item_stock = resultItem[0].getValue(row[0]); */
                                log.error("hay stock");
                                retFlag = true;
                            } else {
                                alert("No se encontró stock en el almacén actual, por favor por favor elija un “Almacén deConsignación” para verificar si cuenta con stock disponible.");
                                retFlag = false;
                            }
                        } else {
                            retFlag = true;
                        }
                    }
                    /* } else {
                        retFlag = true;
                    } */
                }

                return retFlag;
            } 
             log.error("FIN validateLine", "FIN validateLine");
         } catch (err) {
             log.error("Error", "[ validateLine ] " + err);
         }

         return true;
         
     }

     function Actualizar_Consignacion(internal_Id, type_Rec) {
         try {
             log.error("INI Actualizar_Consignacion", "INI Actualizar_Consignacion");
             var _message = '¿Está seguro de ejecutar el proceso de actualización de consignación?';
             var script_name = 'customscript_ns_consig_stlt';
             var script_deploy = 'customdeploy_ns_consig_stlt';

             var flag = confirm(_message);
             if (flag) {
                 var _CadUrl = url.resolveScript({
                     scriptId: script_name,
                     deploymentId: script_deploy,
                     returnExternalUrl: false
                 }) + '&internalid=' + internal_Id + '&typerec=' + type_Rec;

                 var host = url.resolveDomain({
                     hostType: url.HostType.APPLICATION,
                     accountId: runtime.accountId
                 });

                 var objResponse = https.get("https://" + host + _CadUrl);
                 log.error("objResponse: " + objResponse);

                 var msg_tittle = 'Actualizando Consignación';
                 var msg_confirm = 'Successful Setting';
                 var msg_error = 'Unsuccessful Setting';

                 if (objResponse.body == 'true') {
                     var myMsg = message.create({
                         title: msg_tittle,
                         message: msg_confirm,
                         type: message.Type.CONFIRMATION
                     });
                     myMsg.show({
                         duration: 20000
                     });
                 } else {
                     var myMsg = message.create({
                         title: msg_tittle,
                         message: msg_error,
                         type: message.Type.ERROR
                     });
                     myMsg.show({
                         duration: 20000
                     });
                 }
                 window.location.reload();
             }
             log.error("FIN Actualizar_Consignacion", "FIN Actualizar_Consignacion");
         } catch (err) {
             log.error("Error", "[ Actualizar_Consignacion ] " + err);
         }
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
         fieldChanged: fieldChanged,
         validateLine: validateLine,
         Actualizar_Consignacion: Actualizar_Consignacion
     };
 });