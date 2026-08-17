/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 *@NModuleScope Public
 */
/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_EI_COMPROBANTE_RETENCION_STLT.js       	     ||
 ||                                                              ||
 ||  Version Date         Author        Remarks                  ||
 ||  2.0     Oct 12 2022  NuFocus    Use Script 2.0              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
var RECORD, RUNTIME, FILE, EMAIL, ENCODE, SEARCH, FORMAT, CONFIG, LOG, HTTP, HTTPS, RENDER, URL, REDIRECT, FORMAT, XML;

var URL_WS = "";
var USER = "";
var PASSWORD = "";
var COPIED_EMPLOYEE = "";
var FOLDER_ID = "";
var FECHA_EMIS = "";
var EMIS_CODIGO_UBIGEO = "";
var EMIS_DIRECCION = "";
var EMIS_PROVINCIA = "";
var EMIS_DEPARTAMENTO = "";
var EMIS_DISTRITO = "";
var EMIS_NAME = "";
var EMIS_RUC = '';
var PROV_CODIGO_UBIGEO = "";
var PROV_DIRECCION = "";
var PROV_PROVINCIA = "";
var PROV_DEPARTAMENTO = "";
var PROV_DISTRITO = "";
var REGIMEN_RETENCION = "";
var REGIMEN_TASA = "";
var RETENTION_ITEMS = "";
var NUMERO_DOC = '';
var TOTAL_RETENIDO = 0;
var TOTAL_A_PAGAR = 0;

var fileXML = new Array();
var idcontenido = new Array();
var id_printXML = '';
var TOKEN = '';
var TICKET = '';
var output1 = '';
var output2 = '';
var output3 = '';
var output4 = '';
var FileName = "";
var _xmlFileSignUrl = '';
var _pdfFileUrl = '';
var _xmlFileSunatUrl = '';
var output1 = '';
var output2 = '';
var output3 = '';
var exito = false;
var exito_pdf = false;
var emisSubsidiaryId = '';
var doc_status = '';
var mensajeError = '';
var documentTypeName = '';
var transactionId = '';
var transactionIdName = '';
var currentUser = '';
var emailUser = '';

