/**
 * @NApiVersion 2.x
 * @NScriptType plugintypeimpl
 * @NModuleScope Public
 */
define(["N/record", "N/runtime", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/http", "N/https", "N/url", "N/log", './NS_EI_Comfiar_LBRY.js', './NS_AMOUNT_TO_WORDS.js'],
    function (record, runtime, file, email, encode, search, format, config, http, https, url, log, scriptLibrary, lbryAmountword) {

        var result = {}, transactionParameters = {}, recordType = '';

        function send(plugInContext) {
            result = { success: true, message: "Success!" };
            var authenticationResponseObject, lastDocumentResponseObject, authorizeDocumentResponseObject = {}, transactionOutputResponseObject, descargarPDFResponseObject = {}, sendingStatus = '', sendingErrorMessage = '', headerFieldsObject = {};
            try {
                headerFieldsObject = getTransactionHeaderFields(plugInContext);
                var suiteFeaturesObject = scriptLibrary.getSuiteFeatures();
                var otherFieldsObject = getOtherFields(headerFieldsObject, suiteFeaturesObject);
                var enableFeaturesObject = scriptLibrary.getEnableFeatures(headerFieldsObject);
                authenticationResponseObject = scriptLibrary.WSAuthentication(enableFeaturesObject);
                if (!authenticationResponseObject.isResponseSuccessful) throw ('Error en WSIniciarSesion: ' + authenticationResponseObject.serviceResponse);
                var webServiceConnectionObject = scriptLibrary.createWSConnectionObject(authenticationResponseObject, enableFeaturesObject, headerFieldsObject, otherFieldsObject);
                //var documentNumber = '00000062';
                var documentNumber = headerFieldsObject.documentNumber.toString().padStart(8, '0');
                /*lastDocumentResponseObject = scriptLibrary.WSLastDocumentNumber(webServiceConnectionObject);
                if (!lastDocumentResponseObject.isResponseSuccessful) throw ('Error en WSUltimoNroComprobante: ' + lastDocumentResponseObject.serviceResponse);
                var documentNumber = lastDocumentResponseObject.lastDocumentNumber + 1;
                documentNumber = documentNumber.toString().padStart(8, '0');
                transactionParameters['custbody_ns_num_correlativo'] = documentNumber;
                transactionParameters['tranid'] = headerFieldsObject.documentTypeCode + ' ' + headerFieldsObject.documentSerie + '-' + documentNumber;*/
                var eInvoiceDocument = constructDocument(plugInContext.eInvoiceContent, documentNumber, headerFieldsObject, otherFieldsObject);
                eInvoiceDocument = constructDocumentLines(eInvoiceDocument, plugInContext.transaction.id, suiteFeaturesObject, headerFieldsObject);
                authorizeDocumentResponseObject = scriptLibrary.WSAuthorizeDocumentAsync(eInvoiceDocument, webServiceConnectionObject);
                //authorizeDocumentResponseObject = scriptLibrary.WSAuthorizeDocumentLinkPDF(eInvoiceDocument, webServiceConnectionObject);
                if (!authorizeDocumentResponseObject.isResponseSuccessful) throw ('Error en WSAutorizarComprobanteAsync: ' + authorizeDocumentResponseObject.serviceResponse);
                sleep(10000);
                transactionOutputResponseObject = scriptLibrary.WSRequestTransactionOutput(authorizeDocumentResponseObject.transactionId, webServiceConnectionObject);
                if (!transactionOutputResponseObject.isResponseSuccessful) throw ('Error en WSRequestTransactionOutput: ' + transactionOutputResponseObject.serviceResponse);
                sendingStatus = transactionOutputResponseObject.documentStatus;
                sendingErrorMessage = transactionOutputResponseObject.documentErrorMessage;
                if (!sendingErrorMessage && ['PROCESANDO'].indexOf(sendingStatus) < 0) {
                    //transactionParameters['custbody_ns_printed_pdf'] = authorizeDocumentResponseObject.linkPDF;
                    descargarPDFResponseObject = scriptLibrary.
                        WSDescargarPDF(authorizeDocumentResponseObject.transactionId, webServiceConnectionObject, documentNumber);
                }
                //transactionParameters = createLinkFiles(transactionParameters);
                if (sendingErrorMessage) {
                    result.success = false;
                }
            } catch (error) {
                //TODO: loggear el error y evaluar objetos de WS para el email
                if (error.status === undefined) {
                    errorMessage = error.valueOf().toString();
                } else {
                    errorMessage = error.status + ' : ' + error.message;
                }
                result.success = false;
                result.message = errorMessage;
                sendingStatus = 'ERROR';
                sendingErrorMessage = errorMessage;

                /*email.send({
                    author: 96014,
                    recipients: 'thali.quiroz@gmail.com',
                    subject: 'sendingErrorMessage',
                    body: str_test
                });*/
            }
            var transactionId = (Object.keys(authorizeDocumentResponseObject).length > 0 && authorizeDocumentResponseObject.hasOwnProperty('transactionId')) ?
                authorizeDocumentResponseObject.transactionId : '';
            scriptLibrary.logStatus(sendingStatus, plugInContext.transaction.id, transactionId);
            scriptLibrary.logError(sendingStatus, headerFieldsObject, sendingErrorMessage);
            transactionParameters = scriptLibrary.sendMail(headerFieldsObject, enableFeaturesObject.ccEmployee, result.success, sendingStatus, sendingErrorMessage, eInvoiceDocument, authenticationResponseObject, '', authorizeDocumentResponseObject, transactionOutputResponseObject, descargarPDFResponseObject, { 'successMessage': 'generado', 'errorMessage': 'emitir' }, transactionParameters, webServiceConnectionObject.folderId);
            setTransactionFields(plugInContext.transaction.id);

            return result;
        };

        function sleep(milliseconds) {
            var start = new Date().getTime();
            for (var i = 0; i < 1e7; i++) {
                if ((new Date().getTime() - start) > milliseconds) {
                    break;
                }
            }
        }

        function setTransactionFields(transactionInternalId) {
            if (Object.keys(transactionParameters).length === 0) return;
            record.submitFields({
                //type: 'invoice',
                type: recordType,
                id: transactionInternalId,
                values: transactionParameters,
                options: {
                    ignoreMandatoryFields: true,
                    enableSourcing: true,
                    disableTriggers: false
                }
            });
        }

        function constructDocument(document, documentNumber, headerFieldsObject, otherFieldsObject) {
            document = document.replace(/<br\s*[\/]?>/gi, " ");
            document = document.replace('-documentId-', headerFieldsObject.documentSerie + '-' + documentNumber);
            document = document.replace('-documentIssueDate-', headerFieldsObject.transactionDate);
            document = document.replace('-documentDueDate-', headerFieldsObject.transactionDueDate);
            document = document.replace('-documentIssueTime-', headerFieldsObject.transactionIssueTime);
            document = document.replace('-paymentTerm-', headerFieldsObject.paymentTerm);
            document = document.replace('-documentTypeCode-', headerFieldsObject.documentTypeCode);
            document = document.replace(/-currencySymbol-/gi, headerFieldsObject.currencySymbol);
            document = document.replace(/-subsidiaryLegalName-/gi, otherFieldsObject.subsidiaryLegalName);
            document = document.replace('-subsidiaryUbigeo-', otherFieldsObject.subsidiaryUbigeo);
            document = document.replace('-subsidiaryState-', otherFieldsObject.subsidiaryState);
            document = document.replace('-subsidiaryCity-', otherFieldsObject.subsidiaryCity);
            document = document.replace('-subsidiaryAddress3-', otherFieldsObject.subsidiaryAddress3);
            document = document.replace('-subsidiaryAddress1-', otherFieldsObject.subsidiaryAddress1);
            document = document.replace(/-entityVAT-/gi, otherFieldsObject.entityVAT);
            document = document.replace(/-entityDocType-/gi, otherFieldsObject.entityDocType);
            document = document.replace(/-entityUbigeo-/gi, otherFieldsObject.entityUbigeo);
            document = document.replace('-entityLegalName-', otherFieldsObject.entityLegalName.replace("&","&amp;"));
            document = document.replace('-entityAddress1-', otherFieldsObject.entityAddress1);
            document = document.replace('-destinationUbigeo-', otherFieldsObject.destinationUbigeo);
            document = document.replace(/-origenUbigeo-/gi, otherFieldsObject.origenUbigeo);
            document = document.replace(/-destinationAddress-/gi, otherFieldsObject.destinationAddress);
            document = document.replace('-trasladoDate-', headerFieldsObject.trasladoDate);
            if (headerFieldsObject.paymentTermsInformation) {
                log.error('paymentTermsInformation',headerFieldsObject.paymentTerm)
                log.error('paymentTermsInformation',headerFieldsObject.paymentTermsInformation)
                //document = document.replace('<cbc:PaymentMeansID>' + headerFieldsObject.paymentTerm + '</cbc:PaymentMeansID></cac:PaymentTerms>', '<cbc:PaymentMeansID>' + headerFieldsObject.paymentTerm + '</cbc:PaymentMeansID>' + headerFieldsObject.paymentTermsInformation);
                document = document.replace('<cbc:PaymentMeansID>' + headerFieldsObject.paymentTerm + '</cbc:PaymentMeansID>', '<cbc:PaymentMeansID>' + headerFieldsObject.paymentTerm + '</cbc:PaymentMeansID>' + headerFieldsObject.paymentTermsInformation);
            } else {
                document = document.replace('<cbc:PaymentMeansID>' + headerFieldsObject.paymentTerm + '</cbc:PaymentMeansID></cac:PaymentTerms>','<cbc:PaymentMeansID>' + headerFieldsObject.paymentTerm + '</cbc:PaymentMeansID>\n\t</cac:PaymentTerms>' );
            }

            if (headerFieldsObject.prepaidPaymentInformation) document = document.replace('</cac:LegalMonetaryTotal>', headerFieldsObject.prepaidPaymentInformation);
            document = document.replace(/-subsidiaryVAT-/gi, otherFieldsObject.subsidiaryVAT);

            return document;
        }

        function constructDocumentLines(eInvoiceDocument, transactionInternalId, suiteFeaturesObject, headerFieldsObject) {

            var itemGlobalDiscountAmount = 0, abTotalGlobalDiscountAmount = 0, notabTotalGlobalDiscountAmount = 0, itemDiscountAmount = 0;
            var itemQuantity = 0, itemValorVenta = 0, itemTaxAmount = 0, itemTaxRate = 0, itemAfectCodeIGV = '', itemTaxID = '';
            var itemTaxName = '', itemTaxTypeCode = '', itemDescription = '', itemName = '',itemPriceAmount = 0
            var searchType = 'transaction';
            var searchFilters = [
                ["internalidnumber", "equalto", transactionInternalId], "AND", ["mainline", "is", "F"], "AND",
                ["taxline", "is", "F"], "AND", ["cogs", "is", "F"], "AND", ["customgl", "is", "F"], "AND", ["transactiondiscount", "is", "F"]
            ]
            var searchColumns = '';
            if (suiteFeaturesObject.isSuiteTax) {
                searchColumns = [
                    search.createColumn({ name: "formulacurrency", formula: "ROUND({discountamount}/{exchangerate}, 2)", label: 'discountAmount' }),
                    search.createColumn({ name: "taxcode", join: "taxDetail", label: 'lineTaxCode' }),
                    search.createColumn({ name: "line", label: "line" }),
                    search.createColumn({ name: "formulacurrency", formula: "{fxamount}", label: 'lineAmount' }),
                    search.createColumn({ name: "item", label: "lineGrossAmount" }), //checar
                    search.createColumn({ name: "custcol_ns_ispretax", label: "isPreTax" }),
                    search.createColumn({ name: "formulanumeric", formula: "{taxdetail.taxrate}*100", label: 'lineTaxRate' }),
                    search.createColumn({ name: "quantity", label: "lineQuantity" }),
                    search.createColumn({ name: "fxrate", label: "lineRate" }),
                    search.createColumn({ name: "type", join: "item", label: 'itemType' }),
                    search.createColumn({ name: "custrecord_ns_afec_cod", join: "CUSTCOL_NS_AFEC_IGV", label: 'afecCode' }),
                    search.createColumn({ name: "custrecordns_cod_trib", join: "CUSTCOL_NS_AFEC_IGV", label: 'codTrib' }),
                    //search.createColumn({ name: "quantityuom", label: "quantityuom" }),
                    search.createColumn({ name: "formulanumeric", formula: "{quantityuom}", label: 'quantityuom' }),
                    search.createColumn({ name: "custcol_ns_pe_bonus_item", label: "isBoniItem" }),
                    search.createColumn({ name: "item", label: "itemId" }),
                    search.createColumn({ name: "formulatext", formula: "{item}", label: "itemName" }),
                    search.createColumn({ name: "item", label: "itemId" }),
                    search.createColumn({ name: "memo", label: "lineDescription" })
                ]
            } else {
                searchColumns = [
                    search.createColumn({ name: "formulacurrency", formula: "ROUND({discountamount}/{exchangerate}, 2)", label: 'discountAmount' }),
                    search.createColumn({ name: "taxcode", label: "lineTaxCode" }),
                    search.createColumn({ name: "line", label: "line" }),
                    search.createColumn({ name: "formulacurrency", formula: "{fxamount}", label: 'lineAmount' }),
                    search.createColumn({ name: "formulacurrency", formula: "ROUND({grossamount}/{exchangerate}, 2)", label: 'lineGrossAmount' }),
                    search.createColumn({ name: "custcol_ns_ispretax", label: "isPreTax" }),
                    search.createColumn({ name: "formulanumeric", formula: "{taxitem.rate}", label: 'lineTaxRate' }),
                    search.createColumn({ name: "quantity", label: "lineQuantity" }),
                    search.createColumn({ name: "fxrate", label: "lineRate" }),
                    search.createColumn({ name: "itemtype", label: "itemType" }),
                    search.createColumn({ name: "custrecord_ns_afec_cod", join: "custcol_ns_afec_igv", label: 'afecCode' }),
                    search.createColumn({ name: "custrecordns_cod_trib", join: "custcol_ns_afec_igv", label: 'codTrib' }),
                    //search.createColumn({ name: "quantityuom", label: "quantityuom" }),
                    search.createColumn({ name: "formulanumeric", formula: "{quantityuom}", label: 'quantityuom' }),
                    search.createColumn({ name: "custcol_ns_pe_bonus_item", label: "isBoniItem" }),
                    search.createColumn({ name: "item", label: "itemId" }),
                    search.createColumn({ name: "formulatext", formula: "{item}", label: "itemName" }),
                    search.createColumn({ name: "memo", label: "lineDescription" })
                ]
            }

            var transactionSearchObj = scriptLibrary.createSearch(searchType, searchFilters, searchColumns);
            var searchResultCount = scriptLibrary.runSearch(transactionSearchObj);
            if (searchResultCount != null && searchResultCount.length != 0) {
                var lines_numb = 0, totalTaxAmount = 0;
                var currencySymbol = headerFieldsObject.currencySymbol;
                var valorVentaObjectSummary = {
                    'valorVentaOperacionesGravadas': 0,
                    'valorVentaOperacionesGratuitas': 0,
                    'valorVentaOperacionesExoneradas': 0,
                    'valorVentaOperacionesInafectas': 0,
                    'valorVentaOperacionesExportaciones': 0
                }
                for (var i = 0; i < searchResultCount.length; i++) {
                    // TODO: Validar cuando no hayan descuentos
                  log.error('headerFieldsObject.isNC13',headerFieldsObject.isNC13)
                  var validacion
                  if(headerFieldsObject.isNC13){
                    validacion = true
                  }else{
                    validacion = (searchResultCount[i].lineGrossAmount != 0)
                  }
                  log.error('searchResultCount',(searchResultCount[i].lineGrossAmount != 0))
                    if (validacion || suiteFeaturesObject.isSuiteTax) {
                        //if (searchResultCount[i].lineGrossAmount != 0) {
                        var itemtype = searchResultCount[i].itemType;
                        log.error('itemtype',itemtype)
                        if (itemtype == 'Discount' || itemtype == 'Payment' || itemtype == 'OthCharge') {
                            continue;
                        } else if (itemtype == 'Subtotal') {
                            var globalDsctIndex = Number(i + 1);
                            if (headerFieldsObject.documentTypeCode != '07') {
                                var isPreTax = searchResultCount[globalDsctIndex].isPreTax;
                                /*var dsctPercentage = searchResultCount[globalDsctIndex].lineRate;
                                if (dsctPercentage && typeof dsctPercentage === 'string') {
                                    dsctPercentage = Number(searchResultCount[globalDsctIndex].lineRate.split('.')[0]);
                                }*/
                                if (!isPreTax) {
                                    abTotalGlobalDiscountAmount = Math.abs(Number(searchResultCount[globalDsctIndex].lineAmount));
                                    /*BASE_DSCT_GLOBAL = number_format(searchResultCount[i].lineAmount, 2);
                                    if (dsctPercentage) PRCT_DSCT_GLOBAL = Math.abs(number_format((dsctPercentage / 100), 5));*/
                                } else {
                                    itemGlobalDiscountAmount = Math.abs(Number(searchResultCount[globalDsctIndex].lineAmount));
                                    notabTotalGlobalDiscountAmount = Number(totalGlobalDiscountAmount) + Number(itemGlobalDiscountAmount);
                                    /*BASE_DSCT_GLOBAL_NOTAB = number_format(searchResultCount[i].lineAmount, 2);
                                    if (dsctPercentage) PRCT_DSCT_GLOBAL_NOTAB = Math.abs(number_format((dsctPercentage / 100), 5));*/
                                }
                            } else if (headerFieldsObject.documentTypeCode == '07') {
                                if (Math.abs(Number(searchResultCount[globalDsctIndex].lineAmount))) {
                                    flag_correc = true;
                                }
                            }
                            break;
                        }
                        lines_numb += 1;
                        itemTaxRate = searchResultCount[i].lineTaxRate;
                        //var itemTaxCode = searchResultCount[i].lineTaxCode;
                        itemQuantity = Math.abs(searchResultCount[i].lineQuantity);
                        var itemRate = searchResultCount[i].lineRate;
                        var itemQuantityUOM = Math.abs(searchResultCount[i].quantityuom);
                        itemName = searchResultCount[i].itemName;
                        itemName = itemName.substring(0, 30);
                        itemDescription = searchResultCount[i].lineDescription;
                        itemDescription = itemDescription.substring(0, 500);
                        if (itemtype == 'InvtPart' && Number(itemQuantityUOM) > 0) {
                            itemRate = Number(itemRate) * Number(itemQuantity) / Number(itemQuantityUOM);
                            itemQuantity = Number(itemQuantityUOM);
                        }
                        var itemAmount = Number(itemRate * itemQuantity);
                        itemDiscountAmount = 0;
                        if (headerFieldsObject.documentTypeCode != '07' && i != searchResultCount.length - 1) {
                            var itemDsctIndex = Number(i + 1);
                            var item_bonus_op = searchResultCount[i].isBoniItem;
                            if (searchResultCount[itemDsctIndex].itemType == 'Discount' && ((!item_bonus_op || item_bonus_op == 'F') || headerFieldsObject.isFreeOperation)) {
                                itemDiscountAmount = Math.abs(Number(searchResultCount[itemDsctIndex].lineAmount));
                            }
                        }
                        /*var itemAmount = Number(itemRate * itemQuantity);
                        itemAmount = number_format(itemAmount, 2);*/
                        itemValorVenta = Number(number_format(itemAmount, 2)) - Number(itemDiscountAmount);
                        itemAfectCodeIGV = searchResultCount[i].afecCode;
                        itemTaxID = searchResultCount[i].codTrib;
                        //var itemTaxName = '', itemTaxTypeCode = '';
                        if (headerFieldsObject.isFreeOperation && itemTaxID == 9995) {
                            itemTaxID = '9996';
                        }
                        switch (Number(itemTaxID)) {
                            case 1000:
                                itemTaxName = 'IGV';
                                itemTaxTypeCode = 'VAT';
                                break;
                            case 9996:
                                itemTaxName = 'GRA';
                                itemTaxTypeCode = 'FRE';
                                break;
                            case 9997:
                                itemTaxName = 'EXO';
                                itemTaxTypeCode = 'VAT';
                                break;
                            case 9998:
                                itemTaxName = 'INA';
                                itemTaxTypeCode = 'FRE';
                                break;
                            case 9995:
                                itemTaxName = 'EXP';
                                itemTaxTypeCode = 'FRE';
                                break;
                        }
                        //var itemTaxTypeCode = [1000, 9997].indexOf(Number(itemTaxID)) != -1 ? 'VAT' : 'FRE';
                        itemTaxAmount = 0;
                        var TOTAL_ITEM = 0;
                        if (itemTaxID == '1000' || (itemTaxID == '9996' && ['11', '12', '13', '14', '15', '16'].indexOf(itemAfectCodeIGV) != -1)) {
                            itemTaxAmount = number_format(number_format(Math.round((Number(itemAmount) * (1 + (Number(itemTaxRate) / 100))) * 10000) / 10000, 2) - Number(itemAmount), 2) - number_format(number_format(Math.round((Number(itemDiscountAmount) * (1 + (Number(itemTaxRate) / 100))) * 10000) / 10000, 2) - Number(itemDiscountAmount), 2);
                            //log.error("GrosssinRedondeo", Math.round((Number(itemDiscountAmount) * (1 + (Number(itemTaxRate) / 100))) * 10000) / 10000);
                            //log.error("IGV", number_format(number_format(Math.round((Number(itemAmount) * (1 + (Number(itemTaxRate) / 100))) * 10000) / 10000, 2) - Number(itemAmount), 2));
                            //log.error("IGVDiscount", number_format(number_format(Math.round((Number(itemDiscountAmount) * (1 + (Number(itemTaxRate) / 100))) * 10000) / 10000, 2) - Number(itemDiscountAmount), 2));
                            TOTAL_ITEM = Number(itemValorVenta * itemTaxRate) / 100;
                        }
                        if (!headerFieldsObject.isFreeOperation) totalTaxAmount += Number(itemTaxAmount);
                        var itemPriceTypeCode, itemPrecioVenta;
                        if (itemTaxID == '9996') {
                            itemPrecioVenta = Number(itemRate);
                            itemPriceAmount = 0;
                            itemPriceTypeCode = '02';
                        } else {
                            itemPrecioVenta = (Number(itemValorVenta) + Number(TOTAL_ITEM)) / Number(itemQuantity);
                            //itemPrecioVenta = (Number(itemValorVenta) + Number(TOTAL_ITEM) - Number(itemDiscountAmount)) / Number(itemQuantity);
                            itemPriceAmount = itemRate;
                            itemPriceTypeCode = '01';
                        }
                        eInvoiceDocument = eInvoiceDocument.replace('-itemValorVenta-', number_format(itemValorVenta, 2));
                        eInvoiceDocument = eInvoiceDocument.replace('-itemValorVenta-', number_format(itemValorVenta, 2));
                        eInvoiceDocument = eInvoiceDocument.replace("-itemName-", itemName);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemDescription-", itemDescription);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemDiscountAmount-", number_format(itemDiscountAmount, 2));
                        eInvoiceDocument = eInvoiceDocument.replace("-itemTaxRate-", number_format(itemTaxRate, 2));
                        eInvoiceDocument = eInvoiceDocument.replace("-itemTaxID-", itemTaxID);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemTaxName-", itemTaxName);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemAfectCodeIGV-", itemAfectCodeIGV);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemTaxTypeCode-", itemTaxTypeCode);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemQuantity-", itemQuantity);
                        var alternativeConditionPrice =
                            '\n<cac:PricingReference>\n' +
                            '\t<cac:AlternativeConditionPrice>\n' +
                            '\t\t<cbc:PriceAmount currencyID="' + currencySymbol + '">' + number_format(itemPrecioVenta, 2) + '</cbc:PriceAmount>\n' +
                            '\t\t<cbc:PriceTypeCode>' + itemPriceTypeCode + '</cbc:PriceTypeCode>\n' +
                            '\t</cac:AlternativeConditionPrice>\n' +
                            '</cac:PricingReference>';
                        if (itemDiscountAmount > 0) {
                            alternativeConditionPrice +=
                                '\n<cac:AllowanceCharge>\n' +
                                '\t\t<cbc:ChargeIndicator>false</cbc:ChargeIndicator>\n' +
                                '\t\t<cbc:AllowanceChargeReasonCode>00</cbc:AllowanceChargeReasonCode>\n' +
                                '\t\t<cbc:Amount currencyID="' + currencySymbol + '">' + number_format(itemDiscountAmount, 2) + '</cbc:Amount>\n' +
                                '</cac:AllowanceCharge>'
                        }
                        eInvoiceDocument = eInvoiceDocument.replace('<PricingReference/>', alternativeConditionPrice);
                        eInvoiceDocument = eInvoiceDocument.replace("-itemTaxAmount-", number_format(itemTaxAmount, 2));
                        eInvoiceDocument = eInvoiceDocument.replace("-itemTaxAmount-", number_format(itemTaxAmount, 2));
                        eInvoiceDocument = eInvoiceDocument.replace('-itemPriceAmount-', number_format(itemPriceAmount, 2));
                        if (itemTaxID != null && itemTaxID != '') {
                            valorVentaObjectSummary = calculateTaxes(itemTaxID, itemValorVenta, valorVentaObjectSummary);
                            log.error("valorVentaObjectSummary",valorVentaObjectSummary);
                        }
                    }
                }
                var taxObject = constructTaxSubtotalTags(valorVentaObjectSummary, currencySymbol, totalTaxAmount, headerFieldsObject);
                var taxSubtotal = taxObject.taxSubtotalTags;
                var auxTotalTaxAmount = taxObject.totalTaxAmount;
                var totalValorVenta = valorVentaObjectSummary.valorVentaOperacionesGravadas + valorVentaObjectSummary.valorVentaOperacionesInafectas + valorVentaObjectSummary.valorVentaOperacionesExoneradas + valorVentaObjectSummary.valorVentaOperacionesExportaciones - abTotalGlobalDiscountAmount;
                log.error("valorVentaObjectSummary.valorVentaOperacionesGravadas",valorVentaObjectSummary.valorVentaOperacionesGravadas);
                log.error("totalValorVenta",totalValorVenta);
                var totalPrecioVenta = Number(totalValorVenta) + Number(totalTaxAmount) - (Number(abTotalGlobalDiscountAmount) * (18 / 100));
                var totalVenta = (Number(totalPrecioVenta * 100) - Number(notabTotalGlobalDiscountAmount * 100)) / 100;
                eInvoiceDocument = eInvoiceDocument.replace(/-totalTaxAmount-/gi, number_format(auxTotalTaxAmount, 2));
                eInvoiceDocument = eInvoiceDocument.replace('<taxSubtotal/>', taxSubtotal);
                eInvoiceDocument = eInvoiceDocument.replace(/-totalValorVenta-/gi, number_format(totalValorVenta, 2));
                eInvoiceDocument = eInvoiceDocument.replace(/-totalVenta-/gi, number_format(Number(totalVenta), 2));
                eInvoiceDocument = eInvoiceDocument.replace('-amountToWords-', lbryAmountword.montoLetras(number_format(Number(totalVenta), 2), currencySymbol));
                if (headerFieldsObject.isDetrac) {
                    var montoDetraccion = Math.round(Number(totalVenta) * headerFieldsObject.detraccionPorc * headerFieldsObject.exchangeRate);
                    eInvoiceDocument = eInvoiceDocument.replace("-montoDetraccion-", number_format(montoDetraccion, 2));
                    //var totalVentaMenosDet = Number(totalVenta) - Number(montoDetraccion);
                    var totalVentaMenosDet = Number(totalVenta) - (Number(montoDetraccion)/headerFieldsObject.exchangeRate);
                    eInvoiceDocument = eInvoiceDocument.replace(/-totalVentaMenosDet-/gi, number_format(totalVentaMenosDet, 2));
                }
                if (headerFieldsObject.isRetencion) {
                    var MontoRetencion = number_format(Number(totalVenta) * headerFieldsObject.RetencionPorc, 2);
                    eInvoiceDocument = eInvoiceDocument.replace("-MontoRetencion-", number_format(MontoRetencion, 2));
                    //var BaseRetencion = number_format(Number(totalVenta) - Number(MontoRetencion), 2);
                    eInvoiceDocument = eInvoiceDocument.replace("-BaseRetencion-", number_format(totalVenta, 2));
                    var totalVentaMenosRet = Number(totalVenta) - Number(MontoRetencion);
                    eInvoiceDocument = eInvoiceDocument.replace(/-totalVentaMenosRet-/gi, number_format(totalVentaMenosRet, 2));
                }
                var payableAmount = totalVenta;
                if (headerFieldsObject.prepaidTotalAmount > 0) {
                    payableAmount = Number(payableAmount) - Number(headerFieldsObject.prepaidTotalAmount);
                   log.error("headerFieldsObject.prepaidTotalAmount",Number(headerFieldsObject.prepaidTotalAmount));
                   log.error("headerFieldsObject.prepaidTaxAmount",Number(headerFieldsObject.prepaidTaxAmount));
                   log.error("Number(totalValorVenta)",Number(totalValorVenta));
                    var factorPercent = number_format((Number(headerFieldsObject.prepaidTotalAmount)+Number(headerFieldsObject.prepaidTaxAmount)) / Number(totalValorVenta), 5);
                    var totalVentaMenosAnticipo = Number(totalVenta) - (headerFieldsObject.prepaidTotalAmount);
                    eInvoiceDocument = eInvoiceDocument.replace('-factorPercent-', factorPercent);
                    eInvoiceDocument = eInvoiceDocument.replace(/-totalVentaMenosAnticipo-/gi, number_format(totalVentaMenosAnticipo, 2));
                }
                eInvoiceDocument = eInvoiceDocument.replace('-payableAmount-', number_format(Number(payableAmount), 2));
            }

            return eInvoiceDocument;
        }

        function constructTaxSubtotalTags(valorVentaObjectSummary, currencySymbol, totalTaxAmount, headerFieldsObject) {
            var taxSubtotalTags = '', sumTaxAmount = 0; //, totalTaxAmount = 0;
            log.error('valorVentaObjectSummary',valorVentaObjectSummary)
            for (var key in valorVentaObjectSummary) {
                if (valorVentaObjectSummary[key] == 0 && headerFieldsObject.isNC13 != '14') continue;
                var subtotalTaxID = '', subtotalTaxName = '', subtotalTaxTypeCode = '', subtotalTaxAmount = 0;
                var taxableAmount = Number(valorVentaObjectSummary[key]);
                var prepaidAmount = Number(headerFieldsObject.prepaidTotalAmount); 
                if (prepaidAmount > 0) {
                   log.error("taxableAmount",taxableAmount);
                   log.error("prepaidAmount",prepaidAmount);
                   log.error("Number(headerFieldsObject.prepaidTaxAmount)",Number(headerFieldsObject.prepaidTaxAmount));
                   log.error("totalTaxAmount",totalTaxAmount);
                    taxableAmount = Number(taxableAmount - (prepaidAmount + Number(headerFieldsObject.prepaidTaxAmount)));
                    //taxableAmount = taxableAmount;
                }
                switch (key) {
                    case 'valorVentaOperacionesGravadas':
                        subtotalTaxID = 1000;
                        subtotalTaxName = 'IGV';
                        subtotalTaxTypeCode = 'VAT';
                        if (prepaidAmount > 0) {
                           // subtotalTaxAmount = (taxableAmount * 18) / 100;
                          subtotalTaxAmount = totalTaxAmount + Number(headerFieldsObject.prepaidTaxAmount );
                        } else {
                            subtotalTaxAmount = totalTaxAmount;
                        }
                        break;
                    case 'valorVentaOperacionesGratuitas':
                        subtotalTaxID = 9996;
                        subtotalTaxName = 'GRA';
                        subtotalTaxTypeCode = 'FRE';
                        break;
                    case 'valorVentaOperacionesExoneradas':
                        subtotalTaxID = 9997;
                        subtotalTaxName = 'EXO';
                        subtotalTaxTypeCode = 'VAT';
                        break;
                    case 'valorVentaOperacionesInafectas':
                        subtotalTaxID = 9998;
                        subtotalTaxName = 'INA';
                        subtotalTaxTypeCode = 'FRE';
                        break;
                    case 'valorVentaOperacionesExportaciones':
                        subtotalTaxID = 9995;
                        subtotalTaxName = 'EXP';
                        subtotalTaxTypeCode = 'FRE';
                }
                taxSubtotalTags += '\n\t\t<cac:TaxSubtotal>\n' +
                    '\t\t\t<cbc:TaxableAmount currencyID="' + currencySymbol + '">' + number_format(taxableAmount, 2) + '</cbc:TaxableAmount>\n' +
                    '\t\t\t<cbc:TaxAmount currencyID="' + currencySymbol + '">' + number_format(Number(subtotalTaxAmount), 2) + '</cbc:TaxAmount>\n' +
                    '\t\t\t<cac:TaxCategory>\n' +
                    '\t\t\t\t<cac:TaxScheme>\n' +
                    '\t\t\t\t\t<cbc:ID>' + subtotalTaxID + '</cbc:ID>\n' +
                    '\t\t\t\t\t<cbc:Name>' + subtotalTaxName + '</cbc:Name>\n' +
                    '\t\t\t\t\t<cbc:TaxTypeCode>' + subtotalTaxTypeCode + '</cbc:TaxTypeCode>\n' +
                    '\t\t\t\t</cac:TaxScheme>\n' +
                    '\t\t\t</cac:TaxCategory>\n' +
                    '\t\t</cac:TaxSubtotal>';
                sumTaxAmount += Number(subtotalTaxAmount);
            }
            log.error('taxSubtotalTags',taxSubtotalTags)
            return { 'taxSubtotalTags': taxSubtotalTags, 'totalTaxAmount': sumTaxAmount };
        }

        function calculateTaxes(itemTaxID, itemValorVenta, valorVentaObjectSummary) {
            switch (itemTaxID) {
                case '9997':
                    valorVentaObjectSummary.valorVentaOperacionesExoneradas = Number(valorVentaObjectSummary.valorVentaOperacionesExoneradas) + Number(itemValorVenta);
                    break;
                case '9998':
                    valorVentaObjectSummary.valorVentaOperacionesInafectas = Number(valorVentaObjectSummary.valorVentaOperacionesInafectas) + Number(itemValorVenta);
                    break;
                case '1000':
                    valorVentaObjectSummary.valorVentaOperacionesGravadas = Number(valorVentaObjectSummary.valorVentaOperacionesGravadas) + Number(itemValorVenta);
                    break;
                case '9996':
                    valorVentaObjectSummary.valorVentaOperacionesGratuitas = Number(valorVentaObjectSummary.valorVentaOperacionesGratuitas) + Number(itemValorVenta);
                    break;
                case '9995':
                    valorVentaObjectSummary.valorVentaOperacionesExportaciones = Number(valorVentaObjectSummary.valorVentaOperacionesExportaciones) + Number(itemValorVenta);
                    break;
            }

            return valorVentaObjectSummary;
        }

        function getTransactionHeaderFields(plugInContext) {

            var transactionInternalId = plugInContext.transaction.id;
            var senderUserId = plugInContext.sender.id;
            var senderUserEmail = plugInContext.sender.email;
            var transactionNumber = plugInContext.transaction.number;
            //TODO: Quizás el tipo viene en el context.
            var transactionSearch = search.lookupFields({
                type: 'transaction',
                id: transactionInternalId,
                columns: ['type']
            });
            var recordTypeValue = transactionSearch.type[0].value;
            //var recordType = '';
            if (recordTypeValue == 'CustInvc') {
                recordType = record.Type.INVOICE;
            } else if (recordTypeValue == 'CustCred') {
                recordType = record.Type.CREDIT_MEMO;
            } else if (recordTypeValue == 'ItemShip') {
                recordType = record.Type.ITEM_FULFILLMENT;
            }
            var currentRecord = record.load({
                type: recordType,
                id: transactionInternalId
            });
            var NC13 = currentRecord.getValue('custbody_ns_pe_motivo')
            var documentNumber = currentRecord.getValue('custbody_ns_num_correlativo');
            //var customerId = currentRecord.getValue('entity');
            var subsidiaryId = currentRecord.getValue('subsidiary');
            var subsidiaryName = currentRecord.getText('subsidiary');
            var transactionDate = FormatoYYYYMMDD(currentRecord.getValue('trandate'));
            var transactionDueDate = currentRecord.getValue('duedate') ? FormatoYYYYMMDD(currentRecord.getValue('duedate')) : '';
            var transactionIssueTime = scriptLibrary.getIssueTime(transactionInternalId);
            //var transactionDueDate = currentRecord.getValue('duedate') ? FormatoYYYYMMDD(currentRecord.getValue('duedate')) : scriptLibrary.throwError('Error', 'Es necesario completar el campo DUE DATE');
            var installmentCount = currentRecord.getValue('installmentcount');
            //if (!currentRecord.getValue('custbody_ns_document_type')) scriptLibrary.throwError('Error', 'Es necesario completar el campo: NS DOCUMENT TYPE');
            var documentTypeId = currentRecord.getValue('custbody_ns_document_type');
            var documentTypeName = currentRecord.getText('custbody_ns_document_type');
            var serieId = currentRecord.getValue('custbody_ns_series_cxc') ? currentRecord.getValue('custbody_ns_series_cxc') : currentRecord.getValue('custbody_ns_serie_cxc_location');
            //if (!serieId) scriptLibrary.throwError('Error', 'Es necesario completar el campo: NS SERIE o NS SERIE LOCATION');
            var paymentTerm = currentRecord.getText('custbody_ns_ei_forma_pago');
            var exchangeRate = currentRecord.getValue('exchangerate');
            var serieSearch = search.lookupFields({
                type: 'customrecord_ns_serie_cxc',
                id: serieId,
                columns: ['custrecord_ns_serie_impresion']
            });
            var documentSerie = serieSearch.custrecord_ns_serie_impresion;
            var documentTypeSearch = search.lookupFields({
                type: 'customrecord_ns_tipo_documento',
                id: documentTypeId,
                columns: ['custrecord_ns_cod_tipo_documento']
            });
            var documentTypeCode = documentTypeSearch.custrecord_ns_cod_tipo_documento;
            //documentTypeCode = documentTypeCode.toString().padStart(2, '0');
            var paymentTermsInformation = '', prepaidPaymentInformation = '', isFreeOperation = '', currencySymbol = '';
            var trasladoDate = '';
            if (recordTypeValue == 'ItemShip') {
                trasladoDate = FormatoYYYYMMDD(currentRecord.getValue('custbody_ns_fech_traslado'));
            } else {
                var currencyId = currentRecord.getValue('currency');
                var currencyObjectSearch = search.lookupFields({
                    type: search.Type.CURRENCY,
                    id: currencyId,
                    columns: ['name', 'symbol']
                });
                currencySymbol = currencyObjectSearch.symbol;
                isFreeOperation = currentRecord.getValue('custbody_ns_pe_free_operation');
                var detraccionPorc = '';
                var isDetrac = false;
                var isRete = false;
                var RetencionPorc = '';
                var AplicaAnticipo = false;
                prepaidPaymentInformation = getPrepaidPayment(recordTypeValue, documentTypeCode, transactionInternalId, currencySymbol);
                if (prepaidPaymentInformation) {
                  AplicaAnticipo = true;
                }
                if (currentRecord.getValue('custbody_ns_concept_detracc') != '' && currentRecord.getValue('custbody_ns_concept_detracc') != null &&
                    currentRecord.getText('custbody_ns_concept_detracc') != '000 Sin Detraccion' &&
                    currentRecord.getText('custbody_ns_concept_detracc') != '000 No retiene') {
                    isDetrac = true;
                    detraccionPorc = Number(currentRecord.getValue('custbody_ns_perce_detrac')) * 0.01;
                }
                if (currentRecord.getValue('custbody_ns_afec_ret') == true) {
                            isRete = true;
                            RetencionPorc = Number(currentRecord.getValue('custbody_ns_percen_ret')) * 0.01;
                }
                //if (paymentTerm == 'Credito' && installmentCount != 0 && installmentCount != null) {
                
                if (paymentTerm == 'Credito' && !isFreeOperation && NC13 != '14') 
                {
                    paymentTermsInformation += '\n\t';
                    paymentTermsInformation += '\t<cbc:Amount currencyID="' + currencySymbol + '">'; //+ -totalVentaMenosDet- + '</cbc:Amount>\n\t</cac:PaymentTerms>';
                    if (isDetrac) {
                        paymentTermsInformation += '-totalVentaMenosDet-';
                    } else if (isRete){
                        paymentTermsInformation += '-totalVentaMenosRet-';
                    } else if (AplicaAnticipo){
                       paymentTermsInformation += '-totalVentaMenosAnticipo-';
                    } else {
                        paymentTermsInformation += '-totalVenta-';
                    }
                    paymentTermsInformation += '</cbc:Amount>\n\t</cac:PaymentTerms>';
                    if (installmentCount != 0 && installmentCount != null) {
                        //paymentTermsInformation += '\t<cbc:Amount currencyID="' + currencySymbol + '">-totalTaxAmount-</cbc:Amount>\n\t</cac:PaymentTerms>'
                        for (var i = 0; i < installmentCount; i++) {
                            var installDate = currentRecord.getSublistValue({ sublistId: 'installment', fieldId: 'duedate', line: i });
                            var installAmount = '';
                            if (isDetrac) {
                                installAmount = currentRecord.getSublistValue({ sublistId: 'installment', fieldId: 'custrecord_ns_pe_cuota', line: i });
                            } else if (isRete){
                                installAmount = currentRecord.getSublistValue({ sublistId: 'installment', fieldId: 'custrecord_ns_pe_cuota', line: i });
                            }
                            else {
                                installAmount = currentRecord.getSublistValue({ sublistId: 'installment', fieldId: 'amount', line: i });
                            }
                            var numbering = Number(i + 1);
                            numbering = numbering.toString().padStart(3, '0');
                            paymentTermsInformation +=
                                '\n\t<cac:PaymentTerms>' +
                                '\n\t\t<cbc:ID>FormaPago</cbc:ID>' +
                                '\n\t\t<cbc:PaymentMeansID>Cuota' + numbering + '</cbc:PaymentMeansID>' +
                                '\n\t\t<cbc:Amount currencyID="' + currencySymbol + '">' + number_format(installAmount, 2) + '</cbc:Amount>' +
                                '\n\t\t<cbc:PaymentDueDate>' + FormatoYYYYMMDD(installDate) + '</cbc:PaymentDueDate>'
                                if((i+1) != installmentCount){
                                 paymentTermsInformation += '\n\t</cac:PaymentTerms>';
                                }
                                
                        }
                    } 
                    else {
                       if (isDetrac){
                         var singleTermAmount = '-totalVentaMenosDet-'
                       } else if (isRete){
                         var singleTermAmount = '-totalVentaMenosRet-'
                       } else if (AplicaAnticipo){
                         var singleTermAmount = '-totalVentaMenosAnticipo-';
                       } else {
                         var singleTermAmount = '-totalVenta-'
                       }
                        //var singleTermAmount = isDetrac ? '-totalVentaMenosDet-' : '-totalVenta-'
                        paymentTermsInformation +=
                            '\n\t<cac:PaymentTerms>' +
                            '\n\t\t<cbc:ID>FormaPago</cbc:ID>' +
                            '\n\t\t<cbc:PaymentMeansID>Cuota001</cbc:PaymentMeansID>' +
                            '\n\t\t<cbc:Amount currencyID="' + currencySymbol + '">' + singleTermAmount + '</cbc:Amount>' +
                            //'\n\t\t<cbc:PaymentDueDate>' + transactionDate + '</cbc:PaymentDueDate>' +
                            //'\n\t\t<cbc:PaymentDueDate>2024-01-26</cbc:PaymentDueDate>' +
                            '\n\t\t<cbc:PaymentDueDate>' + transactionDueDate + '</cbc:PaymentDueDate>' 
                            //'\n\t</cac:PaymentTerms>';
                    }
                      
                    }else if (paymentTerm == 'Credito' && documentTypeCode == '07' && NC13 == '14') {
                       paymentTermsInformation += '\n\t';
                       paymentTermsInformation += '\t<cbc:Amount currencyID="' + currencySymbol + '">'; //+ -totalVentaMenosDet- + '</cbc:Amount>\n\t</cac:PaymentTerms>';
                       var invoiceId = currentRecord.getValue('createdfrom')
                       log.error('resultMountFactura',invoiceId)
                       var mountFactura = record.load({
                           type: 'invoice',
                           id: invoiceId
                       });
                       log.error('resultMountFactura',mountFactura.getValue('amountremainingtotalbox'))
                       paymentTermsInformation += mountFactura.getValue('amountremainingtotalbox');
                       paymentTermsInformation += '</cbc:Amount>'+'\n\t</cac:PaymentTerms>';
                       var BusqNC13 = search.create({
                           type: 'customrecord_ns_ns_13_cuotas',
                           columns: ['custrecord_ns_id_cuota', 'custrecord_ns_fecha_cuota','custrecord_ns_monto_cuota'],
                           filters: [
                                     'custrecord_ns_reg_relacionado', 'anyof', transactionInternalId
                                   ]
                       });
                       var searchResultNC13 = BusqNC13.run().getRange(0, 1000);
                       var montocuota = 0;
                       var fechacuota = '';
                       var idcuota = 0;
                       var DOCS_REL = '';
                       var totalcuota=0;
                       var installAmount = '';
                       var TermAmount = '';
                       var numbering = ''
                       log.error('searchResultNC13.length', searchResultNC13.length)
                       for (var i = 0; i < searchResultNC13.length; i++) {
                           var row = searchResultNC13[i].columns;
                           idcuota = searchResultNC13[i].getValue(row[0]);
                           numbering = idcuota
                           numbering = numbering.toString().padStart(3, '0');
                           fechacuota=searchResultNC13[i].getValue(row[1]);
                           montocuota = searchResultNC13[i].getValue(row[2]);
                           fechacuota = FormatoYYYYMMDD(fechacuota);
                           totalcuota += Number(montocuota);
                           paymentTermsInformation +=
                           '\n\t<cac:PaymentTerms>' +
                           '\n\t\t<cbc:ID>FormaPago</cbc:ID>' +
                           '\n\t\t<cbc:PaymentMeansID>Cuota' + numbering + '</cbc:PaymentMeansID>' +
                           '\n\t\t<cbc:Amount currencyID="' + currencySymbol + '">' +  montocuota+ '</cbc:Amount>' +
                           '\n\t\t<cbc:PaymentDueDate>' + fechacuota + '</cbc:PaymentDueDate>'
                           if((i+1) != searchResultNC13.length){
                              log.error('(i+1)',(i+1))
                             log.error('searchResultNC13.length',searchResultNC13.length)
                             paymentTermsInformation += '\n\t</cac:PaymentTerms>';
                           }
                           
                           //DOCS_REL += '\n\t<montoPagoCuota' + idcuota + '>' + number_format(montocuota,2) + '</montoPagoCuota' + idcuota + '>\n\t<fechaPagoCuota' + idcuota + '>' + fechacuota + '</fechaPagoCuota' + idcuota + '>';
                       }
                        //MONTO_PAGO = number_format(totalcuota, 2);
                        
                      } else if (isFreeOperation) {
                    paymentTerm = 'Contado';
                }
                //prepaidPaymentInformation = getPrepaidPayment(recordTypeValue, documentTypeCode, transactionInternalId, currencySymbol);
            }

            return {
                'documentNumber': documentNumber,
                'subsidiaryId': subsidiaryId,
                'subsidiaryName': subsidiaryName,
                'documentTypeId': documentTypeId,
                'documentTypeName': documentTypeName,
                'documentTypeCode': documentTypeCode,
                'serieId': serieId,
                'documentSerie': documentSerie,
                'transactionDate': transactionDate,
                'transactionDueDate': transactionDueDate,
                'transactionIssueTime': transactionIssueTime,
                'currencySymbol': currencySymbol,
                'currentRecord': currentRecord,
                'recordTypeValue': recordTypeValue,
                'transactionInternalId': transactionInternalId,
                'isFreeOperation': isFreeOperation,
                'paymentTerm': paymentTerm,
                'senderUserId': senderUserId,
                'senderUserEmail': senderUserEmail,
                'transactionNumber': transactionNumber,
                'paymentTermsInformation': paymentTermsInformation,
                'prepaidPaymentInformation': prepaidPaymentInformation.prepaidPaymentInformation,
                'prepaidTotalAmount': prepaidPaymentInformation.prepaidTotalAmount,
                'prepaidTaxAmount': prepaidPaymentInformation.prepaidTaxAmount,
                'exchangeRate': Number(exchangeRate),
                'isDetrac': isDetrac,
                'detraccionPorc': detraccionPorc,
                'trasladoDate': trasladoDate,
                'isRetencion': isRete,
                'RetencionPorc': RetencionPorc,
                'isNC13': NC13
            };
        }

        function getPrepaidPayment(recordTypeValue, documentTypeCode, transactionId, currencySymbol) {

            if (recordTypeValue != 'CustInvc' || ['01', '03'].indexOf(documentTypeCode) < 0) return '';
            var searchType = 'customrecord_ns_ref_recod';
            var searchFilters = [['custrecord_ns_related_tx', 'anyof', transactionId]];
            var searchColumns = [
                search.createColumn({ name: "custrecord_ns_ref_amt", label: "montoPrepagado" }),
                search.createColumn({ name: "custrecord_ns_cod_tipo_documento", join: "custrecord_ns_document_type", label: "tipoDocumento" }),
                search.createColumn({ name: "custrecord_ns_ref_serie", label: "serieDocumento" }),
                search.createColumn({ name: "custrecord_ns_ref_number", label: "numeroDocumento" }),
                search.createColumn({ name: "custrecord_ns_ref_date", label: "fechaDocumento" }),
                search.createColumn({ name: "custrecord_ns_ref_tax_total", label: "TaxPrepagado" })
            ];
            var prepaidPaymentSearch = scriptLibrary.createSearch(searchType, searchFilters, searchColumns);
            var prepaidPaymentSearchResults = scriptLibrary.runSearch(prepaidPaymentSearch);
            var prepaidPaymentInformation = '', prepaidTotalAmount = 0, additionalDocument = '', prepaidTotalAmountsinTax = 0, prepaidTaxAmount = 0;
            if (prepaidPaymentSearchResults.length <= 0) return '';
            for (var i = 0; i < prepaidPaymentSearchResults.length; i++) {
                prepaidTotalAmount = Number(prepaidTotalAmount) + Number(prepaidPaymentSearchResults[i].montoPrepagado);
                prepaidTotalAmountsinTax = Number(prepaidTotalAmountsinTax) + Number(prepaidPaymentSearchResults[i].montoPrepagado) + Number(prepaidPaymentSearchResults[i].TaxPrepagado);
                prepaidTaxAmount = Number(prepaidTaxAmount) + Number(prepaidPaymentSearchResults[i].TaxPrepagado);
                prepaidPaymentInformation +=
                    '\n\t<cac:PrepaidPayment>' +
                    '\n\t\t<cbc:ID schemeID="Anticipo">01</cbc:ID>' +
                    //'\n\t\t<cbc:ID schemeID="' + prepaidPaymentSearchResults[i].tipoDocumento + '">' + prepaidPaymentSearchResults[i].serieDocumento + '-' + prepaidPaymentSearchResults[i].numeroDocumento + '</cbc:ID>' +
                    '\n\t\t<cbc:PaidAmount currencyID="' + currencySymbol + '">' + Number(prepaidPaymentSearchResults[i].montoPrepagado) + '</cbc:PaidAmount>' +
                    '\n\t\t<cbc:PaidDate>' + FormatoYYYYMMDD(prepaidPaymentSearchResults[i].fechaDocumento) + '</cbc:PaidDate>' +
                    '\n\t\t<cbc:InstructionID schemeID="6">-subsidiaryVAT-</cbc:InstructionID>' +
                    '\n\t</cac:PrepaidPayment>';

                additionalDocument +=
                    '\n\t<cac:AdditionalDocumentReference>' +
                    '\n\t\t<cbc:ID>' + prepaidPaymentSearchResults[i].serieDocumento + '-' + prepaidPaymentSearchResults[i].numeroDocumento + '</cbc:ID>' +
                    '\n\t\t<cbc:DocumentTypeCode>02</cbc:DocumentTypeCode>' +
                    //'\n\t\t<cbc:DocumentTypeCode>' + prepaidPaymentSearchResults[i].tipoDocumento + '</cbc:DocumentTypeCode>' +
                    '\n\t\t<cbc:DocumentStatusCode>01</cbc:DocumentStatusCode>' +
                    '\n\t\t<cac:IssuerParty>' +
                    '\n\t\t\t<cac:PartyIdentification>' +
                    '\n\t\t\t\t<cbc:ID schemeID="6">-subsidiaryVAT-</cbc:ID>' +
                    '\n\t\t\t</cac:PartyIdentification>' +
                    '\n\t\t</cac:IssuerParty>' +
                    '\n\t</cac:AdditionalDocumentReference>'
            }
            prepaidPaymentInformation +=
                '\n\t<cac:AllowanceCharge>' +
                '\n\t\t<cbc:ChargeIndicator>false</cbc:ChargeIndicator>' +
                '\n\t\t<cbc:AllowanceChargeReasonCode>04</cbc:AllowanceChargeReasonCode>' +
                '\n\t\t<cbc:MultiplierFactorNumeric>-factorPercent-</cbc:MultiplierFactorNumeric>' + //<!-- porcentaje de factura de Anticipo -->
                '\n\t\t<cbc:Amount currencyID="' + currencySymbol + '">' + number_format(prepaidTotalAmountsinTax, 2) + '</cbc:Amount>' +
                '\n\t\t<cbc:BaseAmount currencyID="' + currencySymbol + '">-totalValorVenta-</cbc:BaseAmount>' + // <!--El Monto base de descuento-- >
                '\n\t</cac:AllowanceCharge>';

            prepaidPaymentInformation =
                '\t<cbc:PrepaidAmount currencyID="' + currencySymbol + '">' + number_format(prepaidTotalAmount, 2) + '</cbc:PrepaidAmount>' +
                '\n\t</cac:LegalMonetaryTotal>' + prepaidPaymentInformation + additionalDocument;

            return { 'prepaidPaymentInformation': prepaidPaymentInformation, 'prepaidTotalAmount': prepaidTotalAmount , 'prepaidTaxAmount': prepaidTaxAmount };
        }

        function getOtherFields(headerFieldsObject, suiteFeaturesObject) {

            var subsidiaryLegalName = '', subsidiaryVAT = '', subsidiaryUbigeo = '', subsidiaryAddress1 = '', subsidiaryState = '', subsidiaryCity = '', subsidiaryAddress3 = '';
            var currentRecord = headerFieldsObject.currentRecord;
            if (suiteFeaturesObject.isSubsidiaryEnable) {
                var addressColumns = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
                    'address.state', 'address.city', 'address.address3', 'country',
                    'taxidnum', 'legalname'
                ];
                var subsidiaryAddressSearch = search.lookupFields({
                    type: 'subsidiary',
                    id: headerFieldsObject.subsidiaryId,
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

            if (suiteFeaturesObject.isSuiteTax) {
                subsidiaryVAT = currentRecord.getText('subsidiarytaxregnum');
                if (subsidiaryVAT) {
                    subsidiaryVAT = subsidiaryVAT.split(" ")[0];
                }
            }
            if (!subsidiaryVAT) scriptLibrary.throwError('Error', 'Es necesario completar el campo VAT REGISTRATION NO. en el formulario SUBSIDIARY o COMPANY INFORMATION');
            if (!subsidiaryUbigeo || !subsidiaryAddress1 || !subsidiaryState || !subsidiaryCity || !subsidiaryAddress3)
                scriptLibrary.throwError('Error', 'Es necesario completar todos los campos en el formulario de direccion desde SUBSIDIARY o COMPANY INFORMATION');

            var entityVAT = '-', entityLegalName = '', entityUbigeo = '', entityAddress1 = '', entityState = '', entityCity = '', entityAddress3 = '', entityDocType = '', destinationUbigeo = '', origenUbigeo = '', destinationAddress = '';
            var entityId = '';
            if (currentRecord.getValue('ordertype') != 'TrnfrOrd') {
                entityId = currentRecord.getValue('entity');
                if (currentRecord.getValue('custbody_ns_end_user_1')) {
                    entityId = currentRecord.getValue('custbody_ns_end_user_1');
                } else if (suiteFeaturesObject.isSuiteTax) {
                    entityVAT = currentRecord.getText('entitytaxregnum');
                }
            } else {
                if (currentRecord.getValue('custbody_ns_end_user_1')) {
                    entityId = currentRecord.getValue('custbody_ns_end_user_1');
                } else {
                    entityId = headerFieldsObject.subsidiaryId;
                }
            }
            if (currentRecord.getValue('ordertype') != 'TrnfrOrd') {
            if (entityId) {
                var entityColumn = suiteFeaturesObject.isSuiteTax ? ['defaulttaxreg'] : ['vatregnumber'];
                entityColumn.push('isperson', 'companyname', 'firstname', 'lastname', 'custentity_ns_cod_doc_type_iden');
                var entitySearch = search.lookupFields({
                    type: 'customer',
                    id: entityId,
                    columns: entityColumn
                });
                if (entityVAT == "-") {
                    entityVAT = suiteFeaturesObject.isSuiteTax ? entitySearch["defaulttaxreg"] : entitySearch["vatregnumber"];
                }
                entityLegalName = !entitySearch["isperson"] ? entitySearch["companyname"] : entitySearch["firstname"] + " " + entitySearch["lastname"];
                entityDocType = entitySearch["custentity_ns_cod_doc_type_iden"];
            }
            }

            var entityAdressColumns;
            /*if (headerFieldsObject.recordTypeValue == 'ItemShip') {
                var locationId = currentRecord.getValue('custbody_ns_pe_ubi_origen');
                var locationAddressObject = getLocationFields(locationId);
                entityUbigeo = locationAddressObject.locationUbigeo;
                entityAddress1 = locationAddressObject.locationAddress1;
            } else {*/
            if (headerFieldsObject.recordTypeValue == 'CustInvc' || headerFieldsObject.recordTypeValue == 'CustCred') {
                entityAdressColumns = ['billingAddress.custrecord_ns_pe_codubigeo', 'billingAddress.address1',
                    'billingAddress.state', 'billingAddress.city', 'billingAddress.address3', 'billingAddress.country',
                    'custbody_ns_ei_op_type.custrecord_ns_cod_fact','shippingAddress.address2'
                ]
            } else if (headerFieldsObject.recordTypeValue == 'ItemShip') {
                var locationId = currentRecord.getValue('custbody_ns_pe_ubi_origen');
                var locationAddressObject = getLocationFields(locationId);
                //destinationUbigeo = locationAddressObject.locationUbigeo;
                origenUbigeo = locationAddressObject.locationUbigeo;
                if (currentRecord.getValue('ordertype') != 'TrnfrOrd') {
                    entityAdressColumns = ['shippingAddress.custrecord_ns_pe_codubigeo', 'shippingAddress.address1',
                        'shippingAddress.state', 'shippingAddress.city', 'shippingAddress.address3', 'shippingAddress.country',
                        'custbody_ns_ei_op_type.custrecord_ns_cod_fact','shippingAddress.address2'
                    ]
                } else {
                    var destinationLocationId = currentRecord.getValue('transferlocation');
                    var destinationLocationAddressObject = getLocationFields(destinationLocationId);
                    destinationUbigeo = destinationLocationAddressObject.locationUbigeo;
                    destinationAddress = destinationLocationAddressObject.locationAddress1+' '+
                      destinationLocationAddressObject.locationAddress2+' '+
                      destinationLocationAddressObject.locationAddress3+' '+destinationLocationAddressObject.locationCity+' '+
                      destinationLocationAddressObject.locationState+' '+destinationUbigeo+' '+destinationLocationAddressObject.locationCountry;
                }
            }
            if (!destinationUbigeo && currentRecord.getValue('ordertype') != 'TrnfrOrd') {
                var busqAddressRece = search.create({
                    type: 'transaction',
                    columns: entityAdressColumns,
                    filters: [
                        ["internalid", "anyof", headerFieldsObject.transactionInternalId],
                        "AND",
                        ["mainline", "is", "T"]
                    ]
                });
                var resultAddress = busqAddressRece.run().getRange(0, 1);
                /*var tipoOperacion = xmlEnvio.split('tipoOperacion>')[1];
                if (tipoOperacion != null && tipoOperacion != '') {
                    tipoOperacion = tipoOperacion.substring(0, tipoOperacion.length - 2);
                }*/
                if (resultAddress) {
                    var row = resultAddress[0].columns;
                    entityUbigeo = resultAddress[0].getValue(row[0]);
                    entityAddress1 = resultAddress[0].getValue(row[1]);
                    entityState = resultAddress[0].getValue(row[2]);
                    entityCity = resultAddress[0].getValue(row[3]);
                    entityAddress3 = resultAddress[0].getValue(row[4]);
                    if(row[7] != null && row[7] != ''){
                      entityAddress2 = resultAddress[0].getValue(row[7]);
                    }else{
                      entityAddress2 = ''
                    }
                    
                    var tipoOperacion = resultAddress[0].getValue(row[5]);
                    destinationUbigeo = entityUbigeo;
                    destinationAddress = entityAddress1+' '+entityAddress2+' '+entityAddress3+' '+entityCity+' '+entityState+' '+entityUbigeo+' '+tipoOperacion;
                    //REC_CODIGO_PAIS = 'PE';

                    //TODO
                    /*
                    if (['0200', '0201', '0203', '0204', '0205', '0206', '0207', '0208'].indexOf(tipoOperacion) == -1 && !entityAddress1) {
                        mensajeError = "Check that the mandatory fields have been entered in the corresponding Customer's Address form and re-select the updated address from the 'Billing' tab in the transaction.";
                        doc_status = "Error";
                        catchError(mensajeError, doc_status);
                        return false;
                    } else if (['0200', '0201', '0203', '0204', '0205', '0206', '0207', '0208', ''].indexOf(tipoOperacion) != -1) {
                        entityUbigeo = '-';
                        entityAddress1 = resultAddress[0].getValue(row[1]);
                        entityState = '-';
                        entityCity = '-';
                        entityAddress3 = '-';
                    }
                    */
                }
                //}
            }


            return {
                'subsidiaryLegalName': subsidiaryLegalName,
                'subsidiaryVAT': subsidiaryVAT, //'20602874355'
                'subsidiaryUbigeo': subsidiaryUbigeo,
                'subsidiaryState': subsidiaryState,
                'subsidiaryCity': subsidiaryCity,
                'subsidiaryAddress3': subsidiaryAddress3,
                'subsidiaryAddress1': subsidiaryAddress1,
                'entityLegalName': entityLegalName,
                'entityVAT': entityVAT,
                'entityDocType': entityDocType,
                'entityUbigeo': entityUbigeo,
                'entityState': entityState,
                'entityCity': entityCity,
                'entityAddress3': entityAddress3,
                'entityAddress1': entityAddress1,
                'destinationUbigeo': destinationUbigeo,
                'origenUbigeo': origenUbigeo,
                'destinationAddress': destinationAddress
            };
        }

        function getLocationFields(locationId) {
            var locationAddressColumns = ['address.custrecord_ns_pe_codubigeo', 
                                          'address.address1', 'address.state', 
                                          'address.city', 'address.address3', 'address.country','address.address2'];
            var searchLocation = search.create({
                type: 'location',
                columns: locationAddressColumns,
                filters: [
                    ["internalid", "anyof", locationId]
                ]
            });
            var searchLocationObject = searchLocation.run().getRange(0, 1);
            var locationUbigeo = '', locationAddress1 = '', locationState = '', locationCity = '', 
              locationAddress3 = '',locationAddress2 = '', locationCountry = '';
            if (searchLocationObject) {
                var row = searchLocationObject[0].columns;
                locationUbigeo = searchLocationObject[0].getValue(row[0]);
                locationAddress1 = searchLocationObject[0].getValue(row[1]);
                locationState = searchLocationObject[0].getValue(row[2]);
                locationCity = searchLocationObject[0].getValue(row[3]);
                locationAddress3 = searchLocationObject[0].getValue(row[4]);
                locationCountry = searchLocationObject[0].getText(row[5])
            }
            
            return {
                'locationUbigeo': locationUbigeo,
                'locationState': locationState,
                'locationCity': locationCity,
                'locationAddress3': locationAddress3,
                'locationAddress1': locationAddress1,
                'locationAddress2': locationAddress2,
                'locationCountry': locationCountry
            }
        }

        function FormatoYYYYMMDD(_fecha) {

            var f = format.parse({
                value: _fecha,
                type: format.Type.DATE
            });
            var d = f.getDate();
            var m = f.getMonth() + 1;
            var y = f.getFullYear();
            m = m + '';
            if (m.length == 1) {
                m = '0' + m;
            }
            d = d + '';
            if (d.length == 1) {
                d = '0' + d;
            }
            var fechaOrden = y + '-' + m + '-' + d;

            return fechaOrden;
        }

        function number_format(num, dec) {
            if (num + '' != '') {
                if (Number(num) > 0) {
                    if (Number(dec) != 0) {
                        num = Number(parseFloat(Math.round(num * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec));
                    }
                    var comp = (num + '').split(".")[1];
                    if (comp != '' && comp != null) {
                        var length_dec = comp.length;
                        if (length_dec < 2) {
                            num = num + '0';
                        }
                    } else {
                        num += '.00';
                    }

                } else if (Number(num) == 0) {
                    num = '0.00';
                }
            }
            // TODO: Ver si cuando es 0 devuelve tal cual o ''
            return num;
        }

        return {
            send: send
        };
    });