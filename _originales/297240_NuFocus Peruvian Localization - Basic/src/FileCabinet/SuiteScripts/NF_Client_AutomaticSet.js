/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
function getLibrary() {

    let paths = [];
    for (var i = 0; i < arguments.length - 1; i++) {
        paths.push(arguments[i]);
    }
    let lib = "NF_Library_" + arguments[arguments.length - 1] + ".js";
    paths.push(lib);

    return `./NF - Automatic Set/${paths.join('/')}`;
}
define(['N', getLibrary('Record', 'Records')],

    function (N, { AUTOMATIC_SET_RECORD }) {

        function pageInit(scriptContext) {

            let value = scriptContext.currentRecord.getValue(AUTOMATIC_SET_RECORD.fields.isDefault);

            let arrayFields = [
                AUTOMATIC_SET_RECORD.fields.class,
                AUTOMATIC_SET_RECORD.fields.department,
                AUTOMATIC_SET_RECORD.fields.location,
                AUTOMATIC_SET_RECORD.fields.documentType
            ]

            arrayFields.forEach(field => {
                let currentRecord = scriptContext.currentRecord;
                if (value == 'T' || value == true) {
                    currentRecord.getField(field).isDisabled = true;
                } else {
                    currentRecord.getField(field).isDisabled = false;
                }
            })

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

            if (scriptContext.fieldId == AUTOMATIC_SET_RECORD.fields.isDefault) {

                let value = scriptContext.currentRecord.getValue(scriptContext.fieldId);

                let arrayFields = [
                    AUTOMATIC_SET_RECORD.fields.class,
                    AUTOMATIC_SET_RECORD.fields.department,
                    AUTOMATIC_SET_RECORD.fields.location,
                    AUTOMATIC_SET_RECORD.fields.documentType
                ]

                arrayFields.forEach(field => {
                    let currentRecord = scriptContext.currentRecord;
                    currentRecord.setValue(field, '');
                    if (value == 'T' || value == true) {
                        currentRecord.getField(field).isDisabled = true;
                    } else {
                        currentRecord.getField(field).isDisabled = false;
                    }
                })

            }

        }



        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
        };

    });