define(["N/record", "N/runtime", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/log", "N/http", "N/https", "N/render", "N/url", "N/redirect", "N/xml"], runSuitelet);

function runSuitelet(record, runtime, file, email, encode, search, format, config, log, http, https, render, url, redirect, xml) {
    RECORD = record;
    RUNTIME = runtime;
    FILE = file;
    EMAIL = email;
    ENCODE = encode;
    SEARCH = search;
    FORMAT = format;
    CONFIG = config;
    LOG = log;
    HTTP = http;
    HTTPS = https;
    RENDER = render;
    URL = url;
    REDIRECT = redirect;
    XML = xml;
    var returnObj = {};
    returnObj.onRequest = execute;
    return returnObj;
}

function execute(context) {
    try {

        var method = context.request.method;
        scriptObj = RUNTIME.getCurrentScript();
        currentUser = RUNTIME.getCurrentUser().id;
        var subsidiaryFeature = RUNTIME.isFeatureInEffect({
            feature: "SUBSIDIARIES"
        });

        if (method == 'GET') {
            LOG.error("START", "START");
            transactionId = context.request.parameters.transactionId;
            var transactionDocumentTypeId = context.request.parameters.transactionDocumentTypeId;
            LOG.error('parameters', 'transactionId: ' + transactionId + ' - transactionDocumentTypeId: ' + transactionDocumentTypeId);

            var currentRecord = RECORD.load({
                type: 'customtransaction_ns_comp_ret',
                id: transactionId
            });

            var vendorRecord = RECORD.load({
                type: RECORD.Type.VENDOR,
                id: currentRecord.getValue('custbody_ns_lt_cr_prov')
            });

            if (currentUser == '' || currentUser == null) {
                mensajeError = "El usuario no existe o no es válido.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return true;
            }

            var recEmp = SEARCH.lookupFields({
                type: SEARCH.Type.EMPLOYEE,
                id: currentUser,
                columns: ['email']
            });
            if (recEmp.email == '' || recEmp.email == null) {
                mensajeError = "El usuario actual no tiene configurado una dirección de correo.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return true;
            }
            emailUser = recEmp.email;

            if (getTransactionFields(currentRecord, subsidiaryFeature)) {
                if (getEnableFeatures(emisSubsidiaryId)) {
                    getLineFields(transactionId);
                    var processedRendererString = renderFileToString(currentRecord, vendorRecord);
                    if (processedRendererString != "") {
                        createFiles(processedRendererString);
                        var resultAuthentication = WSAuthentication();
                        TOKEN = resultAuthentication;
                        var resultInvoicing = '';
                        if (TOKEN != '') {
                            resultInvoicing = WSInvoicing(processedRendererString);
                        }
                        logError(doc_status, mensajeError);
                        logStatus(doc_status);
                        sendMail(resultAuthentication, resultInvoicing, _xmlFileSignUrl, _xmlFileSunatUrl);
                        printPDFandXML();
                        var id = RECORD.submitFields({
                              type: 'customtransaction_ns_comp_ret',
                              id: transactionId,
                              values: {
                              custbody_ns_printed_xml_request: output1,
                              custbody_ns_printed_xml_response: _xmlFileSignUrl,
                              custbody_ns_printed_cdr_response: _xmlFileSunatUrl,
                              custbody_ns_printed_pdf: _pdfFileUrl
                              },
                          options: {
                               enableSourcing: false,
                               ignoreMandatoryFields : true
                              }
                        });
                        //currentRecord.setValue('custbody_ns_printed_xml_request', output1);
                        //currentRecord.setValue('custbody_ns_printed_xml_response', _xmlFileSignUrl);
                        //currentRecord.setValue('custbody_ns_printed_cdr_response', _xmlFileSunatUrl);
                        //currentRecord.setValue('custbody_ns_printed_pdf', _pdfFileUrl);
                        //currentRecord.save();
                    } else {
                        LOG.error("El contenido no se pudo renderizar completamente.")
                    }
                }
            }
        }
    } catch (e) {
        doc_status = 'Error';
        mensajeError = e.valueOf().toString();
        catchError(mensajeError, doc_status);
        exito = false;
    }
    LOG.error("context.response.write", exito.toString());
    context.response.write(exito.toString());
}

function replaceTags(renderText) {
    var rendererXML = '<SignOnLineRetentionCmd' +
        ' declare-sunat="0" declare-direct-sunat="1" publish="1" output="PDF">' +
        '<parameter value="' + EMIS_RUC + '" name="idEmisor" />' +
        '<parameter value="20" name="tipoDocumento" />';
    renderText = renderText.replace(/<br\s*[\/]?>/gi, " ");
    renderText = renderText.split('XML>')[1];
    renderText = renderText.substring(0, renderText.length - 2);
    renderText = renderText.replace(/-FECHA_EMIS-/gi, FECHA_EMIS);
    renderText = renderText.replace("-EMIS_CODIGO_UBIGEO-", EMIS_CODIGO_UBIGEO);
    renderText = renderText.replace("-EMIS_DIRECCION-", EMIS_DIRECCION);
    renderText = renderText.replace("-EMIS_PROVINCIA-", EMIS_PROVINCIA);
    renderText = renderText.replace("-EMIS_DEPARTAMENTO-", EMIS_DEPARTAMENTO);
    renderText = renderText.replace("-EMIS_DISTRITO-", EMIS_DISTRITO);
    renderText = renderText.replace("-EMIS_NAME-", EMIS_NAME);
    renderText = renderText.replace("-PROV_CODIGO_UBIGEO-", PROV_CODIGO_UBIGEO);
    renderText = renderText.replace("-PROV_DIRECCION-", PROV_DIRECCION);
    renderText = renderText.replace("-PROV_PROVINCIA-", PROV_PROVINCIA);
    renderText = renderText.replace("-PROV_DEPARTAMENTO-", PROV_DEPARTAMENTO);
    renderText = renderText.replace("-PROV_DISTRITO-", PROV_DISTRITO);
    renderText = renderText.replace("-REGIMEN_RETENCION-", REGIMEN_RETENCION);
    renderText = renderText.replace("-REGIMEN_TASA-", REGIMEN_TASA);
    renderText = renderText.replace("-TOTAL_RETENIDO-", number_format(TOTAL_RETENIDO, 2));
    renderText = renderText.replace("-TOTAL_A_PAGAR-", number_format(TOTAL_A_PAGAR, 2));
    renderText = renderText.replace("<facturasRelacionadas/>", RETENTION_ITEMS);
    rendererXML += renderText;
    rendererXML += '</SignOnLineRetentionCmd>';
    removeDiacritics(rendererXML);

    return rendererXML;
}

function getLineFields(transactionId) {

    var relatedInvoicesFields = ['custrecord_ptly_letra_pp_bill_relac_seri', 'custrecord_ptly_letra_pp_bill_relac_nro',
        'custrecord_ptly_letra_pp_bill_relac_fech', 'custrecord_ptly_letra_pp_bill_relac_cdoc', 'custrecord_ptly_letra_pp_bill_relac_mo',
        'custrecord_ptly_letra_pp_bill_relac_date', 'custrecord_ptly_letra_pp_bill_relac_mr', 'custrecord_ptly_letra_pp_bill_relac_mp',
        'custrecord_ptly_letra_pp_bill_relac_l_pp.exchangerate', 'custrecord_ptly_letra_pp_bill_relac_l_pp.currency',
        'custrecord_ptly_letra_pp_bill_relac_bill','custrecord_ptly_letra_pp_bill_relac_bill.totalamount','custrecord_ptly_letra_pp_bill_relac_bill.exchangerate','custrecord_ptly_letra_pp_bill_relac_bill.trandate']
    var retentionItemSearch = SEARCH.create({
        type: 'customrecord_ptly_letra_pp_bill_relac',
        columns: relatedInvoicesFields,
        filters: [
            ["custrecord_ptly_letra_pp_bill_relac_l_pp", "anyof", transactionId],
            "AND",
            ["formulatext: {custrecord_ptly_letra_pp_bill_relac_l_pp.line}", "is", "0"],
            "AND",
            ["formulatext: {custrecord_ptly_letra_pp_bill_relac_bill.line}", "is", "0"],
            "AND",
            ["custrecord_ptly_letra_pp_bill_relac_mr", "GREATERTHAN", "0.00"]
        ]
    });
    var retentionItemResult = retentionItemSearch.run().getRange(0, 1000);
    log.error("retentionItemResult", retentionItemResult)
    if (retentionItemResult != null && retentionItemResult.length != 0) {
        var row = retentionItemResult[0].columns;
        var relaciones = []
        for (var i = 0; i < retentionItemResult.length; i++) {
            var auxRow = retentionItemResult[i].columns;
            var DOC_REL_SERIE = retentionItemResult[i].getValue(auxRow[0]);
            var DOC_REL_NUMERO = retentionItemResult[i].getValue(auxRow[1]);
            var DOC_REL_FECHA = retentionItemResult[i].getValue(auxRow[2]) == "" ? "" : FormatoYYYYMMDD(retentionItemResult[i].getValue(auxRow[2]));
            var DOC_REL_CODIGO_DOC = retentionItemResult[i].getValue(auxRow[3]);
            //var DOC_REL_MONTO = retentionItemResult[i].getValue(auxRow[4]);
            var MONTO_REL = retentionItemResult[i].getValue(auxRow[11]);
            var EXRATE_REL = retentionItemResult[i].getValue(auxRow[12]);
          //var DOC_REL_MONTO = number_format(Number(MONTO_REL)/Number(EXRATE_REL), 2)
          //INICIO Añade Validacion cuando Factura esta en 0 por aplicacion de Anticipo o Liquidacion
           var DOC_REL_MONTO = '';
           var DOC_REL_MONTO_OTRO = retentionItemResult[i].getValue(auxRow[4]);
           log.error("MONTO_REL", Number(MONTO_REL))
           if (Number(MONTO_REL)== 0){
             DOC_REL_MONTO = DOC_REL_MONTO_OTRO;
           } else{
             DOC_REL_MONTO = number_format(Number(MONTO_REL)/Number(EXRATE_REL), 2);
           }
           log.error("DOC_REL_MONTO", DOC_REL_MONTO)
          //FIN Añade Validacion cuando Factura esta en 0 por aplicacion de Anticipo o Liquidacion
            
            //var DOC_FECHA_EMISION_PAGO = retentionItemResult[i].getValue(auxRow[5]) == "" ? "" : FormatoYYYYMMDD(retentionItemResult[i].getValue(auxRow[5]));
            var DOC_FECHA_EMISION_PAGO = retentionItemResult[i].getValue(auxRow[13]) == "" ? "" : FormatoYYYYMMDD(retentionItemResult[i].getValue(auxRow[13]));
            var FECHA_PAGO = retentionItemResult[i].getValue(auxRow[2]) == "" ? "" : FormatoYYYYMMDD(retentionItemResult[i].getValue(auxRow[2]));
            var MONTO_RETENIDO = retentionItemResult[i].getValue(auxRow[6]);
            var MONTO_A_PAGAR = retentionItemResult[i].getValue(auxRow[7]);
            var MONTO_SINRET = number_format(Number(MONTO_RETENIDO) + Number(MONTO_A_PAGAR), 2);
            var TIPO_CAMBIO = retentionItemResult[i].getValue(auxRow[8]);
            MONTO_A_PAGAR = number_format(MONTO_A_PAGAR * TIPO_CAMBIO, 2);
            MONTO_RETENIDO = number_format(MONTO_RETENIDO * TIPO_CAMBIO, 2);
            var MONEDA_PAGO = retentionItemResult[i].getText(auxRow[9]);
            //log.error("MONEDA_PAGO", MONEDA_PAGO)
            if (MONEDA_PAGO == 'Soles') {
                MONEDA_PAGO = 'PEN'
            } else {
                MONEDA_PAGO = 'USD'
            }
            var IMP_PAG_RETE = number_format(Number(MONTO_RETENIDO) + Number(MONTO_A_PAGAR), 2);
            var RETENTION_ADIC = '';
            if (MONEDA_PAGO != 'PEN') {
                RETENTION_ADIC = '\n\t<monedaReferenciaTipoCambio>' + MONEDA_PAGO + '</monedaReferenciaTipoCambio>' +
                    '\n\t<monedaObjetivoTasaCambio>PEN</monedaObjetivoTasaCambio>' +
                    '\n\t<factorTipoCambioMoneda>' + TIPO_CAMBIO + '</factorTipoCambioMoneda>' +
                    '\n\t<fechaCambio>' + DOC_REL_FECHA + '</fechaCambio>';
            }
            //log.error("RETENTION_ADIC", RETENTION_ADIC);
            var relatedBill = retentionItemResult[i].getValue(auxRow[10]);
            log.error("relatedBill", relatedBill);
            var associatedPaymentCountSearch = createAndRunSearch("customrecord_ptly_letra_pp_bill_relac",
            [["custrecord_ptly_letra_pp_bill_relac_bill", "anyof", relatedBill],"AND",["formulatext: {custrecord_ptly_letra_pp_bill_relac_l_pp.type}", "is", "Comprobante de Retencion"]],
            [SEARCH.createColumn({ name: "internalid", summary: "COUNT" })]);
           log.error("associatedPaymentCountSearch", associatedPaymentCountSearch)
           var row = associatedPaymentCountSearch[0].columns;
            var contadorpagos = associatedPaymentCountSearch[0].getValue(row[0]);
            log.error("contadorpagos", contadorpagos)
            //RETENTION_ITEMS += i != 0 ? '\n' : '';
            if(relaciones.length == 0){
              relaciones.push({
                index:  Number(i + 1),
                docRela: DOC_REL_SERIE + '-' + DOC_REL_NUMERO,
                fechaEmi: DOC_FECHA_EMISION_PAGO,
                tipoDoc: DOC_REL_CODIGO_DOC,
                importeTotal: DOC_REL_MONTO,
                tipoMonedaDoc: MONEDA_PAGO,
                fechaPago: FECHA_EMIS,
                numeroPago: contadorpagos,
                importePagoSinRetencion: MONTO_SINRET,
                monedaPago: MONEDA_PAGO,
                importeRetenido: MONTO_RETENIDO,
                fechaRetencion: DOC_REL_FECHA,
                importeTotalPagarNeto: MONTO_A_PAGAR,
                retencionAdic: RETENTION_ADIC
              })
            }else{
              var docuRelacio = DOC_REL_SERIE + '-' + DOC_REL_NUMERO
              log.error('docuRela', docuRelacio)
              var item =  relaciones.find(function(item) {
                  return item.docRela === docuRelacio;
              })
              log.error('item',item)
              if(item != '' && item != null){
                var index = relaciones.findIndex(function(item) {
                    return item.docRela === docuRelacio;
                });
                relaciones[index].importePagoSinRetencion = Number(relaciones[index].importePagoSinRetencion) + Number(MONTO_SINRET)
                relaciones[index].importeRetenido = Number(relaciones[index].importeRetenido) + Number(MONTO_RETENIDO)
                relaciones[index].importeTotalPagarNeto = Number(relaciones[index].importeTotalPagarNeto) + Number(MONTO_A_PAGAR)
              }else{
                relaciones.push({
                  index:  Number(i + 1),
                  docRela: DOC_REL_SERIE + '-' + DOC_REL_NUMERO,
                  fechaEmi: DOC_FECHA_EMISION_PAGO,
                  tipoDoc: DOC_REL_CODIGO_DOC,
                  importeTotal: DOC_REL_MONTO,
                  tipoMonedaDoc: MONEDA_PAGO,
                  fechaPago: FECHA_EMIS,
                  numeroPago: contadorpagos,
                  importePagoSinRetencion: MONTO_SINRET,
                  monedaPago: MONEDA_PAGO,
                  importeRetenido: MONTO_RETENIDO,
                  fechaRetencion: DOC_REL_FECHA,
                  importeTotalPagarNeto: MONTO_A_PAGAR,
                  retencionAdic: RETENTION_ADIC
                })
              }
            }
            log.error('relaciones',relaciones)
            /*RETENTION_ITEMS += '<RetencionItem>' +
                '\n\t<numeroOrdenItem>' + Number(i + 1) + '</numeroOrdenItem>' +
                '\n\t<numeroDocumentoRelacionado>' + DOC_REL_SERIE + '-' + DOC_REL_NUMERO + '</numeroDocumentoRelacionado>' +
                '\n\t<fechaEmisionDocumentoRelacionado>' + DOC_FECHA_EMISION_PAGO + '</fechaEmisionDocumentoRelacionado>' +
                '\n\t<tipoDocumentoRelacionado>' + DOC_REL_CODIGO_DOC + '</tipoDocumentoRelacionado>' +
                '\n\t<importeTotalDocumentoRelacionado>' + DOC_REL_MONTO + '</importeTotalDocumentoRelacionado>' +
                '\n\t<tipoMonedaDocumentoRelacionado>' + MONEDA_PAGO + '</tipoMonedaDocumentoRelacionado>' +
                '\n\t<fechaPago>' + FECHA_EMIS + '</fechaPago>' +
                '\n\t<numeroPago>' + contadorpagos + '</numeroPago>' +
                //'\n\t<importePagoSinRetencion>' + DOC_REL_MONTO + '</importePagoSinRetencion>' +
                '\n\t<importePagoSinRetencion>' + MONTO_SINRET + '</importePagoSinRetencion>' +
                '\n\t<monedaPago>' + MONEDA_PAGO + '</monedaPago>' +
                '\n\t<importeRetenido>' + MONTO_RETENIDO + '</importeRetenido>' +
                '\n\t<monedaImporteRetenido>PEN</monedaImporteRetenido>' +
                '\n\t<fechaRetencion>' + DOC_REL_FECHA + '</fechaRetencion>' +
                '\n\t<importeTotalPagarNeto>' + MONTO_A_PAGAR + '</importeTotalPagarNeto>' +
                '\n\t<monedaMontoNetoPagado>PEN</monedaMontoNetoPagado>'
                + RETENTION_ADIC +
                '\n</RetencionItem>';*/
            TOTAL_RETENIDO += Number(MONTO_RETENIDO);
            TOTAL_A_PAGAR += Number(MONTO_A_PAGAR)
            //log.error("RETENTION_ITEMS", RETENTION_ITEMS)
        }
        for (var i=0; i < relaciones.length; i++){
          RETENTION_ITEMS += i != 0 ? '\n' : '';
          RETENTION_ITEMS += '<RetencionItem>' +
                '\n\t<numeroOrdenItem>' + relaciones[i].index + '</numeroOrdenItem>' +
                '\n\t<numeroDocumentoRelacionado>' + relaciones[i].docRela + '</numeroDocumentoRelacionado>' +
                '\n\t<fechaEmisionDocumentoRelacionado>' + relaciones[i].fechaEmi + '</fechaEmisionDocumentoRelacionado>' +
                '\n\t<tipoDocumentoRelacionado>' + relaciones[i].tipoDoc + '</tipoDocumentoRelacionado>' +
                '\n\t<importeTotalDocumentoRelacionado>' + relaciones[i].importeTotal + '</importeTotalDocumentoRelacionado>' +
                '\n\t<tipoMonedaDocumentoRelacionado>' + relaciones[i].tipoMonedaDoc + '</tipoMonedaDocumentoRelacionado>' +
                '\n\t<fechaPago>' + relaciones[i].fechaPago + '</fechaPago>' +
                '\n\t<numeroPago>' + relaciones[i].numeroPago + '</numeroPago>' +
                //'\n\t<importePagoSinRetencion>' + DOC_REL_MONTO + '</importePagoSinRetencion>' +
                '\n\t<importePagoSinRetencion>' + relaciones[i].importePagoSinRetencion + '</importePagoSinRetencion>' +
                '\n\t<monedaPago>' + relaciones[i].monedaPago + '</monedaPago>' +
                '\n\t<importeRetenido>' + relaciones[i].importeRetenido + '</importeRetenido>' +
                '\n\t<monedaImporteRetenido>PEN</monedaImporteRetenido>' +
                '\n\t<fechaRetencion>' + relaciones[i].fechaRetencion + '</fechaRetencion>' +
                '\n\t<importeTotalPagarNeto>' + relaciones[i].importeTotalPagarNeto + '</importeTotalPagarNeto>' +
                '\n\t<monedaMontoNetoPagado>PEN</monedaMontoNetoPagado>'
                + relaciones[i].retencionAdic +
                '\n</RetencionItem>';
        }
    }
}

function createAndRunSearch(searchType, searchFilters, searchColumns) {
    const searchObj = SEARCH.create({
        type: searchType,
        filters: searchFilters,
        columns: searchColumns
    });
    const searchResult = searchObj.run().getRange(0, 1);

    return searchResult;
}

function getEnableFeatures(emisSubsidiaryId) {

    var busqEnabFeat = SEARCH.create({
        type: 'customrecord_ns_ei_pe_enab_feat',
        columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy',
            'custrecord_ns_ei_pe_folder_id', 'custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_user_bz', 'custrecord_ns_ei_pe_password_bz'],
        filters: [
            ['custrecord_ns_ei_pe_subsidiary', 'anyof', emisSubsidiaryId]
        ]
    });
    var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);

    if (resultEnabFeat != null && resultEnabFeat.length != 0) {
        var row = resultEnabFeat[0].columns;
        URL_WS = resultEnabFeat[0].getValue(row[5]);
        USER = resultEnabFeat[0].getValue(row[6]);
        PASSWORD = resultEnabFeat[0].getValue(row[7]);
        COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[3]);
        FOLDER_ID = resultEnabFeat[0].getValue(row[4]);

        if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '' || FOLDER_ID == null || FOLDER_ID == '') {
            mensajeError = "Los campos 'NS EI PE URL WS' o 'NS EI PE User' o 'NS EI PE Password' o 'NS EI PE Folder ID' en 'NS EI PE Enable Features' están vacíos.";
            doc_status = "Error";
            catchError(mensajeError, doc_status);
            return false;
        } else {
            return true;
        }
    } else {
        mensajeError = "El record 'NS EI PE Enable Features' no ha sido configurado para la actual subsidiaria.";
        doc_status = "Error";
        catchError(mensajeError, doc_status);
        return false;
    }
}

