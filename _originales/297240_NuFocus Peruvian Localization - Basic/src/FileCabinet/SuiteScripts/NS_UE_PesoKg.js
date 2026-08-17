/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/log'],

    (log) => {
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
            try {
                var transaction = scriptContext.newRecord
                updatePackageInformation(transaction)
            } catch (e) {
                log.error('Error en beforeSubmit', e)
            }
        }


        function updatePackageInformation(transaction) {

            const KILOGRAMS_PER_POUND = 0.453592;
            let packageCount = transaction.getLineCount('package');
            let totalWeight = 0;
            for (var i = 0; i < packageCount; i++) {
                //transaction.selectLine({sublistId: 'package', line: i});
                let currentWeight = Number(transaction.getSublistValue('package', 'packageweight',i));
                log.error('currentWeight', currentWeight)
                totalWeight = totalWeight + (currentWeight * KILOGRAMS_PER_POUND);
            }
            transaction.setValue('custbody_ns_peso_total', totalWeight > 1 ? totalWeight.toFixed(2) : 1);
            transaction.setValue('custbody_ns_total_paq', packageCount < 1 ? 1 : packageCount);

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

        }

        return {beforeLoad, beforeSubmit, afterSubmit}

    });