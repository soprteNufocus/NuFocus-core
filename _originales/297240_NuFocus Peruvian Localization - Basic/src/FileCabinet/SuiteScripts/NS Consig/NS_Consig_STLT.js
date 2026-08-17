/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_Consig_STLT.js                                ||
 ||                                                              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */
define(["N/record", "N/runtime", 'N/search'],

    function (record, runtime, search) {

        var internalId = '';
        var nTypeRec = '';
        var exito = false;

        function onRequest(context) {
            if (context.request.method == 'GET') {
                try {

                    log.error("INICIO", "INICIO");
                    // Get parameters
                    internalId = context.request.parameters.internalid;
                    nTypeRec = context.request.parameters.typerec;
                    //scriptObj = runtime.getCurrentScript();
                    var relatedReceipt = false;

                    var busqrelReceipt = search.create({
                        type: "purchaseorder",
                        filters:
                            [
                                ["type", "anyof", "PurchOrd"],
                                "AND",
                                ["applyingtransaction.type", "anyof", "ItemRcpt"],
                                "AND",
                                ["internalid", "anyof", internalId]
                            ],
                        columns:
                            [
                                search.createColumn({
                                    name: "internalid",
                                    join: "applyingTransaction"
                                })
                            ]
                    });

                    var resultrelReceipt = busqrelReceipt.run().getRange(0, 1000);
                    //log.error("resultrelReceipt", resultrelReceipt);
                    var txn_itemRec = '';
                    if (resultrelReceipt != null && resultrelReceipt.length != 0) {
                        var row = resultrelReceipt[0].columns;
                        txn_itemRec = resultrelReceipt[0].getValue(row[0]);

                        var recPO = record.load({
                            type: record.Type.PURCHASE_ORDER,
                            id: internalId,
                        });

                        var recIR = record.load({
                            type: record.Type.ITEM_RECEIPT,
                            id: txn_itemRec
                        });

                        var PO_numLines = recPO.getLineCount({
                            sublistId: 'item'
                        });

                        var IR_numLines = recIR.getLineCount({
                            sublistId: 'item'
                        });

                        //log.error("PO_numLines : " + PO_numLines + " IR_numLines : " + IR_numLines);

                        if (PO_numLines == IR_numLines) {
                            for (var i = 0; i < PO_numLines; i++) {
                                var item_qty = recPO.getSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'quantity',
                                    line: i
                                });

                                var IR_itemqty = recIR.getSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'quantity',
                                    line: i
                                });

                                var item_id = recPO.getSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'item',
                                    line: i
                                });

                                //log.error("item_qty: " + typeof item_qty + " - " + item_qty);

                                var item_rate = recPO.getSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'rate',
                                    line: i
                                });

                                var IR_itemrate = recIR.getSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'rate',
                                    line: i
                                });

                                //log.error("item_rate: " + typeof item_rate + " - " + item_rate);

                                var IR_SubRecord = recIR.getSublistSubrecord({
                                    sublistId: 'item',
                                    fieldId: 'inventorydetail',
                                    line: i
                                });

                                var IR_cuentaID = IR_SubRecord.getLineCount({
                                    sublistId: 'inventoryassignment'
                                });

                                var objSubRecord = recIR.getSublistSubrecord({
                                    sublistId: 'item',
                                    fieldId: 'inventorydetail',
                                    line: i
                                });

                                var cuentaInven = objSubRecord.getLineCount({
                                    sublistId: 'inventoryassignment'
                                });
                                //
                                if (item_qty != IR_itemqty) {
                                    log.error("cantidades se modificaron.");

                                    recIR.setSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        line: i,
                                        value: item_qty
                                    });

                                    var itemSearchObj = search.create({
                                        type: "item",
                                        filters: [["isserialitem", "is", "T"], "AND", ["internalid", "anyof", item_id]]
                                    });
                                    var itemResult = itemSearchObj.run().getRange(0, 10);
                                    var is_serialized = false;
                                    if (itemResult.length > 0 && itemResult[0].id > 0) {
                                        is_serialized = true;
                                    }
                                    if (is_serialized == true || IR_cuentaID == 0) {
                                        if (is_serialized == true) {
                                            log.error("qty : " + item_qty + " cuentain : " + cuentaInven);
                                            hasta = Number(item_qty - cuentaInven);
                                        } else {
                                            hasta = 1;
                                        }
                                        var item_serial = objSubRecord.getSublistValue({
                                            sublistId: 'inventoryassignment',
                                            fieldId: 'receiptinventorynumber',
                                            line: 0
                                        });

                                        //log.error("serie : " + item_serial);
                                        for (var y = 0; y < hasta; y++) {
                                            var contador = Number(cuentaInven + y);
                                            objSubRecord.insertLine({
                                                sublistId: 'inventoryassignment',
                                                line: contador,
                                            });
                                            var valor_serie = item_serial + "-" + contador;
                                            objSubRecord.setSublistValue({
                                                sublistId: 'inventoryassignment',
                                                fieldId: 'receiptinventorynumber',
                                                line: contador,
                                                value: valor_serie
                                                //value: 'a123'
                                            });

                                            objSubRecord.setSublistValue({
                                                sublistId: 'inventoryassignment',
                                                fieldId: 'quantity',
                                                line: contador,
                                                //value: item_qty
                                                value: 1
                                            });
                                        }
                                    } else {
                                        //for (var k = 0; k < cuentaInven; k++) {
                                        var aux_cont = 0;
                                        if (cuentaInven > 1) {
                                            aux_cont = cuentaInven - 1;
                                        }
                                        objSubRecord.setSublistValue({
                                            sublistId: 'inventoryassignment',
                                            fieldId: 'quantity',
                                            line: aux_cont,
                                            value: item_qty
                                        });
                                        //}
                                    }
                                }

                                if (item_rate != IR_itemrate) {
                                    log.error("rate se modificaron.")
                                    recIR.setSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        line: i,
                                        value: item_rate
                                    });
                                }
                                //log.error("cuentainv : " + cuentaInven);
                            }
                            if (recIR.save()) {
                                exito = true;
                            }
                        }
                    }

                    context.response.write(exito.toString());
                    log.error("FIN", "FIN");

                } catch (e) {
                    log.error('Error', e);
                }
            }
        }

        return {
            onRequest: onRequest
        };
    });