function getTransactionFields(currentRecord, subsidiaryFeature) {

    NUMERO_DOC = currentRecord.getValue('custbody_ns_lt_serie_doc') + '-' + currentRecord.getValue('custbody_ns_lt_num_doc');
    documentTypeName = currentRecord.getText('custbody_ns_lt_tip_doc');
    transactionIdName = currentRecord.getText('tranid');
    FECHA_EMIS = FormatoYYYYMMDD(currentRecord.getValue('trandate'));
    emisSubsidiaryId = currentRecord.getValue('subsidiary');
    if (subsidiaryFeature) {
        if(__isSuiteTaxEnabled){
          var addressValues = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
            'address.state', 'address.city', 'address.address3', 'taxregistrationnumber', 'legalname'];
        }else{
          var addressValues = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
            'address.state', 'address.city', 'address.address3', 'taxidnum', 'legalname'];
        }
        var emisAddressSearch = SEARCH.lookupFields({
            type: 'subsidiary',
            id: emisSubsidiaryId,
            columns: addressValues
        });
        EMIS_NAME = emisAddressSearch["legalname"];
        if(__isSuiteTaxEnabled){
          EMIS_RUC = emisAddressSearch["taxregistrationnumber"];
        }else{
          EMIS_RUC = emisAddressSearch["taxidnum"];
        }
        EMIS_CODIGO_UBIGEO = emisAddressSearch["address.custrecord_ns_pe_codubigeo"];
        EMIS_DIRECCION = emisAddressSearch["address.address1"];
        EMIS_DEPARTAMENTO = emisAddressSearch["address.state"];
        EMIS_PROVINCIA = emisAddressSearch["address.city"];
        EMIS_DISTRITO = emisAddressSearch["address.address3"];
    } else {
        var configCompany = CONFIG.load({
            type: config.Type.COMPANY_INFORMATION
        });
        EMIS_NAME = configCompany.getValue('legalname');
        EMIS_RUC = configCompany.getValue('employerid');
        var addressInformation = configCompany.getSubrecord({
            fieldId: 'mainaddress'
        })
        EMIS_CODIGO_UBIGEO = addressInformation.getValue('custrecord_ns_pe_codubigeo');
        EMIS_DIRECCION = addressInformation.getValue('addr1');
        EMIS_DEPARTAMENTO = addressInformation.getValue('state');
        EMIS_PROVINCIA = addressInformation.getValue('city');
        EMIS_DISTRITO = addressInformation.getValue('addr3');
    }

    if (EMIS_NAME == null || EMIS_NAME == '') {
        mensajeError = "El valor del nombre de la subsidiaria o empresa no se ha completado.";
        doc_status = "Error";
        catchError(mensajeError, doc_status);
        return false;
    }

    if (EMIS_RUC == null || EMIS_RUC == '') {
        mensajeError = "El valor del de la subsidiaria o empresa no se ha completado.";
        doc_status = "Error";
        catchError(mensajeError, doc_status);
        return false;
    }

    if (EMIS_CODIGO_UBIGEO == '' || EMIS_CODIGO_UBIGEO == null || EMIS_DIRECCION == '' || EMIS_DIRECCION == null ||
        EMIS_DEPARTAMENTO == '' || EMIS_DEPARTAMENTO == null || EMIS_PROVINCIA == '' || EMIS_PROVINCIA == null ||
        EMIS_DISTRITO == '' || EMIS_DISTRITO == null) {
        mensajeError = "Compruebe que se han introducido los campos obligatorios en el formulario de Dirección de la subsidiaria o empresa correspondiente.";
        doc_status = "Error";
        catchError(mensajeError, doc_status);
        return false;
    }

    var provAddressValues = ['billingAddress.custrecord_ns_pe_codubigeo', 'billingAddress.address1',
        'billingAddress.state', 'billingAddress.city', 'billingAddress.address3']
    //TODO: Probar con dos direcciones asociadas a un mismo vendor.
    var provAddressSearch = SEARCH.create({
        type: 'vendor',
        columns: provAddressValues,
        filters: [
            ["internalid", "anyof", currentRecord.getValue('custbody_ns_lt_cr_prov')]
        ]
    });
    var provAddressResult = provAddressSearch.run().getRange(0, 1);
    if (provAddressResult != null && provAddressResult.length != 0) {
        var row = provAddressResult[0].columns;
        PROV_CODIGO_UBIGEO = provAddressResult[0].getValue(row[0]);
        PROV_DIRECCION = provAddressResult[0].getValue(row[1]);
        PROV_DEPARTAMENTO = provAddressResult[0].getValue(row[2]);
        PROV_PROVINCIA = provAddressResult[0].getValue(row[3]);
        PROV_DISTRITO = provAddressResult[0].getValue(row[4]);
    }

    var withholdingSearch = SEARCH.create({
        type: 'customrecord_ns_pe_wht',
        columns: ['custrecord_ns_reg_wht', 'custrecord148'],
        filters: [
            ["custrecord_ns_doc_typ_wht", "anyof", currentRecord.getValue('custbody_ns_lt_tip_doc')]
        ]
    });
    var withholdingResult = withholdingSearch.run().getRange(0, 1);
    if (withholdingResult != null && withholdingResult.length != 0) {
        var rowWht = withholdingResult[0].columns;
        REGIMEN_RETENCION = withholdingResult[0].getValue(rowWht[0]);
        REGIMEN_TASA = parseFloat(withholdingResult[0].getValue(rowWht[1]));
    }

    id_printXML = currentRecord.getValue('custbody_ns_printed_xml_request');
    if (id_printXML != '' && id_printXML != null) {
        id_printXML = id_printXML.split('&idcontenido=')[1];
    }

    return true;
}

