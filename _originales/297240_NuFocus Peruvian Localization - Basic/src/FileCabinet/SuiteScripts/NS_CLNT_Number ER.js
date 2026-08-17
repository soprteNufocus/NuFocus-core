/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['N/log','N/search', 'N/ui/dialog'],

    function (log,search,dialog) {
        var edit = true;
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
            if (scriptContext.mode !== 'create'){
                return edit = false;
            }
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
            var currentRecord = scriptContext.currentRecord;
            var name = currentRecord.getText('name');
            if(edit) {
                if (validateRecord(name)) {
                    dialog.alert({
                        title: 'Duplicidad',
                        message: 'La fecha indicada ya existe y no puede duplicarse.'
                    });
                    return false;
                } else {
                    return true;
                }
            }else{
                return true;
            }
        }

        function validateRecord(valor) {
            try {
                if (valor != null && valor != '') {
                    var RecordTC = search.create({
                        type: 'customrecord_ns_number_er',
                        columns: ['internalid'],
                        filters: ["name", "is", valor]
                    });
                    var resultsearchDate = RecordTC.run().getRange(0, 100);
                    if (resultsearchDate != '' && resultsearchDate != null && resultsearchDate.length > 0) {
                        return true;
                    } else {
                        return false;
                    }
                }
            } catch (e) {
                log.error('NS - Error - validateRecord', e);
            }
        }

        return {
            pageInit: pageInit,
            saveRecord: saveRecord
        };

    });
