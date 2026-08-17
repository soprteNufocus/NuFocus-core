/**	
** @CompanyName: 
** @Module:	
** @author: Thalia Quiroz
** @dated: 
** @Script Name: NS_EI_Comfiar_CLNT.js
** @Description: 
** @NApiVersion 2.x
** @NScriptType ClientScript
** @NModuleScope Public
** @libraries used: None       	

-- Date--      -- Modified By--      --Requested By--     --Description
DD-MM-YYYY        Employee Name			 Name			   One line description

*/

define(['N/https', 'N/url', 'N/runtime', 'N/ui/message', 'N/search', 'N/log', 'N/ui/dialog'],
    function (https, url, runtime, message, search, log, dialog) {

        var isSuiteTax = runtime.isFeatureInEffect({
            feature: 'tax_overhauling'
        });

        function Consult_PDFandXML_Comfiar(internalId, recordType, documentId) {
            var scriptName = 'customscript_ns_ei_comfiar_consult_doc';
            var scriptDeploy = 'customdeploy_ns_ei_comfiar_consult_doc';
            var messageValue = '¿Desea consultar el XML y PDF del documento?';
            var messageTitle = 'EI Setting PDF and XML - Execution';
            Consult_Response(internalId, recordType, scriptName, scriptDeploy, documentId, messageValue, messageTitle);
        }

        function invoiceTransaction(internalId, recordType) {
            var scriptName = 'customscript_ns_ei_comfiar_comp_reten';
            var scriptDeploy = 'customdeploy_ns_ei_comfiar_comp_reten';
            var messageValue = '¿Está seguro de generar y enviar el documento?';
            var messageTitle = 'EI Generate and Send';
            Consult_Response(internalId, recordType, scriptName, scriptDeploy, '', messageValue, messageTitle);
        }

        function Consult_Response(internal_Id, type_Rec, script_name, script_deploy, documentId, messageValue, messageTitle) {
            try {
                var flag = confirm(messageValue);
                if (flag) {
                    var _CadUrl = url.resolveScript({
                        scriptId: script_name,
                        deploymentId: script_deploy,
                        returnExternalUrl: false
                    }) + '&internalid=' + internal_Id + '&typerec=' + type_Rec + '&documentId=' + documentId;

                    var host = url.resolveDomain({
                        hostType: url.HostType.APPLICATION,
                        accountId: runtime.accountId
                    });

                    var objResponse = https.get("https://" + host + _CadUrl);
                    var msg_confirm = 'Successful Setting';
                    var msg_error = 'Unsuccessful Setting';

                    if (objResponse.body == 'true') {
                        var myMsg = message.create({
                            title: messageTitle,
                            message: msg_confirm,
                            type: message.Type.CONFIRMATION
                        });
                        myMsg.show({
                            duration: 20000
                        });
                    } else {
                        var myMsg = message.create({
                            title: messageTitle,
                            message: msg_error,
                            type: message.Type.ERROR
                        });
                        myMsg.show({
                            duration: 20000
                        });
                    }
                    window.location.reload();
                }
            } catch (err) {
                log.error("Error", "[ Consult_Response ] " + err);
            }
        }

        function pageInit(scriptContext) {
            try {
                var mode = scriptContext.mode;
            } catch (err) {
                console.log("Error", "[ pageInit ] " + err);
            }
        }

        return {
            Consult_PDFandXML_Comfiar: Consult_PDFandXML_Comfiar,
            pageInit: pageInit,
            invoiceTransaction: invoiceTransaction
        };
    });