function __isSuiteTaxEnabled() {

    var isEnabled = runtime.isFeatureInEffect({ feature: 'tax_overhauling' })

    return isEnabled == 'T' || isEnabled == true ? true : false

}

function renderFileToString(currentRecord, vendorRecord) {
    var rendererXML = "";
    try {
        var renderer = RENDER.create();
        var xmlTemplate = FILE.load({
            id: "./NS_EI_PE_BZ_Comprobante_Retencion_v1.xml"
        });
        var templateContent = xmlTemplate.getContents();
        renderer.templateContent = templateContent;
        renderer.addRecord('transaction', currentRecord);
        renderer.addRecord('vendor', vendorRecord);
        var rendererText = renderer.renderAsString();

        if (rendererText != "") rendererXML = replaceTags(rendererText);

        LOG.error("rendererText", rendererText);
        /*if (rendererText != "") {
            var rendererText = replaceTags(rendererText);
            EMAIL.send({
                author: 96014,
                recipients: '11200158@unmsm.edu.pe',
                subject: 'subject4',
                body: rendererText
            });
            rendererXML = XML.Parser.fromString({
                text: rendererText
            });
        }*/
    } catch (e) {
        LOG.error('Error', '[renderFileToString] ' + e);
    }

    return rendererXML;
}

