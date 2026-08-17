/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/record', 'N/search'],

  function (runtime, record, search) {

    var mode = "";
    var oldNumCorrelativo = '';
    var oldSerie = '';

    function pageInit(scriptContext) {
            //console.log("pageinit", "pageinit");
            mode = scriptContext.mode;
            var currentRecord = scriptContext.currentRecord;
            var RecordRelated = currentRecord.getValue('custrecord_ns_related_tx');
            //alert('La transaccion es "'+RecordRelated+'" ');
            try {
              if (mode == 'copy' || mode == 'create') {
                var Customer = ValidarEntity(RecordRelated);
                //alert('El cliente es "'+Customer+'" ');
                currentRecord.setValue('custrecord_ns_entity', Customer);
              }
            } catch (err) {
                log.error("Error", "[ pageInit ] " + err);
            }
            return true;
        }

    function fieldChanged(scriptContext) {
      try {
        //log.error("inicio fieldchanged");
        var currentRecord = scriptContext.currentRecord;
        var fieldId = scriptContext.fieldId;
        var recordref = currentRecord.getValue('custrecord_ns_ref_record');
        var RecordRelated = currentRecord.getValue('custrecord_ns_related_tx')
        //log.error("entity", entity);
        //currentRecord.setValue('custrecord_ns_entity', entity);
        //log.error("recordref", recordref);
        if (fieldId == 'custrecord_ns_related_tx'){
          if (RecordRelated != null || RelatedRecord != ''){
            var Customer = ValidarEntity(RecordRelated);
                //alert('El cliente es "'+Customer+'" ');
                currentRecord.setValue('custrecord_ns_entity', Customer);
          }
        }
        if (fieldId == 'custrecord_ns_ref_record') {
          if (recordref) {
            //log.error("recordref", recordref);
            var busqSeries = search.create({
              type: 'transaction',
              columns: ['custbody_ns_series_cxc.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxc_location.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxp','fxamount','exchangerate'],
              filters: [['internalid', 'anyof', currentRecord.getValue('custrecord_ns_ref_record')]]
            });
            var resultSeries = busqSeries.run().getRange(0, 100);
            //log.error("Resultado", resultSeries);
            if (resultSeries != null && resultSeries.length != 0) {
              var row = resultSeries[0].columns;
              var monto = (resultSeries[0].getValue(row[3]));
              currentRecord.setValue('custrecord_ns_ref_amt', monto);
              //log.error("monto", monto);
              if (resultSeries[0].recordType == 'vendorbill') {
                currentRecord.setValue('custrecord_ns_ref_serie', resultSeries[0].getValue(row[2]));
              } else {
                if (resultSeries[0].getValue(row[0])) {
                  currentRecord.setValue('custrecord_ns_ref_serie', resultSeries[0].getValue(row[0]));
                } else if (serie_loc = resultSeries[0].getValue(row[1])) {
                  currentRecord.setValue('custrecord_ns_ref_serie', resultSeries[0].getValue(row[1]));
                }
              }
            }
          }
         }

      } catch (err) {
        log.error("Error", "[ fieldChanged ] " + err);
      }
    }

    function ValidarEntity(RelatedRecord) {
          var Entity = "";
            try {
              if (RelatedRecord != null || RelatedRecord != "") {
                  //log.error("RelatedRecord", RelatedRecord);
                  var busqSeries = search.create({
                      type: 'transaction',
                      columns: ['entity', 'custbody_ns_end_user_1','custbody_ns_end_user_2'],
                      filters: [['internalid', 'anyof', RelatedRecord]]
                  });
                  var resultSeries = busqSeries.run().getRange(0, 100);
                  //log.error("Resultado", resultSeries);
                     if (resultSeries != null && resultSeries.length != 0) {
                         var row = resultSeries[0].columns;
                         var Customer = resultSeries[0].getValue(row[0]);
                         var EndCustomer1 = resultSeries[0].getValue(row[1]);
                         var EndCustomer2 = resultSeries[0].getValue(row[2]);
                       }
                     if (EndCustomer2 != "" && (EndCustomer1 != null) ) {
                         Entity = EndCustomer2;
                      } else if (EndCustomer1 != "" && (EndCustomer1 != null) ){
                         Entity = EndCustomer1;
                      } else if (Customer != "" && (Customer != null) ){
                         Entity = Customer;
                      }
                      return Entity;
                }
            } catch (e) {
              log.error('NS - Error - ValidarEntity', e);
            }
        }
    return {
      pageInit: pageInit,
      fieldChanged: fieldChanged
    };

  });