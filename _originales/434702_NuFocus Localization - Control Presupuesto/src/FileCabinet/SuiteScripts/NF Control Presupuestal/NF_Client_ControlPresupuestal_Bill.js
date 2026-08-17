/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/currentRecord', 'N/record'],

    function (runtime, currentRecord, record) {

        var mode = "";

        function pageInit(context) {

            try {
                mode = context.mode;
                var recordObj = context.currentRecord;

            } catch (error) {
                log.error('NS - Error - pageInit', error);
            }

            return true;
        }

        function saveRecord(context) {

            try {

                if (mode == "create" || mode == "edit" || mode == "copy") {
                    var recordObj = context.currentRecord;

                    var approvalstatus = recordObj.getValue({
                        fieldId: 'approvalstatus'
                    });

                    var status = '';
                    if (approvalstatus == 2) { // Aprobado
                        status = 5; // Ejecutado
                    }

                    recordObj.setValue({
                        fieldId: 'custbody_nf_estado_ppto',
                        value: status
                    });
                }

            } catch (error) {
                log.error('NS - Error - saveRecord', error);
            }

            return true;
        }

        return {
            pageInit: pageInit,
            saveRecord: saveRecord,
        }
    });