function FormatoYYYYMMDD(date) {

    var fullDate = FORMAT.parse({
        value: date,
        type: FORMAT.Type.DATE
    });
    var day = fullDate.getDate();
    var month = fullDate.getMonth() + 1;
    var year = fullDate.getFullYear();
    month = month + '';
    if (month.length == 1) {
        month = '0' + month;
    }
    day = day + '';
    if (day.length == 1) {
        day = '0' + day;
    }

    var formattedDate = year + '-' + month + '-' + day;

    return formattedDate;
}

function removeDiacritics(str) {

    var defaultDiacriticsRemovalMap = [
        { 'base': '&#38;', 'letters': /&/g },
        { 'base': '&#162;', 'letters': /¢/g },
        { 'base': '&#163;', 'letters': /£/g },
        { 'base': '&#164;', 'letters': /¤/g },
        { 'base': '&#165;', 'letters': /¥/g },
        { 'base': '&#166;', 'letters': /¦/g },
        { 'base': '&#167;', 'letters': /§/g },
        { 'base': '&#168;', 'letters': /¨/g },
        { 'base': '&#169;', 'letters': /©/g },
        { 'base': '&#170;', 'letters': /ª/g },
        { 'base': '&#171;', 'letters': /«/g },
        { 'base': '&#172;', 'letters': /¬/g },
        { 'base': '&#174;', 'letters': /®/g },
        { 'base': '&#175;', 'letters': /¯/g },
        { 'base': '&#176;', 'letters': /°/g },
        { 'base': '&#177;', 'letters': /±/g },
        { 'base': '&#178;', 'letters': /²/g },
        { 'base': '&#179;', 'letters': /³/g },
        { 'base': '&#180;', 'letters': /´/g },
        { 'base': '&#181;', 'letters': /µ/g },
        { 'base': '&#182;', 'letters': /¶/g },
        { 'base': '&#183;', 'letters': /·/g },
        { 'base': '&#184;', 'letters': /¸/g },
        { 'base': '&#185;', 'letters': /¹/g },
        { 'base': '&#186;', 'letters': /º/g },
        { 'base': '&#187;', 'letters': /»/g },
        { 'base': '&#188;', 'letters': /¼/g },
        { 'base': '&#64;', 'letters': /@/g },
        { 'base': '&#189;', 'letters': /½/g },
        { 'base': '&#190;', 'letters': /¾/g },
        { 'base': '&#191;', 'letters': /¿/g },
        { 'base': '&#209;', 'letters': /Ñ/g },
        { 'base': '&#192;', 'letters': /À/g },
        { 'base': '&#193;', 'letters': /Á/g },
        { 'base': '&#194;', 'letters': /Â/g },
        { 'base': '&#195;', 'letters': /Ã/g },
        { 'base': '&#196;', 'letters': /Ä/g },
        { 'base': '&#197;', 'letters': /Å/g },
        { 'base': '&#198;', 'letters': /Æ/g },
        { 'base': '&#199;', 'letters': /Ç/g },
        { 'base': '&#200;', 'letters': /È/g },
        { 'base': '&#201;', 'letters': /É/g },
        { 'base': '&#202;', 'letters': /Ê/g },
        { 'base': '&#203;', 'letters': /Ë/g },
        { 'base': '&#204;', 'letters': /Ì/g },
        { 'base': '&#205;', 'letters': /Í/g },
        { 'base': '&#206;', 'letters': /Î/g },
        { 'base': '&#207;', 'letters': /Ï/g },
        { 'base': '&#208;', 'letters': /Ð/g },
        { 'base': '&#209;', 'letters': /Ñ/g },
        { 'base': '&#210;', 'letters': /Ò/g },
        { 'base': '&#211;', 'letters': /Ó/g },
        { 'base': '&#212;', 'letters': /Ô/g },
        { 'base': '&#213;', 'letters': /Õ/g },
        { 'base': '&#214;', 'letters': /Ö/g },
        { 'base': '&#215;', 'letters': /×/g },
        { 'base': '&#216;', 'letters': /Ø/g },
        { 'base': '&#217;', 'letters': /Ù/g },
        { 'base': '&#218;', 'letters': /Ú/g },
        { 'base': '&#219;', 'letters': /Û/g },
        { 'base': '&#220;', 'letters': /Ü/g },
        { 'base': '&#221;', 'letters': /Ý/g },
        { 'base': '&#222;', 'letters': /Þ/g },
        { 'base': '&#223;', 'letters': /ß/g },
        { 'base': '&#224;', 'letters': /à/g },
        { 'base': '&#225;', 'letters': /á/g },
        { 'base': '&#226;', 'letters': /â/g },
        { 'base': '&#227;', 'letters': /ã/g },
        { 'base': '&#228;', 'letters': /ä/g },
        { 'base': '&#229;', 'letters': /å/g },
        { 'base': '&#230;', 'letters': /æ/g },
        { 'base': '&#231;', 'letters': /ç/g },
        { 'base': '&#232;', 'letters': /è/g },
        { 'base': '&#233;', 'letters': /é/g },
        { 'base': '&#234;', 'letters': /ê/g },
        { 'base': '&#235;', 'letters': /ë/g },
        { 'base': '&#236;', 'letters': /ì/g },
        { 'base': '&#237;', 'letters': /í/g },
        { 'base': '&#238;', 'letters': /î/g },
        { 'base': '&#239;', 'letters': /ï/g },
        { 'base': '&#240;', 'letters': /ð/g },
        { 'base': '&#241;', 'letters': /ñ/g },
        { 'base': '&#242;', 'letters': /ò/g },
        { 'base': '&#243;', 'letters': /ó/g },
        { 'base': '&#244;', 'letters': /ô/g },
        { 'base': '&#245;', 'letters': /õ/g },
        { 'base': '&#246;', 'letters': /ö/g },
        { 'base': '&#247;', 'letters': /÷/g },
        { 'base': '&#248;', 'letters': /ø/g },
        { 'base': '&#249;', 'letters': /ù/g },
        { 'base': '&#250;', 'letters': /ú/g },
        { 'base': '&#251;', 'letters': /û/g },
        { 'base': '&#252;', 'letters': /ü/g },
        { 'base': '&#253;', 'letters': /ý/g },
        { 'base': '&#254;', 'letters': /þ/g },
        { 'base': '&#255;', 'letters': /ÿ/g },
        { 'base': '&#8215;', 'letters': /‗/g },
        { 'base': '&#8216;', 'letters': /‘/g },
        { 'base': '&#8217;', 'letters': /’/g },
        { 'base': '&#8218;', 'letters': /‚/g },
        { 'base': '&#8219;', 'letters': /‛/g },
        { 'base': '&#8222;', 'letters': /„/g },
        { 'base': '&#8224;', 'letters': /†/g },
        { 'base': '&#8225;', 'letters': /‡/g },
        { 'base': '&#8226;', 'letters': /•/g },
        { 'base': '&#8230', 'letters': /…/g },
        { 'base': '&#8240;', 'letters': /‰/g },
        { 'base': '&#8242;', 'letters': /′/g },
        { 'base': '&#8243;', 'letters': /″/g },
        { 'base': '&#8252;', 'letters': /‼/g },
        { 'base': '&#8254;', 'letters': /‾/g },
        { 'base': '&#8260;', 'letters': /⁄/g },
    ];

    for (var i = 0; i < defaultDiacriticsRemovalMap.length; i++) {
        str = str.replace(defaultDiacriticsRemovalMap[i].letters, defaultDiacriticsRemovalMap[i].base);
    }

    return str;
}

