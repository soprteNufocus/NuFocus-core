/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
  ||   This script for customer center (Time)                     ||
  ||                                                              ||
  ||  File Name: NS_EI_PE_SCHDL.js                                ||
  ||                                                              ||
  ||  Version Date           Author        Remarks                ||
  ||  2.0     Sept 14 2020   NuFocus       Use Script 2.0         ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */
define(["N/record", "N/https", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/runtime", "N/url", "N/log"],
    function (record, https, file, email, encode, search, format, config, runtime, url, log) {

        var internalId = '';
        var rec = '';
        var TOKEN = '';
        var TICKET = '';
        var id_print4 = '';
        // var subsiTransactext = '';
        var nameTypeDoc = '';
        var tranID = '';
        var doc_status = '';
        var EMIS_RUC = '';
        var EMIS_NAME = '';
        var FileName = '';
        var TIPO_DOC = '';
        // var NUMERO_DOC = '';
        var output1 = '';
        var output2 = '';
        var output3 = '';
        var subsi = '';
        var id_receivedXML = '';
        var id_receivedCDR = '';
        var idcontenido = new Array();
        var exito = false;
        var exito_pdf = false;
        // var currentuser = '';
        var URL_WS = '';
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';


        var user_emp = '';
        var nameUser = '';
        var emailUser = '';
        var scriptObj = '';

        //SEARCHS
        var SRC_TX_INV = 'customsearch_ns_ei_pe_consult_txn';

        var FEATURE_SENDCUSTOMER = 'EI_SENDCUSTOMER_MASSIVE';

        function execute(context) {
            try {

                log.error("INICIO", "INICIO");
                scriptObj = runtime.getCurrentScript();
                var arrayTransacciones = scriptObj.getParameter({
                    name: 'custscript_ns_pe_transactions'
                });

                var p_subsidiaria = scriptObj.getParameter({
                    name: 'custscript_ns_pe_subsi'
                });

                user_emp = scriptObj.getParameter({
                    name: 'custscript_ns_pe_email_employee'
                });
                if (user_emp == '' || user_emp == null) {
                    myError.prototype = Object.create(Error.prototype);
                    myError.prototype.constructor = myError;
                    throw new myError("Must have an assigned employee in 'NS PE EMAIL EMPLOYEE E-INVOICE' of GENERAL PREFERENCE.");
                }

                var recEmp = search.lookupFields({
                    type: search.Type.EMPLOYEE,
                    id: user_emp,
                    columns: ['firstname', 'email']
                });
                nameUser = recEmp.firstname;
                emailUser = recEmp.email;

                if (emailUser == '' || emailUser == null) {
                    myError.prototype = Object.create(Error.prototype);
                    myError.prototype.constructor = myError;
                    throw new myError("The assigned employee in 'General Preference' does not have an email.");
                }

                subsi = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });

                var busqTxAcept = search.load({
                    id: SRC_TX_INV
                });

                if (subsi) {
                    filterDocType = search.createFilter({
                        name: 'formulatext',
                        formula: '{subsidiary.isinactive}',
                        operator: 'is',
                        values: 'F'
                    });
                    busqTxAcept.filters.push(filterDocType);
                }

                if (p_subsidiaria) {
                    Transacsubsi = p_subsidiaria;
                }

                //devuelve un valor
                // getEnableFeatures();

                //     if (!flag) {
                //         myError.prototype = Object.create(Error.prototype);
                //         myError.prototype.constructor = myError;
                //         throw new myError("The field 'LATAM - BR URL WS' in 'LatamReady - BR Enable Features' is empty.");
                //     }
                //     if (USER == null || USER == '' || PASSWORD == null || PASSWORD == '' || SENDTYPE == null || SENDTYPE == '' || AMBIENTE == null || AMBIENTE == '') {
                //         myError.prototype = Object.create(Error.prototype);
                //         myError.prototype.constructor = myError;
                //         throw new myError("The field 'LATAM - BR USER' or 'LATAM - BR PASSWORD' or 'LATAM - BR SENT TYPE' or 'LATAM - BR ENVIRONMENT' in 'LatamReady - BR Enable Features' is empty.");
                //     }
                //
                // }
                // search_folder();
                // var resultAuthentication = WSAuthentication();
                // if (TOKEN == '') {
                //     log.error("No hay servicio efact");
                // }

                var ini = new Date();

                if (arrayTransacciones) {
                    var aux_arrayTransacciones = arrayTransacciones.match(/\b\d*\b/g);
                    arrayTransacciones = [];
                    if (aux_arrayTransacciones) {
                        for (i = 0; i < aux_arrayTransacciones.length; i++) {
                            if (aux_arrayTransacciones[i]) arrayTransacciones.push(aux_arrayTransacciones[i]);
                        }
                    }

                    log.error("arrayTransacciones", arrayTransacciones);

                    filterArrayTransacciones = search.createFilter({
                        name: 'internalid',
                        operator: 'anyof',
                        values: arrayTransacciones
                    })
                    busqTxAcept.filters.push(filterArrayTransacciones);
                }

                var range_init = 0;
                var range_max = 1000;
                var busquedaTransaccionesStop = false;
                var contTransacciones = 0;
                var resultTxAcept = busqTxAcept.run().getRange(range_init, range_max);
                var flag_feat = false;
                while (!busquedaTransaccionesStop) {
                    log.error("longitud", resultTxAcept.length);

                    if (resultTxAcept != null) {

                        for (var i = 0; i < resultTxAcept.length; i++) {
                            log.error("resultTxAcept", resultTxAcept);
                            log.error('Remaining Usage', scriptObj.getRemainingUsage());
                            if (scriptObj.getRemainingUsage() <= 400) {
                                busquedaTransaccionesStop = true;

                                var transaccionesRestantes = {};
                                transaccionesRestantes['custscript_ns_pe_transactions'] = arrayTransacciones;
                                if (p_subsidiaria) transaccionesRestantes['custscript_ns_pe_subsi'] = Transacsubsi;

                                var mrTask = task.create({
                                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                                    scriptId: 'customscript_ns_ei_pe_schdl',
                                    deploymentId: 'customdeploy_ns_ei_pe_schdl',
                                    params: transaccionesRestantes
                                });
                                log.error('Memoria insuficiente', 'Rellamando al SCHDL');
                                mrTask.submit();
                                break;
                            }

                            // Bucle inicio
                            log.error("# Transaccion", contTransacciones);
                            var col = resultTxAcept[i].columns;
                            internalId = resultTxAcept[i].getValue(col[0]);
                            trans_type = resultTxAcept[i].getValue(col[1]);
                            var codTypeDocument = resultTxAcept[i].getValue(col[2]);
                            if (codTypeDocument == null || codTypeDocument == '') {
                                myError.prototype = Object.create(Error.prototype);
                                myError.prototype.constructor = myError;
                                throw new myError("The value of the field 'NS DOCUMENT TYPE' was not selected in the transaction.");
                            }
                            var serie = resultTxAcept[i].getValue(col[3]);
                            if (serie == null || serie == '') {
                                serie = resultTxAcept[i].getValue(col[4]);
                                if (serie == null || serie == '') {
                                    // return false;
                                    myError.prototype = Object.create(Error.prototype);
                                    myError.prototype.constructor = myError;
                                    throw new myError("The value of the field 'NS SERIE' or 'NS SERIE LOCATION' was not selected in the transaction.");
                                }
                            }

                            var docNumber = resultTxAcept[i].getValue(col[5]);
                            if (docNumber == null || docNumber == '') {
                                myError.prototype = Object.create(Error.prototype);
                                myError.prototype.constructor = myError;
                                throw new myError("The value of the field 'NS NUMBER' was not filled in the transaction.");
                            }

                            var serie_type_search = search.lookupFields({
                                type: 'customrecord_ns_serie_cxc',
                                id: serie,
                                columns: ['custrecord_ns_serie_impresion']
                            });

                            var docSerie = serie_type_search.custrecord_ns_serie_impresion;

                            var pad = '00000000';
                            docNumber = pad.substring(0, pad.length - docNumber.length) + docNumber;

                            var NUMERO_DOC = docSerie + '-' + docNumber;

                            var docu_type_search = search.lookupFields({
                                type: 'customrecord_ns_tipo_documento',
                                id: codTypeDocument,
                                columns: ['custrecord_ns_cod_tipo_documento']
                            });

                            var TIPO_DOC = docu_type_search.custrecord_ns_cod_tipo_documento;
                            var TICKET = resultTxAcept[i].getValue(col[6]);
                            // var tranID = resultTxAcept[i].getValue(col[7]);
                            tranID = resultTxAcept[i].getValue(col[7]);
                            var subsiTransac = resultTxAcept[i].getValue(col[8]);
                            log.error("subsiTransac", subsiTransac);
                            var subsiTransactext = resultTxAcept[i].getValue(col[9]);
                            // var nameTypeDoc = resultTxAcept[i].getValue(col[10]);
                            nameTypeDoc = resultTxAcept[i].getText(col[10]);
                            // var id_receivedXML = resultTxAcept[i].getValue(col[11]);
                            id_receivedXML = resultTxAcept[i].getValue(col[11]);
                            if (id_receivedXML != '' && id_receivedXML != null) {
                                id_receivedXML = id_receivedXML.split('&idcontenido=')[1];
                            }
                            id_receivedCDR = resultTxAcept[i].getValue(col[12]);
                            if (id_receivedCDR != '' && id_receivedCDR != null) {
                                id_receivedCDR = id_receivedCDR.split('&idcontenido=')[1];
                            }
                            // if (getTransactionFields()) {
                            // esta logica se pasa antes
                            if (!flag_feat) {
                                // if (!getEntityFields(subsiTransac, subsi)) {
                                if (!getEnableFeatures(subsiTransac) || !getEntityFields(subsiTransac, subsi)) {
                                    log.error("Algo fallo en enable feature o en el entity fields, se debe salir.");
                                } else {
                                    search_folder(subsiTransactext);
                                    var resultAuthentication = WSAuthentication();
                                    if (TOKEN == '') {
                                        log.error("No hay servicio efact, se debe salir.");
                                    }
                                }
                                flag_feat = true;
                            }

                            if (flag_feat) {
                                // if (getEntityFields(subsiTransac, subsi)) {

                                // todos estos campos los traigo de la busqueda
                                var FileName = EMIS_RUC + '-' + TIPO_DOC + '-' + NUMERO_DOC;
                                var resultResponse = '';
                                var resultRespCDR = '';
                                var resultPDF = '';
                                // saldria para ser llamado 1 vez
                                // var resultAuthentication = WSAuthentication();
                                if (TOKEN != '') {
                                    if (TICKET != null && TICKET != '') {
                                        log.error("Ticket", TICKET);
                                        resultResponse = WSResponse(TICKET);
                                        if (exito && doc_status != 'Procesando' && doc_status != 'Error') {
                                            resultRespCDR = WSRespCDR(TICKET);
                                            if (exito && doc_status != 'Procesando' && doc_status != 'Error') {
                                                resultPDF = WSDownloadPDF(TICKET);
                                            }
                                        }

                                    }
                                }
                                sendMail(resultAuthentication, resultResponse, resultRespCDR, resultPDF, FileName, id_receivedXML, id_receivedCDR);
                                logError(doc_status, mensajeError, subsiTransac);
                                log.error("doc_status", doc_status);
                                logStatus(doc_status, internalId);
                                printPDFandXML(internalId);
                                log.error("trans_type", trans_type);

                                if (trans_type == 'CustInvc') {
                                    typeRecord = record.Type.INVOICE;
                                } else if (trans_type == 'CustCred') {
                                    typeRecord = record.Type.CREDIT_MEMO;
                                } else if (trans_type == 'ItemShip') {
                                    typeRecord = record.Type.ITEM_FULFILLMENT;
                                }

                                var rec = record.load({
                                    type: typeRecord,
                                    id: internalId
                                });
                                rec.setValue('custbody_ns_printed_xml_response', output1);
                                rec.setValue('custbody_ns_printed_cdr_response', output2);
                                rec.setValue('custbody_ns_printed_pdf', output3);
                                rec.save();

                                // }
                            }
                            // }

                            // Quita del arreglo a la transaccion que ya fue procesada y solo quedan las restantes
                            if (arrayTransacciones) {
                                arrayTransacciones.shift();
                                log.error('Transaccion procesada', internalId)
                                log.error('Transacciones restantes', arrayTransacciones)
                            }
                            // Bucle fin
                            contTransacciones++;
                        }
                    }

                    if (contTransacciones == range_max) {
                        range_init = range_init + 1000;
                        range_max = range_max + 1000;
                        resultTxAcept = busqTxAcept.run().getRange(range_init, range_max);
                    } else {
                        busquedaTransaccionesStop = true;
                    }
                }

                log.error("FIN", "FIN");

            } catch (e) {
                log.error("Catch", e.valueOf().toString().substring(0, 299));
            }

        }

        function myError(message) {
            this.name = 'ERROR_SCHDL';
            this.message = message;
            this.stack = (new Error()).stack;
        }

        function getEnableFeatures(subsiTransac) {
            try {
                var busqEnabFeat = search.create({
                    type: 'customrecord_ns_ei_pe_enab_feat',
                    columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy'],
                    filters: [
                        ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac]
                    ]
                });
                var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);

                if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                    var row = resultEnabFeat[0].columns;
                    URL_WS = resultEnabFeat[0].getValue(row[0]);
                    USER = resultEnabFeat[0].getValue(row[1]);
                    PASSWORD = resultEnabFeat[0].getValue(row[2]);
                    COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[3]);

                    if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '') {
                        // mensajeError = "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' in 'NS EI PE Enable Features' is empty.";
                        // doc_status = "Error";
                        // logError(doc_status, mensajeError);
                        // return false;
                        myError.prototype = Object.create(Error.prototype);
                        myError.prototype.constructor = myError;
                        throw new myError("The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' in 'NS EI PE Enable Features' is empty.");
                        return false;
                    } else {
                        return true;
                    }

                } else {
                    // mensajeError = "The record 'NS EI PE Enable Features' was not configured for this subsidiary.";
                    // doc_status = "Error";
                    // logError(doc_status, mensajeError);
                    myError.prototype = Object.create(Error.prototype);
                    myError.prototype.constructor = myError;
                    throw new myError("The record 'NS EI PE Enable Features' was not configured for this subsidiary.");
                    return false;
                }
            } catch (e) {
                myError.prototype = Object.create(Error.prototype);
                myError.prototype.constructor = myError;
                // throw new myError('La subsidiaria no ha sido asignada, ejecutar el rellamado desde el siguiente STLT: Setup > LatamReady - Electronic Invoicing > Documents to Confirm Status');
                throw new myError("The subsidiary was not assigned.");
            }
        }

        // function getTransactionFields() {
        //
        //     if (codTypeDocument == null || codTypeDocument == '') {
        //         myError.prototype = Object.create(Error.prototype);
        //         myError.prototype.constructor = myError;
        //         throw new myError("The value of the field 'NS DOCUMENT TYPE' was not selected in the transaction.");
        //     }
        //
        //     if (serie == null || serie == '') {
        //         // serie = rec.getValue('custbody_ns_serie_cxc_location');
        //         // if (serie == null || serie == '') {
        //         // return false;
        //         myError.prototype = Object.create(Error.prototype);
        //         myError.prototype.constructor = myError;
        //         throw new myError("The value of the field 'NS SERIE' or 'NS SERIE LOCATION' was not selected in the transaction.");
        //         // }
        //     }
        //
        //     if (docNumber == null || docNumber == '') {
        //         myError.prototype = Object.create(Error.prototype);
        //         myError.prototype.constructor = myError;
        //         throw new myError("The value of the field 'NS NUMBER' was not filled in the transaction.");
        //     }
        //
        //     var serie_type_search = search.lookupFields({
        //         type: 'customrecord_ns_serie_cxc',
        //         id: serie,
        //         columns: ['custrecord_ns_serie_impresion']
        //     });
        //
        //     var docSerie = serie_type_search.custrecord_ns_serie_impresion;
        //
        //     var pad = '00000000';
        //     docNumber = pad.substring(0, pad.length - docNumber.length) + docNumber;
        //
        //     NUMERO_DOC = docSerie + '-' + docNumber;
        //
        //     var docu_type_search = search.lookupFields({
        //         type: 'customrecord_ns_tipo_documento',
        //         id: codTypeDocument,
        //         columns: ['custrecord_ns_cod_tipo_documento']
        //     });
        //
        //     TIPO_DOC = docu_type_search.custrecord_ns_cod_tipo_documento;
        //
        //     if (id_receivedXML != '' && id_receivedXML != null) {
        //         id_receivedXML = id_receivedXML.split('&idcontenido=')[1];
        //     }
        //
        //     return true;
        // }

        function getEntityFields(_subsiTransac, _subsi) {

            var isSuiteTax = runtime.isFeatureInEffect({
                feature: 'tax_overhauling'
            });

            if (_subsi) {
                var busqAddressEmis = search.lookupFields({
                    type: 'subsidiary',
                    id: _subsiTransac,
                    columns: ['taxidnum', 'legalname']
                });
                //EMIS_RUC = busqAddressEmis["taxidnum"];
                EMIS_RUC = !isSuiteTax ? busqAddressEmis["taxidnum"] : "";
                EMIS_NAME = busqAddressEmis["legalname"];
            } else {

                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                //EMIS_RUC = configCompany.getValue('employerid');
                EMIS_RUC = !isSuiteTax ? configCompany.getValue('employerid') : "";
                EMIS_NAME = configCompany.getValue('legalname');
            }

            if (isSuiteTax) {
                EMIS_RUC = rec.getText('subsidiarytaxregnum');
                if (EMIS_RUC != '' && EMIS_RUC != null) {
                    EMIS_RUC = EMIS_RUC.split(" ")[0];
                }
                REC_RUC = rec.getText('entitytaxregnum').replace(/\.|\/|-/g, '');
            }

            if (EMIS_RUC == null || EMIS_RUC == '') {
                // mensajeError = "The value of the field 'VAT REGISTRATION NO.' was not filled in the transaction.";
                // doc_status = "Error";
                // logError(doc_status, mensajeError);

                myError.prototype = Object.create(Error.prototype);
                myError.prototype.constructor = myError;
                throw new myError("The value of the field 'VAT REGISTRATION NO.' was not filled in the transaction.");
            }

            return true;
        }

        function sendMail(WSAuthentication, WSResponse, WSRespCDR, WSDownloadPDF, FileName, id_receivedXML, id_receivedCDR) {

            var fileXML = new Array();

            var body = '';
            if (exito) {
                body += '<p>Este es un mensaje automático de NuFocus Latinoamerica.</p>';
                body += '<p>Se han descargado los adjuntos: PDF y XML de Respuesta de la ' + nameTypeDoc + ' <b>' + tranID + '</b> con Internal ID <b>' + internalId + '</b> y estado <b>' + doc_status + '</b>.</p>';
            } else {
                body += '<p>Este es un mensaje de error automático de NuFocus Latinoamerica .</p>';
                body += '<p>Se produjo un error al descargar los adjuntos de la ' + nameTypeDoc + ' <b>' + tranID + '</b> con Internal ID <b>' + internalId + '</b> y estado <b>' + doc_status + '</b>.</p>';
                if (mensajeError != '') {
                    body += '<p>El error es el siguiente:</p>';
                    body += '<p>' + mensajeError + '</p>';
                }
            }

            var i = 0;

            if (WSAuthentication != null && WSAuthentication != '') {
                fileXML[i] = file.create({
                    name: "Response Authentication.txt",
                    fileType: file.Type.XMLDOC,
                    contents: WSAuthentication
                });
                i++;
            }

            if (WSResponse != null && WSResponse != '') {
                log.error("Response");
                var existe = '';
                try {
                    var fileOBJ = file.load(id_receivedXML);
                    existe = true;
                    log.error("existe en true");
                } catch (err) {
                    existe = false;
                    log.error("existe en false");
                }

                if (id_receivedXML == null || id_receivedXML == '' || existe == false) {
                    fileXML[i] = file.create({
                        name: FileName + " - RECEIVE.xml",
                        // name: namereceived + ".txt",
                        fileType: file.Type.XMLDOC,
                        contents: WSResponse
                    });
                    fileXML[i].folder = id_print4;
                    idcontenido[0] = fileXML[i].save();
                    i++;
                } else {
                    fileXML[i] = file.load({
                        id: id_receivedXML
                    });
                    nameReceivedXML = fileXML[i].name;
                    contentReceivedXML = fileXML[i].getContents();
                    idcontenido[0] = fileXML[i].save();

                    if (contentReceivedXML != WSResponse) {
                        fileXML[i] = file.create({
                            name: nameReceivedXML,
                            fileType: file.Type.XMLDOC,
                            contents: WSResponse,
                            folder: id_print4
                        });
                        idcontenido[0] = fileXML[i].save();
                    }

                    if (nameReceivedXML != FileName + " - RECEIVE.xml") {
                        fileXML[i] = file.load({
                            id: idcontenido[0]
                        });
                        fileXML[i].name = FileName + " - RECEIVE.xml";
                        idcontenido[0] = fileXML[i].save();
                    }
                    i++;
                }
            }

            if (WSRespCDR != null && WSRespCDR != '') {

                var existe = '';
                try {
                    var fileOBJ = file.load(id_receivedCDR);
                    existe = true;
                } catch (err) {
                    existe = false;
                }

                if (id_receivedCDR == null || id_receivedCDR == '' || existe == false) {
                    fileXML[i] = file.create({
                        name: FileName + " - CDR.xml",
                        // name: namereceived + ".txt",
                        fileType: file.Type.XMLDOC,
                        contents: WSRespCDR
                    });
                    fileXML[i].folder = id_print4;
                    idcontenido[1] = fileXML[i].save();
                    i++;
                } else {
                    fileXML[i] = file.load({
                        id: id_receivedCDR
                    });
                    nameReceivedCDR = fileXML[i].name;
                    contentReceivedCDR = fileXML[i].getContents();
                    idcontenido[1] = fileXML[i].save();

                    if (contentReceivedCDR != WSRespCDR) {
                        fileXML[i] = file.create({
                            name: nameReceivedCDR,
                            fileType: file.Type.XMLDOC,
                            contents: WSRespCDR,
                            folder: id_print4
                        });
                        idcontenido[1] = fileXML[i].save();
                    }

                    if (nameReceivedCDR != FileName + " - CDR.xml") {
                        fileXML[i] = file.load({
                            id: idcontenido[1]
                        });
                        fileXML[i].name = FileName + " - CDR.xml";
                        idcontenido[1] = fileXML[i].save();
                    }
                    i++;
                }
            }

            if (WSDownloadPDF != null && WSDownloadPDF != '') {

                var namepdf = FileName;

                if (exito_pdf) {
                    fileXML[i] = file.create({
                        name: namepdf + ".pdf",
                        fileType: file.Type.PDF,
                        contents: WSDownloadPDF
                    });

                    fileXML[i].folder = id_print4;
                    idcontenido[2] = fileXML[i].save();
                } else {
                    namepdf = 'ResponsePDF';
                    fileXML[i] = file.create({
                        name: namepdf + ".xml",
                        fileType: file.Type.XMLDOC,
                        contents: WSDownloadPDF
                    });
                }

            }

            var subject = '';
            if (exito) {
                // subject = "NuFocus - " + nameTypeDoc + " PE " + tranID + ": " + doc_status;
                subject = EMIS_NAME + " - " + nameTypeDoc + " PE " + tranID + ": " + "Descarga de PDF y XML";
            } else {
                subject = EMIS_NAME + " - " + nameTypeDoc + " PE " + tranID + ": Error";
            }

            if (COPIED_EMPLOYEE != '') {
                email.send({
                    author: user_emp,
                    recipients: [emailUser, COPIED_EMPLOYEE],
                    subject: subject,
                    body: body,
                    attachments: fileXML
                });
            } else {
                email.send({
                    author: user_emp,
                    recipients: emailUser,
                    subject: subject,
                    body: body,
                    attachments: fileXML
                });
            }
        }

        function WSAuthentication() {

            // _url = 'https://ose-gw1.efact.pe:443/api-efact-ose/oauth/token';
            var _url = URL_WS + 'oauth/token';
            // _body = "username=20605164588&password=4288cb647fe901363216be1d0d1954f4cbfac7cdbf88d620f756005a3a4e842b&grant_type=password";
            _body = 'username=' + USER + '&password=' + PASSWORD + '&grant_type=password';

            var soapHeaders = new Array();
            soapHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
            soapHeaders['Authorization'] = 'Basic Y2xpZW50OnNlY3JldA==';
            soapHeaders['Accept'] = 'application/json';

            var tokenRequest =
                https.post({
                    url: _url,
                    body: _body,
                    headers: soapHeaders
                });

            var authCode = tokenRequest.code;
            var tokenResponse = tokenRequest.body;

            if (authCode == '200') {
                var _aux = tokenResponse.split('","token_type"')[0];
                TOKEN = _aux.split('"access_token":"')[1];
            } else {
                var _aux = tokenResponse.split('error_description":"')[1];
                if (_aux != null && _aux != '' && authCode == '400') {
                    mensajeError = _aux.substring(0, _aux.length - 2);
                } else {
                    mensajeError = tokenResponse;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return tokenResponse;
        }

        function WSResponse(TICKET) {

            // var aux_url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/xml/' + TICKET;
            var aux_url = URL_WS + 'v1/xml/' + TICKET;

            var _soapHeaders = new Array();
            _soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            _soapHeaders['Accept'] = 'application/json';

            var documentReq =
                https.get({
                    url: aux_url,
                    headers: _soapHeaders
                });

            var authCode = documentReq.code;
            var documentResp = documentReq.body;

            if (authCode == '200') {
                documentResp = DecodificarBASE64(documentResp);
                // doc_status = 'Validado';
                exito = true;
            } else if (authCode == '202') {
                doc_status = "Procesando";
                mensajeError = 'El documento se encuentra en proceso de validación';
                exito = true;
                // catchError(mensajeError, doc_status);
            } else if (authCode == '404' || authCode == '412') {
                var _aux = documentResp.split('"description":"')[1];
                if (_aux != null && _aux != '') {
                    mensajeError = _aux.substring(0, _aux.length - 2)
                } else {
                    mensajeError = documentResp;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            } else {
                mensajeError = documentResp;
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return documentResp;
        }

        function WSRespCDR(TICKET) {

            // var aux_url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/xml/' + TICKET;
            var aux_url = URL_WS + 'v1/cdr/' + TICKET;

            var _soapHeaders = new Array();
            _soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            _soapHeaders['Accept'] = 'application/json';

            var documentReq =
                https.get({
                    url: aux_url,
                    headers: _soapHeaders
                });

            var authCode = documentReq.code;
            var documentResp = documentReq.body;

            if (authCode == '200') {
                documentResp = DecodificarBASE64(documentResp);
                // doc_status = 'Validado';
                exito = true;
            } else if (authCode == '202') {
                doc_status = "Procesando";
                mensajeError = 'El documento se encuentra en proceso de validación';
                exito = true;
                // catchError(mensajeError, doc_status);
            } else if (authCode == '404' || authCode == '412') {
                var _aux = documentResp.split('"description":"')[1];
                if (_aux != null && _aux != '') {
                    mensajeError = _aux.substring(0, _aux.length - 2)
                } else {
                    mensajeError = documentResp;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            } else {
                mensajeError = documentResp;
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return documentResp;
        }

        function WSDownloadPDF(TICKET) {

            // var _url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/pdf/' + TICKET;
            var _url = URL_WS + 'v1/pdf/' + TICKET;

            var soapHeaders = new Array();
            // soapHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
            soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            soapHeaders['Accept'] = 'application/json';

            var pdfRequest =
                https.get({
                    url: _url,
                    headers: soapHeaders
                });

            var authCode = pdfRequest.code;
            var pdfResponse = pdfRequest.body;

            if (authCode == '200') {
                documentResp = DecodificarBASE64(pdfResponse);
                doc_status = 'Validado';
                mensajeError = 'Descarga de XML de respuesta y PDF';
                exito_pdf = true;
            } else if (authCode == '202') {
                doc_status = "Validado";
                mensajeError = 'Descarga de XML de respuesta con PDF en proceso';
            } else if (authCode == '404' || authCode == '412') {
                var _aux = pdfResponse.split('"description":"')[1];
                if (_aux != null && _aux != '') {
                    mensajeError = _aux.substring(0, _aux.length - 2)
                } else {
                    mensajeError = pdfResponse;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            } else {
                mensajeError = documentResp;
                doc_status = "Error";
            }

            return pdfResponse;
        }

        function printPDFandXML(_internalId) {

            var output = url.resolveScript({
                scriptId: 'customscript_ns_ei_print_filecab_stlt',
                deploymentId: 'customdeploy_ns_ei_print_filecab_stlt',
                returnExternalUrl: false,
            });

            if (idcontenido[0] != null && idcontenido[0] != '' && idcontenido[0] != 'undefined') {
                output1 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[0];
            }

            if (idcontenido[1] != null && idcontenido[1] != '' && idcontenido[1] != 'undefined') {
                output2 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[1];
            }

            if (idcontenido[1] != null && idcontenido[1] != '' && idcontenido[1] != 'undefined') {
                output3 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[2];
            }
        }

        function search_folder(subsiTransactext) {

            try {
                var busquedafolder = search.create({
                    type: 'folder',
                    columns: ['internalid', 'name'],
                    filters: [
                        ['name', 'is', 'NuSuite']
                    ]
                });

                var ResultSet = busquedafolder.run().getRange(0, 100);
                var SubOf = '';
                if (ResultSet == null || ResultSet.length == 0) {
                    SubOf = record.create({
                        type: 'folder'
                    });
                    SubOf.setValue('name', 'NuSuite');
                } else {
                    SubOf = record.load({
                        type: 'folder',
                        id: ResultSet[0].id
                    });
                }
                var id_print1 = SubOf.save();

                //var subsidixmlpdf = 'XML and PDF ' + initialCountry;
                var subsidixmlpdf = 'XML and PDF PE';
                var id_print3 = Consult_folder(subsidixmlpdf, id_print1);
                if (subsi) {
                    id_print4 = Consult_folder(subsiTransactext, id_print3);
                } else {
                    id_print4 = Consult_folder('Parent Company', id_print3);
                }
            } catch (e) {
                myError.prototype = Object.create(Error.prototype);
                myError.prototype.constructor = myError;
                throw new myError("Function search_folder(): " + e);
            }
        }

        function Consult_folder(name_folder, parent_folder) {

            var busfolder = search.create({
                type: 'folder',
                columns: ['internalid', 'name'],
                filters: [
                    ['name', 'is', name_folder], 'and', ['parent', 'is', parent_folder]
                ]
            });
            var resultado_busqueda = busfolder.run().getRange(0, 100);

            var subof2 = '';
            if (resultado_busqueda == null || resultado_busqueda.length == 0) {
                subof2 = record.create({
                    type: 'folder'
                });
                subof2.setValue('name', name_folder);
                subof2.setValue('parent', parent_folder);
            } else {
                subof2 = record.load({
                    type: 'folder',
                    id: resultado_busqueda[0].id
                });
            }
            var id_folder = subof2.save();

            return id_folder;
        }

        function DecodificarBASE64(stringInput) {

            var hexEncodedString = encode.convert({
                string: stringInput,
                inputEncoding: encode.Encoding.BASE_64,
                outputEncoding: encode.Encoding.UTF_8
            });

            return hexEncodedString;

        }

        function logError(doc_status, resp, subsiTransac) {
            var logRecord = record.create({
                type: 'customrecord_ns_ei_log_documents'
            });
            logRecord.setValue('custrecord_ns_ei_log_rel_trans', internalId);
            logRecord.setValue('custrecord_ns_ei_log_subsidiary', subsiTransac);
            // logRecord.setValue('custrecord_ns_ei_log_employee', currentuser);
            logRecord.setValue('custrecord_ns_ei_log_employee', user_emp);
            logRecord.setValue('custrecord_ns_ei_log_status', doc_status);
            logRecord.setValue('custrecord_ns_ei_log_response', resp.substring(0, 4000));
            logRecord.save();
        }

        function logStatus(_status, _internalId) {
            log.error("_status", _status);
            log.error("_internalId", _internalId);

            var busqEIStatus = search.create({
                type: 'customrecord_ns_ei_document_status',
                columns: ['custrecord_ns_ei_ds_doc', 'custrecord_ns_ei_ds_doc_status'],
                filters: [
                    ['custrecord_ns_ei_ds_doc', 'anyof', _internalId]
                ]
            });
            var resultEIStatus = busqEIStatus.run().getRange(0, 1000);

            var statusRecord;
            if (resultEIStatus == null || resultEIStatus.length == 0) {
                statusRecord = record.create({
                    type: 'customrecord_ns_ei_document_status'
                });
                statusRecord.setValue('custrecord_ns_ei_ds_doc', _internalId);
            } else {
                statusRecord = record.load({
                    type: 'customrecord_ns_ei_document_status',
                    id: resultEIStatus[0].id
                });
            }
            statusRecord.setValue('custrecord_ns_ei_ds_doc_status', _status);
            statusRecord.save();

        }

        return {
            execute: execute
        };

    });