/**	
** @CompanyName: 
** @Module:	
** @author: Thalia Quiroz
** @dated: 
** @Script Name: NS_EI_Comfiar_URET.js
** @Description: 
** @NApiVersion 2.x
** @NScriptType UserEventScript
** @NModuleScope Public
** @libraries used: None       	

-- Date--      -- Modified By--      --Requested By--     --Description
DD-MM-YYYY        Employee Name			 Name			   One line description

*/

define(['N/record', 'N/search', 'N/runtime', 'N/log', 'N/query', './NS_EI_Comfiar_LBRY.js'], function (record, search, runtime, log, query, scriptLibrary) {

    function beforeLoad(context) {
        var form = context.form;
        var currentRecord = context.newRecord;
        log.debug('recordId', currentRecord.id);
        if (context.type != context.UserEventType.VIEW || runtime.executionContext != 'USERINTERFACE') return;
        var statusSearchResults = scriptLibrary.createLogStatusSearch(currentRecord.id);
        if (statusSearchResults.length <= 0) return;
        if (statusSearchResults[0].documentStatus != 'PROCESANDO') return;
        var documentId = statusSearchResults[0].documentId;
        log.debug('documentId', documentId);
        if (!documentId) return;
        form.addButton({
            id: 'custpage_ns_ei_consultar_estado',
            label: 'COMFIAR - Consultar documentos',
            functionName: 'Consult_PDFandXML_Comfiar(' + currentRecord.id + ', "' + currentRecord.type + '", ' + documentId + ')',
        });
        form.clientScriptModulePath = './NS_EI_Comfiar_CLNT.js';
    }

    return {
        beforeLoad: beforeLoad
    };
});