function createFiles(content) {

    FileName = EMIS_RUC + '-20-' + NUMERO_DOC;
    LOG.error("FileName", FileName);
    if (content != null && content != '') {
        if (id_printXML == null || id_printXML == '') {
            fileXML[0] = FILE.create({
                name: FileName + '.xml',
                fileType: FILE.Type.XMLDOC,
                contents: content
            });
            //fileXML[0] = content;
            fileXML[0].folder = FOLDER_ID;
            idcontenido[0] = fileXML[0].save();
        } else {
            fileXML[0] = FILE.load({
                id: Number(id_printXML)
            });
            var namePrintXML = fileXML[0].name;
            contentPrintXML = fileXML[0].getContents();
            idcontenido[0] = fileXML[0].save();
            if (contentPrintXML != content) {
                fileXML[0] = FILE.create({
                    name: namePrintXML,
                    fileType: FILE.Type.XMLDOC,
                    contents: content,
                    folder: FOLDER_ID
                });
                idcontenido[0] = fileXML[0].save()
            }

            if (namePrintXML != FileName + '.xml') {
                fileXML[0] = FILE.load({
                    id: idcontenido[0]
                });
                fileXML[0].name = FileName + '.xml';
                idcontenido[0] = fileXML[0].save();
            }
        }
    }
}

