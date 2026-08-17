/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */


define(
    [
        'N',
        './NF - Update PrePrinted/NF_Library_preprintedManager'
    ],
    function (
        N,
        preprintedManager
    ) {

        const { runtime, log, record, search } = N;


        function afterSubmit(context) {

            if (context.type == 'create') {
                let batchId = context.newRecord.id;
                preprintedManager.generateNumber(batchId);
            }
        }

        return { afterSubmit }

    });
