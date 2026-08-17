/**	
** @CompanyName: 
** @Module:	
** @author: Thalia Quiroz
** @dated: 
** @Script Name: NS_EI_Comfiar_COMPROBANTE_RETENCION_STLT.js
** @Description: 
** @NApiVersion 2.1
** @NScriptType Suitelet
** @NModuleScope Public
** @libraries used: None       	

-- Date--      -- Modified By--      --Requested By--     --Description
DD-MM-YYYY        Employee Name			 Name			   One line description

*/
define(["N/record", "N/https", "N/http", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/runtime", "N/url", "N/log", "N/render", './NS_EI_Comfiar_LBRY.js'],
    function (record, https, http, file, email, encode, search, format, config, runtime, url, log, render, scriptLibrary) {

        var transactionParameters = {}, transactionRecordType = '';

        function onRequest(context) {
            log.debug("START STLT", "START STLT");
            let authenticationResponseObject, lastDocumentResponseObject, authorizeDocumentResponseObject = {}, transactionOutputResponseObject, descargarPDFResponseObject = {}, sendingStatus = '', sendingErrorMessage = '', isSuccessful = true, headerFieldsObject = {}, enableFeaturesObject = {};
            const transactionInternalId = context.request.parameters.internalid;
            transactionRecordType = context.request.parameters.typerec;
            log.debug('parameters', transactionInternalId + ' - ' + transactionRecordType);
            try {
                var suiteFeaturesObject = scriptLibrary.getSuiteFeatures();
                headerFieldsObject = getTransactionHeaderFields(transactionInternalId, transactionRecordType, suiteFeaturesObject);
                log.debug('headerFieldsObject', JSON.stringify(headerFieldsObject));
                enableFeaturesObject = scriptLibrary.getEnableFeatures(headerFieldsObject);
                log.debug('enableFeaturesObject', JSON.stringify(enableFeaturesObject));
                authenticationResponseObject = scriptLibrary.WSAuthentication(enableFeaturesObject);
                if (!authenticationResponseObject.isResponseSuccessful) throw ('Error en WSIniciarSesion: ' + authenticationResponseObject.serviceResponse);
                var webServiceConnectionObject = scriptLibrary.createWSConnectionObject(authenticationResponseObject, enableFeaturesObject, headerFieldsObject, { 'subsidiaryVAT': headerFieldsObject.subsidiaryVAT });
                log.debug('formatId', webServiceConnectionObject.wsFormatId);
                var documentNumber = headerFieldsObject.documentNumber.toString().padStart(8, '0');
                /*lastDocumentResponseObject = scriptLibrary.WSLastDocumentNumber(webServiceConnectionObject);
                if (!lastDocumentResponseObject.isResponseSuccessful) throw ('Error en WSUltimoNroComprobante: ' + lastDocumentResponseObject.serviceResponse);
                var documentNumber = lastDocumentResponseObject.lastDocumentNumber + 1;
                documentNumber = documentNumber.toString().padStart(8, '0');
                log.debug('documentNumber', documentNumber);
                transactionParameters['custbody_ns_lt_num_doc'] = documentNumber;*/
                //transactionParameters['tranid'] = 'CRE ' + headerFieldsObject.documentSerie + '-' + documentNumber;
                var eInvoiceDocument = constructDocument(documentNumber, headerFieldsObject);
                authorizeDocumentResponseObject = scriptLibrary.WSAuthorizeDocumentAsync(eInvoiceDocument, webServiceConnectionObject);
                if (!authorizeDocumentResponseObject.isResponseSuccessful) throw ('Error en WSAutorizarComprobanteAsync: ' + authorizeDocumentResponseObject.serviceResponse);
                scriptLibrary.sleep(10000);
                transactionOutputResponseObject = scriptLibrary.WSRequestTransactionOutput(authorizeDocumentResponseObject.transactionId, webServiceConnectionObject);
                if (!transactionOutputResponseObject.isResponseSuccessful) throw ('Error en WSRequestTransactionOutput: ' + transactionOutputResponseObject.serviceResponse);
                sendingStatus = transactionOutputResponseObject.documentStatus;
                sendingErrorMessage = transactionOutputResponseObject.documentErrorMessage;
                if (!sendingErrorMessage && ['PROCESANDO'].indexOf(sendingStatus) < 0) descargarPDFResponseObject = scriptLibrary.WSDescargarPDF(authorizeDocumentResponseObject.transactionId, webServiceConnectionObject, headerFieldsObject.transactionNumber);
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
            var transactionId = (Object.keys(authorizeDocumentResponseObject).length > 0 && authorizeDocumentResponseObject.hasOwnProperty('transactionId')) ?
                authorizeDocumentResponseObject.transactionId : '';
            scriptLibrary.logStatus(sendingStatus, transactionInternalId, transactionId);
            scriptLibrary.logError(sendingStatus, headerFieldsObject, sendingErrorMessage);
            var obj = { 'successMessage': 'generado', 'errorMessage': 'emitir' };
            transactionParameters = scriptLibrary.sendMail(headerFieldsObject, enableFeaturesObject.ccEmployee, isSuccessful, sendingStatus, sendingErrorMessage, eInvoiceDocument, authenticationResponseObject, '', authorizeDocumentResponseObject, transactionOutputResponseObject, descargarPDFResponseObject, obj, transactionParameters, enableFeaturesObject.folderId);
            setTransactionFields(transactionInternalId)
            context.response.write(isSuccessful.toString());
            log.debug("END STLT", "END STLT");
        }

        function setTransactionFields(transactionInternalId) {
            log.debug('transactionParameters', transactionParameters);
            if (Object.keys(transactionParameters).length === 0) return;
            record.submitFields({
                type: transactionRecordType,
                id: transactionInternalId,
                values: transactionParameters,
                options: {
                    ignoreMandatoryFields: true,
                    enableSourcing: false,
                    disableTriggers: true
                }
            });
        }

        function getTransactionHeaderFields(transactionInternalId, transactionRecordType, suiteFeaturesObject) {
            var currentRecord = record.load({
                type: transactionRecordType,
                id: transactionInternalId
            });
            var documentNumber = currentRecord.getValue('custbody_ns_lt_num_doc');
            if (!currentRecord.getValue('custbody_ns_lt_tip_doc')) scriptLibrary.throwError('Error', 'Es necesario completar el campo: NS DOCUMENT TYPE');
            var documentTypeId = currentRecord.getValue('custbody_ns_lt_tip_doc');
            var documentTypeName = currentRecord.getText('custbody_ns_lt_tip_doc');
            var documentSerie = currentRecord.getValue('custbody_ns_lt_serie_doc');
            if (!documentSerie) scriptLibrary.throwError('Error', 'Es necesario completar el campo: NS SERIE o NS SERIE LOCATION');
            var subsidiaryId = currentRecord.getValue('subsidiary');
            var subsidiaryName = currentRecord.getText('subsidiary');
            const transactionNumber = currentRecord.getValue('tranid');
            const exchangeRate = currentRecord.getValue('exchangerate');
            var searchType = 'customrecord_ns_serie_cxc';
            var searchFilters = [["formulatext: {custrecord_ns_serie_impresion}", "is", documentSerie]];
            var searchColumns = [search.createColumn({ name: "internalid", label: 'id' })];
            var serieSearch = scriptLibrary.createSearch(searchType, searchFilters, searchColumns);
            var serieResult = scriptLibrary.runSearch(serieSearch);
            var serieId = serieResult[0].id;

            var documentTypeSearch = search.lookupFields({
                type: 'customrecord_ns_tipo_documento',
                id: documentTypeId,
                columns: ['custrecord_ns_cod_tipo_documento']
            });
            var documentTypeCode = documentTypeSearch.custrecord_ns_cod_tipo_documento;
            documentTypeCode = documentTypeCode.toString().padStart(2, '0');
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

            var subsidiaryLegalName = '', subsidiaryVAT = '', subsidiaryUbigeo = '', subsidiaryAddress1 = '', subsidiaryState = '', subsidiaryCity = '', subsidiaryAddress3 = '';
            if (suiteFeaturesObject.isSubsidiaryEnable) {
                var addressColumns = ['address.custrecord_ns_pe_codubigeo', 'address.address1', 'address.state', 'address.city', 'address.address3', 'country', 'taxidnum', 'legalname'];
                var subsidiaryAddressSearch = search.lookupFields({
                    type: 'subsidiary',
                    id: subsidiaryId,
                    columns: addressColumns
                });
                subsidiaryLegalName = subsidiaryAddressSearch["legalname"] ? subsidiaryAddressSearch["legalname"] : scriptLibrary.throwError('Error', 'Es necesario completar el campo SUBSIDIARY > LEGAL NAME');
                subsidiaryVAT = !suiteFeaturesObject.isSuiteTax ? subsidiaryAddressSearch["taxidnum"] : '';
                subsidiaryUbigeo = subsidiaryAddressSearch["address.custrecord_ns_pe_codubigeo"];
                subsidiaryState = subsidiaryAddressSearch["address.state"];
                subsidiaryCity = subsidiaryAddressSearch["address.city"];
                subsidiaryAddress3 = subsidiaryAddressSearch["address.address3"];
                subsidiaryAddress1 = subsidiaryAddressSearch["address.address1"];
            } else {
                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });
                subsidiaryLegalName = configCompany.getValue('legalname') ? configCompany.getValue('legalname') : scriptLibrary.throwError('Error', 'Es necesario completar el campo COMPANY INFORMATION > LEGAL NAME');
                subsidiaryVAT = !suiteFeaturesObject.isSuiteTax ? configCompany.getValue('employerid') : '';
                var companyFields = configCompany.getSubrecord({
                    fieldId: 'mainaddress'
                })
                subsidiaryUbigeo = companyFields.getValue('custrecord_ns_pe_codubigeo');
                subsidiaryState = companyFields.getValue('state');
                subsidiaryCity = companyFields.getValue('city');
                subsidiaryAddress3 = companyFields.getValue('addr3');
                subsidiaryAddress1 = companyFields.getValue('addr1');
            }
            if (!subsidiaryUbigeo || !subsidiaryAddress1 || !subsidiaryState || !subsidiaryCity || !subsidiaryAddress3) {
                scriptLibrary.throwError('Error', 'Es necesario completar todos los campos en el formulario de direccion desde SUBSIDIARY o COMPANY INFORMATION');
            }

            var entityId = currentRecord.getValue('custbody_ns_lt_cr_prov');
            var provAddressValues = ['billingAddress.custrecord_ns_pe_codubigeo', 'billingAddress.address1',
                'billingAddress.state', 'billingAddress.city', 'billingAddress.address3']
            var provAddressSearch = search.create({
                type: 'vendor',
                columns: provAddressValues,
                filters: [
                    ["internalid", "anyof", entityId]
                ]
            });
            var entityUbigeo = '', entityAddress1 = '', entityState = '', entityCity = '', entityAddress3 = '', entityVAT = '', entityDocType = '', entityEmail = '';
            var provAddressResult = provAddressSearch.run().getRange(0, 1);
            if (provAddressResult != null && provAddressResult.length != 0) {
                var row = provAddressResult[0].columns;
                entityUbigeo = provAddressResult[0].getValue(row[0]);
                entityAddress1 = provAddressResult[0].getValue(row[1]);
                entityState = provAddressResult[0].getValue(row[2]);
                entityCity = provAddressResult[0].getValue(row[3]);
                entityAddress3 = provAddressResult[0].getValue(row[4]);
            }

            if (entityId) {
                var entityColumn = suiteFeaturesObject.isSuiteTax ? ['defaulttaxreg'] : ['vatregnumber'];
                entityColumn.push('isperson', 'companyname', 'firstname', 'lastname', 'custentity_ns_cod_doc_type_iden','email');
                var entitySearch = search.lookupFields({
                    type: 'vendor',
                    id: entityId,
                    columns: entityColumn
                });
                entityVAT = suiteFeaturesObject.isSuiteTax ? entitySearch["defaulttaxreg"] : entitySearch["vatregnumber"];
                entityLegalName = !entitySearch["isperson"] ? entitySearch["companyname"] : entitySearch["firstname"] + " " + entitySearch["lastname"];
                entityDocType = entitySearch["custentity_ns_cod_doc_type_iden"];
                entityEmail = entitySearch["email"];
            }

            const senderUserId = runtime.getCurrentUser().id;
            const senderUserEmail = runtime.getCurrentUser().email;

            var documentIssueDate = scriptLibrary.FormatoYYYYMMDD(currentRecord.getValue('trandate'));

            var currencyId = currentRecord.getValue('currency');
            var currencyObjectSearch = search.lookupFields({
                type: search.Type.CURRENCY,
                id: currencyId,
                columns: ['name', 'symbol']
            });
            currencySymbol = currencyObjectSearch.symbol;

            return {
                'documentNumber': documentNumber,
                'subsidiaryId': subsidiaryId,
                'subsidiaryName': subsidiaryName,
                'subsidiaryLegalName': subsidiaryLegalName,
                'subsidiaryVAT': subsidiaryVAT,
                'subsidiaryUbigeo': subsidiaryUbigeo,
                'subsidiaryState': subsidiaryState,
                'subsidiaryCity': subsidiaryCity,
                'subsidiaryAddress3': subsidiaryAddress3,
                'subsidiaryAddress1': subsidiaryAddress1,
                'entityLegalName': entityLegalName,
                'entityVAT': entityVAT,
                'entityDocType': entityDocType,
                'entityEmail': entityEmail,
                'entityUbigeo': entityUbigeo,
                'entityAddress1': entityAddress1,
                'entityState': entityState,
                'entityCity': entityCity,
                'entityAddress3': entityAddress3,
                'documentTypeId': documentTypeId,
                'documentTypeName': documentTypeName,
                'documentTypeCode': documentTypeCode,
                'documentIssueDate': documentIssueDate,
                'serieId': serieId,
                'documentSerie': documentSerie,
                'currentRecord': currentRecord,
                'transactionInternalId': transactionInternalId,
                'senderUserId': senderUserId,
                'senderUserEmail': senderUserEmail,
                'transactionNumber': transactionNumber,
                'exchangeRate': exchangeRate,
                'currencySymbol': currencySymbol
            };
        }

        function constructDocument(documentNumber, headerFieldsObject) {
            var xmlTemplate = file.load({ id: "./Templates/COMPROBANTE RETENCION.xml" });
            var document = xmlTemplate.getContents();
            document = document.replace('-documentId-', headerFieldsObject.documentSerie + '-' + documentNumber);
            document = document.replace('-SeriedocumentId-', headerFieldsObject.documentSerie.substring(1,4));
            document = document.replace('-NumdocumentId-', documentNumber);
            document = document.replace('-documentIssueDate-', headerFieldsObject.documentIssueDate);
            document = document.replace(/-subsidiaryVAT-/gi, headerFieldsObject.subsidiaryVAT);
            document = document.replace(/-subsidiaryLegalName-/gi, headerFieldsObject.subsidiaryLegalName);
            document = document.replace('-subsidiaryUbigeo-', headerFieldsObject.subsidiaryUbigeo);
            document = document.replace('-subsidiaryState-', headerFieldsObject.subsidiaryState);
            document = document.replace('-subsidiaryCity-', headerFieldsObject.subsidiaryCity);
            document = document.replace('-subsidiaryAddress3-', headerFieldsObject.subsidiaryAddress3);
            document = document.replace('-subsidiaryAddress1-', headerFieldsObject.subsidiaryAddress1);
            document = document.replace('-entityVAT-', headerFieldsObject.entityVAT);
            document = document.replace('-entityDocType-', headerFieldsObject.entityDocType);
            document = document.replace(/-entityLegalName-/gi, headerFieldsObject.entityLegalName);
            document = document.replace('-Correo-', headerFieldsObject.entityEmail);
            document = document.replace('-Usuario-', headerFieldsObject.entityEmail.split("@")[0]);
            document = document.replace('-entityUbigeo-', headerFieldsObject.entityUbigeo);
            document = document.replace('-entityState-', headerFieldsObject.entityState);
            document = document.replace('-entityCity-', headerFieldsObject.entityCity);
            document = document.replace('-entityAddress1-', headerFieldsObject.entityAddress1);
            document = document.replace('-entityAddress3-', headerFieldsObject.entityAddress3);
            var referenceDocumentsObject = getReferenceDocuments(headerFieldsObject);
            document = document.replace('<SUNATRetentionDocumentReference/>', '\n' + referenceDocumentsObject.referenceDocuments);
            document = document.replace('-sunatTotalPaid-', scriptLibrary.number_format(referenceDocumentsObject.sunatTotalPaid, 2));
            document = document.replace('-totalInvoiceAmount-', scriptLibrary.number_format(referenceDocumentsObject.totalInvoiceAmount, 2));

            return document;
        }

        function getReferenceDocuments(headerFieldsObject) {

            var transactionId = headerFieldsObject.transactionInternalId;
            var currencySymbol = headerFieldsObject.currencySymbol;
            var exchangeRate = headerFieldsObject.exchangeRate;
            var searchType = 'customrecord_ptly_letra_pp_bill_relac';
            var searchFilters = [
                ["custrecord_ptly_letra_pp_bill_relac_l_pp", "anyof", transactionId],
                "AND", 
                ["formulatext: {custrecord_ptly_letra_pp_bill_relac_l_pp.line}", "is", "0"], "AND",
                ["formulatext: {custrecord_ptly_letra_pp_bill_relac_bill.line}", "is", "0"], "AND", 
                ["custrecord_ptly_letra_pp_bill_relac_mr", "GREATERTHAN", "0.00"]
            ];
            var searchColumns = [
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_seri", label: 'invoiceSerie' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_nro", label: 'invoiceNumber' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_fech", label: 'invoiceDate' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_cdoc", label: 'invoiceDocumentTypeCode' }),
                search.createColumn({ name: "currency", join: "custrecord_ptly_letra_pp_bill_relac_bill", label: 'invoiceCurrencySymbol' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_mo", label: 'invoiceTotalAmount' }),
                search.createColumn({ name: "currency", join: "custrecord_ptly_letra_pp_bill_relac_vpay", label: 'paymentCurrencySymbol' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_mp", label: 'paymentAmount' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_date", label: 'paymentDate' }),
                search.createColumn({ name: "exchangerate", join: "custrecord_ptly_letra_pp_bill_relac_vpay", label: 'paymentExchangeRate' }),
                search.createColumn({ name: "custrecord_ptly_letra_pp_bill_relac_mr", label: 'retentionAmount' }),
                search.createColumn({ name: "totalamount", join: "custrecord_ptly_letra_pp_bill_relac_bill", label: 'invoiceTotalAmountOri' }),
                search.createColumn({ name: "exchangerate", join: "custrecord_ptly_letra_pp_bill_relac_bill", label: 'invoiceExchangeRate' }),
                search.createColumn({ name: "trandate", join: "custrecord_ptly_letra_pp_bill_relac_bill", label: 'invoiceTranDate' })
            ];
            var retentionItemSearch = scriptLibrary.createSearch(searchType, searchFilters, searchColumns);
            var retentionItemResult = scriptLibrary.runSearch(retentionItemSearch);
            var referenceDocuments = '', temporary = '', paymentCount = 0, sunatTotalPaid = 0, totalInvoiceAmount = 0;
            if (retentionItemResult != null && retentionItemResult.length != 0) {
                for (var i = 0; i < retentionItemResult.length; i++) {
                    log.debug('retentionItemResult', retentionItemResult[i]);
                    var invoiceSerie = retentionItemResult[i].invoiceSerie;
                    var invoiceNumber = retentionItemResult[i].invoiceNumber;
                    if (`${invoiceSerie}-${invoiceNumber}` == temporary) continue;
                    temporary = `${invoiceSerie}-${invoiceNumber}`;
                    var invoiceDate = retentionItemResult[i].invoiceDate ? scriptLibrary.FormatoYYYYMMDD(retentionItemResult[i].invoiceDate) : '';
                    var invoiceDocumentTypeCode = retentionItemResult[i].invoiceDocumentTypeCode;
                    var invoiceCurrencySymbol = retentionItemResult[i].invoiceCurrencySymbol;
                    invoiceCurrencySymbol = scriptLibrary.getCurrencySymbol(invoiceCurrencySymbol);
                    var invoiceTotalAmount = retentionItemResult[i].invoiceTotalAmount;
                    //log.debug('invoiceTotalAmount', invoiceTotalAmount + ' - ' + typeof invoiceTotalAmount);
                    var paymentCurrencySymbol = retentionItemResult[i].paymentCurrencySymbol;
                    paymentCurrencySymbol = scriptLibrary.getCurrencySymbol(paymentCurrencySymbol);
                    var paymentAmount = retentionItemResult[i].paymentAmount;
                    var paymentDate = retentionItemResult[i].paymentDate ? scriptLibrary.FormatoYYYYMMDD(retentionItemResult[i].paymentDate) : '';
                    var retentionAmount = retentionItemResult[i].retentionAmount;
                    var retentionAmountPEN = Number(retentionAmount) * Number(exchangeRate);
                    totalInvoiceAmount = Number(totalInvoiceAmount) + Number(retentionAmountPEN);
                    var paymentExchangeRate = retentionItemResult[i].paymentExchangeRate;
                    //var netTotalPaid = (Number(paymentAmount) * Number(paymentExchangeRate)) - Number(retentionAmount);
                    var netTotalPaid = Number(paymentAmount) * Number(paymentExchangeRate);
                    var TotalpaymentAmount = Number(paymentAmount) + Number(retentionAmount);
                    //Añadido Soledad Documento USD Parcial
                    var invoiceTotalAmountOri = retentionItemResult[i].invoiceTotalAmountOri;
                    var invoiceExchangeRate = retentionItemResult[i].invoiceExchangeRate;
                    var invoiceTranDate = retentionItemResult[i].invoiceTranDate;
                    var invoiceTotalAmountNew = Number(invoiceTotalAmount)/Number(invoiceExchangeRate)
                    // Fin añadido Soledad
                    sunatTotalPaid = Number(sunatTotalPaid) + Number(netTotalPaid);
                    paymentCount++;
                    referenceDocuments +=
                        '\t<sac:SUNATRetentionDocumentReference>' +
                        '\n\t\t<cbc:ID schemeID="' + invoiceDocumentTypeCode + '">' + invoiceSerie + '-' + invoiceNumber + '</cbc:ID>' +
                        '\n\t\t<cbc:IssueDate>' + invoiceDate + '</cbc:IssueDate>' +
                        //'\n\t\t<cbc:TotalInvoiceAmount currencyID="' + invoiceCurrencySymbol + '">' + scriptLibrary.number_format(invoiceTotalAmount, 2) + '</cbc:TotalInvoiceAmount>' +
                        '\n\t\t<cbc:TotalInvoiceAmount currencyID="' + invoiceCurrencySymbol + '">' + scriptLibrary.number_format(invoiceTotalAmountNew, 2) + '</cbc:TotalInvoiceAmount>' +
                        '\n\t\t<cac:Payment>' +
                        '\n\t\t\t<cbc:ID>' + paymentCount + '</cbc:ID>' +
                        //'\n\t\t\t<cbc:PaidAmount currencyID="' + paymentCurrencySymbol + '">' + scriptLibrary.number_format(paymentAmount, 2) + '</cbc:PaidAmount>' +
                        '\n\t\t\t<cbc:PaidAmount currencyID="' + paymentCurrencySymbol + '">' + scriptLibrary.number_format(TotalpaymentAmount, 2) + '</cbc:PaidAmount>' +
                        '\n\t\t\t<cbc:PaidDate>' + paymentDate + '</cbc:PaidDate>' +
                        '\n\t\t</cac:Payment>' +

                        '\n\t\t<sac:SUNATRetentionInformation>' +
                        '\n\t\t\t<sac:SUNATRetentionAmount currencyID="PEN">' + scriptLibrary.number_format(retentionAmountPEN, 2) + '</sac:SUNATRetentionAmount>' +
                        '\n\t\t\t<sac:SUNATRetentionDate>' + invoiceDate + '</sac:SUNATRetentionDate>' +
                        '\n\t\t\t<sac:SUNATNetTotalPaid currencyID="PEN">' + scriptLibrary.number_format(netTotalPaid, 2) + '</sac:SUNATNetTotalPaid>' +
                        //log.debug('currencySymbol', currencySymbol + ' - ' + exchangeRate);
                        //if (currencySymbol != 'PEN') {
                        //referenceDocuments +=
                        '\n\t\t\t<cac:ExchangeRate>' +
                        '\n\t\t\t\t<cbc:SourceCurrencyCode>' + currencySymbol + '</cbc:SourceCurrencyCode>' +
                        '\n\t\t\t\t<cbc:TargetCurrencyCode>PEN</cbc:TargetCurrencyCode>' +
                        '\n\t\t\t\t<cbc:CalculationRate>' + exchangeRate + '</cbc:CalculationRate>' +
                        '\n\t\t\t\t<cbc:Date>' + invoiceDate + '</cbc:Date>' +
                        '\n\t\t\t</cac:ExchangeRate>' +
                        //}
                        //referenceDocuments +=
                        '\n\t\t</sac:SUNATRetentionInformation>' +
                        '\n\t</sac:SUNATRetentionDocumentReference>\n';
                }
            }

            return {
                'referenceDocuments': referenceDocuments,
                'sunatTotalPaid': sunatTotalPaid,
                'totalInvoiceAmount': totalInvoiceAmount
            }
        }

        return {
            onRequest: onRequest
        };
    });