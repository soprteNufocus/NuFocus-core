/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 *@NModuleScope Public
 */
define(['N/log','N/error', 'N/search', 'N/runtime'],
    function (log,error,search, runtime) {

        var fecha;
        var fechaMigo;
        var currentRecord;
        var myCustomError = error.create({
            name: 'Duplicidad',
            message: 'Alguna de las fechas indicadas ya existe y no puede duplicarse.',
            notifyOff: false
        });

        function myBeforeLoad(context) {

            log.error('contextBeforeLoad', context.newRecord);
            var form = context.form;
            form.removeButton('delete');
            if(context.type === 'view'){
                form.addButton({
                    id: 'custpage_suiteletbutton',
                    label: 'Actualizar TC',
                    functionName: 'ActualizaTC()'
                });
                form.clientScriptModulePath = './NS_CLNT_Tipo_Cambio.js';
            }
        }

        function myBeforeSubmit(context) {
            log.error('contextBeforeLoad', context.newRecord);
            if (runtime.executionContext == 'CSVIMPORT') {
                currentRecord = context.newRecord.getValue({fieldId: 'custrecord_ns_tc_fecha'});
                fecha = formatDate(currentRecord)
                log.error('contextBeforeLoad', fecha);
                if (validateDate(fecha)) {
                    throw myCustomError;
                }
            }
        }

        function myAfterSubmit(context) {
            log.error('contextAfterSubmit', context)
        }

        function formatDate(MyDate){
            MyDateString = ('0' + MyDate.getDate()).slice(-2) + '/'
                + ('0' + (MyDate.getMonth()+1)).slice(-2) + '/'
                + MyDate.getFullYear();
            return MyDateString
        }

        function validateDate(fecha) {
            try {
                if (fecha != null && fecha != '') {
                    var RecordTC = search.create({
                        type: 'customrecord_ns_tipo_cambio',
                        //columns: ['internalid','custrecord_ns_tc_fecha'],
                        columns: ['internalid'],
                        filters: ["formulatext: TO_CHAR({custrecord_ns_tc_fecha})", "is", fecha]
                    });
                    var resultsearchDate = RecordTC.run().getRange(0, 100);
                    if (resultsearchDate != '' && resultsearchDate != null && resultsearchDate.length > 0) {
                        return true
                    }
                    return false
                }
            } catch (e) {
                log.error('NS - Error - ValidateDate', e);
            }
        }

        return {
            beforeLoad: myBeforeLoad,
            beforeSubmit: myBeforeSubmit,
            afterSubmit: myAfterSubmit,
        }

    });
