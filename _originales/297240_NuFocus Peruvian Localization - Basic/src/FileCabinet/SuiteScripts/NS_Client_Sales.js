/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/record', 'N/search', 'N/currentRecord', 'N/format'],

    function (runtime, record, search, currentRecord, format) {

        var userObj = runtime.getCurrentUser();
        var language = userObj.getPreference({
            name: "LANGUAGE"
        });
        var language = language.substring(0, 2);

        var mode = "";
        var oldNumCorrelativo = '';
        var oldSerie = '';

        function pageInit(context) {
            var form = document.getElementById("main_form");

            form.addEventListener("submit", function (event) {

                console.log("El formulario ha sido enviado.");
                var inputSubmit = form.querySelector('[type=submit]');
                inputSubmit.disabled = true;
                inputSubmit.parentElement.parentElement.style.opacity = 0.2
            });
            console.log("pageinit", "pageinit");
            mode = context.mode;
            var isAgentePerc = false
            var objRecord = context.currentRecord;
            var subsidiary = objRecord.getValue({
                fieldId: 'subsidiary'
            });
            if(subsidiary != '' && subsidiary != null){
              var SubsiAgentePerc = search.lookupFields({
                 type: 'subsidiary',
                 id: subsidiary,
                 columns: ['custrecord_ns_is_percep_agent']
              });
              isAgentePerc = SubsiAgentePerc.custrecord_ns_is_percep_agent
            }
            if(objRecord.type == 'invoice' && isAgentePerc){
              var customerid = objRecord.getValue('entity')
              var saleorderId = objRecord.getValue('createdfrom')
              if(saleorderId != '' && saleorderId != null){
                  var saleSearch = search.create({
                      type: record.Type.SALES_ORDER,
                      columns: ['custbody_ns_afecto_percepcion'],
                      filters: ['internalid', 'is', saleorderId]
                  });
                  var result = saleSearch.run().getRange(0,1)
                  if(result[0].getValue('custentity_ns_afecto_percepcion') != '' && 
                     result[0].getValue('custentity_ns_afecto_percepcion') != null){
                    objRecord.setValue('custbody_ns_afecto_percepcion', result[0].getValue('custentity_ns_afecto_percepcion'));
                  }  
              }else if(customerid != ''){
                  var customerSearch = search.create({
                      type: 'customer',
                      columns: ['custentity_ns_afecto_percepcion'],
                      filters: ['internalid', 'is', customerid]
                  });
                  var result = customerSearch.run().getRange(0,1)
                  objRecord.setValue('custbody_ns_afecto_percepcion', result[0].getValue('custentity_ns_afecto_percepcion'));
              }
            }
            
            oldNumCorrelativo = objRecord.getValue({
                fieldId: 'custbody_ns_num_correlativo'
            });
            oldSerie = objRecord.getValue({
                fieldId: 'custbody_ns_series_cxc'
            });
            if (oldSerie == '' || oldSerie == null) {
                oldSerie = objRecord.getValue({
                    fieldId: 'custbody_ns_serie_cxc_location'
                });
            }
            try {
                if (mode == 'copy' || mode == 'create' || mode == 'transform') {
                    //alert('El modo es"'+mode+'" ');
                    objRecord.setValue('custbody_ns_document_type', '');
                    objRecord.setValue('custbody_ns_series_cxc', '');
                    objRecord.setValue('custbody_ns_serie_cxc_location', '');
                    objRecord.setValue('custbody_ns_num_correlativo', '');
                    objRecord.setValue('custbody_ns_concept_detracc', '');
                    objRecord.setValue('custbody_ns_doc_ref_date', '');
                    objRecord.setValue('custbody_ns_num_doc_ref', '');
                    objRecord.setValue('custbody_ns_doc_serie_ref', '');
                    objRecord.setValue('custbody_ns_doc_ref_type', '');
                    objRecord.setValue('custbody_ns_record_ref', '');
                    objRecord.setValue('custbody_ns_record_ref_end_cust_1', '');
                }

            } catch (err) {
                log.error("Error", "[ pageInit ] " + err);
            }
            return true;
        }

        function validateField(context) {

            try {

                var objRecord = context.currentRecord;
                var name = context.fieldId;
                var subsidiary = objRecord.getValue({
                    fieldId: 'subsidiary'
                });

                if (name == 'custbody_ns_series_cxc') {

                    if (mode == 'create' || mode == 'copy') {
                        // Correlativo Ventas Serie
                        if (validarFeature(subsidiary, 5)) {
                            var serie = objRecord.getValue({
                                fieldId: 'custbody_ns_series_cxc'
                            });
                            var serieLocation = objRecord.getValue({
                                fieldId: 'custbody_ns_serie_cxc_location'
                            });
                            if ((serie == '' || serie == null) && (serieLocation == '' || serieLocation == null)) {
                                objRecord.setValue({
                                    fieldId: 'custbody_ns_num_correlativo',
                                    value: ''
                                });
                                return true;
                            }
                            actualizarCorrelativo(context, name);
                        }
                    }
                    return true;
                }

                if (name == 'custbody_ns_serie_cxc_location') {

                    if (mode == 'create' || mode == 'copy') {
                        // Correlativo Ventas Serie
                        var serie = objRecord.getValue({
                            fieldId: 'custbody_ns_series_cxc'
                        });

                        if (serie == null || serie == '') {
                            if (validarFeature(subsidiary, 5)) {
                                var serie = objRecord.getValue({
                                    fieldId: 'custbody_ns_series_cxc'
                                });
                                var serieLocation = objRecord.getValue({
                                    fieldId: 'custbody_ns_serie_cxc_location'
                                });
                                if ((serie == '' || serie == null) && (serieLocation == '' || serieLocation == null)) {
                                    objRecord.setValue({
                                        fieldId: 'custbody_ns_num_correlativo',
                                        value: ''
                                    });
                                    return true;
                                }
                                actualizarCorrelativo(context, name);
                            }
                        }
                    }
                    return true;
                }

            } catch (e) {
                log.error('NS - Error - validateField', e);
            }

            return true;
        }

        function saveRecord(context) {

            try {

                var objRecord = context.currentRecord;
                //log.error('id', currentRecord.id);
                var subsidiary = objRecord.getValue({
                    fieldId: 'subsidiary'
                });

                if (mode == 'create' || mode == 'edit' || mode == 'copy') {
                    //Monto en Letras
                    if (validarFeature(subsidiary, 7)) {
                        var total = objRecord.getValue({
                            fieldId: 'total'
                        });
                        var currency = objRecord.getValue({
                            fieldId: 'currencysymbol'
                        });
                        var currencyTxt = '';
                        switch (currency) {
                            case 'PEN':
                                currencyTxt = 'SOLES';
                                break;
                            case 'USD':
                                currencyTxt = 'DÓLARES AMERICANOS';
                                break;
                        }
                        var letras = montoLetras(total, currencyTxt);
                        objRecord.setValue({
                            fieldId: 'custbody_ns_amount_words',
                            value: letras
                        });
                    }

                    if (validarFeature(subsidiary, 5)) {

                      objRecord.setValue('tranid','');
                    
                    }
                }

            } catch (e) {
                log.error('NS - Error - saveRecord', e);
            }

            return true;
        }

        function actualizarCorrelativo(context, name) {

            try {

                var objRecord = context.currentRecord;
                var serie = objRecord.getValue({
                    fieldId: name
                });
                console.log('selected Serie', serie);

                if (serie != '' && serie != null) {
                    obtenerCorraletivoSerie_v2(serie, objRecord, false);
                }
            } catch (e) {
                log.error('NS - Error - actualizarCorrelativo', e);
            }
        }

        function montoLetras(total, currencyTxt) {

            try {
                total = total + '';
                var montoEntero = '';
                var montoDecimal = '';
                var unidades = new Array('MIL', 'MILLONES', 'MIL', 'BILLONES', 'MIL', 'TRILLONES', 'MIL', 'CUATRILLONES');
                var isDecimal = false;

                // Separación de Monto Entero y Monto Decimal
                for (var i = 0; i < total.length; i++) {
                    var caracterTotal = total.substr(i, 1);
                    if (caracterTotal == '.') {
                        isDecimal = true;
                    } else {
                        if (!isDecimal) {
                            montoEntero = montoEntero + caracterTotal;
                        } else {
                            montoDecimal = montoDecimal + caracterTotal;
                        }
                    }
                }

                // Monto Decimal
                switch (montoDecimal.length) {
                    case 0: // No hay decimales
                        montoDecimal = '00';
                        break;
                    case 1: // Un decimal
                        montoDecimal = montoDecimal + '0';
                }

                //log.error('montoDecimal', montoDecimal);

                // Monto Entero
                var grupo = new Array();
                var nGrupos = parseInt(montoEntero.length / 3);

                // nGrupos: Contiene el Monto Entero en grupos de 3 de derecha a izquierda
                if (nGrupos > 0) {
                    for (var j = 1; j <= nGrupos; j++) {
                        grupo[j - 1] = montoEntero.substr((montoEntero.length - 3 * j), 3);
                    }
                }
                if (montoEntero.length % 3 != 0) {
                    grupo[grupo.length] = montoEntero.substr(0, montoEntero.length % 3);
                }

                var txtGrupo = new Array();
                for (var k = 0; k < grupo.length; k++) {
                    if (grupo[k].length == 3) {
                        txtGrupo[k] = '';
                        var txt3 = '';
                        var txt2 = '';
                        var txt1 = '';
                        var flag0 = '';

                        // Tercer digito del k grupo
                        switch (parseInt(grupo[k].substr(2, 1))) {
                            case 0:
                                flag0 = '1';
                                break;
                            case 1:
                                txt3 = 'UN';
                                break;
                            case 2:
                                txt3 = 'DOS';
                                break;
                            case 3:
                                txt3 = 'TRES';
                                break;
                            case 4:
                                txt3 = 'CUATRO';
                                break;
                            case 5:
                                txt3 = 'CINCO';
                                break;
                            case 6:
                                txt3 = 'SEIS';
                                break;
                            case 7:
                                txt3 = 'SIETE';
                                break;
                            case 8:
                                txt3 = 'OCHO';
                                break;
                            case 9:
                                txt3 = 'NUEVE';
                                break;
                        }

                        // Segundo y Tercer digito del k grupo
                        switch (parseInt(grupo[k].substr(1, 2))) {
                            case 10:
                                txt3 = 'DIEZ';
                                break;
                            case 11:
                                txt3 = 'ONCE';
                                break;
                            case 12:
                                txt3 = 'DOCE';
                                break;
                            case 13:
                                txt3 = 'TRECE';
                                break;
                            case 14:
                                txt3 = 'CATORCE';
                                break;
                            case 15:
                                txt3 = 'QUINCE';
                                break;
                            case 16:
                                txt3 = 'DIECISEIS';
                                break;
                            case 17:
                                txt3 = 'DIECISIETE';
                                break;
                            case 18:
                                txt3 = 'DIECIOCHO';
                                break;
                            case 19:
                                txt3 = 'DIECINUEVE';
                                break;
                            case 20:
                                txt3 = 'VEINTE';
                                break;
                            case 21:
                                txt3 = 'VEINTIUN';
                                break;
                            case 22:
                                txt3 = 'VEINTIDOS';
                                break;
                            case 23:
                                txt3 = 'VEINTITRES';
                                break;
                            case 24:
                                txt3 = 'VEINTICUATRO';
                                break;
                            case 25:
                                txt3 = 'VEINTICINCO';
                                break;
                            case 26:
                                txt3 = 'VEINTISEIS';
                                break;
                            case 27:
                                txt3 = 'VEINTISIETE';
                                break;
                            case 28:
                                txt3 = 'VEINTIOCHO';
                                break;
                            case 29:
                                txt3 = 'VEINTINUEVE';
                                break;
                        }

                        // Segundo digito del k grupo
                        switch (parseInt(grupo[k].substr(1, 1))) {
                            case 3:
                                txt2 = 'TREINTA';
                                break;
                            case 4:
                                txt2 = 'CUARENTA';
                                break;
                            case 5:
                                txt2 = 'CINCUENTA';
                                break;
                            case 6:
                                txt2 = 'SESENTA';
                                break;
                            case 7:
                                txt2 = 'SETENTA';
                                break;
                            case 8:
                                txt2 = 'OCHENTA';
                                break;
                            case 9:
                                txt2 = 'NOVENTA';
                                break;
                        }
                        // Si el segundo digito del k grupo es mayor a 3, se le agrega la Y
                        if (parseInt(grupo[k].substr(2, 1)) != 0 && txt2 != '') {
                            txt2 = txt2 + ' Y ';
                        }
                        // Primero, Segundo y Tercer digito del k grupo
                        if (parseInt(grupo[k].substr(0, 3)) == 100) {
                            txt3 = 'CIEN';
                        } else {
                            // Primer digito del k grupo
                            switch (parseInt(grupo[k].substr(0, 1))) {
                                case 1:
                                    txt1 = 'CIENTO';
                                    break;
                                case 2:
                                    txt1 = 'DOSCIENTOS';
                                    break;
                                case 3:
                                    txt1 = 'TRESCIENTOS';
                                    break;
                                case 4:
                                    txt1 = 'CUATROCIENTOS';
                                    break;
                                case 5:
                                    txt1 = 'QUINIENTOS';
                                    break;
                                case 6:
                                    txt1 = 'SEISCIENTOS';
                                    break;
                                case 7:
                                    txt1 = 'SETECIENTOS';
                                    break;
                                case 8:
                                    txt1 = 'OCHOCIENTOS';
                                    break;
                                case 9:
                                    txt1 = 'NOVECIENTOS';
                                    break;
                            }
                        }
                        txtGrupo[k] = txt1 + ' ' + txt2 + txt3;
                    } else {
                        txtGrupo[k] = '';
                        var txt3 = '';
                        var txt2 = '';
                        var flag0 = '';

                        // Si el k grupo tiene UN digito
                        if (grupo[k].length == 1) {
                            switch (parseInt(grupo[k].substr(0, 1))) {
                                case 0:
                                    flag0 = '1';
                                    break;
                                case 1:
                                    txt3 = 'UN';
                                    break;
                                case 2:
                                    txt3 = 'DOS';
                                    break;
                                case 3:
                                    txt3 = 'TRES';
                                    break;
                                case 4:
                                    txt3 = 'CUATRO';
                                    break;
                                case 5:
                                    txt3 = 'CINCO';
                                    break;
                                case 6:
                                    txt3 = 'SEIS';
                                    break;
                                case 7:
                                    txt3 = 'SIETE';
                                    break;
                                case 8:
                                    txt3 = 'OCHO';
                                    break;
                                case 9:
                                    txt3 = 'NUEVE';
                                    break;
                            }
                            txtGrupo[k] = txt3;
                        } else { // Si el k grupo DOS digitos
                            //Segundo digito del k grupo
                            switch (parseInt(grupo[k].substr(1, 1))) {
                                case 0:
                                    flag0 = '1';
                                    break;
                                case 1:
                                    txt3 = 'UN';
                                    break;
                                case 2:
                                    txt3 = 'DOS';
                                    break;
                                case 3:
                                    txt3 = 'TRES';
                                    break;
                                case 4:
                                    txt3 = 'CUATRO';
                                    break;
                                case 5:
                                    txt3 = 'CINCO';
                                    break;
                                case 6:
                                    txt3 = 'SEIS';
                                    break;
                                case 7:
                                    txt3 = 'SIETE';
                                    break;
                                case 8:
                                    txt3 = 'OCHO';
                                    break;
                                case 9:
                                    txt3 = 'NUEVE';
                                    break;
                            }
                            //Primer y segundo digito del k grupo
                            switch (parseInt(grupo[k].substr(0, 2))) {
                                case 10:
                                    txt3 = 'DIEZ';
                                    break;
                                case 11:
                                    txt3 = 'ONCE';
                                    break;
                                case 12:
                                    txt3 = 'DOCE';
                                    break;
                                case 13:
                                    txt3 = 'TRECE';
                                    break;
                                case 14:
                                    txt3 = 'CATORCE';
                                    break;
                                case 15:
                                    txt3 = 'QUINCE';
                                    break;
                                case 16:
                                    txt3 = 'DIECISEIS';
                                    break;
                                case 17:
                                    txt3 = 'DIECISIETE';
                                    break;
                                case 18:
                                    txt3 = 'DIECIOCHO';
                                    break;
                                case 19:
                                    txt3 = 'DIECINUEVE';
                                    break;
                                case 20:
                                    txt3 = 'VEINTE';
                                    break;
                                case 21:
                                    txt3 = 'VEINTIUN';
                                    break;
                                case 22:
                                    txt3 = 'VEINTIDOS';
                                    break;
                                case 23:
                                    txt3 = 'VEINTITRES';
                                    break;
                                case 24:
                                    txt3 = 'VEINTICUATRO';
                                    break;
                                case 25:
                                    txt3 = 'VEINTICINCO';
                                    break;
                                case 26:
                                    txt3 = 'VEINTISEIS';
                                    break;
                                case 27:
                                    txt3 = 'VEINTISIETE';
                                    break;
                                case 28:
                                    txt3 = 'VEINTIOCHO';
                                    break;
                                case 29:
                                    txt3 = 'VEINTINUEVE';
                                    break;
                            }
                            // Primer Digito del k grupo
                            switch (parseInt(grupo[k].substr(0, 1))) {
                                case 3:
                                    txt2 = 'TREINTA';
                                    break;
                                case 4:
                                    txt2 = 'CUARENTA';
                                    break;
                                case 5:
                                    txt2 = 'CINCUENTA';
                                    break;
                                case 6:
                                    txt2 = 'SESENTA';
                                    break;
                                case 7:
                                    txt2 = 'SETENTA';
                                    break;
                                case 8:
                                    txt2 = 'OCHENTA';
                                    break;
                                case 9:
                                    txt2 = 'NOVENTA';
                                    break;
                            }
                            if (flag0 != '1' && txt2 != '') {
                                txt2 = txt2 + ' Y ';
                            }
                            txtGrupo[k] = txt2 + txt3;
                        }
                    }
                } // Fin For Grupos

                var letras = '';
                for (var m = 0; m < txtGrupo.length; m++) {
                    if (m == 0) {
                        letras = txtGrupo[m] + letras;
                    } else {
                        if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'MILLONES') {
                            letras = txtGrupo[m] + ' MILLON ' + letras;
                        } else {
                            if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'BILLONES') {
                                letras = txtGrupo[m] + ' BILLON ' + letras;
                            } else {
                                if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'TRILLONES') {
                                    letras = txtGrupo[m] + ' TRILLON ' + letras;
                                } else {
                                    if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'CUATRILLONES') {
                                        letras = txtGrupo[m] + ' CUATRILLON ' + letras;
                                    } else {
                                        if (txtGrupo[m] == ' ') {
                                            letras = '' + letras;
                                        } else {
                                            letras = txtGrupo[m] + ' ' + unidades[m - 1] + ' ' + letras;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                letras = letras + ' CON ' + montoDecimal + '/100 ' + currencyTxt.toUpperCase();

                return letras;

            } catch (e) {
                log.error('NS - Error - montoLetras', e);
            }
        }

        function fieldChanged(scriptContext) {
            try {
                //log.error("inicio fieldchanged");
                var objRecord = scriptContext.currentRecord;
                var fieldId = scriptContext.fieldId;
                var subsidiary = objRecord.getValue({
                    fieldId: 'subsidiary'
                });
                
                if (fieldId == 'custbody_ns_record_ref' && objRecord.getValue('custbody_ns_record_ref')) {

                    if (validarFeature(subsidiary, 7)) {
                        var busqSeries = search.create({
                            type: 'transaction',
                            columns: ['custbody_ns_series_cxc.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxc_location.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxp'],
                            filters: [['internalid', 'anyof', objRecord.getValue('custbody_ns_record_ref')]]
                        });

                        var resultSeries = busqSeries.run().getRange(0, 100);
                        if (resultSeries != null && resultSeries.length != 0) {
                            var row = resultSeries[0].columns;
                            if (resultSeries[0].recordType == 'vendorbill') {
                                objRecord.setValue('custbody_ns_doc_serie_ref', resultSeries[0].getValue(row[2]));
                            } else {
                                if (resultSeries[0].getValue(row[0])) {
                                    objRecord.setValue('custbody_ns_doc_serie_ref', resultSeries[0].getValue(row[0]));
                                } else if (serie_loc = resultSeries[0].getValue(row[1])) {
                                    objRecord.setValue('custbody_ns_doc_serie_ref', resultSeries[0].getValue(row[1]));
                                }
                            }
                        }
                    }
                }
                var Reference = objRecord.getValue('custbody_ns_record_ref');
                if (fieldId == 'custbody_ns_record_ref_end_cust_1' && objRecord.getValue('custbody_ns_record_ref_end_cust_1')) {

                    if (validarFeature(subsidiary, 7)) {
                        var BusqReference = search.create({
                            type: 'transaction',
                            columns: ['custbody_ns_series_cxc.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxc_location.custrecord_ns_serie_impresion', 'custbody_ns_document_type', 'custbody_ns_num_correlativo', 'trandate'],
                            filters: [['internalid', 'anyof', objRecord.getValue('custbody_ns_record_ref_end_cust_1')]]
                        });

                        var resultReference = BusqReference.run().getRange(0, 100);
                        //log.error("Resultado", resultReference);
                        if (resultReference != null && resultReference.length != 0) {
                            var row = resultReference[0].columns;
                            var serie = resultReference[0].getValue(row[0]);
                            var serieloc = resultReference[0].getValue(row[1]);
                            var tipodoc = resultReference[0].getValue(row[2]);
                            var Numdoc = resultReference[0].getValue(row[3]);
                            var fechadoc = resultReference[0].getValue(row[4]);
                            if (serieloc) {
                                objRecord.setValue('custbody_ns_doc_serie_ref', serieloc);
                            } else {
                                objRecord.setValue('custbody_ns_doc_serie_ref', serie);
                            }
                            objRecord.setValue('custbody_ns_doc_ref_type', tipodoc);
                            //log.error("Resultado", FormatoDDMMYYYY(fechadoc));
                            objRecord.setValue({
                                fieldId: 'custbody_ns_doc_ref_date',
                                value: format.parse({
                                    value: fechadoc,
                                    type: format.Type.DATE
                                })
                            });
                            objRecord.setValue('custbody_ns_num_doc_ref', Numdoc);
                        }
                    }
                }
            } catch (err) {
                log.error("Error", "[ fieldChanged ] " + err);
            }
        }
        function validarFeature(subsidiary, idFeature) {

            try {

                if (subsidiary == null || subsidiary == '')
                    return false;

                var filtros = new Array();
                filtros[0] = search.createFilter({
                    name: 'isinactive',
                    operator: 'is',
                    values: ['F']
                });
                filtros[1] = search.createFilter({
                    name: 'internalid',
                    operator: 'is',
                    values: idFeature
                });
                filtros[2] = search.createFilter({
                    name: 'custrecord_ns_feature_subsidiary',
                    operator: 'anyof',
                    values: subsidiary
                });
                var searchFeatures = search.create({
                    type: "customrecord_ns_features",
                    filters: filtros,
                    columns: ['internalid']
                });
                resultSearchFeatures = searchFeatures.run().getRange({
                    start: 0,
                    end: 10
                });
                if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
                    return true;
                }

            } catch (e) {
                log.error('NS - Error - validarFeature', e);
            }

            return false;

        }

        function actualizarCorrelativoVista() {
            try {

                var objRecord = currentRecord.get();
                var selectedSerie = '';

                var transAux = record.load({
                    type: objRecord.type,
                    id: objRecord.id,
                    isDynamic: true
                });

                var serie_aux = transAux.getValue({
                    fieldId: 'custbody_ns_series_cxc'
                });

                if (serie_aux == '' || serie_aux == null) {
                    selectedSerie = transAux.getValue({
                        fieldId: 'custbody_ns_serie_cxc_location'
                    });
                } else {
                    selectedSerie = serie_aux
                }

                if (selectedSerie != '' && selectedSerie != null) {

                    obtenerCorraletivoSerie_v2(selectedSerie, transAux, true);

                    if (language == 'es') {
                        alert("Se realizó la actualización del correlativo.");
                    } else {
                        alert("The update of the correlative was carried out.");
                    }

                    location.reload();
                }

            } catch (e) {
                if (language == 'es') {
                    alert('Se produjo un error inesperado.');
                } else {
                    alert('There was an unexpected error.');
                }
                log.error('NS - Error - actualizarCorrelativoVista', e);
            }
        }

        function obtenerCorraletivoSerie(selectedSerie, objRecord, updateSerieRecord) {

            var searchSerie = search.lookupFields({
                type: 'customrecord_ns_serie_cxc',
                id: selectedSerie,
                columns: ['custrecord_ns_serie_inicio', 'custrecord_ns_digitos']
            });
            var inicioSerie = searchSerie.custrecord_ns_serie_inicio;
            var digSerie = searchSerie.custrecord_ns_digitos;

            if (inicioSerie == '' || inicioSerie == null) {
                inicioSerie = 0;
            }

            if (digSerie == 0 || digSerie == null) {
                digSerie = 0;
            }
            numCorrelativo = parseInt(inicioSerie) + 1;
            var numCorrelativoString = numCorrelativo + '';
            var difDigitos = digSerie - numCorrelativoString.length

            for (var i = 0; i < difDigitos; i++) {
                numCorrelativoString = '0' + numCorrelativoString;
            }

            objRecord.setValue({
                fieldId: 'custbody_ns_num_correlativo',
                value: numCorrelativoString
            });

            if (updateSerieRecord) {
                objRecord.save();
                record.submitFields({
                    type: 'customrecord_ns_serie_cxc',
                    id: selectedSerie,
                    values: {
                        custrecord_ns_serie_inicio: numCorrelativo
                    },
                    options: {
                        enableSourcing: false,
                        ignoreMandatoryFields: true
                    }
                });
            }

        }

        function obtenerCorraletivoSerie_v2(selectedSerie, objRecord) {

            var SERIE_RECORD = {
                type: 'customrecord_ns_serie_cxc',
                fields: {
                    print: 'custrecord_ns_serie_impresion',
                    digits: 'custrecord_ns_digitos',
                    firstValue: 'custrecord_ns_serie_first_value',
                    start: 'custrecord_ns_serie_inicio'
                }
            }

            var BATCH_SERIE_RECORD = {
                type: 'customrecord_ns_serie_preimpreso',
                fields: {
                    subsidiary: 'custrecord_ns_serie_preimpreso_subsi',
                    serie: 'custrecord_ns_serie_preimpreso_value',
                    base: 'custrecord_ns_serie_preimpreso_base',
                    preprinted: 'custrecord_ns_serie_preimpreso_preprint',
                    transactionType: 'custrecord_ns_serie_preimpreso_t_type',
                    transaction: 'custrecord_ns_serie_preimpreso_trans'
                }
            }

            var number = 0;
            search.create({
                type: BATCH_SERIE_RECORD.type,
                filters: [
                    [BATCH_SERIE_RECORD.fields.serie, 'anyof', selectedSerie]
                ],
                columns:
                    [{
                        name: "internalid",
                        summary: "COUNT",
                    }]
            }).run().each(function (node) {
                number = Number(node.getValue(node.columns[0]));
                return false;
            });

            var serieRecord = record.load({ type: SERIE_RECORD.type, id: selectedSerie })

            var digits = Number(serieRecord.getValue(SERIE_RECORD.fields.digits));
            var base = Number(serieRecord.getValue(SERIE_RECORD.fields.firstValue));
            if (!base) {
                base = Number(serieRecord.getValue(SERIE_RECORD.fields.start));
                serieRecord.setValue(SERIE_RECORD.fields.firstValue, base);
                serieRecord.save({ disableTriggers: true });
            }

            number = base + number + 1;

            console.log('current Number', number)

            var printedNumber = "" + number;
            var pendingDigits = digits - printedNumber.length;

            for (var i = 0; i < pendingDigits; i++) {
                printedNumber = "0" + printedNumber;
            }

            objRecord.setValue({
                fieldId: 'custbody_ns_num_correlativo',
                value: printedNumber
            });
        }

        function actualizarCorrelativoVista_v2() {

            var recordContext = currentRecord.get();

            var transaction = recordContext.id;
            var transactionType = recordContext.type;

            var transactionData = search.lookupFields({
                type: 'transaction',
                id: transaction,
                columns: ['subsidiary', 'custbody_ns_series_cxc', 'custbody_ns_serie_cxc_location']
            });

            var subsidiary = transactionData['subsidiary'][0].value;

            var serieGlobal = transactionData['custbody_ns_series_cxc'].length > 0 ?
                transactionData['custbody_ns_series_cxc'][0].value : '';

            var serieLocation = transactionData['custbody_ns_serie_cxc_location'].length > 0 ?
                transactionData['custbody_ns_serie_cxc_location'][0].value : '';

            var serie = serieGlobal ? serieGlobal : serieLocation;

            var BATCH_SERIE_RECORD = {
                type: 'customrecord_ns_serie_preimpreso',
                fields: {
                    subsidiary: 'custrecord_ns_serie_preimpreso_subsi',
                    serie: 'custrecord_ns_serie_preimpreso_value',
                    base: 'custrecord_ns_serie_preimpreso_base',
                    preprinted: 'custrecord_ns_serie_preimpreso_preprint',
                    transactionType: 'custrecord_ns_serie_preimpreso_t_type',
                    transaction: 'custrecord_ns_serie_preimpreso_trans'
                }
            }

            var baseNumber = search.lookupFields({
                type: 'customrecord_ns_serie_cxc',
                id: serie,
                columns: ['custrecord_ns_serie_first_value']
            });

            baseNumber = Number(baseNumber['custrecord_ns_serie_first_value'])

            var batchRecord = record.create({ type: BATCH_SERIE_RECORD.type });

            batchRecord.setValue(BATCH_SERIE_RECORD.fields.subsidiary, subsidiary);
            batchRecord.setValue(BATCH_SERIE_RECORD.fields.serie, serie);
            batchRecord.setValue(BATCH_SERIE_RECORD.fields.transaction, transaction);
            batchRecord.setValue(BATCH_SERIE_RECORD.fields.transactionType, transactionType);
            batchRecord.setValue(BATCH_SERIE_RECORD.fields.base, baseNumber);
            batchRecord.save();

            window.location.reload();

        }


        return {
            pageInit: pageInit,
            validateField: validateField,
            saveRecord: saveRecord,
            fieldChanged: fieldChanged,
            actualizarCorrelativoVista: actualizarCorrelativoVista,
            actualizarCorrelativoVista_v2: actualizarCorrelativoVista_v2
        };

    });