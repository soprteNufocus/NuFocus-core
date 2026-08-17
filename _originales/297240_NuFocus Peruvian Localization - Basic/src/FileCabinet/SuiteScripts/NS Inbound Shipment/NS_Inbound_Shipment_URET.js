/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_Inbound_Shipment_URET.js                      ||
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
                var currentRecord = scriptContext.newRecord;
                var typeEvent = scriptContext.type;

                if (currentRecord.type == 'itemreceipt' && typeEvent == scriptContext.UserEventType.CREATE) {
                    var createdFromTransaction = currentRecord.getValue('createdfrom');
                    var arrTxnFields = getItemShipFields(createdFromTransaction);
                    if (arrTxnFields.length >= 1) {
                        currentRecord.setValue('custbody_ns_document_type', arrTxnFields[0]);
                        currentRecord.setValue('custbody_ns_pe_oper_type', 21);
                        currentRecord.setValue('custbody_ns_serie_cxp', arrTxnFields[1]);
                        currentRecord.setValue('custbody_ns_num_correlativo', arrTxnFields[2]);
                    }
                    log.error("FIN beforeLoad", "FIN beforeLoad");
                }
            } catch (err) {
                log.error("Error", "[ beforeLoad ] " + err);
            }
        }

        function getItemShipFields(createdFromTransaction) {
            var arrFields = [];
            if (createdFromTransaction) {
                var rec = record.load({
                    type: record.Type.TRANSFER_ORDER,
                    id: createdFromTransaction
                });

                var linkedTransactionCount = rec.getLineCount({
                    sublistId: 'links'
                });
                if (linkedTransactionCount > 0) {
                    var relatedItemShip = rec.getSublistValue({
                        sublistId: 'links',
                        fieldId: 'id',
                        line: 0
                    });

                    if (relatedItemShip) {
                        var busqDocFiscal = search.lookupFields({
                            type: 'itemfulfillment',
                            id: relatedItemShip,
                            columns: ['custbody_ns_document_type', 'custbody_ns_series_cxc.custrecord_ns_serie_impresion', 'custbody_ns_num_correlativo']
                        });
                        arrFields[0] = busqDocFiscal["custbody_ns_document_type"][0].value
                        arrFields[1] = busqDocFiscal["custbody_ns_series_cxc.custrecord_ns_serie_impresion"]
                        arrFields[2] = busqDocFiscal.custbody_ns_num_correlativo;
                    }
                }
            }
            return arrFields;
        }

        return {
            beforeLoad: beforeLoad
        };
    });