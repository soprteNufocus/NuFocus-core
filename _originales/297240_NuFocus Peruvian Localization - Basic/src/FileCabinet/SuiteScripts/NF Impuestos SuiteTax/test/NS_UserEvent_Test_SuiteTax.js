/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    './NF Impuestos SuiteTax/NS_Library_SuiteTax.Uret'
],

    (
        SuiteTaxEngine
    ) => {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */
        const beforeLoad = (scriptContext) => {

            if (SuiteTaxEngine.isSuiteTaxExpense(scriptContext)) {

                scriptContext.form.clientScriptModulePath = './NS_Client_Test_SuiteTax';
                scriptContext.form.addButton({
                    id: 'custpage_taxdetails_button',
                    label: 'Generate Tax Lines',
                    functionName: 'executeTaxDetails()'
                })
            }


        }

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {

        }

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const afterSubmit = (scriptContext) => {
            SuiteTaxEngine.addExpenseReportTaxDetails(scriptContext);
        }

        return { beforeLoad, beforeSubmit, afterSubmit }

    });
