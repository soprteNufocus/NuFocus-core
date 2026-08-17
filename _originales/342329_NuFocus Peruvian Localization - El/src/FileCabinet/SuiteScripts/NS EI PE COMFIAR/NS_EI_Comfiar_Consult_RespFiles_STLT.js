/**	
** @CompanyName: 
** @Module:	
** @author: Thalia Quiroz
** @dated: 
** @Script Name: NS_EI_Comfiar_Consult_RespFiles_STLT.js
** @Description: 
** @NApiVersion 2.1
** @NScriptType Suitelet
** @NModuleScope Public
** @libraries used: None       	

-- Date--      -- Modified By--      --Requested By--     --Description
DD-MM-YYYY        Employee Name			 Name			   One line description

*/
define(["N/record", "N/https", "N/http", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/runtime", "N/url", "N/log", './NS_EI_Comfiar_LBRY.js'],
    function (record, https, http, file, email, encode, search, format, config, runtime, url, log, scriptLibrary) {

        var transactionParameters = {}, transactionRecordType = '';

        function onRequest(context) {
            log.debug("START STLT", "START STLT");
            let authenticationResponseObject, transactionOutputResponseObject, descargarPDFResponseObject = {}, sendingStatus = '', sendingErrorMessage = '', isSuccessful = true, headerFieldsObject = {}, enableFeaturesObject = {};
            const transactionInternalId = context.request.parameters.internalid;
            transactionRecordType = context.request.parameters.typerec;
            const documentId = context.request.parameters.documentId;
            log.debug('parameters', transactionInternalId + ' - ' + transactionRecordType + ' - ' + documentId);
            try {
                headerFieldsObject = getTransactionHeaderFields(transactionInternalId, transactionRecordType);
                //log.debug('headerFieldsObject', JSON.stringify(headerFieldsObject));
                enableFeaturesObject = scriptLibrary.getEnableFeatures(headerFieldsObject);
                authenticationResponseObject = scriptLibrary.WSAuthentication(enableFeaturesObject);
                //log.debug('authenticationResponseObject', JSON.stringify(authenticationResponseObject));
                if (!authenticationResponseObject.isResponseSuccessful) throw ('Error en WSIniciarSesion: ' + authenticationResponseObject.serviceResponse);
                var webServiceConnectionObject = scriptLibrary.createWSConnectionObject(authenticationResponseObject, enableFeaturesObject, headerFieldsObject, { 'subsidiaryVAT': headerFieldsObject.subsidiaryVAT });
                //const documentStatusObject = getDocumentStatus(transactionInternalId);
                transactionOutputResponseObject = scriptLibrary.WSRequestTransactionOutput(documentId, webServiceConnectionObject);
                if (!transactionOutputResponseObject.isResponseSuccessful) throw ('Error: ' + transactionOutputResponseObject.serviceResponse);
                sendingStatus = transactionOutputResponseObject.documentStatus;
                sendingErrorMessage = transactionOutputResponseObject.documentErrorMessage;
                if (!sendingErrorMessage && ['PROCESANDO'].indexOf(sendingStatus) < 0) descargarPDFResponseObject = scriptLibrary.WSDescargarPDF(documentId, webServiceConnectionObject, headerFieldsObject.transactionNumber);
                if (sendingErrorMessage) {
                    isSuccessful = false;
                }
            } catch (error) {
                //TODO: loggear el error y evaluar objetos de WS para el email
                if (error.status === undefined) {
                    errorMessage = error.valueOf().toString();
                } else {
                    errorMessage = error.status + ' : ' + error.message;
                }
                log.debug('errorMessage', errorMessage);
                isSuccessful = false;
                sendingStatus = 'Error';
                sendingErrorMessage = errorMessage;
            }
            scriptLibrary.logError(sendingStatus, headerFieldsObject, sendingErrorMessage);
            scriptLibrary.logStatus(sendingStatus, transactionInternalId, documentId);
            var obj = { 'successMessage': 'consultado', 'errorMessage': 'consultar' };
            log.debug('webServiceConnectionObject.folderId', webServiceConnectionObject.folderId);
            transactionParameters = scriptLibrary.sendMail(headerFieldsObject, enableFeaturesObject.ccEmployee, isSuccessful, sendingStatus, sendingErrorMessage, '', authenticationResponseObject, '', '', transactionOutputResponseObject, descargarPDFResponseObject, obj, transactionParameters, webServiceConnectionObject.folderId);
            setTransactionFields(transactionInternalId);
            log.debug('isSuccessful.toString()', isSuccessful.toString());
            context.response.write(isSuccessful.toString());
            log.debug("END STLT", "END STLT");
        }

        function setTransactionFields(transactionInternalId) {
            log.debug('transactionParameters', transactionParameters);
            if (Object.keys(transactionParameters).length === 0) return;
            record.submitFields({
                //type: 'invoice',
                type: transactionRecordType,
                id: transactionInternalId,
                values: transactionParameters,
                options: {
                    ignoreMandatoryFields: true,
                    enableSourcing: true,
                    disableTriggers: false
                }
            });
        }

        function getTransactionHeaderFields(transactionInternalId, transactionRecordType) {
            var currentRecord = record.load({
                type: transactionRecordType,
                id: transactionInternalId
            });
            var documentTypeFieldId = '', serieId = '', documentSerie = '';
            if (transactionRecordType == 'customtransaction_ns_comp_ret') {
                documentTypeFieldId = 'custbody_ns_lt_tip_doc';
                documentSerie = currentRecord.getValue('custbody_ns_lt_serie_doc');
                var searchType = 'customrecord_ns_serie_cxc';
                var searchFilters = [["formulatext: {custrecord_ns_serie_impresion}", "is", documentSerie]];
                var searchColumns = [search.createColumn({ name: "internalid", label: 'id' })];
                var serieSearch = scriptLibrary.createSearch(searchType, searchFilters, searchColumns);
                var serieResult = scriptLibrary.runSearch(serieSearch);
                serieId = serieResult[0].id;
            } else {
                documentTypeFieldId = 'custbody_ns_document_type';
                serieId = currentRecord.getValue('custbody_ns_series_cxc') ? currentRecord.getValue('custbody_ns_series_cxc') : currentRecord.getValue('custbody_ns_serie_cxc_location');
                if (!serieId) scriptLibrary.throwError('Error', 'Es necesario completar el campo: NS SERIE o NS SERIE LOCATION');
                var serieSearch = search.lookupFields({
                    type: 'customrecord_ns_serie_cxc',
                    id: serieId,
                    columns: ['custrecord_ns_serie_impresion']
                });
                documentSerie = serieSearch.custrecord_ns_serie_impresion;
            }
            if (!currentRecord.getValue(documentTypeFieldId)) scriptLibrary.throwError('Error', 'Es necesario completar el campo: NS DOCUMENT TYPE');
            var documentTypeId = currentRecord.getValue(documentTypeFieldId);
            var documentTypeName = currentRecord.getText(documentTypeFieldId);
            var subsidiaryId = currentRecord.getValue('subsidiary');
            var subsidiaryName = currentRecord.getText('subsidiary');
            const transactionNumber = currentRecord.getValue('tranid');
            var documentTypeSearch = search.lookupFields({
                type: 'customrecord_ns_tipo_documento',
                id: documentTypeId,
                columns: ['custrecord_ns_cod_tipo_documento']
            });
            var documentTypeCode = documentTypeSearch.custrecord_ns_cod_tipo_documento;
            documentTypeCode = documentTypeCode.toString().padStart(2, '0');
            var suiteFeaturesObject = scriptLibrary.getSuiteFeatures();
            var subsidiaryVAT = '';
            if (suiteFeaturesObject.isSubsidiaryEnable) {
                var subsidiaryAddressSearch = search.lookupFields({
                    type: 'subsidiary',
                    id: subsidiaryId,
                    columns: ['taxidnum', 'legalname']
                });
                subsidiaryVAT = !suiteFeaturesObject.isSuiteTax ? subsidiaryAddressSearch["taxidnum"] : '';
            } else {
                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });
                subsidiaryVAT = !suiteFeaturesObject.isSuiteTax ? configCompany.getValue('employerid') : '';
            }
            if (suiteFeaturesObject.isSuiteTax) {
                subsidiaryVAT = currentRecord.getText('subsidiarytaxregnum');
                if (subsidiaryVAT) {
                    subsidiaryVAT = subsidiaryVAT.split(" ")[0];
                }
            }
            if (!subsidiaryVAT) scriptLibrary.throwError('Error', 'Es necesario completar el campo VAT REGISTRATION NO. en el formulario SUBSIDIARY o COMPANY INFORMATION');
            const senderUserId = runtime.getCurrentUser().id;
            const senderUserEmail = runtime.getCurrentUser().email;

            return {
                'subsidiaryId': subsidiaryId,
                'subsidiaryName': subsidiaryName,
                'subsidiaryVAT': subsidiaryVAT,
                'documentTypeId': documentTypeId,
                'documentTypeName': documentTypeName,
                'documentTypeCode': documentTypeCode,
                'serieId': serieId,
                'documentSerie': documentSerie,
                'currentRecord': currentRecord,
                'transactionInternalId': transactionInternalId,
                'senderUserId': senderUserId,
                'senderUserEmail': senderUserEmail,
                'transactionNumber': transactionNumber
            };
        }

        return {
            onRequest: onRequest
        };
    });