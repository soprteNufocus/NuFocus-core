/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N/search', 'N/log', 'N/runtime'],

    function (search, log, runtime) {

        function validateExpense(transactionType, internalId, documentType, serie, numCorrelativo, entity, mode) {
            try {
                var userObj = runtime.getCurrentUser();
                var languageGet = userObj.getPreference({
                    name: "LANGUAGE"
                });
                var serieFilter = eliminarCeros(serie, true);
                var numCorrelativoFilter = eliminarCeros(numCorrelativo, true);
                var filter
                // cambio agregado para solucionar error de no mostrar nombre de proveedor 30/01/2026
                var ven = search.lookupFields({
                    type: 'vendor',
                    id: entity,
                    columns: ['entityid', 'companyname', 'firstname', 'lastname']
                });

                var vendorName =
                    ven.companyname ||
                    ven.entityid ||
                    ((ven.firstname || '') + ' ' + (ven.lastname || '')).trim() ||
                    '';
                // cambio agregado para solucionar error de no mostrar nombre de proveedor 30/01/2026
                log.error('userObj.rol', userObj.role)
                if (userObj.role != 15) {
                    filter = [
                        [["type", "anyof", "VendBill", "VendCred"],
                            "AND", ["mainline", "is", "T"],
                            "AND", ["vendor.internalidnumber", "equalto", entity],
                            "AND", ["custbody_ns_document_type.internalidnumber", "anyof", ["2", "3", "4"]],
                            "AND", ["formulatext: LTRIM({custbody_ns_serie_cxp},'0')", "is", serieFilter],
                            "AND", ["formulatext: LTRIM({custbody_ns_num_correlativo},'0')", "is", numCorrelativoFilter]],
                        "OR",
                        [["type", "anyof", "ExpRept"],
                            "AND", ["mainline", "is", "F"],
                            "AND", ["custcol_ns_vendor.internalidnumber", "equalto", entity],
                            "AND", ["formulatext: LTRIM({custcol_ns_serie_cxp},'0')", "is", serieFilter],
                            "AND", ["formulatext: LTRIM({custcol_ns_num_correlativo},'0')", "is", numCorrelativoFilter]]
                    ]
                } else {
                    filter = [
                        [["type", "anyof", "VendBill", "VendCred"],
                            "AND", ["mainline", "is", "T"],
                            "AND", ["custcol_wht_src_vat_reg_no", "is", entity],
                            "AND", ["custbody_ns_document_type.internalidnumber", "anyof", ["2", "3", "4"]],
                            "AND", ["formulatext: LTRIM({custbody_ns_serie_cxp},'0')", "is", serieFilter],
                            "AND", ["formulatext: LTRIM({custbody_ns_num_correlativo},'0')", "is", numCorrelativoFilter]],
                        "OR",
                        [["type", "anyof", "ExpRept"],
                            "AND", ["mainline", "is", "F"],
                            "AND", ["custcol_ns_pe_doc_num_id", "is", entity],
                            "AND", ["formulatext: LTRIM({custcol_ns_serie_cxp},'0')", "is", serieFilter],
                            "AND", ["formulatext: LTRIM({custcol_ns_num_correlativo},'0')", "is", numCorrelativoFilter]]
                    ]
                }
                //console.log('transactionType: ' + transactionType + ' documentType: ' + documentType + ' serie: ' + serie + ' numCorrelativo: ' + numCorrelativo + ' entity: ' + entity)
                var language = languageGet.substring(0, 2);
                var respuesta = { 'error': false, 'message': '' }
                var message
                serie = eliminarCeros(serie, false);
                numCorrelativo = eliminarCeros(numCorrelativo, false);
                log.error('filter', filter)
                //console.log('serieFilter: ' + serieFilter + ' numCorrelativoFilter: ' + numCorrelativoFilter + ' entity: ' + entity)
                var transactionSearchObj = search.create({
                    type: "transaction",
                    filters: filter,
                    columns:
                        [
                            search.createColumn({ name: "internalid", label: "Internal ID" }),
                            search.createColumn({
                                name: "formulatext",
                                formula: "NVL({custbody_ns_document_type.internalid},{custcol_ns_document_type.internalid})",
                                label: "Tipo de Documento"
                            }),
                            search.createColumn({
                                name: "formulatext",
                                formula: "LTRIM(NVL({custbody_ns_serie_cxp},{custcol_ns_serie_cxp}),'0')",
                                label: "Serie"
                            }),
                            search.createColumn({
                                name: "formulatext",
                                formula: "LTRIM(NVL({custbody_ns_num_correlativo},{custcol_ns_num_correlativo}),'0')",
                                label: "Numero"
                            }),
                            /*search.createColumn({
                                name: "formulatext",
                                formula: "CASE WHEN {abbrev}='EXPREPT' THEN (CASE WHEN NVL({custcol_ns_pe_legal_name},'0')='0' THEN CASE NVL({custcol_ns_vendor.companyname},'0') WHEN '0' THEN CONCAT({custcol_ns_vendor.lastname}, CONCAT(' ',{custcol_ns_vendor.firstname})) ELSE {custcol_ns_vendor.companyname} END ELSE {custcol_ns_pe_legal_name} END) ELSE (CASE  NVL({vendor.companyname},'0') WHEN '0' THEN CONCAT({vendor.lastname}, CONCAT(' ',{vendor.firstname})) ELSE {vendor.companyname} END) END",
                                label: "Vendor"
                            })*/
                        ]
                });

                var resultSearchTransaction = transactionSearchObj.run().getRange({
                    start: 0,
                    end: 1000
                });
                log.error('resultSearchTransaction.length', resultSearchTransaction.length)
                //console.log('resultSearchTransaction.length' + resultSearchTransaction.length)
                if (resultSearchTransaction.length != null && resultSearchTransaction.length > 0) {
                    //console.log('resultSearchTransaction' + resultSearchTransaction)

                    for (var i = 0; i < resultSearchTransaction.length; i++) {
                        var internalidAux = resultSearchTransaction[i].id

                        if (internalidAux != internalId) {
                            var serieAux = resultSearchTransaction[i].getValue(transactionSearchObj.columns[2]);
                            var numCorrelativoAux = resultSearchTransaction[i].getValue(transactionSearchObj.columns[3]);
                            var documentTypeAux = resultSearchTransaction[i].getValue(transactionSearchObj.columns[1]);
                            log.error('campos', 'serie' + serieAux + ' numCorrelativoAux: ' + numCorrelativo + ' documentTypeAux: ' + documentType)
                            log.error('campos2', 'serieAux' + serieAux + ' numCorrelativoAux: ' + numCorrelativoAux + ' documentTypeAux: ' + documentTypeAux)
                            //console.log('serieAux' + serieAux + ' numCorrelativoAux: ' + numCorrelativoAux + ' documentTypeAux: ' + documentTypeAux)
                            if (serie == serieAux && numCorrelativo == numCorrelativoAux && documentTypeAux == documentType) {
                                //var nombreProveedor = resultSearchTransaction[i].getValue(transactionSearchObj.columns[4]);
                                if (language == 'es') {
                                    message = 'La Serie ' + serie + ' y Número ' + numCorrelativo + ' ya se han registrado para el proveedor: ' + vendorName;
                                } else {
                                    message = 'The Serie ' + serie + ' and Number ' + numCorrelativo + ' have already been registered for the vendor: ' + vendorName;
                                }
                                respuesta.error = true;
                                respuesta.message = message;
                                return respuesta
                            }
                        }
                    }

                }
                //console.log('LINEAS ENCOTRADAS', respuesta)
                return respuesta
            } catch (error) {
                log.error('ERROR EN LIBRERIA', error)
                //console.log('ERROR EN LIBRERIA', error)
            }

        }

        function eliminarCeros(num, isFilter) {
            var numString = num + '';
            var numSplit = numString.split('-');
            var numAux = '';
            var bln = false;

            if (isFilter) {
                numString = numSplit[0] + '';
                for (var k = 0; k < numString.length; k++) {
                    if (numString[k] != '0' && numString[k] != ' ') {
                        numAux = numString.substr(k, numString.length);
                        break;
                    }
                }
            } else {
                for (var j = 0; j < numSplit.length; j++) {
                    if (bln && j > 0) {
                        numAux = numAux + '-';
                    }
                    bln = false;
                    var numSplitAux = numSplit[j] + '';
                    for (var k = 0; k < numSplitAux.length; k++) {
                        if (numSplitAux[k] != '0' && numSplitAux[k] != ' ') {
                            bln = true;
                            numAux = numAux + numSplitAux.substr(k, numSplitAux.length);
                            break;
                        }
                        if (k == (numSplitAux.length - 1)) {
                            numAux = numAux + '0';
                        }
                    }
                }
            }

            if (numAux == '') {
                numAux = '0';
            }

            return numAux;
        }

        return {
            validateExpense: validateExpense
        }
    });