function WSAuthentication() {

    var InputString = USER + ':' + PASSWORD;
    var _token = CodificarXML(InputString);
    _token = 'Basic ' + _token;

    return _token;
}

function CodificarXML(stringInput) {

    var hexEncodedString = ENCODE.convert({
        string: stringInput,
        inputEncoding: ENCODE.Encoding.UTF_8,
        outputEncoding: ENCODE.Encoding.BASE_64
    });

    return hexEncodedString;
}

function WSInvoicing(processedRendererString) {

    var _url = URL_WS;

    var soapHeaders = {
        "Content-Type": "text/xml",
        "Authorization": TOKEN
    };
    //xmlns:ws="http://ws.ce.ebiz.com/
    var bodyString =
        '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://pse.bizlinks.com/">' +
        '<soapenv:Header/>' +
        '<soapenv:Body>' +
        '<ws:invoke>' +
        '<command>' +
        '<![CDATA[' + processedRendererString + ']]>' +
        '</command>' +
        '</ws:invoke>' +
        '</soapenv:Body>' +
        '</soapenv:Envelope>';

    var documentRequest =
        HTTPS.post({
            url: _url,
            body: bodyString,
            headers: soapHeaders
        });

    var authCode = documentRequest.code;
    var documentResponse = documentRequest.body;
    LOG.error("documentResponse", documentResponse);
    documentResponse = replaceInXML(documentResponse);
    /*EMAIL.send({
        author: 96014,
        recipients: '11200158@unmsm.edu.pe',
        subject: 'subject5',
        body: documentResponse
    });*/

    if (authCode == '200') {
        var _xmlSection = documentResponse.split('xmlResult>')[1];
        if (_xmlSection != null && _xmlSection != '') {

            //xmlFileSignUrl
            _xmlFileSignUrl = _xmlSection.split('xmlFileSignUrl>')[1];
            if (_xmlFileSignUrl != null && _xmlFileSignUrl != '') {
                _xmlFileSignUrl = _xmlFileSignUrl.substring(0, _xmlFileSignUrl.length - 2);
            }

            //pdfFileUrl
            _pdfFileUrl = _xmlSection.split('pdfFileUrl>')[1];
            if (_pdfFileUrl != null && _pdfFileUrl != '') {
                _pdfFileUrl = _pdfFileUrl.substring(0, _pdfFileUrl.length - 2);
            }

            //xmlFileSunatUrl
            _xmlFileSunatUrl = _xmlSection.split('xmlFileSunatUrl>')[1];
            if (_xmlFileSunatUrl != null && _xmlFileSunatUrl != '') {
                _xmlFileSunatUrl = _xmlFileSunatUrl.substring(0, _xmlFileSunatUrl.length - 2);

                //messageSunat
                var _messageSunat = _xmlSection.split('messageSunat>')[1];
                if (_messageSunat != null && _messageSunat != '') {
                    _messageSunat = _messageSunat.substring(0, _messageSunat.length - 2);
                    _messageSunat = JSON.parse(_messageSunat);
                    mensajeError = _messageSunat.mensaje;
                }
                exito = true;
                doc_status = 'ACEPTADO';
            } else {
                var _CodeStatusResponse = _xmlSection.split('codeStatus>')[1];
                if (_CodeStatusResponse != null && _CodeStatusResponse != '') {
                    _CodeStatusResponse = _CodeStatusResponse.substring(0, _CodeStatusResponse.length - 2);
                    var _DescripDetail = _xmlSection.split('descriptionDetail>')[1];
                    if (_DescripDetail != null && _DescripDetail != '') {
                        _DescripDetail = _DescripDetail.substring(0, _DescripDetail.length - 2);
                        mensajeError = _DescripDetail;
                    } else {
                        mensajeError = _xmlSection;
                    }
                }
                doc_status = 'Error';
            }
        }
    } else {
        mensajeError = documentResponse;
        doc_status = "Error";
    }

    return documentResponse;
}

