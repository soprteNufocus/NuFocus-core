/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 *@param {Object} context
 */
 define(['N/record', 'N/log', 'N/ui/serverWidget', 'N/task', 'N/search'],
 function(record, log, serverWidget, task, search) {
     
     function beforeLoad(context) {
      if (context.type === context.UserEventType.VIEW) {
       
       var currentRecordObj = context.newRecord;
        
       //OBTENER PARAMETROS REQUERIDOS
       var anioSelValue=currentRecordObj.getValue({
        fieldId: 'custrecord_ns_ac_anio'
      });
      
      //texto del año seleccionado
      var anioSelText=currentRecordObj.getText({
        fieldId: 'custrecord_ns_ac_anio'
      });
  
      //subsidiaria TEXT
      var subsidiary=currentRecordObj.getText({
        fieldId: 'custrecord_ns_ac_subsidiary'
      });
  
      //SUBSIDIARIA VALUE
      var subsidiaryValue=currentRecordObj.getValue({
        fieldId: 'custrecord_ns_ac_subsidiary'
      })

       log.debug(anioSelValue + ' - ' + anioSelText + ' - ' + subsidiary + ' - ' + subsidiaryValue);

      //OBTENER FORMULARIO ACTUAL

       var formContext = context.form;	

        var isButtonAdded = false;
        if (!isButtonAdded) {
        var btnProcesar= formContext.addButton({
                     id : 'custpage_btnProcesaCan',
                     label : 'Procesar',
                     functionName: 'procesarSecuencia(' + anioSelText + ', ' + anioSelValue + ', ' + subsidiaryValue + ')',
                 });
                 isButtonAdded=true;
                }
                //formContext.clientScriptModulePath = './NS CloseYear/ns_client_asto_cancelacion_form_v1.js';
                formContext.clientScriptModulePath = '/SuiteScripts/NS CloseYear/ns_client_asto_cierre_validar.js';
                //formContext.clientScriptModulePath = 'ns_client_asto_cierre_validar.js';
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

     return {
         beforeLoad: beforeLoad
     };
 });