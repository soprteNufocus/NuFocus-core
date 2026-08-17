/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @version 05/010/2023 Richard Galvez
 * Add the "TaxCodesInf" variable, this object contains the label an name of each tax code stores in the instance.
 */
define([
    'N',
    './lib/NF_Library_TaxGroup',
    './lib/NF_Library_Features',
    './lib/NF_Library_TransactionManager'
],

    function (
        N,
        TaxGroup,
        FeatureManager,
        TransactionManager
    ) {




        function onRequest(context) {

            if (context.request.method == 'POST') {

                let response = {
                    status: true,
                    data: null
                }

                try {
                    let data = JSON.parse(context.request.body);
                    log.error('input', data);
                    let { item, subsidiary, transactionType } = data;

                    let taxCodes = null;
                    let taxCodesInf = null
                    let featureIsEnabled = FeatureManager.isTaxGroupFeatureEnabled(subsidiary, transactionType);

                    if (featureIsEnabled) {
                        if (Array.isArray(item)) {
                            taxCodes = TaxGroup.getTaxexByItems(item);
                        }
                        else {
                            taxCodes = TaxGroup.getTaxes(item);
                        }
                        taxCodesInf = TaxGroup.getTaxCodeInformation();

                    }
                    response.data = {
                        isEnabled: featureIsEnabled,
                        taxCodes: taxCodes,
                        taxCodesInf : taxCodesInf
                    };
                } catch (err) {
                    log.error('err', err);
                    response.status = false;
                    response.error = err;
                }

                context.response.write(JSON.stringify(response));
            }

        }


        return { onRequest }

    });
