/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],
    function (search, record, runtime, log, file, config, format, task) {
        var scriptObject = runtime.getCurrentScript();

        const MAX_REMAINING_USAGE = 100;
        const MAX_PAGINATION_SIZE = 1000;
        const MAX_FILE_SIZE = 9400000;

        const getInputData = (context) => {
            try {
                let parameters = getScriptParameters();
                log.error("parameters", parameters);
                let transactions = getTransaction(parameters);
                let transactions2 = getTransaction(parameters);
                let transactions3 = getTransaction(parameters);

                return transactions.concat(transactions2).concat(transactions3);
            } catch (error) {
                log.error("Error [getInputData] Function", error);
            }
        }

        const map = (context) => {
        }

        const summarize = (context) => {
            context.output.iterator().each(function (key, value) {
                var objString = JSON.parse(value);
                log.error("objString" + key, objString);
                return true;
            });
        }

        const getScriptParameters = () => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = scriptObject.getParameter("custscript_ns_ple_19_subsidiary_mprd");
            scriptParameters.periodId = scriptObject.getParameter("custscript_ns_ple_19_period_acc_mprd");
            scriptParameters.format = scriptObject.getParameter("custscript_ns_ple_19_format_mprd");
            scriptParameters.page = scriptObject.getParameter("custscript_ns_ple_19_page_mprd");

            return scriptParameters;
        }

        const getTransaction = (parameters) => {
            let transactionData = [];
            let savedSearch = search.load({
                id: "customsearch_ns_pe_inv_bal_det_19"
            });

            let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            for (let i = 0; i < pagedData.pageRanges.length; i++) {

                let page = pagedData.fetch({
                    index: pagedData.pageRanges[i].index
                });

                for (let j = 0; j < page.data.length; j++) {
                    let rowArray = [];
                    let result = page.data[j];
                    log.error("result", result);
                    let columns = result.columns;
                    //01 Period
                    rowArray[0] = result.getValue(columns[0]);
                    //02 CUO
                    rowArray[1] = result.getValue(columns[1]);
                    //03 Nro. Correlativo
                    rowArray[2] = result.getValue(columns[2]);
                    //04 Tipo de Documento identidad
                    rowArray[3] = result.getValue(columns[3]);
                    //05 Numero de Documento
                    rowArray[4] = result.getValue(columns[4]);
                    //06 Razon Social
                    rowArray[5] = result.getValue(columns[5]);
                    //07 Tipo documento
                    rowArray[6] = result.getValue(columns[6]);
                    //08 Nro. Serie
                    rowArray[7] = result.getValue(columns[7]);
                    //09 Numero
                    rowArray[8] = result.getValue(columns[8]);
                    //10 Fecha Emision
                    rowArray[9] = result.getValue(columns[9]);
                    //11 Monto del deudor
                    rowArray[10] = result.getValue(columns[10]);
                    //12 Indica el estado de la operación
                    rowArray[11] = result.getValue(columns[11]);

                    transactionData.push(rowArray);
                }

                if (scriptObject.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    break;
                }
            }

            return transactionData;
        }

        return {
            getInputData,
            map,
            summarize
        }

    }
)
