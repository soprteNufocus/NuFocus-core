/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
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

define(
    [
        'N',
        getLibrary('Translate', 'TranslateManager'),
        getLibrary('Record', 'Records'),
    ],
    function (
        N,
        Translation,
        { AUTOMATIC_SET_RECORD },
    ) {

        const { runtime, log, record } = N;
        const { serverWidget } = N.ui;


        function beforeLoad(scriptContext) {

            if (runtime.executionContext !== runtime.ContextType.USER_INTERFACE) {
                return;
            }

            let translation = new Translation('AutomaticSet');

            let form = scriptContext.form;

            let executionContextField = form.getField(AUTOMATIC_SET_RECORD.fields.executionContext);

            executionContextField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN })

            let customExecutionContextField = form.addField({
                id: 'custpage_executioncontext', label: translation.get('custpage_executioncontext'), type: 'select'
            });
            customExecutionContextField.addSelectOption({ value: '', text: '' })

            for (var x in runtime.ContextType) {
                customExecutionContextField.addSelectOption({ value: runtime.ContextType[x], text: x, })
            }

            customExecutionContextField.defaultValue = executionContextField.defaultValue;

            form.insertField({ field: customExecutionContextField, nextfield: executionContextField.id })


        }

        function beforeSubmit(scriptContext) {

            if (runtime.executionContext === runtime.ContextType.USER_INTERFACE) {
                let currentRecord = scriptContext.newRecord;
                currentRecord.setValue(AUTOMATIC_SET_RECORD.fields.executionContext, currentRecord.getValue('custpage_executioncontext'))
            }

        }

        return { beforeLoad, beforeSubmit }

    });
