/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope public
 */
define(['N/log', 'N/runtime'],
    function(log, runtime) {

        function beforeSubmit(scriptContext) {
            try {
                // Cuando se cree un nuevo registro en el record: NS Afectacion IGV
                var newRecord = scriptContext.newRecord;
                var type_event = scriptContext.type;
                var type_interface = runtime.executionContext
                var isSuiteTax = runtime.isFeatureInEffect({
                    feature: 'tax_overhauling'
                });
                var taxcode_id = isSuiteTax ? newRecord.getValue('custrecord_ns_fel_impuesto') : newRecord.getValue('custrecord_ns_fel_tax_code');
                log.error("Tax Code InternalID : ", taxcode_id)
                if ((type_event == 'create' || type_event == 'edit') && (type_interface == 'USERINTERFACE' || type_interface == 'USEREVENT' || type_interface == 'CSVIMPORT')) {
                    newRecord.setValue('custrecord_ns_fel_tax_codeid', taxcode_id);
                }
            } catch (err) {
                log.error("Error", "[ beforeSubmit ] " + err);
            }
        }

        return {
            beforeSubmit: beforeSubmit
        };
    });
