/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([
    './NS_Library_SuiteTax.Uret'
],

    (SuiteTaxEngine) => {
        /**
         * Defines the function that is executed when a GET request is sent to a RESTlet.
         * @param {Object} requestParams - Parameters from HTTP request URL; parameters passed as an Object (for all supported
         *     content types)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        const get = (requestParams) => {

            let response = { status: false }
            let expenseReport = requestParams.expense;
            if (expenseReport) {
                SuiteTaxEngine.executeExpenseReportTaxDetails(expenseReport);
                response.status = true;
            }
            return JSON.stringify(response);
        }

        return { get }

    });