function sendMail(WSAuthentication, WSInvoicing, WSResponse, WSRespCDR) {

    var body = '';
    if (exito) {
        body += '<p>Este es un mensaje automático de NuFocus Latinoamerica.</p>';
        body += '<p>Se ha generado la ' + documentTypeName + ' <b>' + transactionIdName + '</b> con Internal ID <b>' + transactionId + '</b> y estado <b>' + doc_status + '</b>.</p>';
    } else {
        body += '<p>Este es un mensaje de error automático de NuFocus Latinoamerica .</p>';
        body += '<p>Se produjo un error al emitir la ' + documentTypeName + ' <b>' + transactionIdName + '</b> con Internal ID <b>' + transactionId + '</b> y estado <b>' + doc_status + '</b>.</p>';
        if (mensajeError != '') {
            body += '<p>El error es el siguiente:</p>';
            body += '<p>' + mensajeError + '</p>';
        }
    }

    var i = 1;

    if (WSAuthentication != null && WSAuthentication != '') {
        fileXML[i] = FILE.create({
            name: "Response Authentication.txt",
            fileType: FILE.Type.XMLDOC,
            contents: WSAuthentication
        });
        i++;
    }

    if (WSInvoicing != null && WSInvoicing != '') {
        fileXML[i] = FILE.create({
            name: "Response Invoicing.txt",
            fileType: FILE.Type.PLAINTEXT,
            contents: WSInvoicing
        });
        i++;
    }

    if (WSResponse != null && WSResponse != '') {
        var WSResponse_get = HTTPS.get({
            url: WSResponse
        });

        WSResponse = DecodificarBASE64(WSResponse_get.body);
        fileXML[i] = FILE.create({
            name: FileName + " - RECEIVE.xml",
            fileType: FILE.Type.XMLDOC,
            contents: WSResponse
        });
        i++;
    }

    if (WSRespCDR != null && WSRespCDR != '') {
        var WSRespCDR_get = HTTPS.get({
            url: WSRespCDR
        });
        WSRespCDR = DecodificarBASE64(WSRespCDR_get.body);

        fileXML[i] = FILE.create({
            name: FileName + " - CDR.xml",
            fileType: FILE.Type.XMLDOC,
            contents: WSRespCDR
        });
        i++;
    }

    var subject = '';
    if (exito) {
        subject = EMIS_NAME + " - " + documentTypeName + " PE " + transactionIdName + ": " + doc_status;
    } else {
        subject = EMIS_NAME + " - " + documentTypeName + " PE " + transactionIdName + ": Error";
    }

    if (COPIED_EMPLOYEE != '') {
        EMAIL.send({
            author: currentUser,
            recipients: [emailUser, COPIED_EMPLOYEE],
            subject: subject,
            //body: string_test,
            body: body,
            attachments: fileXML
        });
    } else {
        EMAIL.send({
            author: currentUser,
            recipients: emailUser,
            subject: subject,
            //body: string_test,
            body: body,
            attachments: fileXML
        });
    }
}

function printPDFandXML() {

    var output = URL.resolveScript({
        scriptId: 'customscript_ns_ei_print_filecab_stlt',
        deploymentId: 'customdeploy_ns_ei_print_filecab_stlt',
        returnExternalUrl: false,
    });

    output1 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[0];

    if (idcontenido[1] != null && idcontenido[1] != '' && idcontenido[1] != 'undefined') {
        output2 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[1];
    }

    if (idcontenido[2] != null && idcontenido[2] != '' && idcontenido[2] != 'undefined') {
        output3 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[2];
    }

    if (idcontenido[3] != null && idcontenido[2] != '' && idcontenido[3] != 'undefined') {
        output4 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[3];
    }
}

function replaceInXML(strXML) {
    strXML = strXML.replace(/<!\[CDATA\[/g, '');
    strXML = strXML.replace(/&lt;!\[CDATA\[/g, '');
    strXML = strXML.replace(/]]>/g, '');
    strXML = strXML.replace(/]]&gt;/g, '');
    strXML = strXML.replace(/&gt;/g, '>');
    strXML = strXML.replace(/&lt;/g, '<');

    return strXML;
}

function DecodificarBASE64(stringInput) {

    var hexEncodedString = ENCODE.convert({
        string: stringInput,
        inputEncoding: ENCODE.Encoding.BASE_64,
        outputEncoding: ENCODE.Encoding.UTF_8
    });

    return hexEncodedString;
}

function catchError(errorMessage, documentStatus) {
    try {
        logError(documentStatus, errorMessage);
        logStatus(documentStatus);
        exito = false;
    } catch (e) {
        LOG.error('Error', "[catchError] " + e)
    }
}

function logError(doc_status, resp) {

    var logRecord = RECORD.create({
        type: 'customrecord_ns_ei_log_documents'
    });
    logRecord.setValue('custrecord_ns_ei_log_rel_trans', transactionId);
    logRecord.setValue('custrecord_ns_ei_log_subsidiary', emisSubsidiaryId);
    logRecord.setValue('custrecord_ns_ei_log_employee', currentUser);
    logRecord.setValue('custrecord_ns_ei_log_status', doc_status);
    logRecord.setValue('custrecord_ns_ei_log_response', resp);
    logRecord.save();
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

function logStatus(_status) {

    var busqEIStatus = SEARCH.create({
        type: 'customrecord_ns_ei_document_status',
        columns: ['custrecord_ns_ei_ds_doc', 'custrecord_ns_ei_ds_doc_status'],
        filters: [
            ['custrecord_ns_ei_ds_doc', 'anyof', transactionId]
        ]
    });
    var resultEIStatus = busqEIStatus.run().getRange(0, 1000);
    var statusRecord;
    if (resultEIStatus == null || resultEIStatus.length == 0) {
        statusRecord = RECORD.create({
            type: 'customrecord_ns_ei_document_status'
        });
        statusRecord.setValue('custrecord_ns_ei_ds_doc', transactionId);
    } else {
        statusRecord = RECORD.load({
            type: 'customrecord_ns_ei_document_status',
            id: resultEIStatus[0].id
        });
    }
    statusRecord.setValue('custrecord_ns_ei_ds_doc_status', _status);
    statusRecord.save();
}