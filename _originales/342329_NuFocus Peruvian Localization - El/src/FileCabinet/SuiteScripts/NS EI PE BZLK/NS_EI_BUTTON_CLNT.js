/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_EI_BUTTON_CLNT.js                       	     ||
 ||                                                              ||
 ||  Version Date         Author        Remarks                  ||
 ||  2.0     Oct 12 2022  NuFocus    Use Script 2.0              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
define(["N/runtime", "N/record", "N/search", 'N/ui/message', "N/log", "N/https", "N/url", "N/runtime"],

    function (runtime, record, search, message, log, https, url, runtime) {

        /**
         * Function to be executed after page is initialized.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
         *
         * @since 2015.2
         */
        function pageInit(scriptContext) {

        }

        /**
         * Function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @since 2015.2
         */
        function fieldChanged(scriptContext) {

        }

        /**
         * Function to be executed when field is slaved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         *
         * @since 2015.2
         */
        function postSourcing(scriptContext) {

        }

        /**
         * Function to be executed after sublist is inserted, removed, or edited.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @since 2015.2
         */
        function sublistChanged(scriptContext) {

        }

        /**
         * Function to be executed after line is selected.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @since 2015.2
         */
        function lineInit(scriptContext) {

        }

        /**
         * Validation function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @returns {boolean} Return true if field is valid
         *
         * @since 2015.2
         */
        function validateField(scriptContext) {

        }

        /**
         * Validation function to be executed when sublist line is committed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateLine(scriptContext) {

        }

        /**
         * Validation function to be executed when sublist line is inserted.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateInsert(scriptContext) {

        }

        /**
         * Validation function to be executed when record is deleted.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateDelete(scriptContext) {

        }

        /**
         * Validation function to be executed when record is saved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @returns {boolean} Return true if record is valid
         *
         * @since 2015.2
         */
        function saveRecord(scriptContext) {

            return true;
        }

        function invoiceTransaction(transactionId, transactionDocumentTypeId) {
            try {
                var isConfirmed = confirm('¿Está seguro de generar y enviar el documento?');
                if (isConfirmed) {
                    var suiteletUrl = url.resolveScript({
                        scriptId: 'customscript_ns_ei_comp_retencion_stlt',
                        deploymentId: 'customdeploy_ns_ei_comp_retencion_stlt',
                        returnExternalUrl: false
                    });
                    suiteletUrl += '&transactionId=' + transactionId + '&transactionDocumentTypeId=' + transactionDocumentTypeId;

                    var host = url.resolveDomain({
                        hostType: url.HostType.APPLICATION,
                        accountId: runtime.accountId
                    });
                    var objResponse = https.get("https://" + host + suiteletUrl);

                    if (objResponse.body == 'true') {
                        var customMessage = message.create({
                            title: "EI - Send",
                            message: "Success Sending",
                            type: message.Type.CONFIRMATION
                        });
                        customMessage.show({
                            duration: 20000
                        });
                    } else {
                        var customMessage = message.create({
                            title: "EI - Send",
                            message: "Sending Error",
                            type: message.Type.ERROR
                        });
                        customMessage.show({
                            duration: 20000
                        });
                    }
                    window.location.reload();
                }
            } catch (e) {
                log.error("Error", "[ invoiceTransaction ] " + e);
            }
        }

        return {
            invoiceTransaction: invoiceTransaction,
            pageInit: pageInit
        };

    });
