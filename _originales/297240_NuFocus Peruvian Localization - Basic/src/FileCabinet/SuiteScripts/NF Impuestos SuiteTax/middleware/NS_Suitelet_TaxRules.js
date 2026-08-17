/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
    '../classes/NS_Library_TaxRules.Class',
    'N'
],
    function (
        TaxRulesClass,
        N,

    ) {

        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         * @since 2015.2
         */
        const onRequest = (scriptContext) => {

            if (scriptContext.request.method == 'POST') {

                let response = {
                    status: true,
                    data: null,
                    error: null
                }

                try {
                    let data = JSON.parse(scriptContext.request.body);
                    let { codes, country, subsidiary } = data;
                    let TaxRules = new TaxRulesClass(codes, country, subsidiary);
                    response.data = TaxRules.export();

                } catch (err) {
                    response.status = false;
                    response.error = err;
                }
                scriptContext.response.write(JSON.stringify(response))

            }

        }

        return { onRequest }

    });
