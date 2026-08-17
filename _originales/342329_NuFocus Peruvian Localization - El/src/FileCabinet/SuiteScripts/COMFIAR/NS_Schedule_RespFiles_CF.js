/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(["N/record", "N/https", "N/http", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/runtime", "N/url", "N/log", '../NS EI PE COMFIAR/NS_EI_Comfiar_LBRY.js'],
   function (record, https, http, file, email, encode, search, format, config, runtime, url, log, scriptLibrary) {
      
        var transactionParameters = {}, transactionRecordType = '';
        function execute(context) {
            try {
                log.error("INICIO ScheduledScript", "INICIO ScheduledScript");
                var searchId = 'customsearch_ns_doc_pendientes_comfiar';
                var dataSearch = getInformation(searchId);
                var authenticationResponseObject, transactionOutputResponseObject, descargarPDFResponseObject = {}, sendingStatus = '', sendingErrorMessage = '', isSuccessful = true, headerFieldsObject = {}, enableFeaturesObject = {};
              
              for(var i=0; i < dataSearch.length; i++){
                var transactionInternalId = dataSearch[i].internalId;
                transactionRecordType = dataSearch[i].typeRecord;
                var documentId = dataSearch[i].documentId;
                log.debug('parameters', transactionInternalId + ' - ' + transactionRecordType + ' - ' + documentId);
                
                headerFieldsObject = getTransactionHeaderFields(transactionInternalId, transactionRecordType);
                //log.debug('headerFieldsObject', JSON.stringify(headerFieldsObject));
                
                enableFeaturesObject = scriptLibrary.getEnableFeatures(headerFieldsObject);
                //log.debug('enableFeaturesObject', JSON.stringify(enableFeaturesObject));
                
                authenticationResponseObject = scriptLibrary.WSAuthentication(enableFeaturesObject);
                //log.debug('authenticationResponseObject', JSON.stringify(authenticationResponseObject));
                
                if (!authenticationResponseObject.isResponseSuccessful) throw ('Error en WSIniciarSesion: ' + authenticationResponseObject.serviceResponse);
                var webServiceConnectionObject = scriptLibrary.createWSConnectionObject(authenticationResponseObject, enableFeaturesObject, headerFieldsObject, { 'subsidiaryVAT': headerFieldsObject.subsidiaryVAT });
                //const documentStatusObject = getDocumentStatus(transactionInternalId);
                transactionOutputResponseObject = scriptLibrary.WSRequestTransactionOutput(documentId, webServiceConnectionObject);
                if (!transactionOutputResponseObject.isResponseSuccessful) throw ('Error en WSRequestTransactionOutput: ' + transactionOutputResponseObject.serviceResponse);
                
                sendingStatus = transactionOutputResponseObject.documentStatus;
                sendingErrorMessage = transactionOutputResponseObject.documentErrorMessage;
                log.debug('sendingStatus', sendingStatus);
                log.debug('sendingErrorMessage', sendingErrorMessage);
                if (!sendingErrorMessage && ['PROCESANDO'].indexOf(sendingStatus) < 0) descargarPDFResponseObject = scriptLibrary.WSDescargarPDF(documentId, webServiceConnectionObject, headerFieldsObject.transactionNumber);
                log.debug('descargarPDFResponseObject', descargarPDFResponseObject);
                if (sendingErrorMessage) {
                    isSuccessful = false;
                }
                scriptLibrary.logError(sendingStatus, headerFieldsObject, sendingErrorMessage);
                scriptLibrary.logStatus(sendingStatus, transactionInternalId, documentId);
                var obj = { 'successMessage': 'consultado', 'errorMessage': 'consultar' };
                transactionParameters = scriptLibrary.sendMail(headerFieldsObject, enableFeaturesObject.ccEmployee, isSuccessful, sendingStatus, sendingErrorMessage, '', authenticationResponseObject, '', '', transactionOutputResponseObject, descargarPDFResponseObject, obj, transactionParameters);
                setTransactionFields(transactionInternalId)
                log.debug("END ScheduledScript", "END ScheduledScript");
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
            
        }

        function setTransactionFields(transactionInternalId) {
            //log.debug('transactionParameters', transactionParameters);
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
            var configCompany = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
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
                /*var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });*/
                subsidiaryVAT = !suiteFeaturesObject.isSuiteTax ? configCompany.getValue('employerid') : '';
            }
            if (suiteFeaturesObject.isSuiteTax) {
                subsidiaryVAT = currentRecord.getText('subsidiarytaxregnum');
                if (subsidiaryVAT) {
                    subsidiaryVAT = subsidiaryVAT.split(" ")[0];
                }
            }
            if (!subsidiaryVAT) scriptLibrary.throwError('Error', 'Es necesario completar el campo VAT REGISTRATION NO. en el formulario SUBSIDIARY o COMPANY INFORMATION');
            var senderUserId = runtime.getCurrentUser().id
            if(senderUserId < 0){
               senderUserId = getEmployee(subsidiaryId)
            }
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
      
        function getInformation(searchId){
            var ArrayResult = [];
            var searchData = search.load({
                id: searchId
            });
            var searchresult = searchData.run();

            searchresult.each(function (result) {
                var object = {
                    'internalId' : result.id,
                    'typeRecord' : result.getValue(searchresult.columns[6]),
                    'documentId' : result.getValue(searchresult.columns[8])
                }
                ArrayResult.push(object)
              return true
            });

            return ArrayResult
        }

        function getEmployee(subsiTransac) {
            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy',
                    'custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_user_bz', 'custrecord_ns_ei_pe_password_bz'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac]
                ]
            });
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);
            log.debug('resultEnabFeat',resultEnabFeat[0].getValue('custrecord_ns_ei_pe_emplo_copy'))
            return resultEnabFeat[0].getValue('custrecord_ns_ei_pe_emplo_copy')
        }

        return {
            execute: execute
        };
    });