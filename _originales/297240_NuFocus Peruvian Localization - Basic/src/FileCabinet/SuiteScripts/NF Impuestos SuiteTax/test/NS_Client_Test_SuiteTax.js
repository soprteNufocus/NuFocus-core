/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define([
    'N',
    './NF Impuestos SuiteTax/NS_Library_SuiteTax.Client'
],

    function (
        N,
        SuiteTaxClient
    ) {

        const currentRecord = N.currentRecord;

        /**
         * Function to be executed after page is initialized.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
         *
         * @since 2015.2
         */

        function postSourcing(scriptContext) {

            SuiteTaxClient.postSourcingExpenseReportSuiteTax(scriptContext);

            return true;

        }

        function saveRecord(scriptContext) {

            return SuiteTaxClient.isThereTaxDetails(scriptContext);
        }



        function executeTaxDetails() {
            SuiteTaxClient.executeExpenseReportSuiteTax();
        }

        return {
            postSourcing,
            executeTaxDetails,
            saveRecord
        };

    });
