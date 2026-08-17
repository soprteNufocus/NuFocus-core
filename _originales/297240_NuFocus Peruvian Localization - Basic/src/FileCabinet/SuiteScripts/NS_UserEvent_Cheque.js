/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope Public
 */
define([
    './NS Reporte de Gastos PE/NS_Library_AutomatedExpenses',
  	'N/ui/serverWidget'
  ],

  function(
    ProcesoReporteDeGastosPE,
    serverWidget
  ) {

   function beforeLoad (scriptContext)  {
     var form = scriptContext.form;
     if(scriptContext.type == 'view' || scriptContext.type == 'edit'){
     //create an inline html field
     var hideField = scriptContext.form.addField({
       id:'custpage_hide_fields',
       label:'1',
       type: serverWidget.FieldType.INLINEHTML
     });
     var src = "";

     //hiding buttons
     src += 'jQuery("#custformbutton_customscript_ns_client_cheque_1").hide();';
     src += 'jQuery("#tdbody_custformbutton_customscript_ns_client_cheque_1").hide();';

     // default the 'src' data in the created inline html field
     hideField.defaultValue = "<script>jQuery(function($){require([], function(){" + src + ";})})</script>"
     }

    }

    function afterSubmit(scriptContext) {
       if(scriptContext.type != scriptContext.UserEventType.DELETE ){
         var transactionId = scriptContext.newRecord.id;

         var subsidiary = scriptContext.newRecord.getValue('subsidiary');
         if (ProcesoReporteDeGastosPE.subsidiaryIsAvailable(subsidiary))
           ProcesoReporteDeGastosPE.saveAmountInTheNumberER(transactionId);
       }
    }

    return {
      beforeLoad:beforeLoad,
      afterSubmit: afterSubmit
    };

  });
