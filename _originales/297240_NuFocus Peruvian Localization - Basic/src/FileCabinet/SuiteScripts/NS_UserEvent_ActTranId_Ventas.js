/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define([
    'N/log',
    'N/runtime',
    'N/record',
    'N/search',
    './NF.PE.Detraction/NS_Library_PE_WHT_Detractions',
    './NF - Automatic Set/NF_Library_AutomaticSetTransaction',
    './NF - Update PrePrinted/NF_Library_preprintedManager'
],

    function (
        log,
        runtime,
        record,
        search,
        DetractionModule,
        automaticSetModule,
        preprintedManager
    ) {

        var userObj = runtime.getCurrentUser();

        function beforeLoad(context) {
            try {

                automaticSetModule.setBasicForm(context.form, context.newRecord, context.type);
                log.debug('BeforeLoad', 'Init');
                log.debug('BeforeLoad.Context', context.type);
                log.debug('BeforeLoad.execution', runtime.executionContext);

                var formContext = context.form;
                var type = context.type;
                var currentRecord = context.newRecord;
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });

                // Validación de Feature de Correlativo Ventas Serie
                if (validarFeature(subsidiary, 5)) {

                       if(context.type =='view'){
                  preprintedManager.checkAndRedirectDuplicate(context.newRecord)
                }
                  
                    if (type == context.UserEventType.VIEW && userObj.roleId == 'administrator') {
                    formContext.addButton({
                        id: 'custpage_btnActualizarCorrelativo',
                        label: 'Actualizar Correlativo',
                        functionName: 'actualizarCorrelativoVista_v2'
                    });
                    formContext.clientScriptModulePath = './NS_Client_Sales.js';
                }
                }
                

            } catch (e) {
                log.error('NS - Error - beforeLoad', e);
            }

            return true;
        }

        function beforeSubmit(context) {

            try {


                //log.debug('beforeSubmit', context);

                if (context.type == 'delete') return;
                automaticSetModule.execute_Before(context.newRecord, context.type);


                if (context.type !== context.UserEventType.CREATE && context.type !== context.UserEventType.EDIT && context.type !== context.UserEventType.COPY) {
                    return;
                }

                var currentRecord = context.newRecord;

                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });

                // Validación de Feature de Correlativo Ventas Serie
                if (validarFeature(subsidiary, 5)) {
                    var CreatedFrom = currentRecord.getValue({ fieldId: 'createdfrom' });
                  var TypeTransaction = currentRecord.getValue({ fieldId: 'type' });
                  if (TypeTransaction == 'custinvc'){
                    if (CreatedFrom != '' && CreatedFrom != null){
                    var BusquedaDET_SO = search.lookupFields({
                      type: search.Type.SALES_ORDER,
                      id: CreatedFrom,
                      columns: ['custbody_ns_concept_detracc']
                      });
                    log.error('BusquedaDET_SO',BusquedaDET_SO.custbody_ns_concept_detracc[0]);
                    if (BusquedaDET_SO.custbody_ns_concept_detracc[0] !=''&& BusquedaDET_SO.custbody_ns_concept_detracc[0] != null){
                      var ConceptDet = BusquedaDET_SO.custbody_ns_concept_detracc[0].value;
                     if (ConceptDet != 1){
                       currentRecord.setValue({
                            fieldId: 'custbody_ns_concept_detracc',
                            value: ConceptDet,
                            ignoreFieldChange: true
                        });
                     }
                    }
                     
                  }
                  }
                }

                // Validación de Feature
                if (validarFeature(subsidiary, 4)) {

                    var nsDocument = currentRecord.getValue('custbody_ns_document_type');
                    var nsNumber = currentRecord.getValue('custbody_ns_num_correlativo')
                    var nsSerieLocation = currentRecord.getValue('custbody_ns_series_cxc');
                    var docuType;

                    //log.error('nsDocument - nsNumber - nsSerieLocation', nsDocument + ' - ' + nsNumber + ' - ' + nsSerieLocation);

                    switch (nsDocument) {
                        case '2':
                            docuType = 'FA';
                            break;
                        case '4':
                            docuType = 'BV';
                            break;
                        case '9':
                            docuType = 'ND';
                            break;
                        case '8':
                            docuType = 'NC';
                            break;
                        case '10':
                            docuType = 'GR';
                            break;
                        case '1':
                            docuType = 'OT';
                            break;
                        default:
                            docuType = '';
                            break;
                    }

                    if (nsSerieLocation == null || nsSerieLocation == '') {
                        nsSerieLocation = currentRecord.getValue('custbody_ns_serie_cxc_location');
                    }

                    if (nsSerieLocation != '' && nsSerieLocation != null) {
                        var nsSerieLocTxt = search.lookupFields({
                            type: 'customrecord_ns_serie_cxc',
                            id: nsSerieLocation,
                            columns: ['name']
                        });
                        nsSerieLocTxt = nsSerieLocTxt.name;
                        log.error('nsSerieLocTxt', nsSerieLocTxt);
                    }

                    if (docuType != '' && nsSerieLocTxt != null && nsSerieLocTxt != '' && nsNumber != null && nsNumber != '') {
                      log.error('Entra Actualizar TRANID');

                        currentRecord.setValue({
                            fieldId: 'tranid',
                            value: docuType + ' ' + nsSerieLocTxt + '-' + nsNumber
                        });
                    }
                }
                //var currentRecord = context.currentRecord;
                //log.error('id', currentRecord.id);
                /*var subsidiary = currentRecord.getValue({
                  fieldId: 'subsidiary'
                });*/

                //Monto en Letras
                if (validarFeature(subsidiary, 7)) {
                    //log.error('entra');
                    var total = currentRecord.getValue({
                        fieldId: 'total'
                    });
                    var currency = currentRecord.getValue({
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
                    currentRecord.setValue({
                        fieldId: 'custbody_ns_amount_words',
                        value: letras
                    });
                }
                //}

                return true;

            } catch (e) {
                log.error('NS - Error beforeSubmit', e);
            }

            return true;
        }

        function correlativoSerie(currentRecord) {

            try {

                var numCorrelativo = '';
                //var currentRecord = context.currentRecord;
                var selectedSerie = '';

                //Si debe haber serie. porque se esta importando.
                var serie_aux = currentRecord.getValue({
                    fieldId: 'custbody_ns_series_cxc'
                });

                if (serie_aux == '' || serie_aux == null) {
                    selectedSerie = currentRecord.getValue({
                        fieldId: 'custbody_ns_serie_cxc_location'
                    });
                } else {
                    selectedSerie = serie_aux
                }

                if (selectedSerie != '' && selectedSerie != null) {

                    var searchSerie = search.lookupFields({
                        type: 'customrecord_ns_serie_cxc',
                        id: selectedSerie,
                        columns: ['custrecord_ns_serie_inicio', 'custrecord_ns_digitos']
                    });
                    var inicioSerie = searchSerie.custrecord_ns_serie_inicio;
                    var digSerie = searchSerie.custrecord_ns_digitos;

                    //if (inicioSerie != 0 && inicioSerie != null) {
                    if (inicioSerie == '' || inicioSerie == null) {
                        inicioSerie = 0;
                    }

                    if (digSerie == 0 || digSerie == null) {
                        digSerie = 0;
                    }
                    //var numCorrelativo = parseInt(inicioSerie) + 1;
                    numCorrelativo = parseInt(inicioSerie) + 1;
                    var numCorrelativoString = numCorrelativo + '';
                    var difDigitos = digSerie - numCorrelativoString.length

                    for (var i = 0; i < difDigitos; i++) {
                        numCorrelativoString = '0' + numCorrelativoString;
                    }

                    //Validacion que no permite restarle numeros al correlativo en la transaccion.
                    currentRecord.setValue({
                        fieldId: 'custbody_ns_num_correlativo',
                        value: numCorrelativoString
                    });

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
                    //}
                }

            } catch (e) {
                log.error('NS - Error - correlativoSerie', e);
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

        function afterSubmit(context) {

          var currentRecord = context.newRecord;
          var subsidiary = currentRecord.getValue({ fieldId: 'subsidiary' });
                // Validación de Feature de Correlativo Ventas Serie
                if (validarFeature(subsidiary, 5)) {
                    var correlativo = currentRecord.getValue('custbody_ns_num_correlativo')
                       log.error('Validar Correlativo', "Correlativo:"+correlativo+" Contexto:"+context.type+" Runtime:"+runtime.executionContext);
                    if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.COPY) {
                      if (runtime.executionContext == 'USERINTERFACE' ){
                        log.error('Entra Correlativo Ventas');
                        preprintedManager.printPreprintNumber(context.newRecord);
                      } else if( runtime.executionContext != 'USERINTERFACE' && (correlativo == '' || correlativo == null )){
                        log.error('Entra Correlativo Ventas');
                        preprintedManager.printPreprintNumber(context.newRecord);
                      } else {
                      log.error('No entra Correlativo Ventas');
                        
                    } 
                    }
                }
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        };
    });