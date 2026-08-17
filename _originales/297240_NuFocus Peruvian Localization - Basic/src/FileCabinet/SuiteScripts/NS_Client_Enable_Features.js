/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/record', 'N/search'],

  function(runtime, record, search) {

    var resultSearchFeature;
    var currentRecord;

    function pageInit(context) {
      try {
        currentRecord = context.currentRecord;
        var subsidiary = currentRecord.getValue({
          fieldId: 'custpage_subsidiary'
        });
        if (subsidiary != '' && subsidiary != null) {
          loadFields(subsidiary);    
        }
        
      } catch(e) {
        console.log('NS - Error - pageInit', e);
      }

      return true;
    }

    function validateField(context) {
      try {

          currentRecord = context.currentRecord;
          var sublistFieldName = context.fieldId;
          
          if (sublistFieldName === 'custpage_subsidiary') {
              var subsidiary = currentRecord.getValue({
                  fieldId: 'custpage_subsidiary'
              });

              loadFields(subsidiary);           
          }
          
      } catch(e) {
        console.log('NS - Error - validateField', e);
      }

      return true;
    }

    function loadFields(subsidiary) {
      var filtros = new Array();
      filtros[0] = search.createFilter({
        name: 'isinactive',
        operator: 'is',
        values: ['F']
      });
      var searchFeatures = search.create({
        type: "customrecord_ns_features",
        filters: filtros,
        columns: ['internalId', 'custrecord_ns_feature_subsidiary']
      });
      resultSearchFeatures = searchFeatures.run().getRange({
        start: 0,
        end: 1000
      });
      if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
        for (var i = 0; i < resultSearchFeatures.length; i++) {
          var stateSubsidiary = resultSearchFeatures[i].getValue({
            name: 'custrecord_ns_feature_subsidiary'
          }).split(',');
          var idFeature = resultSearchFeatures[i].getValue({
            name: 'internalId'
          });
          var blnSubsidiary = false;

          if (subsidiary != '' && subsidiary != null) {
            for (var j = 0; j < stateSubsidiary.length; j++) {
              if (stateSubsidiary[j] == subsidiary) {
                blnSubsidiary = true;
                break;
              }
            }
          }

          currentRecord.setValue({
            fieldId: 'field_' + idFeature,
            value: blnSubsidiary
          });
        }
      }        
    }

    function saveRecord(context) {
      try {
        
        var currentRecord = context.currentRecord;
        var subsidiary = currentRecord.getValue({
          fieldId: 'custpage_subsidiary'
        });

        if (subsidiary != null && subsidiary != '') {
          if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
            for (var i = 0; i < resultSearchFeatures.length; i++) {
              var stateSubsidiary = resultSearchFeatures[i].getValue({
                name: 'custrecord_ns_feature_subsidiary'
              });
              var idFeature = resultSearchFeatures[i].getValue({
                name: 'internalId'
              });
              var newState = currentRecord.getValue({
                fieldId: 'field_' + idFeature
              }); 

              var blnSubsidiary = false;
              var index = 0;
              if (stateSubsidiary != '' && stateSubsidiary != null) {
                stateSubsidiary = stateSubsidiary.split(',');
                for (var j = 0; j < stateSubsidiary.length; j++) {
                  if (stateSubsidiary[j] == subsidiary) {
                    index = j;
                    blnSubsidiary = true;
                    break;
                  }
                }
              }

              if (newState != blnSubsidiary) {
                if (newState) {
                  if (stateSubsidiary != '' && stateSubsidiary != null) 
                    stateSubsidiary.push(subsidiary);
                  else
                    stateSubsidiary = subsidiary
                } else {
                  stateSubsidiary.splice(index, 1);
                }
                
                var recordAux = record.load({
                  type:"customrecord_ns_features",
                  id:idFeature,
                  isDynamic: true
                });
                
                recordAux.setValue('custrecord_ns_feature_subsidiary', stateSubsidiary);
                recordAux.save();     
              }
            }
          }
        }

      } catch(e) {
        alert("Ocurrió un error.");
        console.log("error", e);
      }
      
      return true;
    }

    return {
      pageInit: pageInit,
      validateField: validateField,
      saveRecord: saveRecord
    };
  });
