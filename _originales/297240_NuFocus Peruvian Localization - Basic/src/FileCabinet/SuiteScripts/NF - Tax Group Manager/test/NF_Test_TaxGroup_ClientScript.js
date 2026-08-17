/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['../NF_Library_TaxGroupManager.Clnt'],

    function (TaxGroupManager_Client) {


        function pageInit(context) {

            TaxGroupManager_Client.onLoadPage(context);
        }

        function fieldChanged(context) {

            TaxGroupManager_Client.updateItemLine(context);

        }


        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
        };

    });
