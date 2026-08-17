/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/log', 'N/ui/message'],
    /**
 * @param{log} log
 * @param{message} message
 */
    (log, message) => {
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
            var current = scriptContext.newRecord
			var subsidary = current.getValue('custrecord_ns_subsidiary_log');
			var periodo = current.getValue('custrecord_ns_periodo_log');

            log.debug('beforeSubmit subsidary', subsidary)
            log.debug('beforeSubmit periodo', periodo)
			
			if (subsidary == null || subsidary == '') {
				current.setValue('custrecord_ns_subsidiary_log', 2)
			}
			
			if (periodo == null || periodo == '') {
				current.setValue('custrecord_ns_periodo_log', 174)
			} 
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
			var current = scriptContext.newRecord
			var subsidary = current.getValue('custrecord_ns_subsidiary_log');
			var periodo = current.getValue('custrecord_ns_periodo_log');

            log.debug('afterSubmit subsidary', subsidary)
            log.debug('afterSubmit periodo', periodo)
			
			if (subsidary == null || subsidary == '') {
				current.setValue('custrecord_ns_subsidiary_log', 2)
			}
			
			if (periodo == null || periodo == '') {
				current.setValue('custrecord_ns_periodo_log', 174)
			} 
        }

        return {beforeLoad, beforeSubmit, afterSubmit}

    });