/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/record', 'N/search','N/log'],

  function(runtime, record, search,log) {

    var mode = "";
    var userObj = runtime.getCurrentUser();
    var language = userObj.getPreference({
      name: "LANGUAGE"
    });
    var language = language.substring(0, 2);

    function pageInit(context) {

      mode = context.mode;
      return true;

    }

    function saveRecord(context) {

      try {

        var currentRecord = context.currentRecord;
        var transactionType = context.currentRecord.type;

        if (mode == 'create' || mode == 'edit' || mode == 'copy') {

          var subsidiary = currentRecord.getValue({
            fieldId: 'subsidiary'
          });

          if (validarFeature(subsidiary, 7)) {

            var entity = currentRecord.getValue({
              fieldId: 'entity'
            });
  
            var documentType = currentRecord.getValue({
              fieldId: 'custbody_ns_document_type'
            });
  
            var serie = currentRecord.getValue({
              fieldId: 'custbody_ns_serie_cxp'
            });
  
            var numCorrelativo = currentRecord.getValue({
              fieldId: 'custbody_ns_num_correlativo'
            });
  
            var serieFilter = eliminarCeros(serie, true);
            var numCorrelativoFilter = eliminarCeros(numCorrelativo, true);
  
            serie = eliminarCeros(serie, false);
            numCorrelativo = eliminarCeros(numCorrelativo, false);
  
            var searchBill = search.create({
              type: transactionType,
              filters: [
                ["mainline", "is", "T"],
                "AND",
                ["vendor.internalid", "is", entity],
                "AND",
                ["custbody_ns_document_type", "anyof", documentType],
                "AND",
                ["custbody_ns_serie_cxp", "contains", serieFilter],
                "AND",
                ["custbody_ns_num_correlativo", "contains", numCorrelativoFilter]
              ],
              columns: ['internalid', 'custbody_ns_document_type', 'custbody_ns_serie_cxp', 'custbody_ns_num_correlativo']
            });
  
            var startRange = 0;
            var endRange = 1000;
  
            do {
  
              var resultSearchBill = searchBill.run().getRange({
                start: startRange,
                end: endRange
              });
  
              if (resultSearchBill.length != null && resultSearchBill.length > 0) {
  
                for (var i = 0; i < resultSearchBill.length; i++) {
  
                  if (mode == 'edit') {
                    var internalId = currentRecord.getValue({
                      fieldId: 'id'
                    });
                    var internalidAux = resultSearchBill[i].getValue({
                      name: 'internalid'
                    });
                    if (internalidAux == internalId) {
                      continue;
                    }
                  }
                  var serieAux = resultSearchBill[i].getValue({
                    name: 'custbody_ns_serie_cxp'
                  });
                  var numCorrelativoAux = resultSearchBill[i].getValue({
                    name: 'custbody_ns_num_correlativo'
                  });
  
                  serieAux = eliminarCeros(serieAux, false);
                  numCorrelativoAux = eliminarCeros(numCorrelativoAux, false);
  
                  if (serie == serieAux && numCorrelativo == numCorrelativoAux) {
                    if (language == 'es') {
                      alert('El Tipo de Documento, Serie CXP y Número ya se han registrado para el proveedor.');
                    } else {
                      alert('The Document Type, Serie CXP and Number have already been registered for the vendor.');
                    }
                    return false;
                  }
                }
                startRange = endRange;
                endRange = startRange + 1000;
              }
            } while (resultSearchBill.length == 1000);
          }

        }

      } catch (e) {
        log.error('NS - Error - saveRecord', e);
      }

      return true;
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
            if (k == (numSplitAux.length -1)) {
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


    return {
      pageInit: pageInit,
      saveRecord: saveRecord
    };

  });