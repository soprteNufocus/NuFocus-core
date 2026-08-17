/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope Public
 */
/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
||   This script for customer center (Time)                     ||
||                                                              ||
||  File Name: NS_EI_BUTTON_URET.js                             ||
||                                                              ||
||  Version Date         Author        Remarks                  ||
||  2.0     Oct 12 2022  NuFocus    Use Script 2.0              ||
\= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */

var esendingButton = '';
var proveedorEI = '';

define(['N/search', 'N/log'],
    function (search, log) {
        function beforeLoad(scriptContext) {
            try {

                log.error("START beforeLoad", "START beforeLoad");

                if (scriptContext.type == scriptContext.UserEventType.VIEW) {
                    var currentRecord = scriptContext.newRecord;
                    var transactionType = currentRecord.type;
                    var transactionForm = scriptContext.form;
                    if (transactionType == 'customtransaction_ns_comp_ret') {
                        var transactionId = currentRecord.id;
                        var transactionDocumentTypeId = currentRecord.getValue('custbody_ns_lt_tip_doc');
                        //20: Stands for 'Comprobante de Retencion'
                        if (transactionDocumentTypeId == 21) {
                            var subsidiaryId = currentRecord.getValue('subsidiary');
                            if (getEnableFeatures(subsidiaryId)) {
                                log.error('proveedorEI', proveedorEI);
                                if (proveedorEI == 3) {
                                    transactionForm.addButton({
                                        id: 'custpage_ei_sending',
                                        label: 'Generate and Send E-Document',
                                        //functionName: 'invoiceTransaction(' + currentRecord.id + ', "' + currentRecord.type + '", ' + documentId + ')'
                                        functionName: 'invoiceTransaction(' + currentRecord.id + ', "' + currentRecord.type + '")'
                                    });
                                    transactionForm.clientScriptModulePath = '../NS EI PE COMFIAR/NS_EI_Comfiar_CLNT.js';
                                } else {
                                    esendingButton = transactionForm.addButton({
                                        id: 'custpage_ei_sending',
                                        label: 'Generate and Send E-Document',
                                        functionName: 'invoiceTransaction(' + transactionId + ', ' + transactionDocumentTypeId + ')'
                                    });
                                    esendingButton.isDisabled = true;
                                    enableSendingButton(transactionId, esendingButton);
                                    //TODO: In here we change the status.
                                    transactionForm.clientScriptModulePath = "./NS_EI_BUTTON_CLNT.js";
                                }
                            }
                        } else {
                            log.error('Setup Error', 'No se ha seleccionado el valor correspondiente en el campo: NS TIPO DE DOCUMENTO');
                        }
                    }
                }
                log.error("END beforeLoad", "END beforeLoad");
            } catch (err) {
                log.error("Error", "[ beforeLoad ] " + err);
            }
        }

        function getEnableFeatures(subsiTransac) {
            log.error("subsiTransac", subsiTransac);

            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_prov_fel'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac], 'and', ['isinactive', 'is', 'F']
                ]
            });
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);
            if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                var row = resultEnabFeat[0].columns;
                proveedorEI = resultEnabFeat[0].getValue(row[2]);
                return true;
            }
            mensajeError = "The record 'NS EI PE Enable Features' was not configured for this subsidiary.";
            doc_status = "Error";
            log.error(doc_status, mensajeError);
            return false;
        }

        function searchPackageInformation(transactionDocumentTypeId, transactionDocumentTypeName) {
            /* Record Name : NS Template/Document Type */
            var invoicingPackageSearch = search.create({
                type: 'customrecord_ns_ei_template_dt',
                columns: ['custrecord_ns_ei_template', 'custrecord_ns_ei_sending_method'],
                filters: [
                    ['custrecord_ns_pe_ei_document_type', 'anyof', transactionDocumentTypeId],
                    'and', ['isinactive', 'is', false]
                ]
            });

            var invoicingPackageResult = invoicingPackageSearch.run().getRange(0, 1);
            if (invoicingPackageResult != null && invoicingPackageResult.length != 0) {
                var searchResultColumns = invoicingPackageResult[0].columns;
                var invoicingTemplate = invoicingPackageResult[0].getValue(searchResultColumns[0]);
                var invoicingSendingMethod = invoicingPackageResult[0].getValue(searchResultColumns[1]);
                if ((invoicingTemplate != null && invoicingTemplate != '') && (invoicingSendingMethod != null && invoicingSendingMethod != '')) {
                    return true;
                } else {
                    log.error('Setup Error', 'No template or sending method was found for the following Document Type: ' + transactionDocumentTypeName);
                }
            } else {
                log.error('Setup Error', 'No configuration was found for the following Document Type: ' + transactionDocumentTypeName);
            }
            return false;
        }

        function enableSendingButton(transactionId, esendingButton) {
            var statusCountry = ['ERROR', ''];
            var transactionStatus = getTransactionStatus(transactionId);
            if (statusCountry.indexOf(transactionStatus) != -1) esendingButton.isDisabled = false;
        }

        function getTransactionStatus(transactionId) {
            try {
                var status = '';
                var documentStatusSearch = search.create({
                    type: 'customrecord_ns_ei_document_status',
                    columns: ['custrecord_ns_ei_ds_doc_status'],
                    filters: [
                        ['custrecord_ns_ei_ds_doc', 'anyof', transactionId]
                    ]
                });
                var documentStatusResult = documentStatusSearch.run().getRange(0, 1);
                if (documentStatusResult.length > 0 && documentStatusResult != null) {
                    var row = documentStatusResult[0].columns;
                    status = documentStatusResult[0].getValue(row[0]).toUpperCase();
                }
                log.error("Document Status", status);
                return status;
            } catch (err) {
                log.error("Error", "[ getTransactionStatus ] " + err);
            }
        }

        return {
            beforeLoad: beforeLoad
        };
    });
